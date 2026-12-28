import test from "node:test";
import assert from "node:assert/strict";
import { WORLD, initialState, move, interact, collectHerb, encodeSave, safeLoad } from "../src/game-state.js";
test("movement is one legal tile and respects map bounds/obstacles", () => {
 const start=initialState(); assert.equal(move(start,-2,0),start); assert.deepEqual(move(start,-1,0).player,{x:0,y:2,hp:30}); assert.equal(move(start,0,-1).player.y,1); assert.equal(move(start,1,0).player.x,2); assert.equal(move({...start,player:{x:3,y:2,hp:30}},1,0).player.x,3);
});
test("quest can only be accepted beside the original demo keeper", () => {
 const far=interact(initialState()); assert.equal(far.quest,"unstarted");
 const near={...initialState(),player:{x:6,y:2,hp:30}}; assert.equal(interact(near).quest,"active");
});
test("demo basket reward is one-time after quest acceptance", () => {
 let s={...initialState(),quest:"active",metKeeper:true,player:{x:8,y:4,hp:30}};
 s=collectHerb(s); assert.equal(s.quest,"completed"); assert.equal(s.herbs,2); assert.equal(s.silver,17);
 assert.equal(collectHerb(s),s);
});
test("save round-trip validates and rejects malformed or out-of-range data", () => {
 const s=initialState(); assert.deepEqual(safeLoad(encodeSave(s)),s);
 assert.equal(safeLoad("{"),null);
 const bad=(patch)=>JSON.stringify({version:1,state:{...s,...patch}});
 assert.equal(safeLoad(bad({player:{x:99,y:0,hp:30}})),null);
 assert.equal(safeLoad(bad({player:{x:1,y:2,hp:31}})),null);
 assert.equal(safeLoad(bad({player:{x:4,y:2,hp:30}})),null);
 assert.equal(safeLoad(bad({metKeeper:"false"})),null);
 assert.equal(safeLoad(bad({quest:"active"})),null);
 assert.equal(safeLoad(bad({message:null})),null);
});
test("world dimensions are stable",()=>{assert.equal(WORLD.width,10);assert.equal(WORLD.height,6);});
