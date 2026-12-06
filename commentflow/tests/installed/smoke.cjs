const path = require('node:path');
const assert = require('node:assert/strict');
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

// Running as Node launches the host. VS Code calls run() inside that host.
if (require.main === module) {
    const { runTests } = require('@vscode/test-electron');
    const [executable, profile] = process.argv.slice(2);
    assert.ok(executable && profile, 'Pass the VS Code executable and isolated profile root');
    runTests({ vscodeExecutablePath: executable, extensionDevelopmentPath: __dirname,
        extensionTestsPath: __filename,
        launchArgs: ['--extensions-dir=' + path.join(profile, 'extensions'),
            '--user-data-dir=' + path.join(profile, 'data')],
        extensionTestsEnv: { ELECTRON_RUN_AS_NODE: undefined, COMMENTFLOW_INSTALLED_DIR: path.join(profile, 'extensions') },
    }).catch(error => { console.error(error); process.exitCode = 1; });
}
exports.run = async function () {
    const vscode = require('vscode');
    const ext = vscode.extensions.getExtension('commentflow-team.commentflow');
    assert.ok(ext);
    assert.equal(ext.packageJSON.version, require('../../package.json').version);
    assert.equal(path.relative(process.env.COMMENTFLOW_INSTALLED_DIR, path.dirname(ext.extensionPath)), '');
    const doc = await vscode.workspace.openTextDocument({ language: 'typescript', content: '// I am an IT prof' });
    const editor = await vscode.window.showTextDocument(doc);
    for (let i = 0; !ext.isActive && i < 80; i++) { await pause(100); }
    assert.ok(ext.isActive, 'Expected automatic language activation');
    const end = doc.lineAt(0).range.end;
    editor.selection = new vscode.Selection(end, end);
    await vscode.commands.executeCommand('editor.action.inlineSuggest.trigger');
    for (let i = 0; doc.getText().endsWith('prof') && i < 30; i++) {
        await pause(100);
        await vscode.commands.executeCommand('editor.action.inlineSuggest.commit');
    }
    assert.equal(doc.getText(), '// I am an IT professional');
    const ordinary = await vscode.workspace.openTextDocument({
        language: 'javascript', content: 'debugger\n/[/*]/.test("x");\nMath.prof'
    });
    const token = new vscode.CancellationTokenSource();
    try {
        const items = await ext.exports.provider.provideInlineCompletionItems(ordinary, ordinary.lineAt(2).range.end,
            { triggerKind: vscode.InlineCompletionTriggerKind.Invoke }, token.token);
        assert.deepEqual(items, []);
    } finally { token.dispose(); }
    await vscode.workspace.fs.stat(vscode.Uri.joinPath(ext.extensionUri, 'readme.md'));
    await vscode.commands.executeCommand('commentflow.help');
    console.log('Installed VSIX passed: identity, location, language activation, native completion, ordinary-code exclusion and help.');
};
