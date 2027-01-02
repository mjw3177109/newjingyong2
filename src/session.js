const QUEST_STATES = new Set(["not-started", "accepted", "item-found", "completed"]);
const MAX_SESSION_BYTES = 4096;

function validWorld(world) {
  return world && typeof world === "object" &&
    Object.keys(world).sort().join(",") === "steps,x,y" &&
    Number.isInteger(world.x) && world.x >= 0 && world.x < 10 &&
    Number.isInteger(world.y) && world.y >= 0 && world.y < 6 &&
    Number.isSafeInteger(world.steps) && world.steps >= 0;
}

function validInteraction(interaction) {
  return interaction && typeof interaction === "object" &&
    Object.keys(interaction).sort().join(",") === "message,quest" &&
    QUEST_STATES.has(interaction.quest) &&
    typeof interaction.message === "string" &&
    interaction.message.length <= 240;
}

export function encodeExplorationSession(world, interaction) {
  if (!validWorld(world) || !validInteraction(interaction)) return null;
  const encoded = JSON.stringify({ version: 1, world, interaction });
  return encoded.length <= MAX_SESSION_BYTES ? encoded : null;
}

export function decodeExplorationSession(encoded) {
  if (typeof encoded !== "string" || encoded.length === 0 || encoded.length > MAX_SESSION_BYTES) return null;
  try {
    const value = JSON.parse(encoded);
    if (!value || typeof value !== "object" ||
        Object.keys(value).sort().join(",") !== "interaction,version,world" ||
        value.version !== 1 || !validWorld(value.world) || !validInteraction(value.interaction)) return null;
    return Object.freeze({
      world: Object.freeze({ ...value.world }),
      interaction: Object.freeze({ ...value.interaction })
    });
  } catch {
    return null;
  }
}
