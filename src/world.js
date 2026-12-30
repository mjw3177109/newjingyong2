export const WORLD = Object.freeze({ width: 10, height: 6 });

export function createWorldState() {
  return { x: 1, y: 2, steps: 0 };
}

export function moveWorld(state, direction) {
  if (!state || !Number.isInteger(state.x) || !Number.isInteger(state.y)) {
    throw new TypeError("invalid world state");
  }
  const delta = {
    up: [0, -1],
    down: [0, 1],
    left: [-1, 0],
    right: [1, 0]
  }[direction];
  if (!delta) return { ...state };
  const x = Math.max(0, Math.min(WORLD.width - 1, state.x + delta[0]));
  const y = Math.max(0, Math.min(WORLD.height - 1, state.y + delta[1]));
  return { x, y, steps: state.steps + (x !== state.x || y !== state.y ? 1 : 0) };
}
