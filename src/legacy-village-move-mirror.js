// Candidate-only mirror for one successful legacy village movement command.
// Legacy state remains authoritative; this module never writes storage or Canvas state.
import {validateWorldPosition} from './region-world.js';

const isRecord = value => value !== null && typeof value === 'object' &&
  !Array.isArray(value) &&
  (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
const clone = value => structuredClone(value);
const same = (a,b) => JSON.stringify(a) === JSON.stringify(b);
const positionOf = state => ({x:state.player.x,y:state.player.y});
const withoutPosition = state => {
  const copy = clone(state);
  delete copy.player.x;
  delete copy.player.y;
  return copy;
};

/**
 * Mirror a legacy move result into a candidate World Session.
 * Returns null on any mismatch/invalid input. A blocked legacy move returns an
 * unchanged candidate with moved:false. The visible game must continue using
 * legacyAfter; callers must not apply this candidate as authoritative state.
 */
export function mirrorLegacyVillageMove(world, session, legacyBefore, legacyAfter) {
  try {
    if (!isRecord(session) || session.schemaVersion !== 1 ||
        session.activeRegionId !== 'qingzhu-village' || !isRecord(session.position) ||
        !isRecord(session.flags) || !isRecord(session.flags.gameFlags) ||
        !isRecord(legacyBefore) || !isRecord(legacyAfter) ||
        !isRecord(legacyBefore.player) || !isRecord(legacyAfter.player) ||
        !isRecord(legacyBefore.flags) || !isRecord(legacyAfter.flags) ||
        legacyBefore.combat !== null || legacyBefore.dialog !== '' ||
        legacyAfter.combat !== null || legacyAfter.dialog !== '') return null;

    const before = positionOf(legacyBefore);
    const after = positionOf(legacyAfter);
    if (!same(session.position,before) || !same(session.flags.gameFlags,legacyBefore.flags) ||
        !same(withoutPosition(legacyBefore),withoutPosition(legacyAfter)) ||
        !validateWorldPosition(world,{regionId:session.activeRegionId,position:before,flags:legacyBefore.flags})) return null;

    const dx = after.x-before.x, dy = after.y-before.y;
    if (Math.abs(dx)+Math.abs(dy) === 0) return {session:clone(session),moved:false};
    if (Math.abs(dx)+Math.abs(dy) !== 1 ||
        !validateWorldPosition(world,{regionId:session.activeRegionId,position:after,flags:legacyAfter.flags})) return null;

    const candidate = clone(session);
    candidate.position = after;
    return {session:candidate,moved:true};
  } catch {
    return null;
  }
}
