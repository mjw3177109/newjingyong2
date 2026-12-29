# Chromium reset-failure regression correction — 2026-12-28

## Finding

The first real run of the storage-denial E2E reached the intended failure path but failed at the post-refresh herb-count assertion.

The test had:
1. Saved a V2 checkpoint with two herbs.
2. Reduced HP by editing that saved checkpoint and reloaded it.
3. Consumed one herb in memory, leaving one herb.
4. Simulated `Storage.prototype.removeItem` throwing `SecurityError`.
5. Clicked reset and refreshed.

Because the herb consumption had not been saved after step 3, the persisted checkpoint correctly still contained two herbs. When deletion was denied, startup correctly restored that last persisted checkpoint. The test incorrectly expected the unsaved in-memory count of one. This was a test setup defect, not evidence that the game restored an invalid checkpoint.

## Minimal correction

Commit `16b7664d339cec5beebc1a2c701279cb7f718c9e` adds an explicit Save after consuming the herb and before injecting the denied-removal condition. The test now verifies that a failed deletion preserves the latest saved state (one herb, 25/30 HP), while a successful reset removes the checkpoint and prevents resurrection after refresh.

## Evidence

- Failed Push run: https://github.com/mjw3177109/newjingyong2/actions/runs/52440497623
- Failed PR run: https://github.com/mjw3177109/newjingyong2/actions/runs/52440500833
- Both runs reached the Chromium test and failed at the stale expected-herb-count assertion; browser installation and setup succeeded.
- Latest correction commit: https://github.com/mjw3177109/newjingyong2/commit/16b7664d339cec5beebc1a2c701279cb7f718c9e

## Validation boundary

The correction has been committed but has not yet been validated by a new GitHub Actions run. Do not treat the failed runs as passes or claim the correction is verified until the exact new head has successful Node/Chromium checks.

## Source and rights boundary

This test uses only the original demo village, equipment, herb and checkpoint fixtures. It does not derive plot, names, artwork, audio, maps or combat values from `jin.swf`. The source evidence ledger currently records zero semantically verified original story events; IF 6607 remains unverified. No protected story content is included in this change.
