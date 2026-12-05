import {ACTORS, BLOCKS, WIDTH, HEIGHT, QUEST} from './demo-data.js';
export const SAVE_VERSION = 2;
export const DEMO_SWORD = '竹纹短剑';
export const MAX_INVENTORY = 65;
export const MAX_POTIONS = 63;
export const MAX_SILVER = 1_000_000_000;
const DEMO_ENEMY_MAX_HP = 28;
const potionCount = s => s.inventory.filter(item => item === '回春散').length;
export const attackDamage = s => 12 + (s.equipment?.weapon === DEMO_SWORD ? 4 : 0);
export const attackName = s => s.equipment?.weapon === DEMO_SWORD ? '青竹剑' : '拳脚';
// Shared demo rule for the combat potion button and keyboard shortcut.
// Treat malformed combat snapshots as unavailable; failed attempts must never consume a turn.
export const canDrinkPotion = s => {
  const c = s?.combat, p = s?.player;
  return !!c && Number.isInteger(c.enemyHp) && c.enemyHp >= 1 &&
    c.enemyHp <= DEMO_ENEMY_MAX_HP && c.enemyMaxHp === DEMO_ENEMY_MAX_HP &&
    typeof c.guard === 'boolean' &&
    Number.isInteger(p?.hp) && Number.isInteger(p?.maxHp) &&
    p.maxHp > 0 && p.hp >= 0 && p.hp < p.maxHp &&
    Array.isArray(s.inventory) && s.inventory.includes('回春散');
};
export function initialState() {
  return {version:SAVE_VERSION, player:{x:5,y:8,hp:100,maxHp:100,silver:10},
    quest:'unstarted',inventory:[],flags:{herbTaken:false,banditBeaten:false},
    equipment:{weapon:null},combat:null,dialog:'',journal:['抵达青竹村，江湖之路由此开始。']};
}
const copy = s => structuredClone(s);
const exactKeys = (value, keys) => value && typeof value === 'object' &&
  !Array.isArray(value) && Object.keys(value).length === keys.length &&
  keys.every(key => Object.hasOwn(value, key));
const dist = (a,b) => Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
const addLog = (s,msg) => {s.journal.unshift(msg);s.journal=s.journal.slice(0,6);};
export function move(state,dx,dy) {
  const s=copy(state); if(s.combat || s.dialog) return s;
  if(!Number.isInteger(dx)||!Number.isInteger(dy)||Math.abs(dx)+Math.abs(dy)!==1)return s;
  const x=s.player.x+dx,y=s.player.y+dy;
  if(x<0||x>=WIDTH||y<0||y>=HEIGHT||BLOCKS.has(`${x},${y}`))return s;
  if(Object.entries(ACTORS).some(([id,p])=>(id!=='herb'||!s.flags.herbTaken)&&(id!=='bandit'||!s.flags.banditBeaten)&&p.x===x&&p.y===y)) return s;
  s.player.x=x;s.player.y=y;return s;
}
export function interact(state) {
  const s=copy(state);
  if(s.combat) return s;
  if(s.dialog){s.dialog='';return s;}
  const near=Object.entries(ACTORS).find(([id,p])=>dist(s.player,p)<=1&&(id!=='herb'||!s.flags.herbTaken)&&(id!=='bandit'||!s.flags.banditBeaten));
  if(!near){s.dialog='此处宁静无事。靠近人物或闪光草药后再按 E。';return s;}
  const [id]=near;
  if(id==='elder'){
    if(s.quest==='unstarted') {s.quest='active';s.dialog='竹隐老人：山间有清心草，也有试炼者。带回药草，通过试炼，便算你踏出了江湖第一步。';addLog(s,'接受原创演示任务：竹影试炼。');}
    else if(s.quest==='active'&&s.flags.banditBeaten&&s.flags.herbTaken){
      if(s.inventory.length>=MAX_INVENTORY){s.dialog='竹隐老人：行囊已满，先整理一包回春散，再来领取奖励。';}
      else {const silverReward=Math.min(30,MAX_SILVER-s.player.silver);s.quest='completed';s.player.silver+=silverReward;s.inventory.push(DEMO_SWORD);s.dialog='竹隐老人：很好！今日起，你便有了闯荡江湖的底气。';addLog(s,`竹影试炼完成，获得银两 ${silverReward} 与原创竹纹短剑。`);}
    }
    else if(s.quest==='completed'){s.dialog='竹隐老人：江湖路远，且行且珍重。';}
    else s.dialog='竹隐老人：清心草与竹林试炼，缺一不可。';
  } else if(id==='merchant'){
    if(s.inventory.length>=MAX_INVENTORY||potionCount(s)>=MAX_POTIONS){s.dialog='行脚商人：回春散已足够多，请先整理行囊再购买。';}
    else if(s.player.silver>=5){s.player.silver-=5;s.inventory.push('回春散');s.dialog='行脚商人：五两银子一包回春散，少侠拿好。';addLog(s,'购买回春散，花费 5 银两。');}
    else s.dialog='行脚商人：银两不足，改日再来吧。';
  } else if(id==='herb'){
    if(s.inventory.length>=MAX_INVENTORY){s.dialog='行囊已满，请先整理回春散再采集清心草。';}
    else {s.flags.herbTaken=true;s.inventory.push('清心草');s.dialog='获得清心草。叶片带着清香，像把竹林的晨露也收进了行囊。';addLog(s,'采集：清心草。');}
  } else if(id==='bandit'){
    if(s.quest!=='active'){s.dialog='试炼者：先去拜访竹隐老人，再来接受挑战。';}
    else {s.combat={enemyHp:DEMO_ENEMY_MAX_HP,enemyMaxHp:DEMO_ENEMY_MAX_HP,guard:false};s.dialog='';}
  }
  return s;
}
