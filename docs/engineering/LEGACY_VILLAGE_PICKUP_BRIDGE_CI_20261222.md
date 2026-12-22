# Legacy Canvas Village Pickup Bridge — CI Evidence (2026-12-22)

## Scope

This record covers PR #92, branch `feat/legacy-canvas-village-pickup-bridge-v1`.

The bridge `collectLegacyVillagePickup()` is a pure state adapter from the existing Canvas state to a shadow World Session. It returns a copied legacy state and a projected session; it does not write browser Storage, alter `src/main.js`, or change the authoritative runtime state.

The village registry and herb pickup are original HTML5 demo content. They are not derived from `jin.swf`.

## Source reviewed

- `src/legacy-village-pickup-command.js`
- `tests/legacy-village-pickup-command.test.mjs`
- `src/main.js` (current guarded Storage and recovery preflight remain the active runtime path)
- `docs/story-audit/README.md`

## CI evidence

Both workflow runs for commit `51939dfdcdb2a85da0bb9a69bbba6dc89c8589b8` completed successfully:

- Push: [run 51033082289](https://github.com/mjw3177109/newjingyong2/actions/runs/51033082289)
- Pull request: [run 51033092120](https://github.com/mjw3177109/newjingyong2/actions/runs/51033092120)

Each run completed all four jobs successfully:

| Job | Result |
| --- | --- |
| html5-tests | success |
| browser-smoke | success |
| swf-inventory | success |
| ffdec-java8-probe | success |

The FFDec job actually executed the private ephemeral export step against the original SWF. This verifies the toolchain/export probe only; it does not establish semantic recovery of story events.

The browser-smoke job exercised the existing game, NPC Canvas clicks, and multi-enemy combat/save flows. It did **not** exercise the new pickup bridge through a player-facing Canvas control, nor a pickup-specific save/reload journey.

## Source-evidence boundary

The story audit ledger still records zero semantically verified original-game events. Structural SWF facts and a successful FFDec export are not story/event evidence. IF 6607 condition-stack origin and true/false path effects remain unknown; no original-game HTML5 event mapping is authorized by this run.

## Next integration gate

A follow-up change must wire the command into Canvas input/UI and persist through the existing guarded Storage + verified save transaction. It must prove: approach herb → interact → inventory update → pickup hidden → save → full reload → pickup remains collected → duplicate collection rejected. Until then PR #92 is a tested state-bridge primitive, not a complete playable pickup feature.

Keep the PR draft. Do not merge to main or publish protected story content without documented adaptation and distribution rights.
