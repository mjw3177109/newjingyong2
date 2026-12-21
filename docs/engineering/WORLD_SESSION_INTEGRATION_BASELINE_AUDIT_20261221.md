# World Session integration baseline audit — 2026-12-21

## Purpose

Prevent a stale World Session development baseline from overwriting the recently verified bamboo manual-save/storage work when the two development lines are integrated.

This is a source-backed integration audit, not a runtime cutover and not an original-`jin.swf` story mapping.

## Refs inspected

- Current browser/manual-save acceptance commit: `1bc3ab66c41ded2b654a390d6119db1fcbaffa55` (PR #86 head at inspection).
- Current manual-save runtime source on `fix/bamboo-manual-save-browser-reload-v1`:
  - `src/main.js`, blob `9b320fe4248a562cf79dcf183381b18b18f58a57`.
  - It imports `resolveBrowserStorage`, creates `browserStorage`, uses it for legacy recovery preflight and multi-enemy persistence, and imports the bamboo two-key transaction/manual-save adapter.
- World Session integration baseline `feat/world-session-legacy-bootstrap-v1`:
  - `src/main.js`, blob `726b81693f49c455b3705de5c5ca8e023f8e31f1`.
  - This inspected file directly reads `localStorage`, does not import the safe browser-storage facade, and its bamboo save handler rejects in-region manual saves.
- Read-only projection source on `feat/legacy-village-shadow-projection-v1`:
  - `src/legacy-village-shadow-projection.js`, blob `455d5d76f65c9fedf53d7654ce653e96cf2fd9be`.
  - It projects only an idle village state and deliberately rejects bamboo sessions, active multi-enemy encounters, combat, and dialogue.
- Legacy extension sidecar on the same inspected development line:
  - `src/legacy-world-extension-sidecar.js`, blob `07163194fb6da4c323167002f381d657e1fc72d8`.
  - It preserves equipment, journal, eventHistory, and techniqueProgression in a versioned JSON-safe sidecar.

## Finding

The World Session bootstrap line is not a safe merge base for the currently verified manual-save runtime without explicit reconciliation. Its Canvas `src/main.js` blob predates the safe-storage facade and the in-region manual-save behavior. A naive merge or branch retarget could reintroduce direct `localStorage` access and disable bamboo manual saves.

The read-only village projection is intentionally incomplete for active bamboo and combat modes. It must not be used as a blanket conversion for every current Canvas state.

## Required integration gates

1. Rebase/port World Session modules onto the current manual-save runtime baseline; do not replace the current `src/main.js` with the older bootstrap-line copy.
2. Keep `resolveBrowserStorage()` as the single guarded Storage boundary. Search the integrated Canvas entrypoint for direct global `localStorage` references and require zero unguarded references.
3. Preserve the bamboo entry/session recovery pair and manual-save adapter unchanged until an explicit World Session migration transaction has passed round-trip tests.
4. Keep the village shadow projection fail-closed for bamboo, combat, and dialogue until dedicated migration adapters exist for those domains.
5. Preserve sidecar fields (equipment, journal, eventHistory, techniqueProgression) and test exact round-trip equality; no silent field dropping.
6. Do not clear legacy keys until the new World Session bundle has been written, read back, validated, and the migration outcome is durable. If cleanup/rollback is incomplete, retain original values and fail closed.
7. Add browser E2E coverage for village -> bamboo -> manual save -> reload -> resume -> return, plus village World Session restore, before changing Canvas's authoritative state.
8. Run the integrated branch's own Node, Chromium, SWF Inventory, and FFDec Java 8 jobs. Parent-branch CI is not a substitute.

## Evidence boundary

- These source facts concern the repository's original HTML5 demo implementation and its development branches.
- They do not establish original-game story, map, event, item, or combat semantics from `jin.swf`.
- The current source audit still records **0 semantically verified original story events**. The 2,468 DoAction, 243 FrameLabel, and 372 DefineSprite counts are structural inventory only.
- No raw ActionScript, dialogue, original art, audio, or extracted media is included here.

## Next implementation slice

Port the trusted World Registry + idle-village projection + versioned sidecar onto the current PR #86 runtime baseline as an isolated shadow-only adapter. Add a single integration test that builds a valid current Canvas state, projects it, checks the legacy input remains unchanged, and verifies all sidecar fields survive. Do not write storage or switch authority in that slice.
