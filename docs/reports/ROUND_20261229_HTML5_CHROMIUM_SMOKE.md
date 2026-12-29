# HTML5 Mainline Chromium Smoke — 2026-12-29

## Finding
The first mainline HTML5 slice (PR #173) had a Node-only check. It exercised pure state rules but did not prove that the browser page booted, Canvas existed, keyboard input worked, or browser save/load controls were wired.

## Change
- Add `tests/browser-smoke.mjs` using Playwright Chromium and a local Python static server.
- Verify page title, Canvas mount, initial status, keyboard movement, browser save, state change, and load restoration.
- Add a dedicated GitHub Actions workflow for Push on this branch and PRs targeting main. It runs the existing Node check and a real headless Chromium smoke.
- No production game code or source SWF assets are changed.

## Evidence boundary
All checked dialogue, map, player movement and reward values remain original demo content. This smoke is a browser integration check, not a source-game parity claim. The original SWF semantic event ledger remains at zero verified events; IF 6607 remains unverified.

## Validation
The workflow will provide the exact-head CI result after the branch push/PR. No local browser execution is claimed in this report.

## Rights
No original SWF artwork, audio, script text, or recognizable assets are included. No commercial distribution of third-party protected story content without confirmed adaptation and publication rights.
