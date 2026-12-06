const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const lines = fs.readFileSync(path.join(root, 'data/comments.txt'), 'utf8').trim().split(/\r?\n/);
const words = new Map();
const followers = new Map();
function increment(map, key) { map.set(key, (map.get(key) ?? 0) + 1); }
for (const line of lines) {
    const tokens = line.toLowerCase().match(/[a-z]+/g) ?? [];
    for (let i = 0; i < tokens.length; i++) {
        increment(words, tokens[i]);
        for (const n of [1, 2]) {
            if (i < n) { continue; }
            const key = tokens.slice(i - n, i).join(' ');
            if (!followers.has(key)) { followers.set(key, new Map()); }
            increment(followers.get(key), tokens[i]);
        }
    }
}
const lexical = ([a], [b]) => a < b ? -1 : a > b ? 1 : 0;
const model = {
    words: Object.fromEntries([...words].sort(lexical)),
    followers: Object.fromEntries([...followers].sort(lexical).map(([k, v]) =>
        [k, Object.fromEntries([...v].sort(lexical))])),
};
const output = JSON.stringify(model) + '\n';
const file = path.join(root, 'src/data/model.json');
if (process.argv.includes('--check')) {
    if (fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n') !== output) {
        throw new Error('Model is stale. Run npm run model.');
    }
} else {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, output);
}
console.log(lines.length, 'examples;', words.size, 'words;', followers.size, 'contexts');
