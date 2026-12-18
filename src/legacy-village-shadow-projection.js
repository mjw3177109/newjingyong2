// Read-only adapter from the original HTML5 demo's village state to World Session.
// This is a shadow projection only: it never mutates state or touches browser storage.
import {createWorldSession} from './region-world-session.js';

const isRecord = value => value !== null && typeof value === 'object' &&
  !Array.isArray(value) &&
  (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);

export function projectLegacyVillageState({
  world, regionId, state, eventHistory, techniqueProgression, regionStates = {},
  bambooSession = null, multiEnemyEncounter = null
}) {
  try {
    // These independently persisted modes are deliberately outside the village projection.
    if (bambooSession !== null || multiEnemyEncounter !== null ||
        !isRecord(state) || state.combat !== null || state.dialog !== '' ||
        !isRecord(state.player) || !Number.isInteger(state.player.x) ||
        !Number.isInteger(state.player.y) || !Array.isArray(state.inventory) ||
        typeof state.quest !== 'string' || !isRecord(state.flags) ||
        !isRecord(state.equipment) || !Array.isArray(state.journal) ||
        !isRecord(eventHistory) || !isRecord(techniqueProgression) ||
        !Array.isArray(techniqueProgression.learned) || !isRecord(regionStates)) return null;

    const player = structuredClone(state.player);
    const position = {x:player.x,y:player.y};
    delete player.x;
    delete player.y;

    return createWorldSession(world, {
      regionId,
      position,
      player,
      inventory:structuredClone(state.inventory),
      flags:{
        quest:state.quest,
        gameFlags:structuredClone(state.flags),
        equipment:structuredClone(state.equipment),
        journal:structuredClone(state.journal),
        eventHistory:structuredClone(eventHistory),
        techniqueProgression:structuredClone(techniqueProgression)
      },
      regionStates:structuredClone(regionStates),
      combat:null,
      dialog:''
    });
  } catch {
    return null;
  }
}
