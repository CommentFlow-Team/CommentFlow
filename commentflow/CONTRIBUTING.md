# Contributing

Clone the repository, then open its commentflow subfolder in VS Code. The Git root is the parent of package.json. Use Node 24.18.0, npm 11.16.0 and desktop VS Code 1.146.0 or newer in the 1.x series. Python is optional for unrelated future work.

```sh
cd commentflow
npm ci
npm run model:check
npm run lint
npm test
npm run test:integration
npm run package
npm run package:inspect
```

The integration runner downloads the pinned editor the first time when COMMENTFLOW_VSCODE is unset. To use an existing installation in PowerShell, set `$env:COMMENTFLOW_VSCODE = "$env:LOCALAPPDATA\Programs\Microsoft VS Code\Code.exe"` before running test:integration. Use xvfb-run -a on a headless Linux builder. Press F5 from the package folder for an interactive development host. See MANUAL_TESTING.md.

## Making a change with a teammate

1. From a clean checkout, update your base with `git switch main` and `git pull --ff-only`. Make a branch such as `git switch -c feature/python-string-fixtures`. If your tree already contains work, first inspect git status and retain it on the appropriate branch.
2. Agree on an observable example and divide work explicitly, such as scanner behavior and independent fixtures. For a corpus change, add original sentences to data/comments.txt, run npm run model and include the generated JSON in the same change.
3. Make a focused implementation and run the relevant checks. Include a regression example that would fail without the change. For an editor feature, also exercise its real VS Code entry point.
4. Use git diff and git diff --cached to review the exact files. Keep dependency trees, test profiles, credentials and VSIX binaries out of commits. Stage the intended changes and commit an accurate description.
5. When authorized to upload, push the feature branch and open a pull request against main. Describe the behavior, tests actually run, limits and any AI-assisted code needing special review. The other contributor reviews and CI verifies the change. Merge after review. Use RELEASE_CHECKLIST.md for release publication.

An issue describing a detection bug should include the language ID, minimal synthetic text, cursor location, expected behavior and actual suggestion. Use SECURITY.md for private reports.
