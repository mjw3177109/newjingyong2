// Pure first-stage projection from the original Canvas V2 village save.
// This deliberately rejects region sessions and active combat; those require
// their own paired-checkpoint transaction and are not silently flattened.
import {createLegacyWorldExtension} from './legacy-world-extension-sidecar.js';

const isRecord = value => value !== null && typeof value === 'object' &&
  !Array.isArray(value) && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
const clone = value => {
  try { return structuredClone(value); } catch { return null; }
};
const exactKeys = (value, keys) => isRecord(value) &&
  Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));

const GAME_KEYS = ['version','player','quest','inventory','flags','equipment','combat','dialog','journal'];
const PLAYER_KEYS = ['x','y','hp','maxHp','mp','maxMp','silver'];

export function projectLegacyCanvasVillage({
  game, eventHistory, techniqueProgression, regionId, regionStates,
  createSession, validatePosition, bambooSession = null, multiEnemySession = null
}) {
  if (!exactKeys(game, GAME_KEYS) || !exactKeys(game.player, PLAYER_KEYS) ||
      !['unstarted','active','completed'].includes(game.quest) ||
      !Array.isArray(game.inventory) || !isRecord(game.flags) ||
      !isRecord(game.equipment) || !Array.isArray(game.journal) ||
      !isRecord(eventHistory) || !isRecord(techniqueProgression) ||
      typeof regionId !== 'string' || !regionId.trim() ||
      !isRecord(regionStates) || typeof createSession !== 'function' ||
      typeof validatePosition !== 'function' ||
      game.combat !== null || game.dialog !== '' ||
      bambooSession !== null || multiEnemySession !== null) return null;

  const p = game.player;
  for (const key of ['x','y','hp','maxHp','mp','maxMp','silver']) {
    if (!Number.isSafeInteger(p[key]) || p[key] < 0) return null;
  }
  if (p.maxHp < 1 || p.hp > p.maxHp || p.mp > p.maxMp) return null;
  const position = {x:p.x,y:p.y};
  // Coordinates are meaningful only inside a registered region. The caller
  // must bind this projection to the real World Registry, not trust a regionId
  // and arbitrary integers supplied by a legacy save.
  try {
    if (validatePosition({regionId, position, regionStates:clone(regionStates)}) !== true) return null;
  } catch {
    return null;
  }
  const player = {
    hp:p.hp, maxHp:p.maxHp, mp:p.mp, maxMp:p.maxMp, silver:p.silver
  };
  const inventory = clone(game.inventory);
  const flags = clone({quest:game.quest, legacy:game.flags});
  const states = clone(regionStates);
  const extension = createLegacyWorldExtension({
    equipment:game.equipment,
    journal:game.journal,
    eventHistory,
    techniqueProgression
  });
  if (!inventory || !flags || !states || !extension) return null;

  let worldSession;
  try {
    worldSession = createSession({
      regionId, position, player, inventory, flags, regionStates:states,
      combat:null, dialog:''
    });
  } catch {
    return null;
  }
  if (!isRecord(worldSession)) return null;

  // Validate the constructor result against the exact projection request.
  // A merely cloneable object is not proof that the requested state survived.
  const safeWorldSession = clone(worldSession);
  const expectedKeys = ['schemaVersion','activeRegionId','position','player','inventory','flags','regionStates'];
  const sameJson = (left, right) => {
    try { return JSON.stringify(left) === JSON.stringify(right); } catch { return false; }
  };
  if (!isRecord(safeWorldSession) ||
      Object.keys(safeWorldSession).length !== expectedKeys.length ||
      !expectedKeys.every(key => Object.hasOwn(safeWorldSession, key)) ||
      safeWorldSession.schemaVersion !== 1 ||
      safeWorldSession.activeRegionId !== regionId ||
      !sameJson(safeWorldSession.position, position) ||
      !sameJson(safeWorldSession.player, player) ||
      !sameJson(safeWorldSession.inventory, inventory) ||
      !sameJson(safeWorldSession.flags, flags) ||
      !sameJson(safeWorldSession.regionStates, states)) return null;
  return {worldSession:safeWorldSession, extension};
}
