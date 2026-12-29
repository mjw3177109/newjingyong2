import { ITEM_CATALOG, validateInventory } from "./inventory-system.js";

const SLOTS = Object.freeze({ weapon: null, armor: null });

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

/**
 * Convert a legacy display-name inventory only through an explicit, reviewed map.
 * Every source entry is either counted in the new inventory or retained in quarantine.
 * This function does not infer item equivalence and never equips an item.
 */
export function migrateLegacyInventory(legacyItems, approvedMappings = {}) {
  if (!Array.isArray(legacyItems) || !isRecord(approvedMappings)) return null;

  for (const [legacyName, itemId] of Object.entries(approvedMappings)) {
    if (!legacyName.trim() || typeof itemId !== "string" ||
        !Object.hasOwn(ITEM_CATALOG, itemId)) return null;
  }

  const inventory = { items: {}, equipment: { ...SLOTS } };
  const quarantined = [];
  let migratedCount = 0;

  for (let index = 0; index < legacyItems.length; index += 1) {
    const legacyName = legacyItems[index];
    if (typeof legacyName !== "string" || legacyName.length === 0) {
      quarantined.push({ index, reason: "invalid-item", valueType: typeof legacyName });
      continue;
    }

    // Never accept inherited Object.prototype properties as reviewed mappings.
    if (!Object.hasOwn(approvedMappings, legacyName)) {
      quarantined.push({ index, reason: "unmapped", value: legacyName });
      continue;
    }
    const itemId = approvedMappings[legacyName];

    const count = (inventory.items[itemId] ?? 0) + 1;
    const limit = ITEM_CATALOG[itemId].stack ?? 1;
    if (count > limit) {
      quarantined.push({ index, reason: "stack-limit", value: legacyName });
      continue;
    }

    inventory.items[itemId] = count;
    migratedCount += 1;
  }

  if (!validateInventory(inventory)) return null;
  return Object.freeze({
    version: 1,
    inventory: Object.freeze({
      items: Object.freeze({ ...inventory.items }),
      equipment: Object.freeze({ ...inventory.equipment })
    }),
    quarantined: Object.freeze(quarantined.map((entry) => Object.freeze(entry))),
    migratedCount,
    complete: quarantined.length === 0
  });
}
