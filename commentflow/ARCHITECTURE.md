# Architecture

## Runtime boundary

VS Code owns the text document, rendering, keybindings and edit history. CommentFlow's adapter translates host requests into ordinary TypeScript values. The scanner, settings normalizer, vocabulary and predictor can run under Node's test runner without importing the editor API.

```mermaid
flowchart TD
    A[Cursor request or alternatives command] --> B[Document language and settings]
    B --> C[Debounce automatic requests and check version]
    C --> D[Resume lexical scan from a checkpoint]
    D -->|Inside eligible comment| E[Bounded comment text and nearby declarations]
    E --> F[Rank prefix and n-gram candidates]
    G[Bundled JSON counts] --> F
    H[Opt-in workspace vocabulary] --> F
    F --> I[Inline items or native Quick Pick]
    I -->|Confirmed acceptance with learning enabled| H
```

## Document classification

CommentScanner.context starts at the closest verified line-start state or at the beginning of the document. The state includes the mode, closing delimiter, nested template substitution brace depths and a small previous-token category for JavaScript slash disambiguation. It scans full intervening lines, then only the target line's prefix to the cursor. A line-comment marker in code returns the start of the comment. A block persists across lines until its delimiter. Escapes and known string delimiters are consumed before checking for markers. The remainder of the line must be whitespace or a block closer. Unknown or out-of-budget states produce no item.

A checkpoint records the state *before* a line. An edit starting on line 70 keeps the state entering line 70, but invalidates any checkpoint after that line. Storage is limited to 8 recently used documents, 96 checkpoints per document at 64-line intervals and at character-budget boundaries, and 16 nested template substitutions. One scan reads at most 1,500 lines and admits 131,072 UTF-16 units with a 16,384-unit per-line limit. The line fetched to measure length can itself exceed a budget. Long jumps can make progress over successive requests. A line above the single-line cap cannot be crossed.

## Generating and ranking predictions

scripts/model.cjs treats each original English sentence as an independent sequence of lowercase alphabetic tokens. For each token it increments a unigram count and records it as a follower of the preceding one and two words when available. It uses stable lexical key ordering and writes src/data/model.json. Context windows never span corpus lines.

A binary lower-bound search finds the first dictionary word at or after a partial prefix, then reads its contiguous matching range. For a known word without a trailing space the engine predicts the next word and inserts the missing space. A nonempty unknown final token is a prefix. The prefix must meet the configured minimum length. A complete word already in the dictionary may also be the beginning of a longer word, so this choice can miss completions.

For next words, candidates come from the 32 most frequent unigrams, matching context followers, nearby declarations and accepted vocabulary. The score is log2(1 + frequency), plus 10 times the bigram count and 80 times the trigram count in context mode. Learned words add at most 8. A declaration match adds 12 for a prefix or 1 for a next word. Ties use lexical ordering. Case-insensitive duplicates and immediate repeats are removed. Missing trigram and bigram counts contribute zero, leaving the remaining signals to rank candidates. Phrase mode greedily extends a next-word candidate with observed transitions up to three words within the insertion cap.

Nearby declarations are heuristic matches from the last 12 lines, up to 320 units per line and 24 extracted names. The index does not resolve scopes or types. Identifiers influence prediction in memory whether learning is on or off.

## Concurrency and storage

Automatic requests asynchronously wait for the configured delay. Cancellation clears the timer. Each request captures a generation and document version before waiting and checks both before doing prediction. Explicit requests skip the wait. The editor controls rendering and cancellation after the provider returns. Picker acceptance rechecks the document, cursor, selected item and current candidates.

Up to 32 temporary acceptance tickets associate an inline item with the words it could insert. When learning is enabled, the post-insertion command consumes its ticket once. Recently accepted words occupy a capped 128-entry map. Writes take ordered snapshots, so a late write cannot repopulate a cleared list. Configuration listeners, providers and commands are disposed with the extension context.

## Build and packaging

TypeScript emits CommonJS into out/ and copies the imported model. VS Code supplies the vscode module. The release includes the compiled modules, JSON, icon and user-facing documents. VSCE normalizes README, changelog and license filenames. scripts/inspect.cjs checks exact archive membership and runtime bytes. tests/installed/smoke.cjs verifies the installed extension by location in a separate profile. The GitHub workflow lives in the parent Git root and sets its working directory to commentflow.
