# HTML5 runtime integration gate — 2026-12-19

## Scope and evidence

This checkpoint is based on the current PR #1 head `feature/html5-qstyle-foundation` at
`5582dc8726d04a113ae1de85fbac83386b531dbb`, not on `main` and not on unrelated stacked PR heads.

Files inspected at that ref:
- `package.json` (blob `324fa52eeb0c14e487f658f39bed88cb0b18d455`)
- `src/main.js` (blob `46b12219080fb15398791d0d5cc969f297c8072b`)
- `src/engine.js` (blob `966d9a04b59707b1024659e1927dc4e570ec9d5d`)
- `src/region-travel.js` (blob `89625f5851ad6ac4735952733e73b6c8f93b4adb`)
- `src/region-navigation.js` (blob `53826a82439895ea3879e233d977e7e6f18773fc`)
- `src/event-conditions.js` (blob `890181d2ebb10151b67a580a1a029f83bf1b9832`)
- `src/event-trigger.js` (blob `0c0ff91c623233e548b3259c4b31b3e4384b2b66`)

## Confirmed integration gaps

1. **The Canvas entry still owns multiple region-specific mutable variables.**
   `src/main.js` keeps `state`, `eventHistory`, and `bambooSession` separately. Bamboo entry/session snapshots are coordinated by imperative functions in the entry module. This is not yet a single authoritative World Session / World Registry boundary.

2. **Storage acquisition is not centralized at the Canvas entry.**
   The module evaluates `localStorage` while loading the bamboo session and accesses it directly in save/load/new-game, region enter/exit, and import paths. Several operations have local try/catch handling, but a throwing global Storage getter can fail before those operation-level guards. A future integration must resolve browser storage once behind a guarded adapter and pass the resulting capability explicitly to all persistence functions. Do not infer that PR #73 or #74 fixes this PR #1 head: those PRs are on separate branches.

3. **The current check script does not explicitly syntax-check the event engine modules.**
   `package.json` lists many source modules in `check`, but omits `src/event-conditions.js`, `src/event-trigger.js`, and `src/event-save-adapter.js`. The generic condition/trigger modules are present, but the current Canvas entry only imports the saved-event adapter and hard-coded original-demo markers. They are not evidence of recovered SWF events.

4. **Region travel is a separate original-demo session, not a unified world model.**
   `src/region-travel.js` creates a `{regionId, position}` bamboo session independent of the village game state. The current behavior can be playable, but the region session, player state, inventory, quest flags, and per-region entity state are not represented by one World Session contract in this PR #1 head.

## PR and CI dependency caution

- PR #1 targets `main` from `feature/html5-qstyle-foundation`.
- PR #74 currently targets `fix/legacy-runtime-migration-readiness-v1` from `fix/legacy-runtime-requires-village-anchor-v1`; it is not a child of PR #1.
- PR #73 and PR #72 are also separate integration layers. Their green CI runs do not prove their changes are present in PR #1.
- PR #74 head `ad0a443577277ea0efdf9d53294873dc8336b99f` has Push run #50585706286 and PR run #50585708250 completed successfully; each has four successful jobs (Node, Chromium, SWF inventory, FFDec Java 8). This is evidence for that head only.

## Original SWF evidence boundary

The repository's main branch contains `jin.swf` (24,206,878 bytes; Git blob
`7ac95c272a71c06a86dc7dc772c647a0d1410f60`). The PR #74 FFDec job successfully ran the private Java 8 / FFDec probe on its own head. The structural audit identifies the root timeline frame 55 / DoAction 9 / IF offset 6607, but the condition-stack origin and both branch effects remain unknown in the audit ledger. The verified original-story event count therefore remains **0**; no original event is eligible for HTML5 mapping yet.

## Next implementation batch

Create one dedicated integration branch from the PR #1 head and implement in this order:

1. Add a guarded `getLocalStorageOrNull(root)` capability resolver with tests for a throwing `localStorage` getter and unavailable storage.
2. Resolve storage once before restoring any region state; pass the captured storage capability into bamboo session, village checkpoint, save/load/reset/import functions. No module should access the global `localStorage` directly.
3. Add omitted event modules to the syntax/test gate, without loading unverified source-SWF event data.
4. Replace the split village/bamboo mutable state with a single versioned World Session object only after the storage capability boundary is stable.
5. Run Node and real Chromium journeys on the exact integration head; then run SWF Inventory and FFDec Java 8. Do not claim integration based on green checks from stacked PR heads.

This checkpoint documents verified code facts and a proposed implementation sequence. It does not claim that the integration has been implemented.
