// Atomic cross-region transition for original demo worlds only.
// Preserves unrelated player/session fields; caller persists the returned snapshot.
import {getWorldRegion, resolveWorldExit} from './region-world.js';
import {validateRegion} from './bamboo-pass.js';

const clone = value => structuredClone(value);

export function travelWorldSession(world, session) {
  if (!session || typeof session !== 'object' || Array.isArray(session) ||
      session.combat || session.dialog ||
      typeof session.regionId !== 'string' ||
      !session.position || !Number.isInteger(session.position.x) ||
      !Number.isInteger(session.position.y)) return null;

  const source = getWorldRegion(world, session.regionId);
  if (!source || !validateRegion(source)) return null;

  const destination = resolveWorldExit(world, session.regionId, session.position);
  if (!destination) return null;

  const target = getWorldRegion(world, destination.regionId);
  if (!target || !validateRegion(target) ||
      destination.position.x !== target.entry.x ||
      destination.position.y !== target.entry.y) return null;

  const next = clone(session);
  next.regionId = destination.regionId;
  next.position = {...destination.position};
  return next;
}
