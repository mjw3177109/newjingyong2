# Inventory default stack limit regression

Date: 2026-12-28

## Finding

The inventory catalog omitted an explicit `stack` value for `bamboo_sword` and
`cloth_vest`. The previous validator and pickup path compared counts against
`undefined`; JavaScript numeric comparisons with `undefined` do not enforce a
limit. As a result, those equipment entries could be accumulated beyond the
intended single-item default.

## Minimal fix

- Treat an omitted catalog stack as a limit of one.
- Apply the same helper to inventory validation, item pickup, and returning
  previously equipped gear during a swap.
- Check equipment identifiers with own-property validation before reading slots.

## Regression coverage

The added Node tests verify that a second bamboo sword or cloth vest is rejected,
a forged inventory with a count of two is invalid, and a normal weapon swap
still returns the previous weapon.

## Evidence boundary

This is an HTML5 inventory rule fix using the project's original demo item
catalog. It does not assert any item names, stack sizes, or equipment rules
from `jin.swf`. No SWF artwork, audio, script text, or recognizable assets are
used.
