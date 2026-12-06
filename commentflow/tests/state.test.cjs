const test = require('node:test');
const assert = require('node:assert/strict');
const { RequestGate, waitForTurn, Vocabulary } = require('../out/state');
test('cancellation releases the delay listener on both paths', async () => {
    let cancel;
    let disposed = 0;
    const token = { isCancellationRequested: false, onCancellationRequested(fn) {
        cancel = fn; return { dispose: () => disposed++ };
    } };
    const pending = waitForTurn(1000, token);
    cancel();
    assert.equal(await pending, false);
    assert.equal(await waitForTurn(1, token), true);
    assert.equal(disposed, 2);
    assert.equal(await waitForTurn(0, { isCancellationRequested: true }), false);
});
test('a newer invocation, edit or cancelled token supersedes old results', () => {
    const gate = new RequestGate();
    const id = gate.start();
    assert.equal(gate.current(id, 3, 3, false), true);
    assert.equal(gate.current(id, 3, 4, false), false);
    assert.equal(gate.current(id, 3, 3, true), false);
    gate.start();
    assert.equal(gate.current(id, 3, 3, false), false);
});
test('accepted vocabulary is validated, bounded, resettable and serialized', async () => {
    const persisted = [];
    const vocab = new Vocabulary([['valid', 999], ['bad word', 5], [null, 1]], async d => persisted.push(d));
    assert.deepEqual([...vocab.counts], [['valid', 255]]);
    for (let i = 0; i < 140; i++) { await vocab.accept(['word' + i]); }
    assert.equal(vocab.counts.size, 128);
    assert.equal(vocab.counts.has('valid'), false);
    const pending = vocab.accept(['word139', 'x'.repeat(80)]);
    assert.equal(vocab.counts.get('word139'), 2);
    await Promise.all([pending, vocab.clear()]);
    assert.equal(persisted.at(-1), undefined);
    assert.equal(vocab.counts.size, 0);
});
test('a failed storage write does not prevent a later reset', async () => {
    let first = true;
    const vocab = new Vocabulary(null, async () => { if (first) { first = false; throw Error('write failed'); } });
    await assert.rejects(vocab.accept(['local']));
    await vocab.clear();
});
