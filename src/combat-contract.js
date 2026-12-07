// Shared, dependency-free rules used by the engine and demo technique adapter.
// Keep this module free of imports from engine.js to prevent an ES module cycle.
export const SAVE_VERSION = 3;
export const DEMO_SWORD = '竹纹短剑';
export const attackDamage = state => 12 + (state.equipment?.weapon === DEMO_SWORD ? 4 : 0);
