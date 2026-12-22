# Pickup Session V1 — CI evidence and Canvas cutover gate (2026-12-22)

## Scope

This checkpoint records the completed validation of PR #90 and the remaining integration boundary. It is an engineering evidence note, not a claim that pickup is already playable through Canvas.

## Source refs inspected

- Repository default branch: `main`, inspected HEAD `f960b9a7405faca04ca313606ab1b236d85ed4bf`.
- PR #90: [Add idempotent pickup transitions to World Session](https://github.com/mjw3177109/newjingyong2/pull/90).
- PR #90 implementation commit: `ec3067b256deb0a45ef75b57e6c732f19dcd7fc0`.
- Pickup command: `src/region-world-interactions.js`, blob `41a4bed54c936c22b4b704d55e9f1c860a4b38e5`.
- Pickup tests: `tests/region-world-interactions.test.mjs`, blob `8ae1755e660db25597eaa7c853e4f13a5a652453`.
- Current manual-save Canvas entrypoint inspected on `fix/bamboo-manual-save-browser-reload-v1`: `src/main.js`, blob `9b320fe4248a562cf79dcf183381b18b18f58a57`.
- World Session integration baseline audit: `docs/engineering/WORLD_SESSION_INTEGRATION_BASELINE_AUDIT_20261221.md`.

## PR #90 CI evidence

Both runs associated with implementation commit `ec3067b256deb0a45ef75b57e6c732f19dcd7fc0` completed successfully:

- Push run [#50999118069](https://github.com/mjw3177109/newjingyong2/actions/runs/50999118069): `html5-tests`, `browser-smoke`, `swf-inventory`, and `ffdec-java8-probe` all completed with `success`.
- Pull-request run [#50999176045](https://github.com/mjw3177109/newjingyong2/actions/runs/50999176045): the same four jobs all completed with `success`.

The browser job exercised the existing HTML5 game, NPC Canvas clicks/refresh, multi-enemy combat targeting/refresh, defeat, guard, potion, retreat, and technique flows. It did **not** exercise the new World Session pickup command through a visible Canvas interaction or browser reload. The Node suite executes the new pure transition tests.

The FFDec job successfully ran the Java 8 CLI against the original SWF in its private ephemeral export path and uploaded source-free evidence only. This proves the probe workflow passed; it does not prove original story semantics.

## Source-level integration finding

The pickup command in PR #90 is deliberately pure: it updates a World Session object, returns an immutable replacement, and does not read or write browser Storage. The inspected manual-save Canvas entrypoint uses the guarded `resolveBrowserStorage()` facade, bamboo recovery-pair transactions, and existing multi-enemy persistence. No evidence in the inspected pickup module or its tests shows that Canvas input, pickup rendering, the current inventory panel, or the manual-save adapter calls `collectWorldPickup`.

Therefore PR #90 is a validated state-transition primitive, **not an end-to-end playable pickup feature**.

The integration baseline audit also identifies that the older World Session bootstrap line must not replace the newer manual-save `src/main.js`. Keep the current guarded Storage facade and bamboo manual-save/recovery behavior intact.

## Required next implementation gates

1. Port the trusted village Registry and pickup transition onto the current manual-save runtime baseline without replacing its `src/main.js`.
2. Add a shadow-only adapter for idle village state; keep bamboo, combat, and dialogue fail-closed until dedicated migrations exist.
3. Wire a visible, keyboard-accessible Canvas interaction to the pickup command through the existing command/state gateway.
4. Verify inventory presentation and pickup disappearance from the same projected state.
5. Persist only through the existing guarded storage/transaction boundary; do not introduce direct global `localStorage` access.
6. Add Chromium E2E coverage for collect → save → full reload → resume → item remains collected → repeated collect rejected.
7. Compare all preserved legacy fields (equipment, journal, event history, technique progression) before any authority cutover.

## Original SWF evidence boundary

The source audit currently records zero semantically verified original story events. The known counts (2,468 DoAction, 243 FrameLabel, 372 DefineSprite) are structural inventory only. FFDec Java 8 export success, IF 6607 offsets, opcode windows, and CI success do not establish condition-stack meaning or true/false branch effects. No original story event is mapped by this checkpoint.

The village and pickup data used by PR #90 are from the repository's original HTML5 demo data, not extracted from `jin.swf`. Do not publish a commercial build containing protected third-party story content before adaptation and distribution rights are confirmed.

## Acceptance status

- PR #90 Node / static tests: CI success.
- Existing Chromium game flows: CI success; pickup UI flow not yet covered.
- SWF inventory and FFDec Java 8 probe: CI success; original story semantics unverified.
- Canvas pickup integration: not implemented in this checkpoint.
- Storage persistence / reload for World Session pickup: not implemented in this checkpoint.
- Main branch: unchanged.
