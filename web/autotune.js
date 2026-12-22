import {record} from './diagnostics.js';
import {median} from './batch.js';
import {add} from './common.js';
export const scanEntries=['scan_sh_all'];
export function scanWidth(code,width){if(width!==128)throw Error('Cooperative scan requires width 128');return code;}
export function bestTrial(rows){return rows.filter(r=>r.valid&&r.ms>0&&Number.isFinite(r.ms)).sort((a,b)=>b.count/b.ms-a.count/a.ms)[0];}
export async function tuneSession(session,verify,{stopped=()=>false,duty=40,progress=()=>{},hot=()=>false}={}){
 const pre=crypto.getRandomValues(new Uint8Array(32)),nonce=crypto.getRandomValues(new Uint8Array(32)),target=new Uint8Array(32).fill(255),rows=[];
 const rest=async ms=>{await new Promise(r=>setTimeout(r,Math.max(50,ms*(100/Math.min(duty,40)-1))));};
 for(const width of session.widths){if(stopped())return null;if(hot())throw Error("AutoTune stopped: GPU temperature >= 80 C");progress(`AutoTune: checking workgroup ${width}`);try{await session.setWidth(width);const t=performance.now(),hits=await session.run(pre,nonce,8,()=>{},null,target);await rest(performance.now()-t);let valid=hits.length===8&&new Set(hits.map(h=>h.index)).size===8;for(const h of hits){if(stopped())return null;if(hot())throw Error("AutoTune stopped: GPU temperature >= 80 C");valid=valid&&await verify({pre,nonce:add(nonce,h.index),work:h.work});}record('tune-validation',{width,valid,count:8});if(!valid)continue;
 for(const count of [256,512,1024,2048].filter(n=>n<=session.capacity)){const times=[],stages=[];for(let i=0;i<3;i++){if(stopped())return null;if(hot())throw Error("AutoTune stopped: GPU temperature >= 80 C");const t=performance.now();await session.run(pre,nonce,count,()=>{},null,new Uint8Array(32));const ms=performance.now()-t;if(i){times.push(ms);stages.push({...session.lastStageMs});}await rest(ms);}const row={width,count,ms:median(times),stageMs:Object.fromEntries(scanEntries.filter(e=>stages.every(s=>Number.isFinite(s[e])&&s[e]>0)).map(e=>[e,median(stages.map(s=>s[e]))])),valid:true};rows.push(row);record('tune-trial',row);}
 }catch(e){record('tune-error',{width,message:String(e)});if(session.lost||hot())throw e;}}
 const best=bestTrial(rows);if(!best)throw Error('No GPU configuration passed AutoTune verification');await session.setWidth(best.width);if(session.setStageWidths&&!stopped()&&!hot()){
 const map=chooseStageWidths(rows,best);if(scanEntries.some(e=>map[e]!==best.width)){
 try{await session.setStageWidths(map);const check=await session.run(pre,nonce,8,()=>{},null,target);let valid=check.length===8&&new Set(check.map(h=>h.index)).size===8;for(const h of check)valid=valid&&await verify({pre,nonce:add(nonce,h.index),work:h.work});await rest(50);
 if(valid){const times=[];for(let i=0;i<3;i++){if(stopped()||hot())throw Error('Mixed tuning interrupted');const t=performance.now();await session.run(pre,nonce,best.count,()=>{},null,new Uint8Array(32));const ms=performance.now()-t;if(i)times.push(ms);await rest(ms);}const ms=median(times);record('tune-mixed',{map,ms,baseline:best.ms,valid});if(ms<best.ms*0.99){best.stageWidths=map;best.ms=ms;}else await session.setWidth(best.width);}else await session.setWidth(best.width);
 }catch(e){await session.setWidth(best.width);record('tune-error',{message:String(e)});if(hot()||session.lost)throw e;}
 }}record('tune-selected',best);return best;
}

export function chooseStageWidths(rows,best){return Object.fromEntries(scanEntries.map(e=>{const candidates=rows.filter(r=>r.valid&&r.count===best.count&&Number.isFinite(r.stageMs?.[e])&&r.stageMs[e]>0).sort((a,b)=>a.stageMs[e]-b.stageMs[e]);return [e,candidates[0]?.width??best.width];}));}
