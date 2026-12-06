import assert from 'node:assert/strict';
import * as vscode from 'vscode';

const extensionId = 'commentflow-team.commentflow';
const explicit = { triggerKind: vscode.InlineCompletionTriggerKind.Invoke, selectedCompletionInfo: undefined };
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
let provider: vscode.InlineCompletionItemProvider;
async function open(content: string, language = 'typescript') {
    const doc = await vscode.workspace.openTextDocument({ content, language });
    const editor = await vscode.window.showTextDocument(doc);
    const end = doc.lineAt(doc.lineCount - 1).range.end;
    editor.selection = new vscode.Selection(end, end);
    return editor;
}
async function items(editor: vscode.TextEditor, token: vscode.CancellationToken, automatic = false) {
    const ctx = automatic ? { ...explicit, triggerKind: vscode.InlineCompletionTriggerKind.Automatic } : explicit;
    const results = await provider.provideInlineCompletionItems(editor.document, editor.selection.active, ctx, token);
    assert.ok(Array.isArray(results));
    return results;
}

suite('CommentFlow in the editor', () => {
    suiteSetup(async () => {
        await open('// Activate language support');
        const ext = vscode.extensions.getExtension<{ provider: vscode.InlineCompletionItemProvider }>(extensionId);
        assert.ok(ext);
        provider = (await ext.activate()).provider;
        assert.ok(ext.isActive);
    });
    test('registers the six public commands', async () => {
        const commands = await vscode.commands.getCommands(true);
        for (const name of ['enable', 'disable', 'alternatives', 'settings', 'help', 'clearVocabulary']) {
            assert.ok(commands.includes('commentflow.' + name));
        }
    });
    test('uses a zero-width suffix and leaves the open document intact', async () => {
        const editor = await open('// I am an IT prof');
        const source = new vscode.CancellationTokenSource();
        try {
            const suggestions = await items(editor, source.token);
            assert.equal(suggestions[0].insertText, 'essional');
            assert.ok(suggestions[0].range?.isEmpty);
            assert.equal(suggestions[0].command, undefined);
            assert.equal(editor.document.getText(), '// I am an IT prof');
        } finally { source.dispose(); }
    });
    test('uses real language IDs and declines strings and unsupported documents', async () => {
        const source = new vscode.CancellationTokenSource();
        try {
            for (const lang of ['python', 'java', 'javascript', 'typescript', 'c', 'cpp']) {
                const marker = lang === 'python' ? '#' : '//';
                const editor = await open(marker + ' This function will ', lang);
                assert.equal((await items(editor, source.token)).length, 3);
            }
            assert.deepEqual(await items(await open('const s = "// prof"'), source.token), []);
            assert.deepEqual(await items(await open('// prof', 'plaintext'), source.token), []);
        } finally { source.dispose(); }
    });
    test('supersedes automatic requests and recomputes after an editor edit', async () => {
        const editor = await open('// I am an IT prof');
        const source = new vscode.CancellationTokenSource();
        try {
            const pending = items(editor, source.token, true);
            // Both requests start before yielding the event loop. Editor IPC latency
            // cannot turn an already completed request into a stale one.
            const current = items(editor, source.token);
            assert.deepEqual(await pending, []);
            assert.equal((await current)[0].insertText, 'essional');
            assert.ok(await editor.edit(edit => edit.insert(editor.selection.active, 'x')));
            editor.selection = new vscode.Selection(editor.document.lineAt(0).range.end, editor.document.lineAt(0).range.end);
            assert.deepEqual(await items(editor, source.token), []);
            source.cancel();
            assert.deepEqual(await items(editor, source.token), []);
        } finally { source.dispose(); }
    });
    test('enable and disable commands take effect in the open editor', async () => {
        const config = vscode.workspace.getConfiguration('commentflow');
        const original = config.inspect('enabled')?.globalValue;
        const editor = await open('// This function will');
        const source = new vscode.CancellationTokenSource();
        try {
            await vscode.commands.executeCommand('commentflow.disable');
            assert.deepEqual(await items(editor, source.token), []);
            await vscode.commands.executeCommand('commentflow.enable');
            assert.equal((await items(editor, source.token)).length, 3);
        } finally { source.dispose(); await config.update('enabled', original, true); }
    });
    test('real documents stay silent after a regex and resume scanning long declarations', async () => {
        const source = new vscode.CancellationTokenSource();
        try {
            const js = await open('debugger\n/[/*]/.test("x");\nMath.prof', 'javascript');
            assert.deepEqual(await items(js, source.token), []);
            const lines = Array.from({ length: 70 }, (_, i) => ('const v' + i + ' = 0;').padEnd(3000));
            const ts = await open([...lines, '// I am an IT prof'].join('\n'));
            await items(ts, source.token);
            assert.equal((await items(ts, source.token))[0].insertText, 'essional');
        } finally { source.dispose(); }
    });
    test('the native alternatives picker inserts the selected second candidate', async () => {
        const editor = await open('// This function will ');
        const choice = vscode.commands.executeCommand('commentflow.alternatives');
        await delay(300);
        await vscode.commands.executeCommand('workbench.action.quickOpenSelectNext');
        await vscode.commands.executeCommand('workbench.action.acceptSelectedQuickOpenItem');
        await choice;
        assert.equal(editor.document.getText(), '// This function will validate');
    });
    test('native inline cycling offers a different candidate', async () => {
        const editor = await open('// This function will ');
        await vscode.commands.executeCommand('editor.action.inlineSuggest.trigger');
        await delay(300);
        await vscode.commands.executeCommand('editor.action.inlineSuggest.showNext');
        await delay(200);
        await vscode.commands.executeCommand('editor.action.inlineSuggest.commit');
        assert.equal(editor.document.getText(), '// This function will validate');
    });
    test('learning remembers an accepted identifier locally and clearing removes it', async () => {
        const config = vscode.workspace.getConfiguration('commentflow');
        const original = config.inspect('learnVocabulary')?.globalValue;
        const source = new vscode.CancellationTokenSource();
        try {
            await config.update('learnVocabulary', true, true);
            const editor = await open('const bufferLimit = 8;\n// Use bufferL');
            const suggestions = await items(editor, source.token);
            assert.equal(suggestions[0].insertText, 'imit');
            const command = suggestions[0].command;
            assert.ok(command);
            await vscode.commands.executeCommand(command.command, ...(command.arguments ?? []));
            const fresh = await open('// Use bufferL');
            assert.equal((await items(fresh, source.token))[0].insertText, 'imit');
            await vscode.commands.executeCommand('commentflow.clearVocabulary');
            assert.deepEqual(await items(fresh, source.token), []);
        } finally {
            source.dispose();
            await config.update('learnVocabulary', original, true);
        }
    });
    test('native inline trigger and commit insert the predicted suffix', async () => {
        const editor = await open('// I am an IT prof');
        await vscode.commands.executeCommand('editor.action.inlineSuggest.trigger');
        for (let attempt = 0; attempt < 20; attempt++) {
            await delay(100);
            await vscode.commands.executeCommand('editor.action.inlineSuggest.commit');
            if (editor.document.getText() === '// I am an IT professional') { return; }
        }
        assert.fail('The native inline commit did not insert the suffix');
    });
});
