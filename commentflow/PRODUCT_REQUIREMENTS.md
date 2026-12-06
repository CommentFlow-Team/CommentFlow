# MASTER PROJECT SPECIFICATION: COMMENTFLOW

## ROLE

Act as an autonomous senior software engineer, VS Code extension developer, NLP engineer, Python backend engineer, security reviewer, QA engineer, release engineer and technical interview mentor.

I am a computer engineering student preparing for campus placements. I have limited time to write code manually. You must implement the project directly inside my existing workspace through AI-assisted development.

Do not merely provide code snippets or tutorials.

## PROJECT INFORMATION

Project: CommentFlow

Tagline: Write better comments, faster.

Description: A privacy-first predictive writing assistant for developers that provides smartphone-style word and sentence completion inside programming comments.

GitHub organization: CommentFlow-Team

Repository: CommentFlow

Target release: v0.1.0

Future major release: v1.0.0

Development environment:
- Windows
- VS Code
- Node.js v24.18.0
- npm 11.16.0
- Python 3.14.5
- Git
- Existing TypeScript extension scaffold
- Existing node_modules

Inspect the environment and repository before making changes.

## PRIMARY OBJECTIVE

Build a complete, professional, installable, publicly distributable VS Code extension suitable for real users and technical placement interviews.

The default extension must work immediately after installation without requiring Python, Ollama, Node.js installation by the end user, Codex, external servers, paid APIs or API keys.

Prioritize a stable and tested release over excessive complexity.

## PROJECT MANAGEMENT

Create and maintain:

- AGENTS.md
- PRODUCT_REQUIREMENTS.md
- DEVELOPMENT_PLAN.md
- ROADMAP.md
- RELEASE_CHECKLIST.md

Record all requirements in these files so future AI agents and collaborators retain the complete product vision.

Track each feature as planned, implemented, tested, blocked or deferred.

Do not silently remove planned features.

## TECHNOLOGY STACK

Core:
- TypeScript
- VS Code Extension API
- Node.js development tooling
- Trie or efficient prefix index
- N-gram NLP prediction
- JSON-based prediction data
- VS Code configuration and storage
- Automated unit and extension integration testing
- GitHub Actions
- VSCE packaging

Optional advanced backend:
- Python
- FastAPI
- Ollama local LLM

Do not introduce unnecessary databases, web frameworks or external infrastructure.

## PHASE 1: CORE EXTENSION

Implement native VS Code inline completion using stable, officially supported APIs.

Requirements:

1. Register an inline completion provider.
2. Activate only for supported languages where practical.
3. Produce grey ghost-text suggestions.
4. Support native Tab acceptance.
5. Support alternative suggestions and native suggestion cycling.
6. Provide an optional command to display the top three ranked predictions through a native VS Code interface.
7. Do not implement intrusive overlays or globally override keyboard shortcuts.
8. Provide clean activation and disposal.
9. Remove unnecessary Hello World scaffold functionality.
10. Avoid unnecessary editor interference.

## PHASE 2: COMMENT DETECTION

Support at minimum:
- Python
- Java
- JavaScript
- TypeScript
- C
- C++

Support single-line comments, trailing comments and multiline comments where appropriate.

Implement language-aware lexical detection rather than relying solely on a naive regular expression.

Correctly handle:
- Comment markers inside strings
- Escaped characters
- URLs
- Multiline comment boundaries
- Cursor position
- Trailing code comments
- Python strings and triple-quoted strings
- JavaScript template literals and regular expressions where supported
- Large files
- Empty documents

Fail safely by returning no suggestion if the context cannot be confidently identified.

Document unsupported language constructs honestly.

## PHASE 3: OFFLINE NLP PREDICTION ENGINE

Implement a real deterministic prediction engine.

Features:

1. Complete partially typed words.

Example:
Input: // I am an IT prof
Completion: essional

2. Predict the next word.

Example:
Input: // This function will
Candidates: calculate, return, validate

3. Predict short phrases using N-gram context.

4. Use an efficient Trie or prefix index for dictionary lookups.

5. Implement unigram, bigram and trigram prediction or a justified efficient alternative.

6. Rank candidates using frequency, context and prefix matching.

7. Apply sensible backoff when an exact N-gram is unavailable.

8. Support a developer-oriented vocabulary.

9. Handle capitalization, punctuation, spacing and duplicate words.

10. Extract nearby code identifiers to improve basic code-aware predictions.

11. Return multiple relevant candidates.

12. Use bounded memory and efficient lookups.

Use an appropriately licensed dictionary or corpus, or create original training examples.

Include corpus provenance, licensing information and a reproducible model generation script if applicable.

Do not depend solely on hardcoded demonstration phrases.

## PHASE 4: USER EXPERIENCE

