import { DEMO_TECHNIQUES, resolveDemoTechnique } from './demo-technique-rules.js';

// Progression for the original HTML5 demo only. This is not source-game data.
const ids = Object.freeze(Object.keys(DEMO_TECHNIQUES));

export function createDemoTechniqueProgression(learned = []) {
  if (!Array.isArray(learned)) return null;
  // Array#some skips sparse slots. Normalize first so holes become explicit
  // undefined values and cannot survive validation or enter a cast snapshot.
  const normalized = Array.from(learned);
  if (normalized.some(id => typeof id !== 'string' || !Object.hasOwn(DEMO_TECHNIQUES, id)) ||
      new Set(normalized).size !== normalized.length) return null;
  return Object.freeze({ learned: Object.freeze(normalized) });
}

export function learnDemoTechnique(progression, techniqueId) {
  if (!progression || !Array.isArray(progression.learned) ||
      progression.learned.some(id => !ids.includes(id)) ||
      typeof techniqueId !== 'string' ||
      !Object.hasOwn(DEMO_TECHNIQUES, techniqueId) ||
      progression.learned.includes(techniqueId)) return null;
  return createDemoTechniqueProgression([...progression.learned, techniqueId]);
}

export function castLearnedDemoTechnique(progression, snapshot, techniqueId) {
  // Re-validate the complete state at the cast boundary; callers can forge or
  // mutate plain objects even when normal constructors return frozen values.
  const validatedProgression = createDemoTechniqueProgression(progression?.learned);
  if (!validatedProgression || !validatedProgression.learned.includes(techniqueId)) return null;
  const result = resolveDemoTechnique(snapshot, techniqueId);
  if (!result) return null;
  return Object.freeze({
    progression: validatedProgression,
    result,
    nextSnapshot: Object.freeze({
      ...snapshot,
      playerMp: result.remainingMp,
      enemyHp: result.remainingEnemyHp
    })
  });
}
