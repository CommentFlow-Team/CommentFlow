# Development plan and status

Status on 6 December 2026. “Tested” identifies executed local checks. Each open item has an explicit next verification step. PRODUCT_REQUIREMENTS.md preserves the original project brief in full.

| Requirement group | Status | Delivered or next evidence |
|---|---|---|
| Project management, workspace structure and collaboration | Implemented | AGENTS, requirements, roadmap, checklist and contributor workflow. Package remains nested and GitHub workflow is at root |
| Native inline provider, supported-language activation, disposal and unobtrusive editing | Tested | Editor integration and installed VSIX activation and commit. No contributed keyboard shortcuts |
| Alternative inline suggestions and three-choice native picker | Tested | Native cycle and Quick Pick insertion in desktop host |
| Comment contexts in six languages, cursor and large-file handling | Tested | Scanner fixtures, editor language checks, invalidation and bounds. Documented conservative cases |
| Prefix completion, unigram/bigram/trigram ranking, backoff and phrases | Tested | Deterministic suffix and next-word tests plus original reproducible JSON model |
| Case, spacing, duplicate filtering and nearby declarations | Tested | Prediction fixtures, bounded nearby names, insertion lengths |
| Enable/disable, language/mode/delay/limits, settings and help | Implemented and tested in part | Settings bounds, toggle and installed Help checked. Settings UI appearance is manual |
| Optional local vocabulary, security and reset | Tested | Unit tests and trusted-workspace integration for accepted identifiers, reset and bounded storage |
| Performance, stale work, cancellation and resource limits | Tested | Timings in PERFORMANCE_REPORT.md plus state and scanner tests |
| Unit and extension integration tests | Tested | TEST_REPORT.md records results and boundaries |
| VSCE package, notices, manifest and clean-profile installation | Tested | 15-file allowlist, clean rebuild comparison and installed production smoke |
| README, architecture, privacy, security, demo, interview prep | Implemented | INTERVIEW_GUIDE.md includes 60 technical questions, 20 advanced follow-ups, 10 teamwork prompts and timed practice |
| Hosted Linux CI and physical Tab/visual checks | Planned | Both editor versions passed on Windows. User confirmed ghost text, next words and three choices. Hosted Linux CI, personal Tab binding and accessibility/coexistence checks remain |
| Optional Python, FastAPI and Ollama service, context consent, timeout and fallback | Deferred | Ollama/model unavailable for an inference check, FastAPI and Uvicorn absent. No backend dependency selected for Python 3.14.5 |
| GitHub Release and Marketplace publication | Planned | Owner approval, publisher ID verification, review and release steps in RELEASE_CHECKLIST.md |

## Milestones

The first milestone produced an installable offline package and automated release evidence. The next milestone is team review, manual verification and publication on the owner's schedule. ROADMAP.md preserves the remaining v1.0.0 product vision. Revisit an optional backend only with a compatible dependency set and a model that can be run during evaluation.
