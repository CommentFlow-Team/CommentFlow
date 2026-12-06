# CommentFlow interview guide

## Start with a comment you can type

A comment is text a developer leaves for a human reader. In TypeScript, the compiler ignores the rest of a line after a real `//` marker. Consider `// I am an IT prof`. The editor contains those characters already. CommentFlow proposes the suffix `essional` in grey. Accepting it inserts the missing letters. Ignoring the offer leaves the document alone.

General coding assistants serve broader goals, including generating executable code and answering questions about a project. A student writing a short comment may only want the next word, may be offline, or may prefer to keep source text on the machine. A specialized extension can use a smaller vocabulary, skip ordinary code and expose the same acceptance gesture throughout the editor. Its trade-off is narrow English coverage and a limited understanding of intent.

Use the delivered artifact and TEST_REPORT.md as your evidence. The implementation was AI-assisted. Say exactly which design decisions you discussed, which code you read, which tests you personally reran and which changes you made. Use first-person claims only after you can demonstrate them. Never assign either teammate work they did not do.

## Follow one request from the keyboard to an edit

```text
1. VS Code opens a supported language → loads out/extension.js → calls activate.
2. User types a comment → VS Code calls the registered inline provider.
3. Provider reads settings, captures version and generation, and waits if automatic.
4. Scanner walks to the cursor from known lexical state → supplies comment text.
5. Predictor splits complete words from a partial prefix → ranks possible insertions.
6. Adapter returns native inline items → VS Code shows one and can cycle through others.
7. User accepts → VS Code inserts a suffix → optional local learning records accepted words.
```

**Worked trace.** In a TypeScript document with `const url = "https://example.invalid"; // I am an IT prof`, the first pair of slashes occurs in string mode. The second pair occurs after the closing quote in code mode. The scanner returns the second comment's text. The lowercase prefix is prof. The sorted vocabulary contains professional and profile. The context “an it” has an observed continuation professional. The first item positions its start and end at the cursor and returns the eight-character suffix `essional`.

**Worked next-word trace.** In `// This function will `, there is no partial prefix. The model has observed each of “function will return,” “function will validate” and “function will calculate.” For each candidate, frequency and the counts for the previous one and two words contribute to its score. Default suggestions are return, validate and calculate. Omitting the final space produces the same words with a leading separator. In phrase mode, the engine may extend an observed continuation. The editor only inserts the item the user accepts.

## Building blocks from first principles

| Building block | How it works here | Reason for the choice |
|---|---|---|
| TypeScript | Types specify Language, Settings, Prediction and the provider contract. Compilation emits JavaScript. | The VS Code API has type declarations, while the runtime host executes JavaScript. |
| VS Code extension API | A manifest declares the entrypoint and contributions. activate registers listeners, commands and a provider. | Native ghost text, cycling, picker and disposal fit the editor's behavior. |
| Lexical state machine | A small record says whether the next character belongs to code, a quote, comment, template or raw literal. | Quotes and block comments can start on earlier lines. One independent regex per line loses that history. |
| NLP model | Tokens are units such as words. Training counts words and their local sequences from original comment examples. | Counts are small, inspectable and work offline. The same input produces the same result. |
| Sorted prefix index | Binary search finds the first word at least as large as the prefix. A forward scan collects matches. | A simple representation suits a vocabulary of 366 words. |
| JSON | The generator serializes unigram and follower counts into a bundled asset. | Plain data can be regenerated, inspected and compared in CI. |
| VS Code workspace state | Optional accepted words and counts are stored through a host API. | The user controls learning and can erase the saved list in each workspace. |
| Developer tools | npm installs the lockfile. TypeScript, ESLint, Node tests, Mocha in VS Code, VSCE and GitHub Actions cover build and release. | Each verifies a different boundary between source, runtime and installed package. |

### Trie and sorted index

Imagine a trie as a tree of characters. Its root has a p child, followed by r, o and f. Descendants on separate branches can spell professional and profile. Looking up a prefix walks one edge per character and then enumerates a subtree. A trie can use many nodes or maps. CommentFlow stores sorted words and compares prefixes in one contiguous range. A drawing of a trie can explain the problem, but the implemented class is PrefixIndex.

```text
Sorted vocabulary fragment     ... | professional | profile | protect | ...
lower_bound("prof")                   ^
collect while startsWith("prof")      [professional, profile]
stop at protect
```

