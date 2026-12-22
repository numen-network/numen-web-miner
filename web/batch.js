import {packing} from './dispatch.js';
export const STRIDE=327680;
// All per-nonce storage, readbacks and seed staging (conservative).
export const BYTES_PER_NONCE=STRIDE+7686*4+210*4+5124*4+4+32+88+184+216+4+160+184+216+88+64+128;
export const FIXED_BYTES=1024*1024;
export function batchCandidates(limits,budget=1024**3,remaining=Infinity){
 const dispatchCap=Math.min(limits.maxComputeWorkgroupsPerDimension,...Object.values(packing).map(([lanes,width])=>Math.floor(limits.maxComputeWorkgroupsPerDimension*width/lanes)));
 const cap=Math.floor(Math.min(limits.maxStorageBufferBindingSize/STRIDE,limits.maxBufferSize/STRIDE,dispatchCap,(budget-FIXED_BYTES)/BYTES_PER_NONCE,remaining));
 const a=[];for(let n=1;n<=cap;n*=2)a.push(n);return a.filter(n=>n>=32||cap<32);
}
export function bestBatch(samples){return samples.filter(s=>Number.isFinite(s.ms)&&s.ms>0).reduce((best,s)=>!best||s.count/s.ms>best.count/best.ms?s:best,null)?.count;}
export function median(values){const a=[...values].sort((a,b)=>a-b);return a[Math.floor(a.length/2)];}

// Soft execution budget: measured after completion, not a GPU watchdog.
export const MAX_CHUNK_MS=1500;
export const PROFILE_TTL=7*24*60*60*1000;
export function profileKey(info,limits,budget,timestamp){
 const fields=['vendor','architecture','device','description'].map(k=>String(info?.[k]||''));
 if(!fields[2]&&!fields[3])return null; // avoid sharing unidentified GPU profiles
 return 'numen-batch-v1:'+JSON.stringify([fields,limits,budget,timestamp,MAX_CHUNK_MS]);
}
export function readProfile(storage,key,candidates,now=Date.now()){
 if(!key)return null;try{const p=JSON.parse(storage.getItem(key));return p&&candidates.includes(p.count)&&Number.isFinite(p.ms)&&p.ms>0&&p.ms<=MAX_CHUNK_MS&&Number.isFinite(p.time)&&now>=p.time&&now-p.time<=PROFILE_TTL?p:null;}catch{return null;}
}
export function saveProfile(storage,key,sample,now=Date.now()){
 if(!key||!sample||!Number.isFinite(sample.ms)||sample.ms<=0||sample.ms>MAX_CHUNK_MS)return;try{storage.setItem(key,JSON.stringify({...sample,time:now}));}catch{}
}
export function safeBest(samples){return bestBatch(samples.filter(s=>s.ms<=MAX_CHUNK_MS))||samples.filter(s=>Number.isFinite(s.ms)&&s.ms>0).sort((a,b)=>a.count-b.count)[0]?.count;}
export function nextPhysical(count,ms){return ms>MAX_CHUNK_MS?Math.max(1,Math.min(Math.floor(count/2),Math.floor(count*MAX_CHUNK_MS/ms))):count;}
