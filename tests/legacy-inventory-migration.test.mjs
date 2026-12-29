import test from "node:test";
import assert from "node:assert/strict";
import { migrateLegacyInventory } from "../src/legacy-inventory-migration.js";

test("migration requires explicit mappings and quarantines unknown legacy names", () => {
  const result = migrateLegacyInventory(["回春散", "竹纹短剑"]);
  assert.equal(result.complete, false);
  assert.deepEqual(result.inventory.items, {});
  assert.deepEqual(result.quarantined, [
    { index: 0, reason: "unmapped", value: "回春散" },
    { index: 1, reason: "unmapped", value: "竹纹短剑" }
  ]);
});

test("approved mapping migrates counts but does not equip items", () => {
  const result = migrateLegacyInventory(
    ["旧演示药品", "旧演示药品", "旧演示武器"],
    { "旧演示药品": "herb", "旧演示武器": "bamboo_sword" }
  );
  assert.equal(result.complete, true);
  assert.equal(result.migratedCount, 3);
  assert.deepEqual(result.inventory.items, { herb: 2, bamboo_sword: 1 });
  assert.deepEqual(result.inventory.equipment, { weapon: null, armor: null });
});

test("stack overflow quarantines only excess entries without losing their names", () => {
  const result = migrateLegacyInventory(
    ["旧药", "旧药", "旧药"],
    { "旧药": "iron_sword" }
  );
  assert.deepEqual(result.inventory.items, { iron_sword: 1 });
  assert.deepEqual(result.quarantined, [
    { index: 1, reason: "stack-limit", value: "旧药" },
    { index: 2, reason: "stack-limit", value: "旧药" }
  ]);
  assert.equal(result.migratedCount, 1);
});

test("invalid mapping definitions and invalid legacy containers fail closed", () => {
  assert.equal(migrateLegacyInventory("not-an-array"), null);
  assert.equal(migrateLegacyInventory([], { "旧物品": "unknown-id" }), null);
  assert.equal(migrateLegacyInventory([], { "": "herb" }), null);
});

test("non-string legacy entries are quarantined without retaining unsafe objects", () => {
  const result = migrateLegacyInventory([null, 7, { name: "unknown" }]);
  assert.deepEqual(result.quarantined, [
    { index: 0, reason: "invalid-item", valueType: "object" },
    { index: 1, reason: "invalid-item", valueType: "number" },
    { index: 2, reason: "invalid-item", valueType: "object" }
  ]);
});

test("migration is non-mutating and returns a deeply frozen result", () => {
  const legacyItems = ["旧药", "未知物品"];
  const approvedMappings = { "旧药": "herb" };
  const originalItems = [...legacyItems];
  const originalMappings = { ...approvedMappings };

  const result = migrateLegacyInventory(legacyItems, approvedMappings);

  assert.deepEqual(legacyItems, originalItems);
  assert.deepEqual(approvedMappings, originalMappings);
  assert.equal(Object.isFrozen(result), true);
  assert.equal(Object.isFrozen(result.inventory), true);
  assert.equal(Object.isFrozen(result.inventory.items), true);
  assert.equal(Object.isFrozen(result.inventory.equipment), true);
  assert.equal(Object.isFrozen(result.quarantined), true);
  assert.equal(Object.isFrozen(result.quarantined[0]), true);
  assert.throws(() => { result.inventory.items.herb = 99; }, TypeError);
  assert.throws(() => { result.quarantined[0].value = "改写"; }, TypeError);
});

test("inherited object property names are quarantined, never treated as approved mappings", () => {
  const result = migrateLegacyInventory(["toString", "constructor", "__proto__"]);
  assert.equal(result.complete, false);
  assert.deepEqual(result.inventory.items, {});
  assert.deepEqual(result.quarantined, [
    { index: 0, reason: "unmapped", value: "toString" },
    { index: 1, reason: "unmapped", value: "constructor" },
    { index: 2, reason: "unmapped", value: "__proto__" }
  ]);
});

test("null-prototype mapping dictionaries support explicitly approved names", () => {
  const mappings = Object.create(null);
  mappings["旧药"] = "herb";
  const result = migrateLegacyInventory(["旧药"], mappings);
  assert.equal(result.complete, true);
  assert.deepEqual(result.inventory.items, { herb: 1 });
});
