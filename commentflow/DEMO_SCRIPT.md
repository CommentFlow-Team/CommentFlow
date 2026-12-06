# Live demo (about three minutes)

| Time | Action | What to tell the audience |
|---|---|---|
| 0:00–0:25 | Show the installed version, then open a blank TypeScript file. | “CommentFlow finishes the prose I write inside comments. The model travels with the extension.” |
| 0:25–0:55 | Type `// I am an IT prof`, pause and accept the suffix with Tab. | “The editor already contains prof. CommentFlow inserts only essional.” |
| 0:55–1:25 | Type `// This function will `. Cycle or open Show Alternative Predictions and select validate. | “The final two words match a context learned from the bundled corpus. These three candidates are ranked.” |
| 1:25–1:50 | Type a URL containing // inside a quoted string. Then add a trailing comment outside it. | “The lexical state determines whether slashes introduce a comment. The same characters inside a string mean something else.” |
| 1:50–2:15 | Declare `const bufferLimit = 8;` and complete `// Use bufferL`. | “The nearby declaration contributes a candidate even with persistent learning off.” |
| 2:15–2:40 | Switch to phrase mode in settings and type `// Return the `. | “Phrase mode follows observed transitions and caps the insertion length.” |
| 2:40–3:00 | Show TEST_REPORT.md and PERFORMANCE_REPORT.md. | “Editor tests exercised native acceptance and cycling. Benchmarks separately measure prediction and scanning. No model service runs in v0.1.0.” |

Before presenting, verify that the active editor has the intended language, inline suggestions are enabled, other providers are disabled for the demo, and the physical Tab check passes in that profile. If a ghost suggestion is obscured, use the native alternatives command and explain which interface is being demonstrated.
