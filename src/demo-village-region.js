// Source-backed registry descriptor for the original HTML5 demo village only.
// Coordinates come from demo-data.js and region-travel.js; never from jin.swf.
import {WIDTH, HEIGHT, BLOCKS, ACTORS} from './demo-data.js';
import {VILLAGE_GATE, VILLAGE_RETURN} from './region-travel.js';
const freeze = value => { if(value && typeof value==='object' && !Object.isFrozen(value)){Object.values(value).forEach(freeze);Object.freeze(value);} return value; };
const kinds=Object.freeze({elder:'npc',merchant:'npc',herb:'pickup',bandit:'enemy'});
const actors=Object.freeze(Object.entries(ACTORS).map(([id,a])=>Object.freeze({id,kind:kinds[id]??'unclassified',x:a.x,y:a.y,label:a.name})));
export const DEMO_VILLAGE_REGION=freeze({id:'demo-village',name:'青竹村',kind:'village',width:WIDTH,height:HEIGHT,entry:{...VILLAGE_RETURN},exit:{...VILLAGE_GATE},blocks:[...BLOCKS].sort(),npc:{id:'village-elder',name:ACTORS.elder.name,x:ACTORS.elder.x,y:ACTORS.elder.y,dialog:'村中事务请与各位居民交谈。'},actors});
export const createDemoVillageRegion=()=>structuredClone(DEMO_VILLAGE_REGION);
