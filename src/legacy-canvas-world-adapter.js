// Trusted adapter for the first Canvas V2 village projection.
// Unlike the low-level projection helper, this entry point never accepts an
// injected session constructor or a registry-shaped plain object.
import {createWorldSession} from './region-world-session.js';
import {validateWorldPosition} from './region-world.js';
import {projectLegacyCanvasVillage} from './legacy-canvas-world-projection.js';

export function projectTrustedLegacyCanvasVillage({
  world, game, eventHistory, techniqueProgression, regionId, regionStates,
  bambooSession = null, multiEnemySession = null
}) {
  if (!validateWorldPosition(world, {
    regionId,
    position: game?.player && {x:game.player.x, y:game.player.y}
  })) return null;

  return projectLegacyCanvasVillage({
    game,
    eventHistory,
    techniqueProgression,
    regionId,
    regionStates,
    bambooSession,
    multiEnemySession,
    createSession: input => createWorldSession(world, input)
  });
}
