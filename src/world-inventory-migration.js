const WORLD_QUEST_TO_INVENTORY = Object.freeze({
  "not-started": "unstarted",
  accepted: "active",
  // item-found is an active quest milestone. Preserve the exact milestone in
  // worldProgress.questStage instead of collapsing it into the inventory enum.
  "item-found": "active",
  completed: "completed"
});

function validWorldSnapshot(snapshot) {
  const world = snapshot?.world;
  const interaction = snapshot?.interaction;
  return Boolean(world && Number.isInteger(world.x) && world.x >= 0
    && Number.isInteger(world.y) && world.y >= 0
    && Number.isInteger(world.steps) && world.steps >= 0
    && interaction && typeof interaction.quest === "string");
}

function validInventoryState(state) {
  return Boolean(state?.player && Number.isInteger(state.player.x) && state.player.x >= 0
    && Number.isInteger(state.player.y) && state.player.y >= 0
    && ["unstarted", "active", "completed"].includes(state.quest));
}

/**
 * Reconcile two independently persisted demo snapshots without writing storage.
 * A caller must supply an explicit coordinate mapper after proving both runtimes
 * use compatible world definitions. Quest milestones remain in worldProgress.
 */
export function reconcileWorldInventorySnapshots({
  worldSnapshot,
  inventoryState,
  mapWorldCoordinates
} = {}) {
  if (!worldSnapshot && !inventoryState) return { status: "missing-both" };
  if (!worldSnapshot) {
    return validInventoryState(inventoryState)
      ? { status: "inventory-only", state: inventoryState }
      : { status: "invalid-inventory" };
  }
  if (!inventoryState) {
    return validWorldSnapshot(worldSnapshot)
      ? { status: "world-only", world: worldSnapshot }
      : { status: "invalid-world" };
  }
  if (!validWorldSnapshot(worldSnapshot)) return { status: "invalid-world" };
  if (!validInventoryState(inventoryState)) return { status: "invalid-inventory" };
  if (typeof mapWorldCoordinates !== "function") return { status: "coordinate-map-required" };

  const mappedQuest = WORLD_QUEST_TO_INVENTORY[worldSnapshot.interaction.quest];
  if (!mappedQuest) {
    return {
      status: "unsupported-world-quest",
      quest: worldSnapshot.interaction.quest
    };
  }

  let coordinates;
  try {
    coordinates = mapWorldCoordinates({
      x: worldSnapshot.world.x,
      y: worldSnapshot.world.y
    });
  } catch {
    return { status: "coordinate-map-failed" };
  }
  if (!coordinates || !Number.isInteger(coordinates.x) || coordinates.x < 0
      || !Number.isInteger(coordinates.y) || coordinates.y < 0) {
    return { status: "coordinate-map-failed" };
  }

  if (coordinates.x !== inventoryState.player.x || coordinates.y !== inventoryState.player.y) {
    return { status: "coordinate-conflict" };
  }
  if (mappedQuest !== inventoryState.quest) return { status: "quest-conflict" };

  return {
    status: "ready",
    state: inventoryState,
    worldProgress: Object.freeze({
      steps: worldSnapshot.world.steps,
      message: worldSnapshot.interaction.message,
      questStage: worldSnapshot.interaction.quest
    })
  };
}

/**
 * Build a serializable candidate envelope after reconciliation.
 * This deliberately does not write storage or replace either legacy key.
 */
export function createUnifiedSessionCandidate(input = {}) {
  const reconciled = reconcileWorldInventorySnapshots(input);
  if (reconciled.status !== "ready") return reconciled;
  try {
    const envelope = {
      schemaVersion: 1,
      kind: "jianghu-session-candidate",
      inventoryState: JSON.parse(JSON.stringify(reconciled.state)),
      worldProgress: JSON.parse(JSON.stringify(reconciled.worldProgress))
    };
    return { status: "candidate-ready", envelope };
  } catch {
    return { status: "non-serializable-state" };
  }
}
