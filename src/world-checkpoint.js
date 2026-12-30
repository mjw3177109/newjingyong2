import { createWorldState, WORLD } from "./world.js";

export const WORLD_CHECKPOINT_KEY = "jianghu-demo-world-v1";

export function restoreWorldCheckpoint(storage) {
  if (!storage) return createWorldState();
  try {
    const raw = storage.getItem(WORLD_CHECKPOINT_KEY);
    if (raw === null) return createWorldState();
    const value = JSON.parse(raw);
    if (value?.version !== 1 ||
        !Number.isInteger(value.x) || value.x < 0 || value.x >= WORLD.width ||
        !Number.isInteger(value.y) || value.y < 0 || value.y >= WORLD.height ||
        !Number.isSafeInteger(value.steps) || value.steps < 0) {
      return createWorldState();
    }
    return { x: value.x, y: value.y, steps: value.steps };
  } catch {
    return createWorldState();
  }
}

export function persistWorldCheckpoint(storage, state) {
  if (!storage ||
      !Number.isInteger(state?.x) || state.x < 0 || state.x >= WORLD.width ||
      !Number.isInteger(state?.y) || state.y < 0 || state.y >= WORLD.height ||
      !Number.isSafeInteger(state?.steps) || state.steps < 0) {
    throw new TypeError("world checkpoint unavailable or invalid");
  }
  storage.setItem(WORLD_CHECKPOINT_KEY, JSON.stringify({
    version: 1,
    x: state.x,
    y: state.y,
    steps: state.steps
  }));
  return true;
}
