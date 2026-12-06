# Prediction latency

Measured 6 December 2026 on Windows x64, Intel Core i5-11400H (reported base frequency 2.70 GHz), Node.js v24.18.0. Run npm run benchmark from the package folder. The script compiles the extension, then uses Node's high-resolution performance clock around each synchronous invocation. Each scenario has 100 untimed warm-up calls. Reported percentiles use nearest ranks.

| Scenario | Measured calls | p50 ms | p95 ms | p99 ms | Returned candidates |
|---|---:|---:|---:|---:|---:|
| Mixed prediction | 12,000 | 0.0056 | 0.0362 | 0.0835 | 24,000 |
| Warm scan and prediction, line 1,001 | 3,000 | 0.0407 | 0.0876 | 0.1834 | 9,000 |
| Fresh scan and prediction, line 1,001 | 400 | 0.6416 | 0.7566 | 0.8965 | 1,200 |

The mixed inputs rotate through a partial word, next-word and phrase contexts, a nearby identifier, unseen history and an unmatched prefix. The two scanner cases use 1,000 synthetic TypeScript declarations followed by a comment. Both include declaration extraction, classification and ranking. The warm case reuses checkpoints. The fresh case constructs a scanner per call. The JavaScript process and model are already warm in both cases.

The benchmark uses in-memory strings as its document source. File loading, extension activation, IPC, the default 75 ms debounce, visual rendering and user acceptance are outside the measurement. GC and other workloads can shift tail latency. There is no typing-speed, prediction-accuracy or power-consumption study in this release.
