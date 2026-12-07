import {ACTORS, BLOCKS, WIDTH, HEIGHT, QUEST} from './demo-data.js';
import { SAVE_VERSION, DEMO_SWORD, attackDamage } from './combat-contract.js';
import { applyDemoTechniqueTurn } from './demo-technique-combat-adapter.js';
export { SAVE_VERSION, DEMO_SWORD, attackDamage };
export const INITIAL_MP = 40;
export const MAX_MP = 40;
export const MAX_INVENTORY = 65;
export const MAX_POTIONS = 63;
export const MAX_SILVER = 1_000_000_000;
const DEMO_ENEMY_MAX_HP = 28;
const potionCount = s => s.inventory.filter(item => item === '回春散').length;
// Original demo-only battle label. Never claim a sword technique before it is equipped.
export const attackName = s => s.equipment?.weapon === DEMO_SWORD ? '青竹剑' : '拳脚';
// Shared demo rule for the combat potion button and keyboard shortcut.
// Invalid potion attempts must not consume a combat turn or an item.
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
  return {version:SAVE_VERSION, player:{x:5,y:8,hp:100,maxHp:100,mp:INITIAL_MP,maxMp:MAX_MP,silver:10},
    quest:'unstarted',inventory:[],flags:{herbTaken:false,banditBeaten:false},
    equipment:{weapon:null},combat:null,dialog:'',journal:['抵达青竹村，江湖之路由此开始。']};
}
const copy = s => structuredClone(s);
// Imported JSON must match the demo save schema exactly: extra keys are not game state.
const exactKeys = (value, keys) => value && typeof value === 'object' &&
  !Array.isArray(value) && Object.keys(value).length === keys.length &&
  keys.every(key => Object.hasOwn(value, key));
const dist = (a,b) => Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
const addLog = (s,msg) => {s.journal.unshift(msg);s.journal=s.journal.slice(0,6);};
export function move(state,dx,dy) {
  const s=copy(state); if(s.combat || s.dialog) return s;
  // Only one cardinal tile per input; reject malformed programmatic moves.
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
    // Demo-only quest gate: a first-time trial requires accepting the elder's task.
    // Preserve legacy completed saves; this does not claim any source-SWF condition.
    if(s.quest==='unstarted'){
      s.dialog='竹林试炼者：先去拜访竹隐老人，领下试炼后再来。';
      addLog(s,'尚未接受竹影试炼，未进入战斗。');
    } else {
      s.combat={enemyHp:DEMO_ENEMY_MAX_HP,enemyMaxHp:DEMO_ENEMY_MAX_HP,guard:false};
      addLog(s,'进入试炼战斗。');
    }
  }
  return s;
}
// Optional original-demo sparring, not a recovered SWF event. No new save keys.
export function canRematch(s){
  return !!s && s.quest==='completed' && s.flags.banditBeaten &&
    !s.combat && !s.dialog && dist(s.player,ACTORS.elder)<=1;
}
export function startRematch(state){
  const s=copy(state);
  if(!canRematch(s))return s;
  s.combat={enemyHp:DEMO_ENEMY_MAX_HP,enemyMaxHp:DEMO_ENEMY_MAX_HP,guard:false};
  addLog(s,'竹隐老人主持再次试炼：本次不重复发放任务奖励。');
  return s;
}
function battleStateTransition(state,action){
  const s=copy(state); if(!s.combat) return { state, outcome: 'rejected' };
  // A combat command is a state transition boundary, not a trusted UI callback.
  // Reject malformed imported/direct-call snapshots before consuming a turn.
  if(!exactKeys(s.combat,['enemyHp','enemyMaxHp','guard']) ||
     s.combat.enemyMaxHp!==DEMO_ENEMY_MAX_HP ||
     !Number.isInteger(s.combat.enemyHp) || s.combat.enemyHp<1 ||
     s.combat.enemyHp>DEMO_ENEMY_MAX_HP || typeof s.combat.guard!=='boolean' ||
     !exactKeys(s.player,['x','y','hp','maxHp','mp','maxMp','silver']) ||
     !Number.isInteger(s.player.hp) || s.player.maxHp!==100 ||
     s.player.hp<1 || s.player.hp>s.player.maxHp ||
     !Number.isInteger(s.player.mp) || s.player.maxMp!==MAX_MP ||
     s.player.mp<0 || s.player.mp>s.player.maxMp ||
     typeof s.dialog!=='string' || s.dialog.length>0 ||
     !['active','completed'].includes(s.quest) ||
     (s.quest==='active' && (s.flags?.banditBeaten!==false || dist(s.player,ACTORS.bandit)!==1)) ||
     (s.quest==='completed' && (s.flags?.banditBeaten!==true || dist(s.player,ACTORS.elder)!==1))) return { state, outcome: 'rejected' };
  if(!['attack','guard','drink','flee'].includes(action))return { state, outcome: 'rejected' };
  if(action==='flee'){s.combat=null;addLog(s,'退出试炼，随时可以再次挑战。');return { state: s, outcome: 'fled' };}
  if(action==='drink'){
    // Keep direct engine callers consistent with the disabled button and shortcut.
    // Invalid medicine attempts must not append a log or consume a combat turn.
    if(!canDrinkPotion(s))return { state, outcome: 'rejected' };
    const at=s.inventory.indexOf('回春散');
    const healed=Math.min(30,s.player.maxHp-s.player.hp);
    s.inventory.splice(at,1);s.player.hp+=healed;addLog(s,`使用回春散，恢复 ${healed} 点气血。`);
  }
  if(action==='guard'){s.combat.guard=true;addLog(s,'凝神防御，下次受击伤害减半。');}
  if(action==='attack'){const damage=attackDamage(s);s.combat.enemyHp=Math.max(0,s.combat.enemyHp-damage);addLog(s,`使出${attackName(s)}，造成 ${damage} 点伤害。`);}
  if(s.combat.enemyHp<=0){const rematch=s.quest==='completed';s.flags.banditBeaten=true;s.combat=null;addLog(s,rematch?'再试胜利！不重复发放任务奖励。':'试炼胜利！返回竹隐老人处复命。');return { state: s, outcome: 'victory' };}
  const damage=s.combat.guard?3:6;s.player.hp=Math.max(0,s.player.hp-damage);s.combat.guard=false;
  addLog(s,`试炼者反击，气血减少 ${damage}。`);
  if(s.player.hp===0){s.player.hp=50;s.player.x=5;s.player.y=8;s.combat=null;addLog(s,'气血耗尽，被送回村口，恢复至 50 点。');return { state: s, outcome: 'defeat' };}
  return { state: s, outcome: 'continue' };
}

