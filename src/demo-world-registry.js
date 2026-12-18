// Single trusted registry for the original Q-style demo regions only.
// All coordinates below come from this repository's authored demo modules;
// none are extracted from jin.swf or claimed as original-game map data.
import {WIDTH, HEIGHT, BLOCKS, ACTORS} from './demo-data.js';
import {BAMBOO_PASS} from './bamboo-pass.js';
import {VILLAGE_GATE, VILLAGE_RETURN} from './region-travel.js';
import {createRegionWorld} from './region-world.js';

const point = value => ({x:value.x,y:value.y});

export function createDemoWorldRegistry() {
  const village = {
    id: 'qingzhu-village',
    name: '青竹村',
    width: WIDTH,
    height: HEIGHT,
    entry: point(VILLAGE_RETURN),
    exit: point(VILLAGE_GATE),
    // Terrain only. Actor occupancy is state-dependent and lives in actors below.
    blocks: [...BLOCKS],
    actors: [
      {id:'merchant',x:ACTORS.merchant.x,y:ACTORS.merchant.y},
      {id:'herb',x:ACTORS.herb.x,y:ACTORS.herb.y,releaseFlag:'herbTaken'},
      {id:'bandit',x:ACTORS.bandit.x,y:ACTORS.bandit.y,releaseFlag:'banditBeaten'}
    ],
    npc: {
      id: 'village-elder',
      name: ACTORS.elder.name,
      x: ACTORS.elder.x,
      y: ACTORS.elder.y,
      dialog: '原创演示区域：与村中长者交互，体验任务流程。'
    }
  };
  return createRegionWorld(
    [village, BAMBOO_PASS],
    [
      {
        from: village.id,
        to: BAMBOO_PASS.id,
        at: point(VILLAGE_GATE),
        arrive: point(BAMBOO_PASS.entry)
      },
      {
        from: BAMBOO_PASS.id,
        to: village.id,
        at: point(BAMBOO_PASS.exit),
        arrive: point(VILLAGE_RETURN)
      }
    ]
  );
}
