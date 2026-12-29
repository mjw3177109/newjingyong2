# Reset must clear the persisted demo checkpoint

Date: 2026-12-28

## Finding

The Canvas demo reset handler replaced only the in-memory state with `initialState()`. It left the previously saved `jianghu-demo-v1` localStorage entry intact. After a page refresh, startup recovery loaded that stale checkpoint again, making the reset appear temporary and potentially restoring old inventory/equipment.

## Minimal fix

- Centralize the demo storage key as `SAVE_KEY`.
- Keep save/load/startup recovery on the same key.
- On reset, reset in-memory state and remove that key from localStorage.
- If browser storage denies removal, display an explicit warning that refresh may restore the old checkpoint; do not claim durable reset.

## Browser regression

Extend `tests/browser_inventory_checkpoint.py` to:
1. Equip weapon and armor, complete the original demo quest, save and reload.
2. Use a herb and verify inventory/HP.
3. Click reset and assert the storage key is absent.
4. Assert the UI returns to initial inventory/equipment.
5. Reload and assert the prior checkpoint does not reappear.

This test uses only original HTML5 demo fixtures. It does not represent recovered source-game mechanics.

## Validation boundary

The change is committed on `fix/reset-clears-checkpoint-v1-20261228`, based on PR #175 head `50e978b6bf094ba33d43e20c098345cd380ecc12`. GitHub Actions must pass for this exact branch head before acceptance. No main mutation, merge, or third-party SWF asset/story redistribution is performed.
