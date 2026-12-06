const { performance } = require('node:perf_hooks');
const os = require('node:os');
const { predict, nearbyIdentifiers } = require('../out/prediction');
const { CommentScanner } = require('../out/scanner');
const { settings } = require('../out/config');
const options = settings(() => undefined);
const inputs = ['I am an IT prof', 'This function will ', 'Return the ', 'Use bufferL', 'zorb glorp ', 'zzzz'];
const identifiers = ['bufferLimit', 'computeScore'];
const lines = Array.from({ length: 1000 }, (_, n) => 'const value' + n + ' = 3;');
lines.push('// This function will ');
function scanAndPredict(scanner) {
    const cursor = lines.length - 1;
    const text = scanner.context('typescript', cursor, lines[cursor].length, i => lines[i]);
    if (!text) { throw Error('benchmark did not reach a comment'); }
    return predict(text, options, nearbyIdentifiers(lines.slice(-12)));
}
function measure(name, count, work) {
    for (let i = 0; i < 100; i++) { work(i); }
    const samples = [];
    let candidates = 0;
    for (let i = 0; i < count; i++) {
        const start = performance.now();
        const output = work(i);
        samples.push(performance.now() - start);
        candidates += output.length;
    }
    if (!candidates) { throw Error('No candidates generated'); }
    samples.sort((a, b) => a - b);
    const at = p => samples[Math.ceil(count * p) - 1].toFixed(4);
    console.log(name, { count, p50ms: at(.50), p95ms: at(.95), p99ms: at(.99), candidates });
}
console.log(process.version, process.platform, process.arch, os.cpus()[0].model);
measure('mixed prediction', 12000, i => predict(inputs[i % inputs.length],
    { ...options, completionMode: i % 3 === 2 ? 'phrase' : 'word' }, identifiers));
const cached = new CommentScanner();
measure('warm scan + predict, line 1001', 3000, () => scanAndPredict(cached));
measure('fresh scan + predict, line 1001', 400, () => scanAndPredict(new CommentScanner()));
