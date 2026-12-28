export const ITEM_CATALOG = Object.freeze({
  herb: Object.freeze({ name: "止血草", kind: "consumable", stack: 99, heal: 10 }),
  bamboo_sword: Object.freeze({ name: "青竹短剑", kind: "weapon", slot: "weapon", attack: 3 }),
  cloth_vest: Object.freeze({ name: "粗布护衣", kind: "armor", slot: "armor", defense: 2 })
});

export function emptyInventory() {
  return { items: { herb: 1, bamboo_sword: 1, cloth_vest: 1 }, equipment: { weapon: null, armor: null } };
}

export function validateInventory(value) {
  if (!value || typeof value !== "object" || !value.items || !value.equipment) return false;
  if (Object.keys(value.items).some((id) => !(id in ITEM_CATALOG))) return false;
  if (Object.entries(value.items).some(([id, count]) =>
    !Number.isInteger(count) || count < 0 || count > (ITEM_CATALOG[id]?.stack ?? 1))) return false;
  for (const slot of ["weapon", "armor"]) {
    const id = value.equipment[slot];
    if (id !== null && (ITEM_CATALOG[id]?.slot !== slot)) return false;
  }
  return Object.keys(value.equipment).every((slot) => slot === "weapon" || slot === "armor");
}

export function addItem(inventory, id, quantity = 1) {
  if (!validateInventory(inventory) || !(id in ITEM_CATALOG) ||
      !Number.isInteger(quantity) || quantity <= 0) return inventory;
  const current = inventory.items[id] ?? 0;
  if (current + quantity > (ITEM_CATALOG[id].stack ?? 1)) return inventory;
  return { ...inventory, items: { ...inventory.items, [id]: current + quantity } };
}

export function equipItem(inventory, id) {
  if (!validateInventory(inventory) || ITEM_CATALOG[id]?.slot == null ||
      (inventory.items[id] ?? 0) < 1) return { ok: false, inventory };
  const slot = ITEM_CATALOG[id].slot;
  const previous = inventory.equipment[slot];
  const items = { ...inventory.items, [id]: inventory.items[id] - 1 };
  if (previous) items[previous] = (items[previous] ?? 0) + 1;
  return {
    ok: true,
    inventory: {
      items,
      equipment: { ...inventory.equipment, [slot]: id }
    }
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
  const weapon = ITEM_CATALOG[inventory.equipment.weapon];
  const armor = ITEM_CATALOG[inventory.equipment.armor];
  return { attack: weapon?.attack ?? 0, defense: armor?.defense ?? 0 };
}
