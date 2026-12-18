// Atomic candidate mirror for a sequence of legacy village movement commands.
// The legacy engine remains authoritative; no storage or Canvas state is written.
import {mirrorLegacyVillageMove} from './legacy-village-move-mirror.js';

/**
 * Mirror an ordered list of {before, after} legacy snapshots.
 * The entire sequence is rejected if any step cannot be mirrored from the
 * previous candidate position. No partial candidate is returned on failure.
 */
export function mirrorLegacyVillageMoveSequence(world, initialSession, steps) {
  try {
    if (!Array.isArray(steps) || steps.length === 0) return null;
    let candidate = structuredClone(initialSession);
    let movedCount = 0;
    for (const step of steps) {
      if (step === null || typeof step !== 'object' ||
          !Object.prototype.hasOwnProperty.call(step, 'before') ||
          !Object.prototype.hasOwnProperty.call(step, 'after')) return null;
      const mirrored = mirrorLegacyVillageMove(world, candidate, step.before, step.after);
      if (!mirrored) return null;
      candidate = mirrored.session;
      if (mirrored.moved) movedCount += 1;
    }
    return {session: candidate, movedCount, stepCount: steps.length};
  } catch {
    return null;
  }
}
