# Legacy Recovery Source Preflight V1

Status: implemented as a pure classifier; not wired into Canvas startup.

## Purpose

src/main.js currently restores the multi-enemy session before processing the bamboo session and its paired village-entry checkpoint. A bamboo checkpoint can therefore replace shared player/event state after a combat session has already been restored. This branch adds a read-only preflight that detects mutually exclusive recovery sources before a future startup integration.

## Contract

classifyLegacyRecoverySources({ bambooSessionPresent, bambooEntryPresent, multiEnemySessionPresent }) accepts exactly three booleans and returns a frozen plan:

- empty: no region/combat recovery source is present.
- candidate: one complete source family exists; payload validation is still mandatory.
- blocked: orphaned bamboo key or simultaneous bamboo + multi-enemy sessions.
- invalid: malformed input.

Every result sets preserveStoredData: true. The helper never touches Storage and never claims payload validity. It does not replace separate validation of bamboo entry/checkpoint contents or the multi-enemy checkpoint/combat-save pair.

## Tests

tests/legacy-recovery-source-preflight.test.mjs covers clean start, complete bamboo pair, either orphaned bamboo key, multi-enemy candidate, conflicting sessions, and malformed inputs.

## Integration gate

Do not call Bootstrap or mutate Canvas globals based only on this plan. The next integration must read all raw keys first, classify them, validate every payload in the selected family, and only then atomically adopt a complete in-memory snapshot. On blocked or invalid, leave all existing Storage values untouched and stop recovery.

All test data is from the repository's original HTML5 demo. This is not evidence about jin.swf story, maps, characters, or combat values.