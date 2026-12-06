const test = require('node:test');
const assert = require('node:assert/strict');
const { CommentScanner, limits } = require('../out/scanner');
function context(language, input) {
    const offset = input.indexOf('|');
    const text = input.replace('|', '');
    const lines = text.split('\n');
    const before = text.slice(0, offset < 0 ? text.length : offset).split('\n');
    return new CommentScanner().context(language, before.length - 1, before.at(-1).length, n => lines[n]);
}
for (const lang of ['c', 'cpp', 'java', 'javascript', 'typescript']) {
    test(lang + ' detects trailing, single-line and multiline comments', () => {
        assert.equal(context(lang, 'x = 1; // Validate'), ' Validate');
        assert.equal(context(lang, '/* start\n * Validate| */'), 'Validate');
        assert.equal(context(lang, '/* x */ "/*" // next'), ' next');
        assert.equal(context(lang, '/* done */ x'), undefined);
        assert.equal(context(lang, '/|/ not yet'), undefined);
    });
    test(lang + ' excludes strings, escaped quotes, URLs and code', () => {
        assert.equal(context(lang, 'x = "https://host// prof'), undefined);
        assert.equal(context(lang, 'x = "a\\"// prof'), undefined);
        assert.equal(context(lang, 'x = "/"'), undefined);
        assert.equal(context(lang, 'f(x)'), undefined);
        assert.equal(context(lang, '// split|word'), undefined);
    });
}
test('Python hash comments and triple strings', () => {
    assert.equal(context('python', 's = "#" # prof'), ' prof');
    assert.equal(context('python', "r'''Some text\n# inside"), undefined);
    assert.equal(context('python', '"""Docstring\n# inside\n"""\n# Validate'), ' Validate');
    assert.equal(context('python', 'r"\\\"# still a string'), undefined);
    assert.equal(context('python', 's = f"{name} # value" # Validate'), ' Validate');
    assert.equal(context('python', 's = f"{fn("text")}"\n# prof'), undefined);
    assert.equal(context('python', '// prof'), undefined);
});
test('templates, nested templates, regex classes, escapes and division', () => {
    const tick = String.fromCharCode(96);
    for (const lang of ['javascript', 'typescript']) {
        assert.equal(context(lang, 'const s = ' + tick + 'url\n// words'), undefined);
        const nested = tick + '$' + '{' + tick + 'nested' + tick + '}' + tick;
        assert.equal(context(lang, 'const s = ' + nested + '; // prof'), ' prof');
        assert.equal(context(lang, 'const re = /[//]/; // Validate'), ' Validate');
        assert.equal(context(lang, 'return /https?:\\/\\/host/; // prof'), ' prof');
        assert.equal(context(lang, 'const n = a / b; // prof'), ' prof');
        assert.equal(context(lang, 'if (ok) /[//]/; // prof'), undefined);
    }
});
test('Java text blocks, C++ raw strings and digit separators', () => {
    assert.equal(context('java', 'String a = """\n// words'), undefined);
    assert.equal(context('java', 'String a = """\n// words\n"""; // prof'), ' prof');
    assert.equal(context('cpp', 'auto s = R"doc(" // words\n// more'), undefined);
    assert.equal(context('cpp', 'auto s = u8R"doc(//)doc"; // Validate'), ' Validate');
    assert.equal(context('cpp', "int n = 1'000; // prof"), ' prof');
});
test('uncertain translated source, long lines, and empty documents', () => {
    assert.equal(context('java', 'String x = "\\u0022"; // prof'), undefined);
    assert.equal(context('c', 'int x = 1; \\\n// prof'), undefined);
    assert.equal(context('python', ''), undefined);
    assert.equal(context('java', '// ' + 'a'.repeat(limits.lineLength)), undefined);
    assert.ok(context('java', '// ' + 'a'.repeat(1000)).length <= 384);
});
test('bounded forward scans resume from verified lexical checkpoints', () => {
    const scanner = new CommentScanner();
    const lines = Array(8500).fill('int x;');
    lines[0] = '/*';
    lines[8499] = ' * prof';
    let reads = 0;
    const read = n => { reads++; return lines[n]; };
    assert.equal(scanner.context('c', 8499, 7, read), undefined);
    assert.ok(reads <= limits.lines);
    for (let i = 0; i < 8; i++) { scanner.context('c', 8499, 7, read); }
    assert.equal(scanner.context('c', 8499, 7, read), 'prof');
    assert.ok(scanner.size <= limits.checkpoints);
    lines[0] = 'int x;';
    scanner.invalidate(0);
    assert.equal(scanner.size, 0);
    for (let i = 0; i < 8; i++) { assert.equal(scanner.context('c', 8499, 7, read), undefined); }
});
test('embedded syntax and header names fail safely', () => {
    assert.equal(context('c', '#include <nested//file'), undefined);
    assert.equal(context('cpp', '#include <vector> // prof'), ' prof');
    assert.equal(context('javascript', 'const view = <div>// prof'), undefined);
    assert.equal(context('javascript', '// earlier\u2028const code = 2'), undefined);
    assert.equal(context('javascript', 'const re = /[[a]--[b]]/v; // prof'), undefined);
});
test('editing an earlier line invalidates later comment boundaries', () => {
    const scanner = new CommentScanner();
    const lines = Array(130).fill('');
    lines[0] = '/*';
    lines[129] = ' prof';
    assert.equal(scanner.context('c', 129, 5, n => lines[n]), ' prof');
    lines[70] = '*/';
    scanner.invalidate(70);
    assert.equal(scanner.size, 1);
    assert.equal(scanner.context('c', 129, 5, n => lines[n]), undefined);
});

