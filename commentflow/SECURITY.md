# Security

For a private report, use the repository's Security tab and **Report a vulnerability** if maintainers have enabled private reporting. Otherwise ask a maintainer for a private contact channel without posting sensitive details. Include extension and VS Code versions, language ID, impact and a minimal synthetic example. Keep credentials and real project source out of public issues.

## Review scope for v0.1.0

- Runtime inputs are editor strings, bounded configuration values, the bundled model and optional saved counts. No extension command executes shell commands, reads arbitrary files from a workspace or contacts a backend.
- The scanner carries verified lexical state across lines. Input and checkpoint budgets bound per-request work. An unknown lexical state suppresses suggestions.
- Insertions use a zero-width range. The picker rechecks the active editor, cursor, document version, settings and chosen candidate before editing.
- Learning requires explicit application-level opt-in and a trusted workspace. The acceptance callback resolves a bounded ticket to words previously suggested. Saved shapes, lengths and counts are checked on load.
- The release inspection checks an exact archive allowlist and byte-compares required compiled assets with the build. GitHub CI has read-only contents permission and performs verification.

## Lockfile advisory check

On 6 December 2026, npm audit --omit=dev reported zero known findings. The full lockfile audit reported seven moderate affected package entries, including transitive dependants, with zero high or critical entries. The underlying advisories concern glob and minimatch. The affected testing, coverage and packaging tools are absent from the installed extension. Their inputs here are repository-controlled file patterns. Build only reviewed source revisions in CI and repeat the audit when updating dependencies.

The registry reported no automatic fix for parts of the test toolchain and proposed a major-version downgrade for VSCE. The verified release retains the locked tools. Track compatible upstream fixes and rerun the unit, editor and packaging checks when changing them.

These are implementation review observations. See TEST_REPORT.md for executed checks and PRIVACY.md for local storage behavior. A separate external audit and long-duration load testing remain future work.
