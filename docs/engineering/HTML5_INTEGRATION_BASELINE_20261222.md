# HTML5 Integration Baseline — 2026-12-22

## Purpose

Record a reproducible integration boundary before combining the many small feature branches. This document is an engineering inventory, not a claim that the full RPG or original-game parity is complete.

## Verified repository facts

- Default branch: `main`, HEAD observed as `f960b9a7405faca04ca313606ab1b236d85ed4bf`.
- `main` does not contain `package.json` (GitHub Contents API returned 404).
- The HTML5 foundation exists on `feature/html5-qstyle-foundation`.
- Its `package.json` identifies `jianghu-q-html5` v0.1.0, ES modules, Node >=18.
- Commands: `npm run dev` starts Python's HTTP server on port 5173; `npm run check` runs syntax checks and Node's test runner.
- The branch contains `.github/workflows/validate.yml`; it runs on pushes to `main` and `feature/**`, on pull requests, and by manual dispatch.
- The workflow has separate HTML5 Node, Chromium browser, and SWF inventory jobs. The SWF job includes a source-free IF 6607 static audit and explicit assertions that condition-stack origin, assignment-stack origin, runtime reachability, and verified story-event count remain unknown/zero.
- `src/demo-data.js` explicitly labels its Qingzhu village, NPCs, herb, trialist and quest as an independent original demonstration, not extracted SWF data.
- `src/main.js` currently owns the live Canvas state and manual save/load path. It validates and round-trips the main checkpoint, separately guards the bamboo-region entry/session keys, and refuses to load an orphaned region session without its matching validated entry checkpoint.

## Integration constraints

1. Do not merge the foundation branch wholesale into `main` as an incidental side effect of a documentation or SWF-audit PR.
2. Do not replace the current Canvas authority or V2 manual-save checkpoint with a parallel World Session bootstrap until parity tests prove save/load, reload, cancellation, quota failure, and bamboo-region recovery.
3. Integrate one vertical slice at a time: NPC interaction -> quest state -> pickup -> battle -> reward -> save/reload.
4. Keep the demo-world data and all demo dialogue/mechanics explicitly labelled original. Never use it as evidence of original-game story, map, event, or combat data.
5. Preserve new Q-style art and avoid copying SWF art, audio, or recognizable extracted assets.
6. Keep protected story content out of commercial distribution until adaptation and distribution rights are confirmed.

## Next implementation gate

Before opening a runtime integration PR:
- choose a single integration branch based on the HTML5 foundation;
- compare each candidate feature branch against that exact base and list changed paths;
- identify the authoritative state owner for every field;
- run `npm run check` and the actual Chromium workflow from the integration branch;
- verify that manual save/load and bamboo entry recovery remain unchanged;
- only then add the next gameplay vertical slice.

## Current evidence limits

- No original story event has been semantically verified in this record.
- IF 6607 remains static-only: instruction offsets and Push type codes are evidence, but variable names/values, condition-stack origin, branch effects, and runtime reachability remain unknown.
- No original map, NPC condition, quest gate, item value, or battle balance is claimed here.
- This document does not establish that the current environment re-ran FFDec or downloaded a fresh SWF artifact during this run.
