# v0.1.0 verification

Run on Windows x64 on 6 December 2026 with Node 24.18.0, npm 11.16.0 and desktop VS Code 1.149.0 and 1.146.0. The latter is the minimum version declared in the manifest. Python 3.14.5 was present for development and is outside the runtime path.

| Check | Result | Evidence |
|---|---|---|
| Fresh dependency install | Passed | Separate build folder, npm ci installed 347 development packages |
| TypeScript | Passed | npm run compile, including the extension-host tests |
| Lint | Passed | ESLint over src with zero warnings allowed |
| Reproducible model | Passed | npm run model:check matched 136 examples, 366 words and 862 contexts |
| Unit tests | 39 passed, 0 failed or skipped | npm test, repeated in a clean dependency installation |
| Real editor integration | All 10 passed separately on 1.146.0 and 1.149.0 | Two isolated Windows desktop host runs, zero failed tests on each |
| VSCE packaging | Passed | VSCE 4.1.1 produced commentflow-0.1.0.vsix |
| Archive inspection | Passed | 15 entries, exact allowlist, compiled JS, model and icon byte checks |
| Clean installation | Passed | VS Code CLI installed and listed commentflow-team.commentflow@0.1.0 in a new profile |
| Installed-package smoke | Passed | Verified installed location and version, automatic language activation, native commit to “professional”, ordinary-code exclusion after a regex and bundled help |
| Clean rebuild comparison | Passed for payloads | All 15 uncompressed archive entries matched byte for byte. ZIP container hashes differed |
| Registry dependency audit | Production graph 0, full graph 7 moderate entries | Findings involve development-only glob/minimatch and their tool dependants. No high or critical entries reported |
| GitHub Actions | Local configuration checks passed, hosted run pending | Parsed root workflow YAML and verified triggers, read-only permissions, Linux runner, Xvfb command, package working directory, lockfile path, artifact and npm scripts |
| Initial user smoke | Passed as reported by the user | Native ghost text, next-word prediction and three alternatives appeared in desktop VS Code. Physical Tab in the user's keymap, assistive technology and coexistence with their other providers remain manual |
| Optional Python/Ollama backend | Deferred | No Ollama executable found on PATH or at the usual Windows installation path. No model inference was executed |

## Test coverage

Scanner tests exercise all language IDs, comment boundaries, escape sequences, URLs, C++ raw strings, Java text blocks, Python triple strings and formatted fields, template interpolation, regexes, include paths, edits, large jumps, checkpoint eviction and intentionally uncertain syntax. Engine tests cover prefix ordering, casing, insertion spacing, context ranking, unseen history, duplicate filtering, bounded phrases, identifiers and learned terms. State tests cover settings bounds, cancellation, request versions, vocabulary eviction, persistence failure and reset ordering.

The ten editor tests verify command registration, zero-width suffix ranges, language selection and code exclusion, request supersession, cancellation, recomputation after edits, both audit regressions, enable/disable, Quick Pick selection, native suggestion cycling, opt-in acceptance and reset, and native inline commit. The installed smoke test is separate from these ten. It loads the extension from the installed VSIX in its own profile.

**Final local result: PASS.** 50 distinct checks passed and zero failed (39 unit, 10 editor, one installed-package smoke). Running the same tests on a second editor version or artifact does not increase this count.

The offline test loads the compiled provider and bundled JSON in an isolated JavaScript context with a minimal editor API. Network APIs, process execution, external modules and Python/Ollama are unavailable to that provider. The same test passed against the installed files. The desktop smoke used the real editor separately. Network settings on the test machine were unchanged.

## Release artifact

- Package folder contains commentflow-0.1.0.vsix, **30,368 bytes (29.66 KiB)**.
- SHA-256 of the supplied workspace artifact is `4dbbd4ad477eac579cddb27a77ea091139c5e9c03c6cb51502449ee30721d2f4`.
- Archive contains two VSIX metadata files, package.json, readme.md, changelog.md, LICENSE.txt, PRIVACY.md, THIRD_PARTY_NOTICES.md, media/icon.png, five JS modules and out/data/model.json.
- The clean installation used the workspace artifact identified above. The extension has no production npm dependencies. npm reported development dependency deprecations and an unapproved optional signing-tool install script during the clean rebuild. Compilation, testing and unsigned VSIX packaging still succeeded.

## Issues found during verification

The pre-fix scanner treated a regex character class after a semicolonless debugger statement as an open block comment. It now distinguishes jump/statement boundaries and keyword-named members, and declines ambiguous line-leading slashes. Further regressions cover JavaScript hashbangs and legacy HTML comment lines. The dense-document case now saves the verified state at the first unread line when the character budget runs out. Tests retry the request and invalidate that state after an earlier edit. A cursor sweep checks ordinary code and quoted markers across the six supported languages. These are fixture-based checks of a lexical scanner.

The baseline editor run had eight passes and one failure. The stale-edit test assumed an editor edit would complete within the 75 ms debounce. A result that arrived before the edit was valid. The replacement test orders two requests in one turn, checks recomputation after a confirmed edit and separately exercises cancellation. The unit suite checks rejection of a changed document version.

VSCE normalizes the README to lowercase and renames the license in the VSIX. Inspection caught the filename mismatch and the production Help command now selects the packaged name. The first direct installed-host launch inherited ELECTRON_RUN_AS_NODE and exited before starting VS Code. The installed smoke runner clears that variable for its child process. The rerun completed on the same installed artifact.

Coverage percentages, accuracy, installations, physical keyboard behavior and a security audit were not measured. Benchmark samples and timing boundaries are in PERFORMANCE_REPORT.md.
