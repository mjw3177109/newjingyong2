// Data-only world registry for original demo regions; never populated from jin.swf.
import {validateRegion} from './bamboo-pass.js';

const trustedRegistries = new WeakSet();
const copy = value => JSON.parse(JSON.stringify(value));
const deepFreeze = value => {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
};
const same = (a,b) => a?.x === b?.x && a?.y === b?.y;
const validActors = actors => actors === undefined || (
  Array.isArray(actors) &&
  actors.every(actor => actor && typeof actor.id === 'string' && actor.id.trim() &&
    Number.isInteger(actor.x) && Number.isInteger(actor.y) &&
    (actor.releaseFlag === undefined || ['herbTaken','banditBeaten'].includes(actor.releaseFlag))) &&
  new Set(actors.map(actor=>actor.id)).size === actors.length &&
  new Set(actors.map(actor=>actor.x+','+actor.y)).size === actors.length
);

export function createRegionWorld(regions, links) {
  if (!Array.isArray(regions) || !Array.isArray(links) || regions.length === 0) return null;
  const byId = new Map();
  for (const input of regions) {
    if (!validateRegion(input) || !validActors(input.actors) || byId.has(input.id)) return null;
    if ((input.actors || []).some(actor => actor.x<0 || actor.y<0 ||
        actor.x>=input.width || actor.y>=input.height ||
        input.blocks.includes(actor.x+','+actor.y) ||
        (actor.x===input.npc.x && actor.y===input.npc.y))) return null;
    byId.set(input.id, copy(input));
  }
  const exits = new Map();
  for (const link of links) {
    if (!link || typeof link.from !== 'string' || typeof link.to !== 'string' ||
        !byId.has(link.from) || !byId.has(link.to) || link.from === link.to ||
        exits.has(link.from)) return null;
    const source = byId.get(link.from), target = byId.get(link.to);
    if (!same(link.at, source.exit) || !same(link.arrive, target.entry)) return null;
    exits.set(link.from, {from:link.from,to:link.to,at:copy(link.at),arrive:copy(link.arrive)});
  }
  const registry = deepFreeze({
    regions: [...byId.values()],
    links: [...exits.values()]
  });
  trustedRegistries.add(registry);
  return registry;
}

export function getWorldRegion(world, regionId) {
  if (!trustedRegistries.has(world) || typeof regionId !== 'string') return null;
  const region = world.regions.find(item => item.id === regionId);
  return region ? copy(region) : null;
}

// When flags are omitted, every dynamic actor remains blocking (fail closed).
// Only the two explicitly declared demo lifecycle flags can release an actor.
export function validateWorldPosition(world, {regionId, position, flags} = {}) {
  if (!trustedRegistries.has(world) || typeof regionId !== 'string' ||
      !position || !Number.isInteger(position.x) || !Number.isInteger(position.y)) return false;
  if (flags !== undefined && (!flags || typeof flags !== 'object' ||
      typeof flags.herbTaken !== 'boolean' || typeof flags.banditBeaten !== 'boolean')) return false;
  const region = world.regions.find(item => item.id === regionId);
  if (!region || !validateRegion(region)) return false;
  const {x,y} = position;
  if (x < 0 || y < 0 || x >= region.width || y >= region.height) return false;
  if (region.blocks.includes(x+','+y)) return false;
  if (region.npc.x === x && region.npc.y === y) return false;
  for (const actor of region.actors || []) {
    const released = actor.releaseFlag && flags?.[actor.releaseFlag] === true;
    if (!released && actor.x === x && actor.y === y) return false;
  }
  return true;
}

export function resolveWorldExit(world, regionId, position) {
  if (!trustedRegistries.has(world) || !position ||
      !Number.isInteger(position.x) || !Number.isInteger(position.y)) return null;
  const link = world.links.find(item => item.from === regionId);
  if (!link || !same(position, link.at)) return null;
  return {regionId:link.to, position:copy(link.arrive)};
}

export function reachableWorldRegions(world, startRegionId) {
  if (!trustedRegistries.has(world) ||
      !world.regions.some(region => region.id === startRegionId)) return [];
  const seen = new Set([startRegionId]), queue = [startRegionId];
  for (let i=0; i<queue.length; i++) {
    for (const link of world.links) {
      if (link.from === queue[i] && !seen.has(link.to)) {
        seen.add(link.to); queue.push(link.to);
      }
    }
  }
  return queue;
}