// Engine-owned explicit outcome API. The legacy battle() state-only contract remains intact.
export function battleTurn(state, action) {
  return battleStateTransition(state, action);
}
export function battle(state, action) {
  return battleStateTransition(state, action).state;
}
// Original demo consumable only; not a recovered SWF item or mechanic.
export function usePotion(state){
  const s=copy(state);
  if(s.combat||s.dialog||s.player.hp>=s.player.maxHp)return s;
  const index=s.inventory.indexOf('回春散');
  if(index<0)return s;
  s.inventory.splice(index,1);
  const healed=Math.min(30,s.player.maxHp-s.player.hp);
  s.player.hp+=healed;
  addLog(s,`行走时服用回春散，恢复 ${healed} 点气血。`);
  return s;
}
// Original-demo recovery action only; no source-SWF healing mechanic is inferred.
export function canRestAtVillage(s){
  return !!s && !s.combat && !s.dialog &&
    Number.isInteger(s.player?.hp) && s.player.hp > 0 &&
    s.player.hp < s.player.maxHp && dist(s.player,ACTORS.elder)<=1;
}
export function restAtVillage(state){
  if(!canRestAtVillage(state))return state;
  const s=copy(state);
  const healed=Math.min(20,s.player.maxHp-s.player.hp);
  s.player.hp+=healed;
  addLog(s,`竹下调息，恢复 ${healed} 点气血。`);
  return s;
}
// Original demo merchant buy-back: trade one potion for 2 silver, never exceeding the cap.
export function sellPotion(state){
  const s=copy(state);
  if(s.combat||s.dialog||dist(s.player,ACTORS.merchant)>1||
     !s.inventory.includes('回春散')||s.player.silver>MAX_SILVER-2)return s;
  s.inventory.splice(s.inventory.indexOf('回春散'),1);
  s.player.silver+=2;
  addLog(s,'向行脚商人售出一包回春散，获得 2 银两。');
  return s;
}
export function discardPotion(state){
  const s=copy(state);
  if(s.combat||s.dialog)return s;
  const index=s.inventory.indexOf('回春散');
  if(index<0)return s;
  s.inventory.splice(index,1);
  addLog(s,'整理行囊：丢弃一包回春散。');
  return s;
}
export function equipWeapon(state){
  const s=copy(state);
  if(s.combat || s.dialog || !s.inventory.includes(DEMO_SWORD)) return s;
  s.equipment.weapon=s.equipment.weapon===DEMO_SWORD?null:DEMO_SWORD;
  addLog(s,s.equipment.weapon?'装备竹纹短剑：攻击 +4。':'卸下竹纹短剑。');
  return s;
}
export function questStatus(s){
 if(s.quest==='completed')return {title:QUEST.name,description:'试炼已经完成。',progress:'已完成 · 竹纹短剑已领取（银两按上限结算）'};
 if(s.quest==='unstarted')return {title:'初入江湖',description:'找到青竹村的竹隐老人，开启原创试玩任务。',progress:'未接受'};
 const next = !s.flags.herbTaken ? '下一步：前往村东南采集清心草。' : !s.flags.banditBeaten ? '下一步：寻找竹林试炼者并通过战斗。' : '下一步：返回竹隐老人处领取任务奖励。';
 return {title:QUEST.name,description:`${QUEST.description} ${next}`,progress:`清心草 ${s.flags.herbTaken?'✓':'○'}　试炼 ${s.flags.banditBeaten?'✓':'○'}`};
}
export function parseSave(raw){
  let s;try{s=JSON.parse(raw);}catch{return null;}
  if(!s || typeof s!=='object' || Array.isArray(s))return null;
  if(s.version===1){
    if(Object.hasOwn(s,'equipment') || !Array.isArray(s.inventory) || s.inventory.length>64 ||
       s.inventory.some(item=>!['清心草','回春散'].includes(item)))return null;
    s={...s,version:2,equipment:{weapon:null},inventory:[...s.inventory]};
    // Completed V1 saves get the same demo reward; no original SWF story is inferred.
    if(s.quest==='completed' && s.inventory.length<65)s.inventory.push(DEMO_SWORD);
  }
  if(s.version===2){
    // V2 predates MP. Validate its exact legacy shape before adding V3 defaults.
    if(!exactKeys(s,['version','player','quest','inventory','flags','equipment','combat','dialog','journal']) ||
       !exactKeys(s.player,['x','y','hp','maxHp','silver']))return null;
    s={...s,version:SAVE_VERSION,player:{...s.player,mp:INITIAL_MP,maxMp:MAX_MP}};
  }
  if(s.version!==SAVE_VERSION ||
     !exactKeys(s,['version','player','quest','inventory','flags','equipment','combat','dialog','journal']) ||
     !exactKeys(s.player,['x','y','hp','maxHp','mp','maxMp','silver']) ||
     !exactKeys(s.flags,['herbTaken','banditBeaten']))return null;
  const p=s.player;
  if(!Number.isInteger(p.x)||!Number.isInteger(p.y)||p.x<0||p.x>=WIDTH||p.y<0||p.y>=HEIGHT||BLOCKS.has(`${p.x},${p.y}`))return null;
  if(p.maxHp!==100||!Number.isInteger(p.hp)||p.hp<1||p.hp>p.maxHp)return null;
  if(p.maxMp!==MAX_MP||!Number.isSafeInteger(p.mp)||p.mp<0||p.mp>p.maxMp)return null;
  if(!Number.isSafeInteger(p.silver)||p.silver<0||p.silver>MAX_SILVER)return null;
  if(!['unstarted','active','completed'].includes(s.quest))return null;
  if(!s.flags||typeof s.flags.herbTaken!=='boolean'||typeof s.flags.banditBeaten!=='boolean')return null;
  // A live actor blocks movement. Loading a save on its tile would create an unreachable state.
  if(Object.entries(ACTORS).some(([id,a]) =>
    (id!=='herb'||!s.flags.herbTaken)&&(id!=='bandit'||!s.flags.banditBeaten)&&
    a.x===p.x&&a.y===p.y))return null;
  if(!Array.isArray(s.inventory)||s.inventory.length>MAX_INVENTORY||s.inventory.some(item=>!['清心草','回春散',DEMO_SWORD].includes(item)))return null;
  // Reject imported potion stacks that cannot be acquired through the demo merchant.
  if(s.inventory.filter(item=>item==='回春散').length>MAX_POTIONS)return null;
  if(s.inventory.filter(item=>item===DEMO_SWORD).length>1 ||
     s.inventory.filter(item=>item==='清心草').length>1 ||
     (s.inventory.includes(DEMO_SWORD) && s.quest!=='completed') ||
     (s.quest==='completed' && !s.inventory.includes(DEMO_SWORD)))return null;
  if(!s.equipment || typeof s.equipment!=='object' || Array.isArray(s.equipment) ||
     Object.keys(s.equipment).length!==1 ||
     ![null,DEMO_SWORD].includes(s.equipment.weapon) ||
     (s.equipment.weapon===DEMO_SWORD && !s.inventory.includes(DEMO_SWORD)))return null;
  if(s.flags.herbTaken!==s.inventory.includes('清心草'))return null;
  if(s.quest==='completed'&&(!s.flags.herbTaken||!s.flags.banditBeaten))return null;
  if(!Array.isArray(s.journal)||s.journal.length>6||s.journal.some(line=>typeof line!=='string'||line.length>300))return null;
  if(typeof s.dialog!=='string'||s.dialog.length>500)return null;
  if(s.combat!==null){
    // An imported first-trial checkpoint must not bypass the quest-acceptance gate.
    // This does not reject historical non-combat v2 saves with legacy quest flags.
    const c=s.combat;
    if(s.dialog || !exactKeys(c,['enemyHp','enemyMaxHp','guard']) ||
       c.enemyMaxHp!==DEMO_ENEMY_MAX_HP ||
       !Number.isInteger(c.enemyHp)||c.enemyHp<1||c.enemyHp>DEMO_ENEMY_MAX_HP||
       typeof c.guard!=='boolean'||!( (s.quest==='active' && !s.flags.banditBeaten && dist(p,ACTORS.bandit)===1) || (s.quest==='completed' && s.flags.banditBeaten && dist(p,ACTORS.elder)===1) ))return null;
  }
  return s;
}