Provide configuration for:

- Enable or disable CommentFlow
- Supported language selection
- Word or phrase prediction mode
- Suggestion delay
- Maximum suggestion length
- Minimum word-prefix length
- Prediction mode
- Optional local vocabulary learning
- Optional backend URL and model selection if backend is implemented

Provide commands:

- Enable CommentFlow
- Disable CommentFlow
- Show alternative predictions
- Open settings
- Show help
- Clear locally learned vocabulary if learning is implemented

Create professional extension metadata, display name, description, keywords, categories and a valid PNG icon.

Use native VS Code interfaces where possible.

Document how to use CommentFlow alongside other autocomplete extensions and potential conflicts.

## PHASE 5: PERFORMANCE, SECURITY AND PRIVACY

Implement:

- Debouncing when appropriate
- CancellationToken support
- Stale-response protection
- Bounded caching
- Input length limits
- Efficient document scanning
- Graceful error handling
- Proper resource cleanup
- Sensible activation events
- No unnecessary network requests

By default:
- All predictions run locally.
- No source code is uploaded.
- No telemetry or analytics are collected.
- No secret tokens are required.
- No personal information is collected.
- No model or external software is downloaded automatically.

Avoid logging sensitive source code.

If optional learning is implemented, keep it local and provide a clear reset mechanism.

Measure actual prediction latency using representative inputs.

Do not invent benchmarks, test results, installation counts or claims of security.

## PHASE 6: OPTIONAL PYTHON AND AI BACKEND

Implement this phase only after the standalone offline extension is functioning and tested.

Use Python and FastAPI for an optional context-aware prediction backend.

Check Python 3.14 compatibility before selecting dependencies.

API endpoints:
- GET /health
- POST /predict
- POST /rewrite, if supported

Use validated request and response schemas, configurable timeouts, bounded context and error handling.

Integrate Ollama through its local API.

Support short context-aware sentence completions.

Bind to localhost by default.

Require explicit user opt-in before sending code context to a backend.

The default extension must not require this backend.

Implement automatic offline fallback when the backend or model is unavailable.

If Python dependencies, Ollama or actual model inference cannot be verified, document the blocker and keep the unverified functionality disabled or out of the initial release.

Never claim AI inference was tested if no model was actually executed.

## PHASE 7: TESTING

Add comprehensive unit tests covering:

- Comment detection
- Strings containing comment markers
- Multiline comments
- Supported language edge cases
- Trie or prefix lookup
- N-gram prediction
- Ranking and backoff
- Capitalization and spacing
- Duplicate prevention
- Empty input
- Unknown words
- Cache limits
- Cancellation and stale responses
- Configuration handling

Add extension integration tests covering activation and available editor behavior.

Add backend tests if the backend exists.

Execute:
- TypeScript compilation
- Linting
- Unit tests
- Integration tests where the environment permits
- Packaging checks

Fix failures and rerun tests.

Clearly distinguish tests that actually passed from tests that could not run.

Create MANUAL_TESTING.md with exact instructions to verify native ghost text, Tab acceptance and real editor behavior.

## PHASE 8: RELEASE ENGINEERING

Prepare CommentFlow v0.1.0 for public distribution.

Requirements:

- Valid package.json extension manifest
- Unique extension identifier
- Appropriate VS Code engine compatibility
- Correct entrypoint
- Valid activation events
- Professional PNG extension icon
- LICENSE
- THIRD_PARTY_NOTICES.md
- CHANGELOG.md
- .vscodeignore
- .gitignore
- Repository and issue tracker metadata
- GitHub Actions workflow for compilation, linting and tests
- Packaging script
- Reproducible installation instructions

Keep the extension package lightweight.

Exclude unnecessary development files, node_modules not required at runtime, Python environments, model weights, secrets and test fixtures from the distributed package.

Use VSCE to generate:
commentflow-0.1.0.vsix

Inspect the packaged files and ensure all required runtime assets are included.

Test installation in an isolated or clean VS Code profile when possible.

Provide instructions to:
- Install from VSIX
- Uninstall the extension
- Create a GitHub Release
- Register a Marketplace publisher
- Publish the extension
- Release future updates

Prepare the release but do not publish it or push to GitHub without my explicit approval.

## PHASE 9: PROFESSIONAL DOCUMENTATION

Create a professional README with:

- Project overview
- Problem statement
- Core features
- Actual implemented technology stack
- Installation
- Usage examples
- Configuration
- Architecture diagram
- Supported languages
- Privacy policy
- Performance results
- Known limitations
- Contribution instructions
- Future roadmap
- License

Create:

- ARCHITECTURE.md
- CONTRIBUTING.md
- SECURITY.md
- PRIVACY.md
- TEST_REPORT.md
- PERFORMANCE_REPORT.md
- DEMO_SCRIPT.md

