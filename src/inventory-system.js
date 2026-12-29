export const ITEM_CATALOG = Object.freeze({
  herb: Object.freeze({ name: "止血草", kind: "consumable", stack: 99, heal: 10 }),
  bamboo_sword: Object.freeze({ name: "青竹短剑", kind: "weapon", slot: "weapon", attack: 3 }),
  iron_sword: Object.freeze({ name: "铁木长剑", kind: "weapon", slot: "weapon", stack: 1, attack: 5 }),
  cloth_vest: Object.freeze({ name: "粗布护衣", kind: "armor", slot: "armor", defense: 2 })
});

const stackLimit = (item) => item.stack ?? 1;

export function emptyInventory() {
  return { items: { herb: 1, bamboo_sword: 1, iron_sword: 1, cloth_vest: 1 }, equipment: { weapon: null, armor: null } };
}

export function validateInventory(value) {
  if (!value || typeof value !== "object" || !value.items || !value.equipment) return false;
  if (Object.keys(value.items).some((id) => !Object.hasOwn(ITEM_CATALOG, id))) return false;
  if (Object.entries(value.items).some(([id, count]) =>
    !Number.isInteger(count) || count < 0 || count > stackLimit(ITEM_CATALOG[id]))) return false;
  for (const slot of ["weapon", "armor"]) {
    const id = value.equipment[slot];
    if (id !== null && (!Object.hasOwn(ITEM_CATALOG, id) || ITEM_CATALOG[id].slot !== slot)) return false;
    // Equipped gear is part of the same ownership total, not an extra free copy.
    if (id !== null && (value.items[id] ?? 0) + 1 > stackLimit(ITEM_CATALOG[id])) return false;
  }
  return Object.keys(value.equipment).length === 2 &&
    Object.hasOwn(value.equipment, "weapon") && Object.hasOwn(value.equipment, "armor");
}

export function addItem(inventory, id, quantity = 1) {
  if (!validateInventory(inventory) || !Object.hasOwn(ITEM_CATALOG, id) ||
      !Number.isInteger(quantity) || quantity <= 0) return inventory;
  const current = inventory.items[id] ?? 0;
  if (current + quantity > stackLimit(ITEM_CATALOG[id])) return inventory;
  return { ...inventory, items: { ...inventory.items, [id]: current + quantity } };
}

export function equipItem(inventory, id) {
  if (!validateInventory(inventory) || !Object.hasOwn(ITEM_CATALOG, id) ||
      ITEM_CATALOG[id].slot == null || (inventory.items[id] ?? 0) < 1) {
    return { ok: false, inventory };
  }
  const slot = ITEM_CATALOG[id].slot;
  const previous = inventory.equipment[slot];
  if (previous === id) return { ok: false, inventory };
  const previousCount = previous ? (inventory.items[previous] ?? 0) : 0;
  if (previous && previous !== id && previousCount >= stackLimit(ITEM_CATALOG[previous])) {
    return { ok: false, inventory };
  }
  const items = { ...inventory.items, [id]: inventory.items[id] - 1 };
  if (previous && previous !== id) items[previous] = previousCount + 1;
  return {
    ok: true,
    inventory: { items, equipment: { ...inventory.equipment, [slot]: id } }
  };
}

export function useHerb(inventory, hp, maxHp = 30) {
  if (!validateInventory(inventory) || !Number.isInteger(hp) ||
      !Number.isInteger(maxHp) || hp < 0 || maxHp < 1 || hp >= maxHp ||
      (inventory.items.herb ?? 0) < 1) return { ok: false, inventory, hp };
  return {
    ok: true,
    hp: Math.min(maxHp, hp + ITEM_CATALOG.herb.heal),
    inventory: { ...inventory, items: { ...inventory.items, herb: inventory.items.herb - 1 } }
  };
}

export function equipmentBonuses(inventory) {
  if (!validateInventory(inventory)) return { attack: 0, defense: 0 };
  const weapon = inventory.equipment.weapon ? ITEM_CATALOG[inventory.equipment.weapon] : null;
  const armor = inventory.equipment.armor ? ITEM_CATALOG[inventory.equipment.armor] : null;
  return { attack: weapon?.attack ?? 0, defense: armor?.defense ?? 0 };
}
