// Atomic candidate mirror for a sequence of legacy village movement commands.
// The legacy engine remains authoritative; no storage or Canvas state is written.
import {mirrorLegacyVillageMove} from './legacy-village-move-mirror.js';

function isJsonSafe(value, seen = new Set()) {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return true;
  if (typeof value === 'number') return Number.isFinite(value);
  if (typeof value !== 'object' || seen.has(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  if (Array.isArray(value)) {
    if (prototype !== Array.prototype) return false;
    const keys = Reflect.ownKeys(value);
    if (keys.some(key => key !== 'length' &&
        (typeof key !== 'string' || !/^(0|[1-9]\d*)$/.test(key)))) return false;
    if (keys.length !== value.length + 1) return false;
    seen.add(value);
    for (let index = 0; index < value.length; index += 1) {
      const descriptor = Object.getOwnPropertyDescriptor(value, String(index));
      if (!descriptor || !descriptor.enumerable || !Object.hasOwn(descriptor, 'value') ||
          !isJsonSafe(descriptor.value, seen)) return false;
    }
    seen.delete(value);
    return true;
  }
  if (prototype !== Object.prototype && prototype !== null) return false;
  seen.add(value);
  for (const key of Reflect.ownKeys(value)) {
    if (typeof key !== 'string') return false;
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor || !descriptor.enumerable || !Object.hasOwn(descriptor, 'value') ||
        !isJsonSafe(descriptor.value, seen)) return false;
  }
  seen.delete(value);
  return true;
}

const sameSnapshot = (a, b) =>
  isJsonSafe(a) && isJsonSafe(b) && JSON.stringify(a) === JSON.stringify(b);

/**
 * Mirror an ordered list of {before, after} legacy snapshots.
 * The entire sequence is rejected if any step cannot be mirrored from the
 * previous candidate position or if adjacent snapshots are not identical.
 * No partial candidate is returned on failure.
 */
export function mirrorLegacyVillageMoveSequence(world, initialSession, steps) {
  try {
    // Validate the container itself before iteration: otherwise sparse entries,
    // symbol keys, accessors, or custom array properties could bypass snapshot checks.
    if (!isJsonSafe(initialSession) || !isJsonSafe(steps) || steps.length === 0) return null;
    let candidate = structuredClone(initialSession);
    let previousAfter = null;
    let movedCount = 0;
    for (const step of steps) {
      if (step === null || typeof step !== 'object' ||
          !Object.prototype.hasOwnProperty.call(step, 'before') ||
          !Object.prototype.hasOwnProperty.call(step, 'after') ||
          !isJsonSafe(step.before) || !isJsonSafe(step.after)) return null;
      // A movement sequence must be a single contiguous, JSON-representable history.
      // JSON.stringify alone silently drops undefined/symbol keys and normalizes NaN.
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