### N-grams, ranking and backoff

A unigram is one token such as return. A bigram is two neighboring tokens such as will return. A trigram is three such as function will return. For a toy corpus containing “we return data” and “we return values,” return occurs twice and the context “we return” has two different followers, each with count one. A conditional probability estimate would divide the follower count by the total observations of that context. CommentFlow uses weighted counts as a ranking score. It does not report calibrated probabilities.

The base score is log2(1 + word frequency). Bigram and trigram counts add 10 and 80 per observation respectively in context mode. Learned entries and nearby declarations contribute bounded bonuses. If the last two words have never appeared together, their contribution is zero and the bigram can still help. If neither context exists, frequent words and local signals remain. A prefix filter restricts eligibility before ranking. Phrase extension chooses observed transitions greedily. A high score says what the model observed, not whether the suggestion describes the program correctly.

### Complexity you can defend

Let V be the number of vocabulary words, P the prefix length, K the number of matching dictionary words, M the pooled candidate count, and S the accepted scan size. Binary search performs O(log V) string comparisons. A prefix scan adds K matches and a terminating check. Comparisons can examine multiple characters, so a more precise prefix bound is O(P(log V + K)) for bounded word lengths. Ranking sorts M candidates in O(M log M) comparisons. A three-word phrase can additionally sort up to two follower lists per candidate it extends. If a follower list has F entries, one such sort costs O(F log F). At most three resulting predictions leave the engine.

Common lexical paths traverse S code units. Some conservative syntax checks inspect substrings, so avoid promising a strict linear worst case for every grammar construct. A checkpoint lets a warm request start close to the cursor. Checkpoint lookup examines at most 96 keys in the current document. Storage for the model scales with distinct words and distinct observed context/follower pairs. Working state also includes bounded document checkpoints, up to 128 learned words and up to 32 acceptance tickets.

### Asynchrony, cancellation and races

A Promise stands for a result that will be available later. Awaiting the debounce timer yields control to the extension host. Suppose request A captures document version 4. The user types, request B starts for version 5, then A's timer expires. A check of its generation or document version rejects A's stale result. Cancellation can also resolve the delay early and dispose the timer listener. Once synchronous ranking starts, there is no preemptive interruption inside its small bounded loop.

The native picker creates another time gap. While it is open, the user might edit the document, move the cursor or disable CommentFlow. The command rechecks the active editor, cursor, document version and current candidates before applying its edit. Similarly, learning writes are serialized so an earlier accept cannot finish after a later reset and restore erased data.

## File-by-file map

Paths below are relative to the package unless marked “Git root.”

