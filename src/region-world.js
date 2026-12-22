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

export function createRegionWorld(regions, links) {
  if (!Array.isArray(regions) || !Array.isArray(links) || regions.length === 0) return null;
  const byId = new Map();
  for (const input of regions) {
    if (!validateRegion(input) || byId.has(input.id)) return null;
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

// Only createRegionWorld() results are authoritative. Clones and caller-built
// registry-shaped objects must not be accepted by session or travel code.
export function validateWorldPosition(world, {regionId, position} = {}) {
  if (!trustedRegistries.has(world) || typeof regionId !== 'string' ||
      !position || !Number.isInteger(position.x) || !Number.isInteger(position.y)) return false;
  const region = world.regions.find(item => item.id === regionId);
  if (!region || !validateRegion(region)) return false;
  const {x,y} = position;
  if (x < 0 || y < 0 || x >= region.width || y >= region.height) return false;
  if (region.blocks.includes(x+','+y)) return false;
  if (region.npc.x === x && region.npc.y === y) return false;
  // Typed actors with physical presence occupy their tiles. Pickups remain
  // walkable so the interaction layer can collect them on contact.
  const occupiedByActor = region.actors?.some(actor =>
    (actor.kind === 'npc' || actor.kind === 'enemy') && actor.x === x && actor.y === y
  );
  if (occupiedByActor) return false;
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
