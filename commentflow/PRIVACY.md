# Privacy in v0.1.0

The extension host processes the current document in memory. It classifies comment boundaries, passes up to 384 UTF-16 units of comment text to the predictor, and examines declaration-shaped text in up to 12 nearby lines. This release has no network client, telemetry, analytics, cloud service, credentials, background indexing or automatic model download. It does not write source text or prediction logs.

## Optional accepted vocabulary

Learning defaults to off. A user can enable CommentFlow's Learn Vocabulary setting in application settings. Learning requires a trusted open workspace. Accepting a CommentFlow suggestion can then store up to three words, including a project identifier, in VS Code's local extension workspace state. Entries have a spelling and a capped usage count. The most recent 128 entries are retained. The extension does not opt this storage into synchronization.

Turning learning off stops reading the counts for prediction and stops accepting new entries. Run **CommentFlow: Clear Locally Learned Vocabulary** in each applicable workspace to delete its saved list. Other project files are untouched. The scanner caches lexical state in memory and drops entries when documents close or the extension is disposed.

Your editor, remote host when using a remote workspace, and other installed extensions operate under their own policies. A source identifier you would prefer to keep out of editor storage is a reason to leave learning off.
