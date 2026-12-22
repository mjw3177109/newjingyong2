// Source-backed registry descriptor for the original HTML5 demo village.
// Data comes only from demo-data.js and region-travel.js, never from jin.swf.
import {WIDTH, HEIGHT, BLOCKS, ACTORS} from './demo-data.js';
import {VILLAGE_GATE, VILLAGE_RETURN} from './region-travel.js';

const freeze = value => {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
};

const ACTOR_KINDS = Object.freeze({
  elder: 'npc',
  merchant: 'npc',
  herb: 'pickup',
  bandit: 'enemy'
});

const actorRoster = Object.freeze(Object.entries(ACTORS).map(([id, actor]) =>
  Object.freeze({
    id,
    kind: ACTOR_KINDS[id] ?? 'unclassified',
    x: actor.x,
    y: actor.y,
    label: actor.name
  })
));

export const DEMO_VILLAGE_REGION = freeze({
  id: 'demo-village',
  name: '青竹村',
  kind: 'village',
  width: WIDTH,
  height: HEIGHT,
  entry: {...VILLAGE_RETURN},
  exit: {...VILLAGE_GATE},
  blocks: [...BLOCKS].sort(),
  // Region V1 has a single primary-NPC slot. Keep the complete typed actor
  // roster separately so later multi-actor support can migrate without loss.
  npc: {
    id: 'village-elder',
    name: ACTORS.elder.name,
    x: ACTORS.elder.x,
    y: ACTORS.elder.y,
    dialog: '村中事务请与各位居民交谈。'
  },
  actors: actorRoster
});

export function createDemoVillageRegion() {
  return structuredClone(DEMO_VILLAGE_REGION);
}