| File | What to explain |
|---|---|
| package.json | Identity, engine compatibility, entrypoint, activation, commands, settings, scripts and development tools. |
| package-lock.json | Exact dependency graph consumed by npm ci. |
| tsconfig.json | Strict TypeScript, Node module resolution, ES2022 output and imported JSON. |
| eslint.config.mjs | Lint rules for TypeScript and the release's zero-warning command. |
| src/extension.ts | activate owns host integration. candidates combines scanner, nearby declarations and ranking. alternatives performs a checked picker insertion. |
| src/scanner.ts | scan walks lexical states. formattedEnd and regexEnd handle supported literal subsets. CommentScanner.context manages checkpoints and cursor eligibility. |
| src/prediction.ts | PrefixIndex.matches finds prefix candidates. nearbyIdentifiers finds declaration-shaped names. predict scores, filters and constructs insertion strings. |
| src/config.ts | isLanguage narrows inputs to the six supported IDs. settings normalizes defaults and bounds. |
| src/state.ts | waitForTurn handles the cancellable timer. RequestGate rejects stale work. Vocabulary validates, limits and serializes workspace data. |
| data/comments.txt | Original one-sentence-per-line English training material. |
| scripts/model.cjs | Derives deterministic counts and checks a stored model for drift. |
| src/data/model.json | Generated vocabulary and contextual follower counts. Imported into the runtime build. |
| tests/scanner.test.cjs | Exercises code/comment classification, uncertain syntax and checkpoint behavior. |
| tests/prediction.test.cjs | Exercises prefix lookup, fallback, ranking, casing, spacing, identifiers and settings. |
| tests/state.test.cjs | Exercises cancellation, stale generations, bounded learning and reset ordering. |
| src/test/extension.test.ts | Mocha integration tests using real VS Code documents, commands, inline commit and cycling. |
| .vscode-test.mjs | Selects test files, host, isolated workspace and editor launch options. |
| tests/installed/package.json | Declares a distinct local test harness so the packaged extension loads from the installation directory. |
| tests/installed/smoke.cjs | Verifies package identity, path, activation, insertion and bundled help in an installed profile. |
| scripts/benchmark.cjs | Times mixed word/phrase requests and cold-checkpoint versus warm-checkpoint scanning. |
| scripts/inspect.cjs | Reads the VSIX, checks every allowed name and compares runtime asset bytes. |
| scripts/icon.ps1 and media/icon.png | Original reproducible geometric speech-bubble icon and distributed bitmap. |
| .vscodeignore and .gitignore | Separate the user package, generated outputs, test profiles and source history. |
| .vscode/launch.json and tasks.json | Launch F5 development host and run the TypeScript watch task. |
| .vscode/settings.json and extensions.json | Editor defaults and suggested developer tooling. |
| vsc-extension-quickstart.md | Short path from opening the development folder to the manual checks. |
| Git root .github/workflows/commentflow.yml | Installs dependencies, checks the model, lints, tests under Xvfb, packages, inspects and stores a CI artifact. |
| Git root README.md and package README.md | Repository entry for collaborators and the extension overview presented to users. |
| AGENTS.md, PRODUCT_REQUIREMENTS.md, DEVELOPMENT_PLAN.md, ROADMAP.md | Contributor constraints, original specification, status evidence and future features. |
| RELEASE_CHECKLIST.md, CHANGELOG.md | Maintainer actions and the user-visible version history. |
| LICENSE, THIRD_PARTY_NOTICES.md, PRIVACY.md, SECURITY.md | Redistribution rights, data provenance, storage behavior and reporting. |
| ARCHITECTURE.md, CONTRIBUTING.md | Runtime design and a two-person branch/review workflow. |
| MANUAL_TESTING.md, TEST_REPORT.md, PERFORMANCE_REPORT.md | Reproduction instructions, verified results and timing method. |
| DEMO_SCRIPT.md and this guide | Timed demonstration and interview practice. |

## What the release taught us

The scaffold lived one directory below the Git root. A workflow under the nested extension directory would be invisible to GitHub's workflow discovery, so the root workflow explicitly changes its run directory. VSCE also changes the casing of packaged document names. Looking at the actual archive exposed the production Help-path issue. The direct smoke launcher initially inherited a Node-only Electron environment; clearing that variable allowed the installed editor host to run. These are examples of real build and integration findings you can explain from the repository.

The current package uses deterministic NLP. It ships no REST server, FastAPI dependency, Ollama client or LLM. A future local service would expose a health endpoint and a validated predict request returning bounded text. A rewrite endpoint is a possible addition. The design requires explicit opt-in, timeouts, localhost defaults, fallback, compatible Python packages and evidence from an actual model. Grammar, Hinglish conversion, shared vocabulary, richer parsing and other future work are tracked in ROADMAP.md.

## 60 technical questions with answers

### Product and editor

1. **What problem does CommentFlow solve?** It reduces repeated typing of English prose in programming comments. Show a partial word, then a next-word suggestion in a trailing comment.

2. **Who can use v0.1.0 immediately?** A user with a compatible desktop VS Code installation can install the VSIX and open one of six supported language modes. All prediction code and counts are bundled.

3. **Which languages does the provider support?** Python, Java, JavaScript, TypeScript, C and C++. VS Code supplies the active language ID, so changing a file’s language mode can change eligibility.

4. **What is an extension manifest?** package.json tells VS Code the publisher, name, version, engine range, entrypoint and contributions. An installed package is identified by publisher plus name.

5. **When is the extension activated?** The manifest declares onLanguage events. Contributed commands can also activate it on supported VS Code versions. The installed smoke test opens TypeScript and waits for activation without manually calling activate.

6. **What happens in activate?** It creates local state, registers the inline provider and commands, then puts listeners and disposable resources into the extension context.

7. **Which API renders the suggestion?** The provider returns InlineCompletionItem objects through languages.registerInlineCompletionItemProvider. VS Code decides how to render and accept them.

8. **Why is an item's range empty?** The user has already typed the prefix. A zero-width range at the cursor inserts only the missing suffix and preserves every existing character.

