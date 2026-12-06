# CommentFlow

**Write better comments, faster.** CommentFlow suggests the rest of a word or the next few words while you type a programming comment. It runs inside the VS Code desktop extension host, including when your computer is offline.

Repetitive explanations such as input checks and return conditions interrupt the flow of writing code. CommentFlow uses a small, bundled English vocabulary and nearby declarations to offer short, editable suggestions. Its first release targets Python, Java, JavaScript, TypeScript, C and C++.

[GitHub repository](https://github.com/CommentFlow-Team/CommentFlow) · [VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=commentflow-team.commentflow) · [GitHub Releases](https://github.com/CommentFlow-Team/CommentFlow/releases) · [GitHub Issues](https://github.com/CommentFlow-Team/CommentFlow/issues)

## Install and try it

1. Use VS Code desktop 1.146.0 or later in the 1.x series. Install CommentFlow with `code --install-extension commentflow-team.commentflow` or the **Install** button on the Marketplace.
2. For an offline install, obtain the VSIX from GitHub Releases or a local build. Run **Extensions: Install from VSIX...** from the Command Palette and select the file. The CLI equivalent is `code --install-extension ./commentflow-0.1.1.vsix`.
3. Open a TypeScript file and type `// I am an IT prof`. Pause at the end of the line. The first suggestion completes the word with `essional`. Press **Tab** to accept or **Esc** to dismiss.
4. Type `// This function will ` including the final space. Cycle through `return`, `validate` and `calculate` with VS Code's inline suggestion actions. **CommentFlow: Show Alternative Predictions** displays up to three choices in a searchable picker.
5. For longer suggestions, change **Completion Mode** to **phrase** and type `// Return the `. To uninstall, run `code --uninstall-extension commentflow-team.commentflow` or use the Extensions view.

No account, API key, external executable, model download or backend setup is required.

## Where suggestions appear

| Language IDs | Recognized comments | Examples of excluded text |
|---|---|---|
| python | Full-line and trailing `#` | Ordinary strings, triple-quoted strings and docstrings |
| java | `//`, `/* ... */`, including Javadoc body lines | Strings, character literals and text blocks |
| javascript, typescript | `//` and block comments | Quoted strings, template text and common regex literals |
| c, cpp | `//` and block comments | Quoted text, angle-bracket include paths and C++ raw strings |

Type at the end of comment text or just before a block's closing delimiter. Suggestions preserve the existing text. An empty comment produces no prediction. Declarations such as `const bufferLimit = 8` can help complete `// Use bufferL` with `imit`.

## Settings and commands

Open **CommentFlow: Open Settings**. Each setting below has the prefix `commentflow.`.

| Setting | Default | Effect |
|---|---|---|
| enabled | true | Toggle suggestions |
| languages | All six listed above | Select language IDs, or use an empty array to disable all |
| completionMode | word | Select word or phrase. Phrase can append up to three words after a completed word |
| predictionMode | context | Context uses recent words and frequency. Frequency ignores contextual ranking |
| delayMs | 75 | Wait 0–1000 ms for automatic requests. Explicit requests skip this delay |
| maxLength | 48 | Cap insertion at 1–120 characters, preserving whole candidate words |
| minPrefix | 2 | Require 1–12 typed characters for an unfinished word |
| learnVocabulary | false | User-level opt-in to remember accepted words in a trusted, open workspace |

The Command Palette also provides **Enable CommentFlow**, **Disable CommentFlow**, **Show Help**, and **Clear Locally Learned Vocabulary** under the CommentFlow category. Disabling learning stops using and saving vocabulary. Clearing it removes the workspace's saved entries.

VS Code controls ghost text, Tab, cycling and interactions with other providers. Enable **Editor › Inline Suggest: Enabled**. When a suggestion widget has focus, dismiss it with Esc before retrying. If two extensions compete for the same line, disable one in that workspace to isolate the behavior. CommentFlow contributes no keybindings.

## How it works

```text
VS Code cursor → settings, cancellation and request version
               → language scanner → comment prefix + nearby identifiers
               → prefix index + unigram/bigram/trigram counts
               → up to three ranked suffixes → native inline items or picker
```

The TypeScript implementation uses VS Code's stable inline completion API, a sorted prefix index and JSON counts compiled from 136 original examples. The model contains 366 words and 862 distinct one- or two-word contexts. The full corpus and generator ship in the source repository. User text never enters the build process.

## Privacy and performance

Prediction reads bounded portions of the open document in memory. CommentFlow makes no network requests, collects no telemetry and logs no document contents. Opt-in learning can retain accepted identifiers. Reset it through the command above. VS Code and other extensions have their own data policies. [Privacy policy](https://github.com/CommentFlow-Team/CommentFlow/blob/main/commentflow/PRIVACY.md)

On Windows x64 with Node 24.18.0, mixed engine requests took **0.0362 ms at p95** across 12,000 calls. Scanning and predicting at line 1,001 took **0.0876 ms at p95** with cached lexer state and **0.7566 ms at p95** with a fresh scanner. These measurements exclude the configured delay, editor events and rendering. [Benchmark method and results](https://github.com/CommentFlow-Team/CommentFlow/blob/main/commentflow/PERFORMANCE_REPORT.md)

## Known limits

- The small English corpus favors common engineering prose. A word already present in the vocabulary is treated as complete. Unknown prefixes can yield no match. Suggestions do not establish that a comment accurately describes the code.
- The scanner uses lexical rules. Complex Python formatted strings, ambiguous JavaScript regex or division positions (including a slash starting a continuation line), C line splices and Java Unicode escapes can suppress later suggestions in the same document. JSX/TSX language IDs and embedded languages are outside this release.
- Work per invocation is capped. A distant cursor can need additional requests. When a request exhausts its character budget, the next request can resume at the first unread line. A line longer than 16,384 UTF-16 units can prevent scanning past it.
- The extension package contains the offline engine. Optional local LLM inference, rewriting, grammar and multilingual features are on the roadmap.

## Development

From the Git root, run `cd commentflow`, `npm ci`, `npm run model:check`, `npm run lint` and `npm test`. Run `npm run test:integration` for desktop tests, then `npm run package` and `npm run package:inspect` to build and verify the VSIX. The F5 debug configuration works when the package folder is open in VS Code.

Use a short-lived feature branch and a reviewed pull request. The release checklist covers GitHub uploads, publisher registration, Marketplace releases and future updates. [Contributing](https://github.com/CommentFlow-Team/CommentFlow/blob/main/commentflow/CONTRIBUTING.md) · [Architecture](https://github.com/CommentFlow-Team/CommentFlow/blob/main/commentflow/ARCHITECTURE.md) · [Release checklist](https://github.com/CommentFlow-Team/CommentFlow/blob/main/commentflow/RELEASE_CHECKLIST.md) · [Roadmap](https://github.com/CommentFlow-Team/CommentFlow/blob/main/commentflow/ROADMAP.md)

## Developers

| Developer | GitHub | Role |
|---|---|---|
| Kunal Vijay Varal | [@Kunal-06-V](https://github.com/Kunal-06-V) | Project Creator and Developer |
| Atharv Phadtare | [@Athravp](https://github.com/Athravp) | Project Team Member |

## License

MIT © 2026 CommentFlow-Team. The original corpus, generated counts and icon use the same license. [License](https://github.com/CommentFlow-Team/CommentFlow/blob/main/LICENSE)
