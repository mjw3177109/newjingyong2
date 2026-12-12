# 2026-12-12 Region Navigation and World Travel CI Checkpoint

## Scope
This checkpoint records verified repository and CI facts for the original-demo region navigation work. It does not claim recovery of original plot semantics or maps.

## Repository state
- Default branch: `main`
- Main HEAD at inspection: `f960b9a7405faca04ca313606ab1b236d85ed4bf`
- PR #20: open, draft; head `feat/region-route-navigation-e2e-v1`, head SHA `f3bdc9c72bfb6244359e5f46577bcd6b9c997b3f`
- PR #20 base: `feat/multi-enemy-area-three-lane-roster-v1`, base SHA `1aa9188f6d0c9d7dbb33124d43c9d3f913ba9bbf`
- No merge to main was performed in this checkpoint.

## Verified implementation on the PR head
- `src/region-world.js`: data-only registry for original demo regions; validates region IDs and exit/arrival coordinates; resolves links and reachability.
- `src/region-world-travel.js`: pure session transition; rejects invalid session, combat/dialog state, non-exit position, unknown region, and invalid destination; returns a detached session snapshot while preserving unrelated fields.
- `tests/region-world-travel.test.mjs`: covers successful travel/state preservation, blocked travel cases, and snapshot isolation.
- These regions and values are original demo fixtures, not extracted original-game map data.

## Actions evidence for PR head f3bdc9c
- Push run [49003514319](https://github.com/mjw3177109/newjingyong2/actions/runs/49003514319): completed / success.
- Pull request run [49003521848](https://github.com/mjw3177109/newjingyong2/actions/runs/49003521848): completed / success.
- Both runs completed these jobs successfully: `html5-tests`, `browser-smoke`, `swf-inventory`, `ffdec-java8-probe`.
- Browser job included the existing game smoke, NPC canvas clicks/refresh, multi-enemy combat flows, storage rollback/refresh, learned techniques, and area-technique MP/refresh checks.
- FFDec job completed the Java setup and the step “Check legacy FFDec CLI on original SWF (private ephemeral export)” successfully. Exported source is ephemeral; only source-free evidence artifacts are retained.
- This verifies the workflow's execution and existing browser scenarios. It does not prove that the new world-travel function is already wired to the Canvas UI or independently exercised in Chromium.

## Source identity and semantic audit boundary
- `jin.swf` on main: 24,206,878 bytes; Git blob SHA `7ac95c272a71c06a86dc7dc772c647a0d1410f60`.
- `FFDec/ffdec.jar` on main: Git blob SHA `1cdf7c93c0c008e55cd94cc3bce39d7be0a82424`.
- The source-audit ledger on the PR branch records 2,468 DoAction tags, 243 FrameLabel tags, and 372 DefineSprite tags as structural facts only.
- Semantically verified original plot/event mappings remain **0** in the ledger. IF 6607's condition stack and true/false branch effects remain unverified.
- No original dialogue, raw ActionScript, SWF art, or audio is included in this checkpoint.

## Next verifiable increment
1. Wire the world registry/travel transition into the actual Canvas exit interaction.
2. Add Chromium E2E that walks to an exit, transitions to the destination entry, and verifies HP/MP, inventory, flags, and refresh persistence.
3. Keep original-game event mappings empty until private, authorized semantic review establishes trigger and effects with reproducible evidence.
4. Keep this work draft-only; do not merge to main or publish protected plot material without confirmed adaptation and distribution rights.
