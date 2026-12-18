// Read-only projection of the original HTML5 demo village into a trusted World Session.
// The registry is authored by this repository; no coordinates are sourced from jin.swf.
import {createWorldSession} from './region-world-session.js';
import {validateWorldPosition} from './region-world.js';

const isRecord = value => value !== null && typeof value === 'object' &&
  !Array.isArray(value) &&
  (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);

export function projectTrustedVillageSession({
  world, state, eventHistory, techniqueProgression, regionStates = {}
}) {
  try {
    // This adapter intentionally handles only the idle village. Region travel,
    // dialog, combat and separately persisted encounters require their own adapters.
    if (!isRecord(state) || state.combat !== null || state.dialog !== '' ||
        !isRecord(state.player) || !Number.isInteger(state.player.x) ||
        !Number.isInteger(state.player.y) || !Array.isArray(state.inventory) ||
        typeof state.quest !== 'string' || !isRecord(state.flags) ||
        typeof state.flags.herbTaken !== 'boolean' ||
        typeof state.flags.banditBeaten !== 'boolean' ||
        !isRecord(state.equipment) || !Array.isArray(state.journal) ||
        !isRecord(eventHistory) || !isRecord(techniqueProgression) ||
        !Array.isArray(techniqueProgression.learned) || !isRecord(regionStates)) return null;

    const position = {x:state.player.x,y:state.player.y};
    const regionId = 'qingzhu-village';
    if (!validateWorldPosition(world,{regionId,position,flags:state.flags})) return null;
    const player = structuredClone(state.player);
    delete player.x;
    delete player.y;

    return createWorldSession(world,{
      regionId,position,player,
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
      combat:null,dialog:''
    });
  } catch {
    return null;
  }
}
