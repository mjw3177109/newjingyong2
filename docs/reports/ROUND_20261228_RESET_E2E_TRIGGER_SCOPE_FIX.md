# 2026-12-28 Reset E2E workflow trigger scope correction

## Finding

The reset/storage-failure browser test was committed on
`fix/reset-clears-checkpoint-v1-20261228`, but the workflow
`.github/workflows/mainline-inventory-browser.yml` only listened for Push on
`feature/inventory-canvas-checkpoint-v1-20261228` and Pull Requests targeting
`main`.

PR #176 is stacked: its head is the reset-fix branch and its base is
`feature/inventory-canvas-checkpoint-v1-20261228`. Therefore the workflow's
branch filters excluded both the branch Push and the PR target. The absence of
a run for head `632d98d2599fd3def174ed520c8597c45b94888d` was a workflow
trigger configuration gap, not a passing test.

## Minimal correction

Commit `fa06dcccd9d729efb40fd89e04991e2628960c86` updates the workflow to:
- run Push on the reset-fix branch as well as the inventory integration branch;
- run Pull Request checks targeting the inventory integration branch as well
  as main;
- retain path filters for the game entry, source, browser test, and workflow.

## Validation boundary

The correction has been committed to the PR #176 head branch. A new Actions
run for the corrected head must complete before the reset failure-path test is
called CI-verified. No CI pass is claimed in this report.

## Scope and rights

No main mutation or merge. Tests continue to use the original HTML5 demo
fixture. No SWF-derived story, names, art, audio, or values are introduced.
Original story semantic verification remains 0 events; IF 6607 remains an
unverified structural candidate. No commercial publication of third-party
protected story content before adaptation/publication rights are confirmed.
