import test from 'node:test';
import assert from 'node:assert/strict';
import {
  serializeWorldSaveBundle,
  parseWorldSaveBundle,
  saveWorldSaveBundle,
  loadWorldSaveBundle
} from '../src/world-save-bundle.js';

const world = {
  schemaVersion: 1,
  activeRegionId: 'demo-village',
  position: {x: 2, y: 3},
  player: {hp: 80, mp: 20},
  inventory: ['herb'],
  flags: {quest: 'active'},
  regionStates: {'demo-village': {npcs: {}, pickups: {}}}
};
const extension = {
  equipment: {weapon: 'bamboo-blade'},
  journal: ['accepted trial', 'collected herb'],
  eventHistory: {herb: true},
  techniqueProgression: {known: ['basic-cut']}
};
const valid = value => value?.schemaVersion === 1 &&
  typeof value.activeRegionId === 'string' &&
  Number.isInteger(value.position?.x) &&
  Number.isInteger(value.position?.y);

function memoryStorage(initial = null) {
  const data = new Map(initial === null ? [] : [['save', initial]]);
  return {
    data,
    getItem(key) { return data.has(key) ? data.get(key) : null; },
    setItem(key, value) { data.set(key, String(value)); },
    removeItem(key) { data.delete(key); }
  };
}

test('bundle round-trips world and all legacy extension fields', () => {
  const raw = serializeWorldSaveBundle(world, extension);
  const parsed = parseWorldSaveBundle(raw, valid);
  assert.deepEqual(parsed.worldSession, world);
  assert.deepEqual(parsed.extension.journal, extension.journal);
  assert.deepEqual(parsed.extension.equipment, extension.equipment);
  assert.deepEqual(parsed.extension.eventHistory, extension.eventHistory);
  assert.deepEqual(parsed.extension.techniqueProgression, extension.techniqueProgression);
});

test('bundle rejects checksum tampering and unknown envelope fields', () => {
  const raw = serializeWorldSaveBundle(world, extension);
  const envelope = JSON.parse(raw);
  envelope.payload += ' ';
  assert.equal(parseWorldSaveBundle(JSON.stringify(envelope), valid), null);
  envelope.payload = JSON.parse(raw).payload;
  envelope.extra = true;
  assert.equal(parseWorldSaveBundle(JSON.stringify(envelope), valid), null);
});

test('bundle rejects invalid world validator and malformed extension', () => {
  const raw = serializeWorldSaveBundle(world, extension);
  assert.equal(parseWorldSaveBundle(raw, () => false), null);
  assert.equal(serializeWorldSaveBundle(world, {...extension, journal: [1]}), null);
});

test('single-key save reads back and loads validated bundle', () => {
  const storage = memoryStorage();
  assert.equal(saveWorldSaveBundle(storage, 'save', world, extension, valid), true);
  const loaded = loadWorldSaveBundle(storage, 'save', valid);
  assert.deepEqual(loaded.worldSession, world);
  assert.deepEqual(loaded.extension.journal, extension.journal);
});

test('save rejects invalid candidate without replacing previous data', () => {
  const storage = memoryStorage('old-save');
  assert.equal(saveWorldSaveBundle(storage, 'save', {...world, schemaVersion: 2}, extension, valid), false);
  assert.equal(storage.getItem('save'), 'old-save');
});

test('load fails closed on missing key, storage exception, and bad validator', () => {
  assert.equal(loadWorldSaveBundle(memoryStorage(), 'save', valid), null);
  const broken = {getItem() { throw new Error('blocked'); }};
  assert.equal(loadWorldSaveBundle(broken, 'save', valid), null);
  const storage = memoryStorage();
  saveWorldSaveBundle(storage, 'save', world, extension, valid);
  assert.equal(loadWorldSaveBundle(storage, 'save', () => false), null);
});

test('save restores previous value when read-back is corrupted', () => {
  const storage = memoryStorage('previous');
  const set = storage.setItem.bind(storage);
  let first = true;
  storage.setItem = (key, value) => {
    if (first) {
      first = false;
      set(key, String(value) + 'corrupt');
    } else set(key, value);
  };
  assert.equal(saveWorldSaveBundle(storage, 'save', world, extension, valid), false);
  assert.equal(storage.getItem('save'), 'previous');
});


test('save never deletes an existing key when the initial read throws', () => {
  const storage = memoryStorage('previous');
  let writes = 0;
  let removals = 0;
  storage.getItem = () => { throw new Error('read denied'); };
  storage.setItem = () => { writes++; };
  storage.removeItem = () => { removals++; };
  assert.equal(saveWorldSaveBundle(storage, 'save', world, extension, valid), false);
  assert.equal(writes, 0);
  assert.equal(removals, 0);
});

test('serializer rejects lossy values and accessors without invoking getters', () => {
  let getterCalls = 0;
  const withUndefined = {...world, transient: undefined};
  const withSymbol = {...world, [Symbol('hidden')]: 'value'};
  const withGetter = {...world};
  Object.defineProperty(withGetter, 'secret', {
    enumerable: true,
    get() { getterCalls++; return 'not persisted'; }
  });
  const withHidden = {...world};
  Object.defineProperty(withHidden, 'hidden', {value: 1, enumerable: false});
  const withSparseArray = {...world, inventory: ['herb', , 'tonic']};
  const withInfinity = {...world, player: {...world.player, hp: Infinity}};

  for (const candidate of [withUndefined, withSymbol, withGetter, withHidden, withSparseArray, withInfinity]) {
    assert.equal(serializeWorldSaveBundle(candidate, extension), null);
  }
  assert.equal(getterCalls, 0);
});

test('strict JSON validator accepts multi-digit array indexes in world snapshots', () => {
  const candidate = {
    ...world,
    inventory: Array.from({length: 12}, (_, index) => `item-${index}`)
  };
  const raw = serializeWorldSaveBundle(candidate, extension);
  assert.ok(raw, 'a dense array with indexes 0 through 11 is valid JSON data');
  const parsed = parseWorldSaveBundle(raw, valid);
  assert.deepEqual(parsed?.worldSession.inventory, candidate.inventory);
});


test('save fails closed when the world validator throws', () => {
  const storage = memoryStorage('previous');
  let writes = 0;
  const set = storage.setItem.bind(storage);
  storage.setItem = (key, value) => { writes++; set(key, value); };
  assert.equal(saveWorldSaveBundle(storage, 'save', world, extension, () => {
    throw new Error('registry unavailable');
  }), false);
  assert.equal(writes, 0);
  assert.equal(storage.getItem('save'), 'previous');
});
