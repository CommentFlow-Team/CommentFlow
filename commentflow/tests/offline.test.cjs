const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

test('compiled provider runs with only bundled data and an editor API', async () => {
    const out = process.env.COMMENTFLOW_OFFLINE_OUT || path.resolve(__dirname, '../out');
    const realm = vm.createContext(Object.create(null), { codeGeneration: { strings: false, wasm: false } });
    // Only trusted release modules enter this dependency test. The editor stub has no I/O.
    vm.runInContext(`
        const modules = new Map();
        function require(id) {
            if (!modules.has(id)) { throw Error('Unavailable offline import: ' + id); }
            return modules.get(id);
        }
        const noop = () => {};
        modules.set('vscode', {
            ExtensionMode: { Production: 1 }, InlineCompletionTriggerKind: { Automatic: 1 },
            commands: { registerCommand: noop }, languages: { registerInlineCompletionItemProvider: noop },
            workspace: {
                getConfiguration: () => ({ get: () => undefined }),
                onDidChangeTextDocument: noop, onDidCloseTextDocument: noop, onDidChangeConfiguration: noop
            },
            Range: class {}, InlineCompletionItem: class { constructor(text) { this.insertText = text; } }
        });
    `, realm);
    const model = fs.readFileSync(path.join(out, 'data/model.json'), 'utf8');
    vm.runInContext("modules.set('./data/model.json', " + model + ');', realm);
    for (const name of ['config', 'state', 'scanner', 'prediction', 'extension']) {
        const source = fs.readFileSync(path.join(out, name + '.js'), 'utf8');
        vm.runInContext(`{ const exports = {}; (function () {\n${source}\n})(); modules.set('./${name}', exports); }`, realm);
    }
    assert.equal(vm.runInContext("typeof process + ':' + typeof fetch + ':' + typeof WebSocket", realm),
        'undefined:undefined:undefined');
    const results = await vm.runInContext(`(async () => {
        const {provider} = require('./extension').activate({
            extensionMode: 1, subscriptions: [], workspaceState: {get: () => undefined}
        });
        const rows = [];
        for (const languageId of require('./config').languages) {
            const text = (languageId === 'python' ? '#' : '//') + ' I am an IT prof';
            const doc = {languageId, version: 1, lineAt: () => ({text})};
            const pos = {line: 0, character: text.length};
            const items = await provider.provideInlineCompletionItems(doc, pos, {triggerKind: 0}, {});
            rows.push(items[0].insertText);
        }
        return rows;
    })()`, realm);
    assert.deepEqual(Array.from(results), Array(6).fill('essional'));
});
