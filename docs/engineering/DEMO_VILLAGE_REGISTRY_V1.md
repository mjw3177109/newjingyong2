# Demo Village Registry — source and validation boundary

This change adds a registry descriptor for the **existing original HTML5 demo village**, not for the original SWF game.

## Source mapping

| Registry field | Source | Verified value |
|---|---|---|
| width / height | `src/demo-data.js` | 25 × 15 |
| blocks | `src/demo-data.js` `BLOCKS` | copied as sorted coordinate strings |
| actor roster | `src/demo-data.js` `ACTORS` | elder, merchant, herb, bandit coordinates and labels |
| primary NPC | `src/demo-data.js` `ACTORS.elder` | (7, 6) |
| entry / exit | `src/region-travel.js` `VILLAGE_RETURN` / `VILLAGE_GATE` | (23, 7) / (24, 7) |

## Scope

- The descriptor is derived from existing demo source constants; it does not claim any of these names, coordinates, or interactions were extracted from `jin.swf`.
- World Registry V1 currently validates one primary NPC. The complete four-actor roster is retained in the descriptor as metadata, but the current World Session schema does **not** yet model all four actors as independently interactive NPCs/pickups.
- This PR does not wire the descriptor into Canvas runtime, alter save data, or switch state authority.
- It does not reuse SWF art, audio, scripts, or extracted media.

## Validation

`tests/demo-village-region.test.mjs` verifies dimensions, exact block-set parity, all four actor coordinates, gate coordinates, registry acceptance, walkability rejection, and detached copies.

Passing these tests establishes source parity for this demo descriptor only. It does not establish original-game map fidelity, story/event mappings, or commercial adaptation rights.