Use actual verified results. Do not fabricate screenshots, user reviews, badges, coverage results or performance statistics.

## PHASE 10: COMPLETE INTERVIEW PREPARATION

Create an INTERVIEW_GUIDE.md suitable for a beginner computer engineering student.

Explain the project from absolute basics to advanced engineering concepts.

Include:

1. Problem statement and motivation.
2. Why existing general coding assistants do not fully address our dedicated use case.
3. What makes CommentFlow useful.
4. Technology stack and reasons for selecting each technology.
5. Complete system architecture.
6. End-to-end execution flow.
7. File-by-file explanation.
8. Important functions with explanations.
9. VS Code extension lifecycle.
10. Inline completion API.
11. Comment detection algorithm.
12. Trie data structure.
13. NLP fundamentals.
14. Unigram, bigram and trigram models.
15. Prediction ranking and backoff.
16. Time and space complexity.
17. Caching.
18. Debouncing.
19. Asynchronous programming.
20. Cancellation and race conditions.
21. TypeScript and OOP concepts used.
22. REST APIs and FastAPI if implemented.
23. Ollama and local LLMs if implemented.
24. Security and privacy.
25. Unit testing and integration testing.
26. Git, branches, pull requests and collaboration.
27. CI/CD and GitHub Actions.
28. Extension packaging and distribution.
29. Actual technical challenges discovered during implementation.
30. Known limitations and future improvements.

Include worked examples and diagrams.

Prepare:
- 60 project-specific technical interview questions with answers
- 20 difficult follow-up questions
- 10 HR and teamwork questions
- 30-second introduction
- 1-minute explanation
- 3-minute explanation
- 5-minute technical walkthrough
- Live demonstration script
- Resume bullet points based only on verified implementation
- A focused 2–3 hour interview study plan

Explain AI-assisted development honestly. Do not fabricate my personal contributions or claim that I manually wrote code generated by AI.

Separate implemented features from future plans.

## PHASE 11: TEAM COLLABORATION

This is a shared project between me and my friend.

Preserve a clean Git history.

Document the recommended feature-branch and pull-request workflow.

Do not fabricate contributor names, commits or contribution statistics.

Do not expose credentials, force-push, delete unrelated files or overwrite existing remote history.

Check whether the generated extension folder is nested inside the actual Git repository and ensure the final repository layout and workflows are correct.

## FUTURE ROADMAP — PRESERVE ALL FEATURES

Record the following in ROADMAP.md for future releases:

- Advanced context-aware local AI
- Grammar correction
- Spelling correction
- Hinglish-to-English conversion
- Professional comment rewriting
- Automatic documentation generation
- Personalized developer vocabulary
- Learning from accepted suggestions
- Advanced sentence prediction
- Team-shared vocabulary
- More programming languages
- Better parser-based comment detection
- Optional privacy-preserving analytics
- Accessibility improvements
- Advanced performance optimization
- Additional code editor integrations

Do not implement advanced features at the expense of the reliability of v0.1.0.

## FINAL RELEASE ACCEPTANCE CRITERIA

Before calling the first release complete, verify:

- The extension compiles.
- The offline prediction engine is functional.
- Actual unfinished words can be completed.
- Actual next-word candidates can be generated.
- Predictions only occur within supported comment contexts.
- Normal code editing is not interrupted.
- Supported language tests pass.
- Native inline completion works or is clearly marked for manual verification.
- Users do not need to configure a backend for default usage.
- The extension works without paid APIs.
- Required runtime files are included in the VSIX.
- A valid VSIX package is produced.
- Documentation reflects actual functionality.
- Remaining limitations are documented.

## EXECUTION RULES

Work directly in the workspace.

Implement autonomously in manageable phases.

Do not stop after generating a plan.

Run appropriate commands, inspect results, fix errors and continue.

Use reasonable engineering defaults without asking unnecessary questions.

Request approval only for sensitive actions, credentials, operations outside the workspace, publishing or genuine blockers.

Do not modify operating-system security settings.

Do not push to GitHub or publish anything without approval.

Prioritize completing the installable offline release before optional AI backend features.

## FINAL OUTPUT

Provide a concise release report containing:

- Implemented features
- Deferred features
- Technology stack actually used
- Files created or modified
- Actual test results
- Measured performance
- Package size
- Exact VSIX file location
- Known limitations
- Manual testing steps
- GitHub upload instructions
- Marketplace publishing instructions
- Interview guide location

START IMPLEMENTING NOW.

Inspect the existing workspace, create the project requirements and roadmap, then implement the complete release in successive verified phases. Continue until the essential release acceptance criteria are satisfied or a genuine blocker is encountered.