9. **How does cycling differ from the picker?** Cycling switches the native inline item at the cursor. The alternatives command displays labeled candidates in a Quick Pick and inserts the selected candidate after validating the editor state.

10. **How does the extension avoid disrupting editing?** It filters languages and comment contexts, declines active completion-widget requests, registers no global keybindings and only changes text on acceptance.

### Language detection

11. **Why can a search for two slashes give a wrong answer?** The same characters occur in quoted URLs and regex classes. A lexical state machine tracks whether a slash is currently code, string content or part of a delimiter.

12. **How do trailing comments work?** The scanner walks past ordinary tokens and closed strings on the line. A valid marker encountered in code mode starts the comment, regardless of preceding code.

13. **How does a block continue across lines?** The opening delimiter switches the mode to block and records the closing delimiter. Subsequent lines remain in that mode until it sees the closer.

14. **What distinguishes a Python docstring from a comment?** A triple-quoted string is a Python string literal, even when it documents a function. CommentFlow offers predictions after a real hash marker outside string state.

15. **How are escaped quotes handled?** In ordinary string mode a backslash and its next character are consumed together. An escaped quote therefore does not return the scanner to code mode.

16. **Which Python formatted strings work?** Common single-line replacements such as a simple name or dotted name are supported. More complex replacement expressions can contain reused quotes and cause conservative suppression.

17. **How are JavaScript templates handled?** Template text is opaque. The scanner tracks brace depths when it enters substitutions and resumes template text at the matching brace. Excess nesting suppresses predictions.

18. **Why is a JavaScript slash ambiguous?** It can start a comment, begin a regex or express division. Previous token categories help distinguish common cases. The scanner declines positions where that evidence is insufficient.

19. **What is special about C++ raw strings?** Their closing sequence includes the user-selected delimiter. A pair of slashes or an ordinary quote inside the body has no effect until that complete closer is reached.

20. **How does cursor position affect eligibility?** The scanner classifies text up to the cursor and checks the remainder. Visible text to the right generally suppresses suggestions, with a limited allowance for whitespace and the block closer.

### Model and ranking

21. **How was the model trained?** A build-time script tokenizes each of 136 original sentences, then counts words and observed one- and two-word contexts. Normal extension activation loads only the generated JSON.

22. **What is a unigram in this project?** It is a single word with a frequency count across the corpus. Its log frequency supplies a baseline when stronger evidence is absent.

23. **Give a bigram example.** In “will return,” return is a follower of will. The model can retrieve that count directly from the one-word context map.

24. **Give a trigram example.** In “function will validate,” validate is a follower of “function will.” A two-word context usually narrows the likely next word.

25. **How is prefix matching implemented?** PrefixIndex binary-searches a sorted word array for its lower bound, then collects adjacent words while startsWith remains true.

26. **How would a trie solve the same lookup?** Follow one child per prefix character and enumerate terminal words below the matching node. Its node and edge storage has a different memory cost from a sorted array.

27. **Why combine multiple ranking signals?** Common words are generally plausible, recent context narrows the meaning and local identifiers contribute project vocabulary. Each has evidence the others can miss.

28. **What is backoff here?** If a trigram has no observation, its score contribution is zero. A matching bigram still contributes. With no context match, frequency and available local signals determine the ranking.

29. **How does phrase mode construct a result?** It starts from a next-word candidate and greedily follows observed continuations, within three words and the character limit. Partial-word completion continues to insert only the suffix.

30. **How do you avoid adjacent duplicates and extra spaces?** Ranking excludes the immediately preceding word and deduplicates spellings case-insensitively. Insertion adds a space only when the cursor follows a completed token without whitespace.

### State, speed and correctness

31. **How does an identifier enter the candidate pool?** A bounded scan matches declaration-shaped names in nearby lines. For example bufferLimit can complete bufferL even when that identifier never appeared in the corpus.

32. **What is cached?** The scanner caches lexical state entering selected lines. The model's read-only indices also live in memory after activation. Predictions themselves are recomputed.

33. **When is a checkpoint invalid?** An edit can change the end state of its first affected line and every later line. Checkpoints after that line must be discarded.

34. **How much scanner state is retained?** At most eight recently used documents, each with 96 checkpoints at 64-line intervals and when a request exhausts its character budget. A single request also has line and character limits.

