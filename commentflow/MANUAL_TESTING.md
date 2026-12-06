# Manual editor verification

Use a clean VS Code desktop profile or temporarily disable other inline providers in the test workspace. Record the editor version, OS, language ID, setting changes and observed result. Use synthetic files. The following steps are for a person at the keyboard. TEST_REPORT.md lists the automated evidence.

1. Install commentflow-0.1.0.vsix with **Extensions: Install from VSIX...**. Confirm CommentFlow 0.1.0 is enabled in the Extensions view and **Editor › Inline Suggest: Enabled** is on.
2. Open a blank TypeScript file. Type `// I am an IT prof` and stop at the end. After the default 75 ms delay, expect the lighter suffix `essional`. It should have no effect on saved text before acceptance.
3. Press physical **Tab** once. The line should read `// I am an IT professional`. Undo once and check the inserted suffix disappears. Trigger an inline suggestion again and press **Esc** to dismiss it.
4. Type `// This function will ` including a space. Use the inline toolbar arrows or the **Show Next Inline Suggestion** and **Show Previous Inline Suggestion** commands. Expect return, validate and calculate. Press Tab on a different candidate. Check that exactly one word and no duplicate space were inserted.
5. Run **CommentFlow: Show Alternative Predictions** at that same unfinished context. Select the second item using arrows and Enter. Repeat and dismiss with Esc. Dismissing should leave the document unchanged.
6. Type `const link = "https://site.invalid//prof"` and place the cursor inside the string, then after the closing quote. Expect no CommentFlow suggestion. Add ` // I am an IT prof` after the quote and retry. Normal indentation and native Tab behavior should still work in code.
7. Repeat the prefix example with `#` in Python and `//` in Java, JavaScript, TypeScript, C and C++. Try the middle line of a three-line block comment before the closer. In Python, put a hash inside a triple-quoted string and verify silence.
8. Set **Completion Mode** to phrase, then type `// Return the `. Check that Tab inserts the proposed short phrase. Change **Max Length**, remove the active language, disable and re-enable CommentFlow, and verify each change in the same editor.
9. In a trusted, disposable workspace, enable **Learn Vocabulary** in user settings. Type `const bufferLimit = 8;` followed by `// Use bufferL` and accept `imit`. In a fresh TypeScript file in the same workspace, repeat the comment without the declaration. Run **Clear Locally Learned Vocabulary** and repeat again. The identifier should disappear. Restore the original user setting.
10. Disconnect from the network if appropriate on your test machine and repeat steps 2–4. Record any results with other providers enabled separately. Remove the test extension with `code --uninstall-extension commentflow-team.commentflow` in the matching profile.

## Isolated installed-package smoke test on Windows

From the package folder, after packaging, run the following with VS Code's CLI on PATH. The fresh profile path is printed for later inspection. The harness runs from tests/installed while the extension under test loads from the installation directory.

```powershell
$profileRoot = Join-Path (Get-Location) ('.vscode-test/install-' + [guid]::NewGuid().ToString('N'))
$profileFlags = @('--user-data-dir', (Join-Path $profileRoot 'data'), '--extensions-dir', (Join-Path $profileRoot 'extensions'))
code @profileFlags --install-extension (Resolve-Path ./commentflow-0.1.0.vsix).Path
code @profileFlags --list-extensions --show-versions
$codeExe = Join-Path $env:LOCALAPPDATA 'Programs/Microsoft VS Code/Code.exe'
node tests/installed/smoke.cjs $codeExe $profileRoot
Write-Output $profileRoot
```
