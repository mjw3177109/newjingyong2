# Bamboo Persistent Quarantine v1

## Scope

This branch adds a small storage primitive for a persistent fail-closed marker after an unrecoverable Bamboo checkpoint/session write or rollback. It is deliberately not wired into Canvas startup yet.

## Contract

- Marker key: `jianghu-q:bamboo-recovery-quarantine:v1`.
- Only allowlisted reason codes and a non-negative safe-integer timestamp are stored; no save payload, dialogue, source SWF data, or user content is copied into the marker.
- A malformed marker, Storage read error, unavailable Storage, or failed write/read-back returns `blocked`.
- A valid absent marker returns `clear` without changing Storage.
- The module intentionally has no clear/delete API. Clearing must be a separate reviewed recovery operation after backup and validation.
- This primitive does not itself block app startup. The next integration step must call the read check before any legacy loader, Canvas initialization, or new-game fallback.

## Verification

Node tests cover cross-instance persistence, absent marker, malformed marker preservation, read failure, write failure, and invalid reason rejection. The repository CI must execute them before this branch is considered accepted.

## Explicit limitations

This is not an ACID transaction, encryption, backup, or complete recovery UI. Browser storage can be cleared by the user/browser and quota/privacy modes can prevent writes. If persistence fails at the exact moment quarantine is needed, the existing in-memory runtime lock remains the only available guard for that document; do not claim cross-refresh protection in that case.