35. **What is debouncing?** Automatic requests wait briefly to let rapid typing settle. Only a still-current invocation does prediction after its delay. Explicit requests use zero delay.

36. **What does CancellationToken do?** It signals that the caller no longer needs a result. The pending delay disposes its timer and listener, and the provider checks the token before ranking.

37. **Why check a document version as well?** After an edit, an old result can refer to different text even when its position still exists. Checking the captured version prevents that result from being returned.

38. **What race can occur in a picker?** The user can move to another document while deciding. Inserting into the original location would be surprising, so the command revalidates the editor, cursor, version and candidate.

39. **What did the benchmark time?** It timed synchronous prediction and two scanner-plus-prediction paths over in-memory input, after warm-up. It excluded the editor, timer, startup and rendering.

40. **What does a p95 of 0.0362 ms mean?** At least 95 percent of the measured mixed engine calls completed at or below that sample latency. It describes one run and does not predict every user's typing delay.

### Types, privacy and testing

41. **How is TypeScript used beyond annotations?** A type guard narrows language IDs and string literal unions constrain modes. Interfaces define what a prediction, settings object or cancellation source must provide.

42. **Where is object-oriented design visible?** CommentScanner owns checkpoint state, PrefixIndex owns its vocabulary, and Vocabulary owns bounded counts and queued writes. Their methods keep related state changes together.

43. **Why keep the predictor independent from VS Code?** Unit tests can feed ordinary strings and inspect deterministic results. The adapter alone translates editor documents and positions into those inputs.

44. **What data persists with default settings?** The extension does not persist user vocabulary by default. The packaged model is static and lexical checkpoints are transient.

45. **How does optional learning preserve user control?** It needs an application-level opt-in and a trusted open workspace. It stores bounded accepted words locally and provides a command to clear the current workspace's data.

46. **What happens if a persistence write fails?** The caller sees an error or warning, depending on the command. The internal promise chain recovers so a subsequent clear or update can still be saved.

47. **What is a unit test for this scanner?** Feed synthetic lines to CommentScanner.context and assert the exact visible comment fragment or undefined. No VS Code process is necessary.

48. **What does the integration suite add?** It exercises the real extension host, native suggestions and picker, actual document changes, command registration and configuration. Those boundaries cannot be proven by pure logic tests.

49. **What does the installed-package test catch?** It detects missing data, wrong entrypoints or an incorrect asset path. It verifies that activation and completion come from the installed directory.

50. **Which checks remain manual?** The user confirmed visible ghost text and three choices. Check contrast and assistive technology in the intended profile, the physical Tab key in a given keymap and coexistence with the user's other providers. The native commit command was exercised automatically.

### Delivery and engineering judgment

51. **What is a VSIX?** It is the installable extension archive. VSCE builds it from the manifest and allowed source outputs. Users install the artifact through VS Code.

52. **Why is node_modules absent from the artifact?** The runtime is compiled project JavaScript, JSON and the VS Code-provided module. Compiler, test and packaging libraries are build-time tools.

53. **How is reproducibility checked?** The generator compares fresh deterministic JSON with the stored model. A clean npm ci build also produced 15 archive payloads identical to the release payloads.

54. **What is continuous integration here?** A workflow checks out the repository, restores locked packages, checks model drift, runs lint and tests, creates the VSIX and inspects it. Hosted execution awaits an approved push.

55. **Why does the workflow live above package.json?** GitHub discovers workflows in .github/workflows at the Git root. Its command working directory points to the nested extension package.

56. **How should two contributors share a change?** Work on feature branches, agree on a reproducible example, review diffs and check results in a pull request. Describe only contributions the author actually made.

57. **How would a maintainer release an update?** Increment package and lockfile versions, update the changelog, rerun release checks, verify an upgrade, then tag the reviewed commit and upload the verified artifact under the existing identity.

58. **Why defer the Python backend?** The initial release must work offline immediately. Local model inference could not be verified in this environment, so the Python service and optional model features remain on the roadmap.

59. **What is a concrete limitation of the model?** A 366-word vocabulary and short contexts cannot fully capture domain meaning. The engine can suggest fluent text that inaccurately describes a function.

60. **How would you describe AI involvement?** Explain that AI-assisted development produced implementation and documentation. Name the parts you personally reviewed or tested and be ready to reproduce the evidence for each claim.

## 20 difficult follow-up questions

