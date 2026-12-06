# Provenance and notices

The project license is MIT. The training sentences in data/comments.txt were created for CommentFlow during AI-assisted development. They are distributed under the repository MIT license. No external dictionary, scraped comments, model weights or third-party training corpus are included. Run npm run model to regenerate src/data/model.json and npm run model:check to compare it with the committed counts.

The two slashes, cursor and speech bubble in media/icon.png are original project artwork. scripts/icon.ps1 renders the mark using Windows System.Drawing.

The extension package contains compiled project code and data. VS Code provides its extension API at runtime. TypeScript, ESLint, Mocha, the VS Code test tools, VSCE, yauzl and their transitive dependencies are development tools installed from package-lock.json. Their packages contain their respective license notices. They are excluded from the distributed VSIX.
