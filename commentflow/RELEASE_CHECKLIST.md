# CommentFlow v0.1.0 release checklist

## Prepared locally

- [x] Confirm the Git remote is CommentFlow-Team/CommentFlow, with the extension in commentflow/ and GitHub Actions in .github/workflows/ at the Git root.
- [x] Record requirements, implementation status, roadmap, changelog, MIT license and corpus provenance.
- [x] Validate version 0.1.0, identifier commentflow-team.commentflow, icon, engine range, entrypoint, language activation and command contributions.
- [x] Install locked development dependencies in a clean build folder. Run model:check, lint, compile and all 39 unit tests.
- [x] Run 10 integration tests on both the minimum VS Code 1.146.0 and desktop 1.149.0, including native inline commit and cycling.
- [x] Package with VSCE, inspect every entry, and compare a fresh build's uncompressed files.
- [x] Install the workspace artifact in an isolated profile and verify production activation, native acceptance and Help. Record SHA-256 and size in TEST_REPORT.md.
- [x] Review npm audit. The production graph reported zero findings. Seven moderate development-tool entries are recorded in SECURITY.md for dependency maintenance.
- [x] Confirm the optional backend is outside the package and the runtime contains no npm dependencies.
- [x] Reproduce and fix the regex/comment false positive and budget-boundary checkpoint stall. Exercise both in unit tests and in the editor host.
- [x] Run all six languages through the compiled provider without network or subprocess APIs. Repeat against the installed VSIX.
- [x] Record the user's initial visual confirmation of ghost text, next words and three alternatives.
- [ ] In the intended personal profile, check physical Tab/undo with the user's keybindings and usual providers. Check screen-reader presentation if used.
- [x] Verify workflow YAML, repository paths, permissions, npm script targets and artifact configuration locally.
- [ ] Obtain a passing hosted workflow run on the supported minimum version, and a teammate review before public release.
- [ ] Confirm ownership and availability of the proposed Marketplace publisher ID. Publication requires maintainer approval.

## Build, install and uninstall

From the Git root enter commentflow/. Use npm ci, npm run model:check, npm run lint, npm test, npm run test:integration, npm run package and npm run package:inspect. The last command prints the archive list and SHA-256. In PowerShell, Get-FileHash ./commentflow-0.1.0.vsix -Algorithm SHA256 independently computes the hash. A rebuilt ZIP can have a different hash even when its payloads are identical. Record the digest of the actual file you publish.

Install with `code --install-extension ./commentflow-0.1.0.vsix`. Confirm using `code --list-extensions --show-versions`. Uninstall using `code --uninstall-extension commentflow-team.commentflow`. For isolated testing, supply the same --extensions-dir and --user-data-dir to all three commands.

## GitHub upload after approval

1. Review git status at the parent Git root. Create a feature branch such as release/prepare-v0.1.0. Stage the intended .github workflow, repository README and extension package sources. Review git diff --cached before making an accurate commit. The .vsix artifact belongs in release assets and is ignored by Git.
2. Push the reviewed feature branch to origin, open a pull request against main and have the teammate review the checks. Merge the approved change through the repository's normal workflow.
3. From the merged commit, build, inspect and smoke-test the release artifact, or verify that the approved artifact matches the reviewed sources. On GitHub, choose **Releases → Draft a new release**, create tag **v0.1.0** on that commit and use the changelog for release notes.
4. Attach commentflow-0.1.0.vsix, include the actual SHA-256 and describe the remaining limitations. Verify the selected tag and artifact before clicking **Publish release**. No release or remote branch has been created by the local build.

## Marketplace upload after approval

1. Sign in to Visual Studio Marketplace publisher management with the team's authorized Microsoft account. Choose **Create publisher**, supply display name and unique publisher ID, and confirm that the ID matches `commentflow-team`. If another owner holds that ID, choose an authorized ID, update the manifest and ID references, rebuild, and rerun activation, package and installation checks.
2. In the publisher's management page, select **New extension → Visual Studio Code** and upload the exact reviewed VSIX. Review the listing, license, version, icon, README and repository links before submitting. The manual upload path needs no token in this repository. [Publisher management](https://marketplace.visualstudio.com/manage) · [Official publishing guide](https://code.visualstudio.com/api/working-with-extensions/publishing-extension)
3. After Marketplace processing completes, install the public identifier in a clean profile and repeat the smoke test. Verify the public listing, version and help links. Record the published URLs in the release notes.

## Future updates

Keep the publisher and extension name stable. Increment the version in package.json and package-lock.json together, update CHANGELOG.md and refresh version-specific checks and documentation. Rebuild the model if its inputs changed. Repeat CI, inspection, clean-profile install, and an upgrade from the previous version with existing settings and accepted vocabulary. Tag the reviewed commit and upload the new VSIX to the existing listing through its update action after approval.