1. **Could a common bigram outrank a rare trigram?** Yes. The score adds weighted counts. A sufficiently frequent bigram can outweigh one trigram observation. For a larger corpus I would compare interpolation or normalized probabilities on a held-out set.

2. **Why can frequency mode still give a local identifier a boost?** The switch removes the contextual n-gram term. Prefix eligibility, local declaration bonuses and opted-in learning are independent signals. A test comparing modes should control those inputs.

3. **Can a prefix index return a huge result even with logarithmic search?** Yes. Locating the range is logarithmic, but enumerating and scoring K matches still costs work. The shipped vocabulary and local candidate pools bound K here. A larger model might precompute ranked prefix lists.

4. **How would you evaluate usefulness without telemetry?** Create a held-out set of licensed comments. Hide suffixes or next words, then measure top-three hit rate, reciprocal rank and keystrokes saved. Separate prefix and phrase cases and keep training documents out of evaluation.

5. **What is an example of a false negative the scanner deliberately accepts?** A Java Unicode escape can change lexical structure before normal tokenization. The scanner stops trusting subsequent state and suppresses predictions. A full Java translation and parsing stage would recover more contexts.

6. **How could scanning only the last hundred lines give a false positive?** The slice might start inside a C++ raw string opened much earlier. A slash pair in that string would resemble a comment from a fresh code state. Verified checkpoints preserve the earlier context.

7. **What if an edit starts exactly on a checkpoint line?** The checkpoint describes the state entering that line, so it remains valid. Any checkpoint later than the earliest edited line is discarded, even if a particular edit ultimately leaves state unchanged.

8. **Why can jumping down a large document initially give no result?** A single request cannot spend an unlimited amount of time rebuilding history. It advances from known state until a budget is reached. An audit found that long declarations exhausted the character budget before the first checkpoint. Saving the state entering the first unread line lets the next request progress.

9. **Is a greedy phrase the most likely full sequence?** No global comparison is performed. A locally frequent follower can lead to a weaker second transition. Beam search would explore alternatives, at the cost of more computation and another tuning parameter.

10. **What would go wrong if the provider returned the full word at an empty range?** Typing prof and inserting professional would create profprofessional. An alternative design could replace a word range, but that requires stronger checks about existing text and undo behavior.

11. **Can cancellation interrupt synchronous lexical scanning?** JavaScript callbacks execute on the extension host event loop. Cancellation is observed at asynchronous boundaries. Work limits protect responsiveness while a single synchronous pass runs.

12. **Can a user's typing race with storage?** The in-memory map changes immediately. Writes persist snapshots in request order. If one write fails, a later queued reset still gets a chance to remove persisted data.

13. **Is learning risk-free because it is local?** An accepted identifier can reveal a private project term to someone with access to the same workspace storage. Opt-in, a small limit and reset reduce exposure. They do not replace host or disk protections.

14. **Could a project silently enable persistent learning through a settings file?** The learning gate inspects the user-level global value and checks workspace trust. A normal project resource setting alone does not satisfy that gate.

15. **How would you test an interaction with another inline provider?** Use an isolated editor profile. Run each provider alone and then together on the same language, file and cursor. Record the selected suggestion, keybinding resolution and behavior with the completion widget open.

16. **Why can two clean builds have different SHA-256 digests?** The hash covers the complete ZIP container, including metadata and ordering. In this release the container digests differed while all 15 entry names and uncompressed payloads matched. Verify the exact distributed file's digest.

17. **Why could development tests pass with a broken Help command on Linux?** The source README has uppercase letters and VSCE packages it as readme.md. A case-insensitive filesystem can hide the difference. Release inspection and separate development/production paths address this error.

18. **How would you roll out a larger model safely?** Version the model schema, check archive size and load latency, add holdout quality measurements and compare low-end hardware. Retain deterministic regression examples and exercise an upgrade from the previous package.

19. **What boundaries would an optional Ollama service introduce?** Sending text crosses the extension process boundary. Bound and validate the requested context, require opt-in, constrain the endpoint and timeout, and fall back offline. Test both unavailable service behavior and actual model output.

20. **Can the p95 benchmark support a claim of increased developer productivity?** It measures execution time under specified workloads. Productivity needs a user study or controlled typing experiment measuring saved work and distraction. No such evaluation was performed for v0.1.0.

## 10 HR and teamwork questions

