// Atomic candidate mirror for a sequence of legacy village movement commands.
// The legacy engine remains authoritative; no storage or Canvas state is written.
import {mirrorLegacyVillageMove} from './legacy-village-move-mirror.js';

const sameSnapshot = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Mirror an ordered list of {before, after} legacy snapshots.
 * The entire sequence is rejected if any step cannot be mirrored from the
 * previous candidate position or if adjacent snapshots are not identical.
 * No partial candidate is returned on failure.
 */
export function mirrorLegacyVillageMoveSequence(world, initialSession, steps) {
  try {
    if (!Array.isArray(steps) || steps.length === 0) return null;
    let candidate = structuredClone(initialSession);
    let previousAfter = null;
    let movedCount = 0;
    for (const step of steps) {
      if (step === null || typeof step !== 'object' ||
          !Object.prototype.hasOwnProperty.call(step, 'before') ||
          !Object.prototype.hasOwnProperty.call(step, 'after')) return null;
      // A movement sequence must be a single contiguous legacy history.
      // Matching only coordinates would allow inventory/quest/combat state
      // to change silently between movement snapshots.
      if (previousAfter !== null && !sameSnapshot(previousAfter, step.before)) return null;
      const mirrored = mirrorLegacyVillageMove(world, candidate, step.before, step.after);
      if (!mirrored) return null;
      candidate = mirrored.session;
      previousAfter = structuredClone(step.after);
      if (mirrored.moved) movedCount += 1;
    }
    return {session: candidate, movedCount, stepCount: steps.length};
  } catch {
    return null;
  }
}
