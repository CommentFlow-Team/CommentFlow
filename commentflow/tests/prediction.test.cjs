const test = require('node:test');
const assert = require('node:assert/strict');
const { predict, nearbyIdentifiers, PrefixIndex } = require('../out/prediction');
const { settings } = require('../out/config');
const options = settings(() => undefined);
const strings = (text, override = {}, ids = [], learned) =>
    predict(text, { ...options, ...override }, ids, learned).map(p => p.insert);

test('prefix index lower bounds handle first, last, duplicates and no match', () => {
    const index = new PrefixIndex(['zero', 'apply', 'apple', 'apple', 'byte']);
    assert.deepEqual(index.matches('app'), ['apple', 'apply']);
    assert.deepEqual(index.matches('z'), ['zero']);
    assert.deepEqual(index.matches('zz'), []);
});
test('partial words insert only the missing suffix', () => {
    assert.equal(strings('I am an IT prof')[0], 'essional');
    assert.equal(strings('I am an IT Prof')[0], 'essional');
    assert.equal(strings('I am an IT PROF')[0], 'ESSIONAL');
    assert.deepEqual(strings('I am an IT p'), []);
    assert.deepEqual(strings('I am an IT prof', { maxLength: 2 }), []);
});
test('next words, separators, deterministic ranks and duplicate exclusion', () => {
    const expected = [' return', ' validate', ' calculate'];
    assert.deepEqual(strings('This function will'), expected);
    assert.deepEqual(strings('This function will '), expected.map(x => x.trim()));
    assert.deepEqual(strings('This function will'), strings('This function will'));
    assert.ok(strings('the ').every(s => s !== 'the'));
    assert.equal(new Set(strings('Return the ')).size, 3);
});
test('backoff covers a known last word and a wholly unknown history', () => {
    assert.ok(strings('zorb will ').includes('return'));
    assert.equal(strings('zorb glorp ')[0], 'the');
    assert.equal(strings('This function will ', { predictionMode: 'frequency' })[0], 'the');
});
test('phrase mode extends observed transitions and respects full-word boundaries', () => {
    assert.ok(strings('Return the ', { completionMode: 'phrase' }).some(s => s.includes(' ')));
    assert.ok(strings('Return the ', { completionMode: 'phrase', maxLength: 8 }).every(s => s.length <= 8 && s.trim() === s));
    assert.equal(strings('I am an IT prof', { completionMode: 'phrase' })[0], 'essional');
});
test('empty, unknown, URLs and punctuation', () => {
    for (const input of ['', '   ', 'zzzz', 'see https://test.invalid/pr', 'foo/']) { assert.deepEqual(strings(input), []); }
    assert.ok(strings('Done.').every(s => /^ [A-Z]/.test(s)));
    assert.ok(strings('Done. ').every(s => /^[A-Z]/.test(s)));
    assert.ok(strings('Return,').every(s => s.startsWith(' ')));
});
test('nearby identifiers and opt-in learned words preserve identifier casing', () => {
    const ids = nearbyIdentifiers(['const bufferLimit = 8;', 'def computeScore():']);
    assert.deepEqual(ids, ['bufferLimit', 'computeScore']);
    assert.equal(strings('Use bufferL', {}, ids)[0], 'imit');
    assert.equal(strings('Use computeS', {}, [], new Map([['computeScore', 3]]))[0], 'core');
    assert.deepEqual(strings('Use computeS'), []);
    assert.deepEqual(nearbyIdentifiers(['const ancientName = 5;', ...Array(12).fill('')]), []);
});
test('settings constrain types, empty language selection and invalid input', () => {
    const raw = { enabled: false, languages: ['java', 'java', 'javascriptreact'], delayMs: Infinity,
        minPrefix: 0, maxLength: 10000, learnVocabulary: 'yes', predictionMode: 'invalid', completionMode: null };
    const parsed = settings(key => raw[key]);
    assert.deepEqual(parsed.languages, ['java']);
    assert.equal(parsed.delayMs, 75);
    assert.equal(parsed.minPrefix, 1);
    assert.equal(parsed.maxLength, 120);
    assert.equal(parsed.enabled, false);
    assert.equal(parsed.learnVocabulary, false);
    assert.equal(parsed.predictionMode, 'context');
    assert.equal(parsed.completionMode, 'word');
    assert.deepEqual(settings(k => k === 'languages' ? [] : undefined).languages, []);
});