1. **Introduce yourself using this project.** Use your true degree and interests. Explain that CommentFlow is a shared, AI-assisted student project, then demonstrate one feature and one engineering decision you understand.

2. **Which part did you personally build?** Name only your actual work. A suitable answer after hands-on review is “I traced the scanner from a quoted URL to a trailing comment and reran its fixtures.” Substitute an example you genuinely completed.

3. **How did you divide the work with your friend?** Describe your real arrangement. If the division is still planned, present a proposal: one person owns scanner fixtures, the other reviews packaging, and both review user-visible behavior before merging.

4. **Tell me about a disagreement.** Use an actual example if you have one. Otherwise label the response hypothetical: compare parser accuracy and implementation cost using representative snippets, document the decision, and revisit it when evidence changes.

5. **How do you handle a deadline?** Point to the release scope. Prioritize installable offline behavior, require evidence for the optional backend, and keep advanced features visible in the roadmap. Explain your own priorities separately.

6. **Describe a mistake and how the team could learn from it.** Discuss the package Help-path mismatch as a project finding. Explain the archive check and production smoke test. Attribute discovery to the verified release process unless you personally found it.

7. **How would you onboard a new teammate?** Start with the two-line typing demo, trace one test case to predict and then to the provider, and ask the teammate to make one small fixture-driven change on a branch.

8. **What do you do when AI suggests a change you cannot explain?** Identify the input, output and invariant, inspect a small counterexample, run a targeted test, and seek review. Be clear about any remaining uncertainty before accepting the change.

9. **How would you respond to negative feedback about irrelevant phrases?** Ask for a minimal synthetic comment and language, reproduce the candidate list, and classify detection versus ranking errors. Evaluate changes against other held-out examples before shipping.

10. **What would you improve with another month?** Choose one measurable goal, such as better coverage of Python formatted strings or a held-out ranking benchmark. Explain its acceptance criterion, cost and why it matters to the intended user.

## Timed explanations

Use these as rehearsal prompts. Replace any personal introduction with your own background and time yourself aloud. The five-minute version includes live actions.

### 30-second introduction

“CommentFlow is a privacy-first VS Code extension for writing programming comments. If I type prof inside a comment, it can offer the missing letters. It can also predict the next few words using a small model packaged with the extension. It supports six languages and works offline. We can demonstrate the installed package, its native editor integration and the tests behind those claims. The project used AI-assisted development.”

### One-minute explanation

“Consider writing a comment about input validation. The words are familiar, but typing the same explanations repeatedly interrupts the work. CommentFlow offers a short continuation right at the cursor, and VS Code lets the user accept or ignore it. The extension first checks whether the cursor is genuinely inside a supported comment. A pair of slashes in a URL must have a different result from slashes after a statement.

“Once it has comment text, a sorted dictionary finds candidate word endings. Counts of the previous one or two words improve the ranking. Nearby identifiers can supply a project-specific term. The model travels inside a small VSIX, so using it requires no account or backend. Unit tests exercise the algorithms, and a separate editor test accepts a prediction from an installed copy.”

### Three-minute explanation

**0:00–0:45, show the problem.** Type the partial-word example in a TypeScript file. “The faded letters are a suggestion. The document still contains my original text until I accept. A dedicated comment assistant can concentrate on prose and stay silent in ordinary code. The initial release is intentionally small enough to work offline immediately.”

**0:45–1:25, explain recognition.** Show a string with a quoted URL followed by a trailing comment. “The extension starts from known lexical state. Opening a quoted string changes how it interprets the next characters. After the quote closes, a slash pair can introduce a comment. For multiline blocks the state survives a newline. The scanner saves checkpoints so the extension can avoid rereading a whole file while someone is typing. It gives up when a construct or a work limit prevents a trustworthy answer.”

**1:25–2:10, explain prediction.** Type the next-word example and cycle through three candidates. “A word prefix restricts which words can fit. For a next-word request the engine considers common vocabulary and observations following the previous one and two words. The words function and will provide a stronger clue together than will alone. The output contains only the insertion, including a space when needed. Optional phrase mode follows the next observed transition. This is a statistical text model with a limited vocabulary.”

**2:10–3:00, explain evidence and ownership.** Open the test report. “There are tests for six language IDs, examples that should stay silent, cancellation and stale responses. The editor suite checks the native picker, cycling and acceptance. The supplied VSIX also ran in a clean profile. A benchmark measured the engine separately from the editor’s visible delay. The code was produced with AI assistance. In a personal interview I would show the code paths I reviewed, reproduce a test, and distinguish those contributions from work generated by tools. Local LLM integration remains a future feature.”

