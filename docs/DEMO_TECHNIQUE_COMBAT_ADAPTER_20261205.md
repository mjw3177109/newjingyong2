# Demo technique combat adapter — integration checkpoint

Date: 2026-12-05

## Delivered

- `src/demo-technique-combat-adapter.js` adapts the existing V2 demo combat state to the already-tested original-demo technique progression API.
- It uses the engine's `attackDamage()` as the authoritative attack value, so weapon bonuses are not double-counted.
- A valid learned technique spends MP, reduces enemy HP, then allows the existing demo retaliation amount (3 while guarding, otherwise 6).
- A lethal technique ends combat before retaliation.
- A lethal retaliation follows the existing demo defeat recovery (50 HP at 5,8).
- The adapter is immutable and returns a new state/progression pair; invalid or unlearned casts return null.
- Added six focused Node tests covering success, insufficient MP, unlearned moves, lethal victory, guard, defeat recovery and malformed state.

## Explicit boundary

This is an isolated adapter, **not yet wired into `engine.js`, `main.js`, the visible battle controls, or the persisted V2 player schema**. The current player save validator requires an exact key set and currently has no MP field. Wiring the adapter directly before a versioned MP migration would make old save compatibility unsafe.

All technique names and balance values are invented for the HTML5 demo and are not extracted from `jin.swf`.

## Next safe integration

1. Add a versioned player MP field with a migration for existing V1/V2 saves.
2. Add a learning action/UI with explicit eligibility and idempotence rules.
3. Route the technique action through the engine-owned battle transition and victory event path.
4. Extend browser tests to save/reload and cast after restore.
