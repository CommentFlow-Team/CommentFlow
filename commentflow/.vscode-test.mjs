import { defineConfig } from '@vscode/test-cli';

export default defineConfig({
    files: 'out/test/**/*.test.js',
    workspaceFolder: './tests',
    version: '1.146.0',
    useInstallation: process.env.COMMENTFLOW_VSCODE ? { fromPath: process.env.COMMENTFLOW_VSCODE } : undefined,
    launchArgs: ['--disable-extensions', '--skip-welcome', '--skip-release-notes', '--disable-updates'],
    mocha: { timeout: 15000 },
});
