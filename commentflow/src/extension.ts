import * as vscode from 'vscode';
import { isLanguage, languages, settings } from './config';
import { CommentScanner } from './scanner';
import { nearbyIdentifiers, predict, Prediction } from './prediction';
import { RequestGate, Vocabulary, waitForTurn } from './state';

const section = 'commentflow';
const vocabularyKey = 'acceptedWords.v1';
function configuration(uri?: vscode.Uri) {
    return vscode.workspace.getConfiguration(section, uri);
}
function learningEnabled(): boolean {
    return !!vscode.workspace.workspaceFolders?.length && vscode.workspace.isTrusted &&
        configuration().inspect<boolean>('learnVocabulary')?.globalValue === true;
}

export function activate(context: vscode.ExtensionContext) {
    const gate = new RequestGate();
    const scanners = new Map<vscode.TextDocument, { language: string; scanner: CommentScanner }>();
    const tickets = new Map<number, string[]>();
    let ticket = 0;
    const readme = context.extensionMode === vscode.ExtensionMode.Production ? 'readme.md' : 'README.md';
    const vocabulary = new Vocabulary(context.workspaceState.get(vocabularyKey),
        data => context.workspaceState.update(vocabularyKey, data));

    function candidates(doc: vscode.TextDocument, pos: vscode.Position): Prediction[] {
        const language = doc.languageId;
        const config = configuration(doc.uri);
        const opts = settings(key => config.get(key));
        if (doc.isClosed || !isLanguage(language) || !opts.enabled || !opts.languages.includes(language)) { return []; }
        let entry = scanners.get(doc);
        if (!entry || entry.language !== language) {
            entry = { language, scanner: new CommentScanner() };
            if (scanners.size >= 8) { scanners.delete(scanners.keys().next().value!); }
        }
        scanners.delete(doc);
        scanners.set(doc, entry);
        const text = entry.scanner.context(language, pos.line, pos.character, n => doc.lineAt(n).text);
        if (!text?.trim()) { return []; }
        const nearby: string[] = [];
        for (let n = Math.max(0, pos.line - 11); n <= pos.line; n++) {
            const line = doc.lineAt(n).text;
            nearby.push(n === pos.line ? line.slice(0, pos.character - text.length) : line);
        }
        return predict(text, opts, nearbyIdentifiers(nearby), learningEnabled() ? vocabulary.counts : undefined);
    }

    async function remember(words: string[]) {
        if (learningEnabled()) {
            try { await vocabulary.accept(words); }
            catch { void vscode.window.showWarningMessage('CommentFlow could not save the local vocabulary.'); }
        }
    }

    const provider: vscode.InlineCompletionItemProvider = {
        async provideInlineCompletionItems(doc, pos, request, token) {
            const id = gate.start();
            const version = doc.version;
            if (request.selectedCompletionInfo || token.isCancellationRequested) { return []; }
            const config = configuration(doc.uri);
            const opts = settings(key => config.get(key));
            if (!opts.enabled || !opts.languages.some(language => language === doc.languageId)) { return []; }
            const automatic = request.triggerKind === vscode.InlineCompletionTriggerKind.Automatic;
            if (!(await waitForTurn(automatic ? opts.delayMs : 0, token)) ||
                !gate.current(id, version, doc.version, token.isCancellationRequested) || doc.isClosed) { return []; }
            return candidates(doc, pos).map(candidate => {
                const item = new vscode.InlineCompletionItem(candidate.insert, new vscode.Range(pos, pos));
                if (learningEnabled()) {
                    tickets.set(++ticket, candidate.words);
                    if (tickets.size > 32) { tickets.delete(tickets.keys().next().value!); }
                    item.command = { command: 'commentflow.recordAcceptance', title: 'Remember accepted words', arguments: [ticket] };
                }
                return item;
            });
        },
    };

    async function alternatives() {
        const editor = vscode.window.activeTextEditor;
        if (!editor || !editor.selection.isEmpty) { return; }
        const doc = editor.document;
        const pos = editor.selection.active;
        const version = doc.version;
        const items = candidates(doc, pos);
        if (!items.length) {
            void vscode.window.showInformationMessage('CommentFlow has no prediction at this cursor position.');
            return;
        }
        const choice = await vscode.window.showQuickPick(items.map(p => ({ label: p.words.join(' '), prediction: p })),
            { title: 'CommentFlow predictions', placeHolder: 'Choose text to insert' });
        if (!choice || vscode.window.activeTextEditor !== editor || doc.version !== version ||
            !editor.selection.isEmpty || !pos.isEqual(editor.selection.active) ||
            !candidates(doc, pos).some(p => p.insert === choice.prediction.insert)) { return; }
        if (await editor.edit(edit => edit.insert(pos, choice.prediction.insert))) { await remember(choice.prediction.words); }
    }

    async function toggle(value: boolean) {
        const config = configuration(vscode.window.activeTextEditor?.document.uri);
        const scope = config.inspect('enabled');
        const target = scope?.workspaceFolderValue !== undefined ? vscode.ConfigurationTarget.WorkspaceFolder :
            scope?.workspaceValue !== undefined ? vscode.ConfigurationTarget.Workspace : vscode.ConfigurationTarget.Global;
        await config.update('enabled', value, target);
    }

    const register = (name: string, handler: (...args: any[]) => unknown) =>
        vscode.commands.registerCommand(section + '.' + name, handler);
    context.subscriptions.push(
        vscode.languages.registerInlineCompletionItemProvider(languages.map(language => ({ language })), provider),
        register('enable', () => toggle(true)), register('disable', () => toggle(false)),
        register('settings', () => vscode.commands.executeCommand('workbench.action.openSettings', '@ext:commentflow-team.commentflow')),
        register('help', () => vscode.commands.executeCommand('markdown.showPreview', vscode.Uri.joinPath(context.extensionUri, readme))),
        register('alternatives', alternatives),
        register('clearVocabulary', async () => {
            tickets.clear();
            await vocabulary.clear();
            void vscode.window.showInformationMessage('CommentFlow cleared the vocabulary for this workspace.');
        }),
        register('recordAcceptance', async (id: number) => {
            const words = tickets.get(id);
            tickets.delete(id);
            if (words) { await remember(words); }
        }),
        vscode.workspace.onDidChangeTextDocument(event => {
            const scanner = scanners.get(event.document)?.scanner;
            if (scanner && event.contentChanges.length) {
                scanner.invalidate(event.contentChanges.reduce((first, change) => Math.min(first, change.range.start.line), Infinity));
            }
        }),
        vscode.workspace.onDidCloseTextDocument(doc => scanners.delete(doc)),
        vscode.workspace.onDidChangeConfiguration(e => { if (e.affectsConfiguration(section)) { gate.start(); tickets.clear(); } }),
        { dispose() { gate.start(); tickets.clear(); scanners.clear(); } },
    );
    return { provider };
}
