import { createWorldState, moveWorld, WORLD } from "./world.js";
import { createInteractionState, interactWorld, DEMO_NPC, DEMO_ITEM } from "./interaction.js";
import { createWorldSession } from "./world-session.js";
const canvas=document.querySelector("#world"), context=canvas?.getContext("2d");
const status=document.querySelector("#status"), reset=document.querySelector("#reset"), interact=document.querySelector("#interact");
function getStorage(){try{return window.localStorage;}catch{return null;}}
const session=createWorldSession(getStorage()), restored=session.restore();
let state=restored?.world??createWorldState();
let interaction=restored?.interaction??createInteractionState();
let notice=restored?"已恢复上次成功保存的探索进度。":"探索进度会在每次移动和交互后自动保存。";
function render(){
 if(!context)return;
 const cellW=canvas.width/WORLD.width,cellH=canvas.height/WORLD.height;
 context.clearRect(0,0,canvas.width,canvas.height);context.fillStyle="#294333";context.fillRect(0,0,canvas.width,canvas.height);
 context.strokeStyle="rgba(230, 218, 177, .16)";
 for(let x=0;x<=WORLD.width;x++){context.beginPath();context.moveTo(x*cellW,0);context.lineTo(x*cellW,canvas.height);context.stroke();}
 for(let y=0;y<=WORLD.height;y++){context.beginPath();context.moveTo(0,y*cellH);context.lineTo(canvas.width,y*cellH);context.stroke();}
 context.fillStyle="#9b7650";context.fillRect(cellW*(DEMO_NPC.x+.1),cellH*(DEMO_NPC.y+.1),cellW*.8,cellH*.8);
 if(interaction.quest!=="item-found"&&interaction.quest!=="completed"){context.fillStyle="#d8b45f";context.beginPath();context.arc((DEMO_ITEM.x+.5)*cellW,(DEMO_ITEM.y+.5)*cellH,Math.min(cellW,cellH)*.2,0,Math.PI*2);context.fill();}
 context.fillStyle="#e9c77e";context.beginPath();context.arc((state.x+.5)*cellW,(state.y+.5)*cellH,Math.min(cellW,cellH)*.29,0,Math.PI*2);context.fill();
 context.fillStyle="#17251e";context.font="14px system-ui";context.fillText("原创村落演示",14,23);
 const label={"not-started":"未接取",accepted:"寻找行囊","item-found":"待交还",completed:"已完成"}[interaction.quest];
 if(status)status.textContent=`位置：(${state.x+1}, ${state.y+1}) · 行走步数：${state.steps} · 任务：${label}。 ${interaction.message} ${notice}`;
}
function publish(nextWorld,nextInteraction){
 if(!session.save(nextWorld,nextInteraction)){notice="自动存档失败，本次操作未生效；请检查浏览器存储空间。";render();return false;}
 state=nextWorld;interaction=nextInteraction;notice="进度已自动保存。";render();return true;
}
function move(direction){const next=moveWorld(state,direction);if(next.x===state.x&&next.y===state.y)return;publish(next,interaction);}
function performInteraction(){publish(state,interactWorld(interaction,state));}
const keyMap={ArrowUp:"up",w:"up",ArrowDown:"down",s:"down",ArrowLeft:"left",a:"left",ArrowRight:"right",d:"right"};
window.addEventListener("keydown",event=>{const direction=keyMap[event.key];if(!direction)return;event.preventDefault();move(direction);});
document.querySelectorAll("[data-move]").forEach(button=>button.addEventListener("click",()=>move(button.dataset.move)));
interact?.addEventListener("click",performInteraction);
reset?.addEventListener("click",()=>publish(createWorldState(),createInteractionState()));
render();