// Engine-owned transition for the original HTML5 demo technique system.
// UI callers must use this boundary instead of applying adapter snapshots directly.
// This remains demo-only and does not encode any jin.swf event or combat data.
export function battleTechnique(state, progression, techniqueId) {
  if (!state || state.version !== SAVE_VERSION ||
      !exactKeys(state.player, ['x','y','hp','maxHp','mp','maxMp','silver']) ||
      !Number.isInteger(state.player.x) || !Number.isInteger(state.player.y) ||
      state.player.x < 0 || state.player.x >= WIDTH ||
      state.player.y < 0 || state.player.y >= HEIGHT ||
      !Number.isSafeInteger(state.player.hp) || !Number.isSafeInteger(state.player.maxHp) ||
      state.player.maxHp !== 100 || state.player.hp < 1 || state.player.hp > state.player.maxHp ||
      !Number.isSafeInteger(state.player.mp) || state.player.maxMp !== MAX_MP ||
      state.player.mp < 0 || state.player.mp > state.player.maxMp ||
      !Number.isSafeInteger(state.player.silver) || state.player.silver < 0 ||
      state.player.silver > MAX_SILVER ||
      !exactKeys(state.flags, ['herbTaken', 'banditBeaten']) ||
      typeof state.flags.herbTaken !== 'boolean' ||
      typeof state.flags.banditBeaten !== 'boolean' ||
      !['active', 'completed'].includes(state.quest) ||
      (state.quest === 'active' && state.flags.banditBeaten) ||
      (state.quest === 'completed' && !state.flags.banditBeaten) ||
      (state.quest === 'active' && dist(state.player, ACTORS.bandit) !== 1) ||
      (state.quest === 'completed' && dist(state.player, ACTORS.elder) !== 1) ||
      typeof state.dialog !== 'string' || state.dialog.length > 0 ||
      !state.combat ||
      Object.keys(state.combat).length !== 3 ||
      !Object.hasOwn(state.combat, 'enemyHp') ||
      !Object.hasOwn(state.combat, 'enemyMaxHp') ||
      !Object.hasOwn(state.combat, 'guard') ||
      state.combat.enemyMaxHp !== DEMO_ENEMY_MAX_HP ||
      !Number.isInteger(state.combat.enemyHp) ||
      state.combat.enemyHp < 1 || state.combat.enemyHp > DEMO_ENEMY_MAX_HP ||
      typeof state.combat.guard !== 'boolean') return null;

  const turn = applyDemoTechniqueTurn(state, progression, techniqueId);
  if (!turn) return null;

  const next = turn.state;
  if (turn.outcome === 'victory') {
    const firstVictory = !next.flags.banditBeaten;
    next.flags.banditBeaten = true;
    addLog(next, firstVictory
      ? '试炼胜利！返回竹隐老人处复命。'
      : '再试胜利！不重复发放任务奖励。');
  }
  return Object.freeze({
    state: next,
    progression: turn.progression,
    outcome: turn.outcome
  });
}
