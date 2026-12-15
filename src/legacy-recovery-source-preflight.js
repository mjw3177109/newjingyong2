// Read-only preflight for legacy browser recovery sources.
// This module never reads, writes, or deletes Storage; callers must validate
// payload contents before committing any recovered in-memory state.
const result = (status, reason, sources) => Object.freeze({
  status, reason, preserveStoredData: true, sources: Object.freeze({ ...sources })
});

export function classifyLegacyRecoverySources(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return result('invalid', 'invalid-input', {});
  }
  const keys = ['bambooSessionPresent', 'bambooEntryPresent', 'multiEnemySessionPresent'];
  if (Object.keys(input).length !== keys.length ||
      keys.some(key => typeof input[key] !== 'boolean')) {
    return result('invalid', 'invalid-source-flags', {});
  }
  const sources = {
    bambooSession: input.bambooSessionPresent,
    bambooEntry: input.bambooEntryPresent,
    multiEnemy: input.multiEnemySessionPresent
  };
  const bambooPairComplete = sources.bambooSession && sources.bambooEntry;
  if (sources.bambooSession !== sources.bambooEntry) {
    return result('blocked', 'incomplete-bamboo-pair', sources);
  }
  if (bambooPairComplete && sources.multiEnemy) {
    return result('blocked', 'conflicting-region-and-combat-sessions', sources);
  }
  if (bambooPairComplete) {
    return result('candidate', 'bamboo-pair-requires-payload-validation', sources);
  }
  if (sources.multiEnemy) {
    return result('candidate', 'multi-enemy-pair-requires-payload-validation', sources);
  }
  return result('empty', 'no-legacy-region-or-combat-session', sources);
}
