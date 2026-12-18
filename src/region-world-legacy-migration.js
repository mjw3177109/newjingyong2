// Explicit migration adapter for the two validated legacy bamboo checkpoints.
// It performs no storage reads/writes and never deletes legacy keys.
import {normalizeBambooCheckpoint} from './bamboo-checkpoint.js';
import {VILLAGE_GATE} from './region-travel.js';
import {createWorldSession} from './region-world-session.js';

const isRecord = value => value !== null && typeof value === 'object' &&
  !Array.isArray(value) && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);

export function migrateBambooCheckpointsToWorldSession(world, regionSession, villageCheckpoint) {
  const region = normalizeBambooCheckpoint(regionSession);
  if (!region || region.regionId !== 'bamboo-pass' || !isRecord(villageCheckpoint) ||
      !isRecord(villageCheckpoint.game) || !isRecord(villageCheckpoint.game.player) ||
      !isRecord(villageCheckpoint.eventHistory) || !isRecord(villageCheckpoint.techniqueProgression) ||
      villageCheckpoint.game.combat || villageCheckpoint.game.dialog ||
      villageCheckpoint.game.player.x !== VILLAGE_GATE.x ||
      villageCheckpoint.game.player.y !== VILLAGE_GATE.y ||
      !Array.isArray(villageCheckpoint.game.inventory) || !isRecord(villageCheckpoint.game.flags)) return null;

  const game = villageCheckpoint.game;
  // Position belongs to the region session, not the village checkpoint's player coordinates.
  const {x: _villageX, y: _villageY, ...playerProgress} = game.player;
  return createWorldSession(world, {
    regionId: region.regionId,
    position: region.position,
    player: playerProgress,
    inventory: game.inventory,
    flags: {
      quest: game.quest,
      gameFlags: game.flags,
      equipment: game.equipment,
      journal: game.journal,
      eventHistory: villageCheckpoint.eventHistory,
      techniqueProgression: villageCheckpoint.techniqueProgression
    },
    regionStates: {}
  });
}