test('statement-ending keywords and labels before regexes keep later code outside comments', () => {
    for (const lang of ['javascript', 'typescript']) {
        for (const statement of ['debugger', 'break', 'continue', 'break outer', 'continue outer']) {
            const source = statement + '\n/[/*]/.test("x");\n';
            assert.equal(context(lang, source + 'Math.prof'), undefined, statement);
            assert.equal(context(lang, source + '// prof'), ' prof', statement);
        }
        assert.equal(context(lang, 'obj.return / 2; /* real\n * prof'), 'prof');
        assert.equal(context(lang, 'x\n/* intervening trivia */ /[/*]/;\nMath.prof'), undefined);
    }
});
test('large requests save verified progress before the next stride, then invalidate it on edit', () => {
    const lines = Array.from({ length: 70 }, (_, i) => ('const value' + i + ' = 0;').padEnd(3000));
    lines.push('// I am an IT prof');
    const scanner = new CommentScanner();
    const read = () => scanner.context('typescript', 70, lines[70].length, i => lines[i]);
    assert.equal(read(), undefined);
    assert.ok(scanner.size > 0);
    assert.equal(read(), ' I am an IT prof');
    lines[1] = 'const literal = ' + String.fromCharCode(96);
    scanner.invalidate(1);
    assert.equal(scanner.size, 0);
    assert.equal(read(), undefined);
    assert.equal(read(), undefined);
});
test('marker-like text in JavaScript hashbang and legacy HTML comment lines stays on that line', () => {
    for (const first of ['#!/usr/bin/env node /*', '<!-- /*', '--> /*']) {
        assert.equal(context('javascript', first + '\nMath.prof'), undefined, first);
        assert.equal(context('javascript', first + '\n// prof'), ' prof', first);
    }
});
for (const lang of ['python', 'java', 'javascript', 'typescript', 'c', 'cpp']) {
    test(lang + ' cursor sweep excludes quoted markers and ordinary expressions', () => {
        const marker = lang === 'python' ? '#' : '//';
        for (const literal of ['"https://host/#prof"', '"escaped \\" // /* # prof"', '"/* slash */"']) {
            const source = 'value = ' + literal;
            for (let i = 0; i <= source.length; i++) {
                assert.equal(context(lang, source.slice(0, i) + '|' + source.slice(i)), undefined);
            }
            assert.equal(context(lang, source + ' ' + marker + ' prof'), ' prof');
        }
        assert.equal(context(lang, 'obj.prof'), undefined);
        assert.equal(context(lang, 'value = "unfinished // # prof'), undefined);
    });
}
