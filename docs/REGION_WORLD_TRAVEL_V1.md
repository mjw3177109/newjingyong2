# Cross-region travel transaction V1

This module adds a pure transition boundary for the original HTML5 demo world. It does not read or claim any map, story, character, or combat data from jin.swf.

## Contract

- A session must identify a registered source region and integer position.
- Travel is accepted only at that region's declared exit link.
- Travel is rejected during combat or dialogue.
- The target region must validate and the arrival coordinate must equal its declared entry.
- The returned session is a detached snapshot. Only regionId and position change; player resources, inventory, flags, and other session fields are preserved.
- The caller remains responsible for committing/persisting the returned snapshot only after its own save transaction succeeds.

## Verification

`tests/region-world-travel.test.mjs` covers successful travel and state preservation, invalid location/region, combat/dialogue gates, and snapshot isolation.

All region names and coordinates used in these tests are original demo data. They are not source-SWF findings and do not count as original-game reconstruction progress.
