# Reset persistence failure-path regression

Date: 2026-12-28

## Finding

The reset handler now removes the demo checkpoint and reports a warning if browser storage refuses removal. The existing browser test covered successful removal and post-refresh non-resurrection, but did not exercise the storage-denied branch.

## Minimal test addition

The Chromium test now temporarily replaces `Storage.prototype.removeItem` for the demo key so it throws a `SecurityError`. It verifies:

1. Reset still returns the current in-memory UI to its initial state.
2. The persisted checkpoint remains present.
3. The UI explicitly warns that the old save may return after refresh.
4. Refresh restores the previous validated equipment, inventory, and HP checkpoint.
5. A subsequent normal reset removes the key and a further refresh does not resurrect it.

The test uses only original HTML5 demo data.

## Validation boundary

- Test change commit: `9a814fe9850711a6280f95f991fae46a2afe5542`.
- PR #176 remains a stacked Draft based on PR #175; no main mutation or merge.
- GitHub Actions for this exact new head must finish before this added failure-path test is accepted.
- The previous exact head `109559ebcde39481eadb83fe5e54804e670602a9` passed Node run #52424756295 and Chromium run #52424756435. Those results do not validate this newer test commit.
- No SWF-derived story, artwork, audio, or source script is included.