### Five-minute technical walkthrough

| Time | Screen and action | Explanation |
|---|---|---|
| 0:00–0:45 | Open package.json, point to publisher/name, main, engine range and one activation event. Open a TypeScript document. | Explain the difference between installing an extension and activating its JavaScript. Show how language activation and explicit commands start the same adapter. |
| 0:45–1:30 | In src/extension.ts follow provideInlineCompletionItems from its generation number to the return value. Type the partial-word example, then accept. | The provider captures document version and settings. Typing may invalidate a waiting request. An accepted item's empty range preserves the text before the cursor. Pause to show the native edit and undo it. |
| 1:30–2:20 | Draw code → string → code → line comment beside a quoted URL and a trailing comment. Show CommentScanner.context. | Walk through delimiters in order. Explain what the checkpoint entering line 64 stores. Edit an opening block delimiter and ask which checkpoints still describe real lexical state. |
| 2:20–3:15 | Open data/comments.txt, locate “This function will,” then show PrefixIndex.matches and the context score in predict. Cycle three next-word suggestions. | Describe how the generator obtained counts, what a missing trigram contributes and where stable ordering comes from. Compare a known word without a final space with the same word followed by a space. |
| 3:15–4:00 | Show Vocabulary and the learning setting. Demonstrate a nearby declaration with learning off. | Distinguish transient names from persisted accepted words. Explain why writes need ordering and how reset behaves even if an earlier save failed. Show the setting that the workspace cannot opt into on the user's behalf. |
| 4:00–4:40 | Open TEST_REPORT.md and PERFORMANCE_REPORT.md. Point to a scanner negative case, an actual native acceptance test and the fresh/warm benchmark rows. | Say what each test exercises and what it leaves open. Give the unit (milliseconds), percentile, workload and excluded editor delay before quoting a number. |
| 4:40–5:00 | Show the installed artifact and ROADMAP.md. | Describe the 15-file package and the clean-profile smoke test. Name a concrete limitation, such as complex formatted strings, and give the verification you would require before adding a local backend. |

## Live demonstration

Use DEMO_SCRIPT.md for the full three-minute run. At minimum show (1) the suffix in a comment, (2) the same marker in a string giving silence, (3) three next-word choices, and (4) a project identifier suggested from a nearby declaration. Restore any demo settings afterward.

## Résumé bullets grounded in the implementation

Use only bullets you can explain and qualify your own role accurately.

- CommentFlow — AI-assisted TypeScript project delivering offline word and phrase completion for comments in six VS Code language modes, packaged as a 29.66 KiB VSIX.
- Project implementation combines a sorted prefix index, unigram/bigram/trigram counts and bounded lexical checkpoints, with opt-in workspace vocabulary.
- Release validation includes 39 passing unit tests, ten passing VS Code editor integration tests, and a separate installed-package smoke test. Mixed prediction p95 measured 0.0362 ms over 12,000 in-memory calls on the documented Windows machine.

## A focused 150-minute study plan

| Minutes | Exercise | Evidence you should be able to produce |
|---|---|---|
| 0–15 | Install the VSIX and perform the physical Tab and cycling checks. | A live example and a clear explanation of what changes in the document. |
| 15–40 | Trace a quoted URL, a trailing comment and a multiline block by hand. | A labeled mode diagram and an explanation of checkpoint invalidation. |
| 40–65 | Count n-grams in two toy sentences. Trace one prefix lookup and one unknown context. | An explanation of all three model orders, the score and backoff. |
| 65–85 | Trace request A and B with a changed version. Read the reset-order test. | A race-condition explanation with the actual safeguard. |
| 85–105 | Run npm test and inspect the VSIX with npm run package:inspect. | One unit test, one integration test and one installation failure each could detect. |
| 105–125 | Rehearse the 30-second, one-minute and three-minute versions aloud. | A timed explanation without relying on the document. |
| 125–140 | Practice five advanced questions, especially complexity, privacy and evaluation. | Answers that distinguish measurement from an inference. |
| 140–150 | Rehearse your contribution statement and five-minute walkthrough. | A truthful account of the AI-assisted workflow, a limitation and one next improvement. |
