# Multi-enemy browser E2E acceptance record — 2026-12-28

## Tested revision

- Repository: `mjw3177109/newjingyong2`
- PR: [#167](https://github.com/mjw3177109/newjingyong2/pull/167)
- Head branch: `feature/multi-enemy-browser-e2e-current-20261228`
- Tested head SHA: `facfd8520d3915bc1463fe9cfa30d4e2c4a9db8c`
- Base branch: `fix/multi-enemy-potion-ui-availability-20261227`
- Base SHA: `62a91d7657a8d6484e5334bd55c7887dcd954a3b`

## Actual CI evidence

Both workflow runs completed successfully on the tested head:

- [Multi-enemy browser transaction E2E #52238664941](https://github.com/mjw3177109/newjingyong2/actions/runs/52238664941)
  - Job `multi-enemy-chromium-e2e`: `completed / success`
  - Step `Install isolated Chromium browser test runtime`: success
  - Step `Exercise current multi-enemy runtime transactions in Chromium`: success
- [HTML5 foundation CI #52238664943](https://github.com/mjw3177109/newjingyong2/actions/runs/52238664943)
  - `html5-tests`: success
  - `browser-smoke`: success
  - `swf-inventory`: success
  - `ffdec-java8-probe`: success
  - FFDec step `Check legacy FFDec CLI on original SWF (private ephemeral export)`: success

## What the E2E actually asserts

The current-runtime browser test uses an original demo fixture encoded by the production World Checkpoint encoder. It asserts:

1. Enter the original-demo multi-enemy trial through the current interaction route.
2. Select a living enemy and verify that target's HP decreases after the real Canvas attack action.
3. Execute guard and continue to the potion checkpoint.
4. Inject a `Storage.prototype.setItem` failure for the authoritative world key; verify the committed raw checkpoint is unchanged and the UI reports no state change.
5. Restore storage, drink one potion, and verify inventory decrement plus encounter advancement.
6. Reload Chromium and compare player HP, inventory, and encounter against the committed checkpoint.
7. Flee and verify the persisted value decodes as a normal World Checkpoint but not as an active multi-enemy envelope.
8. Assert no browser JavaScript page errors.

This establishes the assertions in this test file on this exact CI revision. It does **not** establish victory/defeat browser flows, every combat action permutation, or original-game equivalence.

## SWF / FFDec evidence boundary

The same foundation run successfully executed SWF inventory and the Java 8 + FFDec private ephemeral export. This confirms the inspection toolchain ran; it does not make any candidate a verified plot event.

The existing source report records the main-branch `jin.swf` SHA-256 as:

`d762a8f95d22b87916ae375968d425b4d4d34390bbc5d234338bfb58f85d4a30`

The source evidence report identifies the file as SWF 8 / CWS, 12 FPS, 10,851 main-timeline frames, 2,468 DoAction tags, 243 FrameLabel tags, 372 DefineSprite tags, 443 DefineButton2 tags and 43 DefineSound tags. These are structural counts, not story events.

The story audit ledger still records **0 semantically verified original story events**. IF 6607 remains a structural candidate: its condition-stack origin and true/false path effects remain unknown. No original dialogue, artwork, audio, or ActionScript source is copied into this report.

## Next acceptance work

- Add separate browser cases for victory and defeat terminal checkpoint transitions.
- Add refresh-after-flee and no-resurrection assertions.
- Extend target selection to prove a second target can be attacked independently.
- Continue IF 6607 private semantic review only with reproducible operand/stack provenance and both branch effects; keep it unmapped until independently verified.
- Preserve original-demo fixture labeling and rights gate. No commercial release of protected story content without verified adaptation and distribution rights.
