const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const yauzl = require('yauzl');
const manifest = require('../package.json');
const archive = path.join(__dirname, '..', manifest.name + '-' + manifest.version + '.vsix');
const modules = ['extension', 'config', 'scanner', 'state', 'prediction'].map(n => 'out/' + n + '.js');
const assets = [...modules, 'out/data/model.json', 'media/icon.png'];
const required = new Set(['[Content_Types].xml', 'extension.vsixmanifest', ...[...assets,
    'package.json', 'readme.md', 'changelog.md', 'LICENSE.txt', 'PRIVACY.md', 'THIRD_PARTY_NOTICES.md'].map(n => 'extension/' + n)]);
const seen = new Set();
yauzl.open(archive, { lazyEntries: true }, (error, zip) => {
    if (error) { throw error; }
    zip.on('entry', entry => {
        const name = entry.fileName;
        assert.ok(required.has(name), 'Unexpected archive entry: ' + name);
        assert.ok(!seen.has(name), 'Duplicate archive entry: ' + name);
        seen.add(name);
        zip.openReadStream(entry, (error, stream) => {
            if (error) { throw error; }
            const parts = [];
            stream.on('data', part => parts.push(part));
            stream.on('end', () => {
                const bytes = Buffer.concat(parts);
                assert.ok(bytes.length > 0);
                const relative = name.slice('extension/'.length);
                if (assets.includes(relative)) {
                    assert.deepEqual(bytes, fs.readFileSync(path.join(__dirname, '..', relative)));
                }
                if (relative === 'package.json') {
                    const packed = JSON.parse(bytes);
                    assert.equal(packed.version, manifest.version);
                    assert.equal(packed.publisher, manifest.publisher);
                    assert.equal(packed.main, manifest.main);
                }
                zip.readEntry();
            });
        });
    });
    zip.on('end', () => {
        assert.deepEqual(seen, required);
        for (const name of [...seen].sort()) { console.log(name); }
        const bytes = fs.readFileSync(archive);
        console.log(bytes.length + ' bytes; SHA-256 ' + crypto.createHash('sha256').update(bytes).digest('hex'));
    });
    zip.readEntry();
});
