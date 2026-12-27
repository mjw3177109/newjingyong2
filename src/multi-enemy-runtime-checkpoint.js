// Runtime checkpoint routing: a restored encounter must never be downgraded to world-only data.
export function persistRuntimeCheckpoint(storage, checkpoint, writers) {
  if (!checkpoint || !writers || typeof writers.saveWorldCheckpoint !== 'function' ||
      typeof writers.saveMultiEnemyWorldCheckpoint !== 'function') return false;
  if (checkpoint.encounter !== null && checkpoint.encounter !== undefined) {
    return writers.saveMultiEnemyWorldCheckpoint(storage, checkpoint);
  }
  return writers.saveWorldCheckpoint(storage, checkpoint);
}
