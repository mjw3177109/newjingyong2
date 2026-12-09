# Multi-enemy engine gateway V1

This is an integration boundary for the original HTML5 demo, not recovered source-game data.

## Contract

- UI supplies only a living targetId; damage is derived from the validated legacy engine state via attackDamage.
- The legacy single-enemy combat object is not widened. The encounter is persisted in the separate versioned multi-enemy save envelope.
- Invalid engine state, active dialogue, an existing legacy combat, or an invalid target rejects without mutation.
- Victory sets the existing demo banditBeaten flag and does not run enemy retaliation.
- Defeat follows the current demo recovery rule (50 HP at the village start) and does not emit an active encounter save.

## Explicit limitations

This V1 gateway currently exposes the normal-attack path only. Technique, potion, guard, flee, reward issuance, browser UI wiring, and full browser persistence remain separate work. Demo enemy labels and statistics are invented test fixtures, not values parsed from jin.swf. This gateway does not map or reproduce any source-game story event.
