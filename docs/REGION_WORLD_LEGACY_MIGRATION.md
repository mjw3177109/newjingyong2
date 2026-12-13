# Legacy bamboo checkpoint migration adapter

This adapter is a pure conversion boundary. It does not read/write browser storage, clear legacy keys, or modify `main.js`.

## Inputs and trust boundary

- `regionSession` must pass the existing strict `normalizeBambooCheckpoint()` validator.
- `villageCheckpoint` must already have been decoded by the existing `decodeBambooEntry()` path; the adapter additionally checks the village-gate coordinate, inactive combat/dialog, and expected data containers.
- The two inputs must be supplied together. A region position alone does not establish player progress.

## Mapping

- region id and position -> `activeRegionId` and `position`
- game player -> `player`
- game inventory -> `inventory`
- quest, game flags, equipment, journal, event history -> namespaced `flags`
- unobserved per-region NPC/pickup state -> empty maps; no state is invented

The adapter returns `null` for invalid or mismatched inputs and otherwise delegates region/position checks and cloning to `createWorldSession()`.

## Deliberate non-goals

This is not yet a browser-storage transaction. It does not write the V1 save, verify a read-back, remove legacy keys, migrate the manual V2 save, or change runtime behavior. Those steps must be implemented separately with write/readback/failure-injection tests before the application switches its authoritative state.

All region names and fixture values are original demo data, not findings from `jin.swf`.
