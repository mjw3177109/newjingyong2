// Atomic cross-region transition for original demo worlds only.
// Supports both the legacy regionId session and authoritative World Session V1.
// The caller persists the returned snapshot only after its own save transaction.
import {getWorldRegion, resolveWorldExit} from './region-world.js';
import {validateRegion} from './bamboo-pass.js';

const clone = value => structuredClone(value);

export function travelWorldSession(world, session) {
  if (!session || typeof session !== 'object' || Array.isArray(session) ||
      session.combat || session.dialog ||
      !session.position || !Number.isInteger(session.position.x) ||
      !Number.isInteger(session.position.y)) return null;

  const isWorldV1 = session.schemaVersion === 1;
  if (isWorldV1 && typeof session.activeRegionId !== 'string') return null;
  if (!isWorldV1 && typeof session.regionId !== 'string') return null;
  if (isWorldV1 && session.regionId !== undefined &&
      session.regionId !== session.activeRegionId) return null;

  const sourceRegionId = isWorldV1 ? session.activeRegionId : session.regionId;
  const source = getWorldRegion(world, sourceRegionId);
  if (!source || !validateRegion(source)) return null;

  const destination = resolveWorldExit(world, sourceRegionId, session.position);
  if (!destination) return null;

  const target = getWorldRegion(world, destination.regionId);
  if (!target || !validateRegion(target) ||
      destination.position.x !== target.entry.x ||
      destination.position.y !== target.entry.y) return null;

  // Invalid/non-cloneable snapshots must fail closed, not interrupt the caller.
  let next;
  try {
    next = clone(session);
  } catch {
    return null;
  }

  if (isWorldV1) next.activeRegionId = destination.regionId;
  else next.regionId = destination.regionId;
  next.position = {...destination.position};
  return next;
}
