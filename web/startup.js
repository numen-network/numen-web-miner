import {add,hex} from './common.js';
import {record} from './diagnostics.js';
export async function startupCheck(session,verify,{stopped=()=>false,progress=()=>{},audit,replay}={}){
 if(stopped())return null;
 progress('Checking GPU calculation…');
 const pre=crypto.getRandomValues(new Uint8Array(32)),nonce=crypto.getRandomValues(new Uint8Array(32)),target=new Uint8Array(32).fill(255);
 const count=Math.min(8,session.capacity);
 const hits=await session.run(pre,nonce,count,()=>{},null,target);
 if(stopped())return null;
 let valid=hits.length===count&&new Set(hits.map(h=>h.index)).size===count;let exact=0,corrected=0;
 for(const h of hits){if(stopped())return null;const indexOK=Number.isInteger(h.index)&&h.index>=0&&h.index<count;const n=indexOK?add(nonce,h.index):null;const nonceOK=indexOK&&(h.nonce===undefined||h.nonce===hex(n));let ok=false,error,canonicalWork;try{if(nonceOK&&typeof h.work==='string'&&/^[0-9a-f]{64}$/i.test(h.work)){const candidate={pre,nonce:n,work:h.work,target};ok=await verify(candidate);if(ok)exact++;else if(replay){const r=await replay(candidate);if(r&&typeof r.work==='string'&&/^[0-9a-f]{64}$/i.test(r.work)&&r.work!==h.work&&await verify({...candidate,work:r.work})){ok=true;corrected++;canonicalWork=r.work;}}}}catch(e){error=String(e);}record('startup-candidate',{pre:hex(pre),nonce:n?hex(n):null,index:h.index,gpuNonce:h.nonce,gpuWork:h.work,valid:!!ok,canonicalWork,error});valid=valid&&!!ok;}
 record('startup-validation',{count,valid,exact,corrected});
 if(!valid||corrected){if(audit){try{record('startup-audit',await audit(session,pre,nonce,count));}catch(e){record('startup-audit',{error:String(e)});}}if(!valid)throw Error('GPU startup verification failed; see startup-candidate and startup-audit in profiler');}
 if(corrected)progress(`GPU canonical replay: ${exact}/${count} exact, ${corrected} corrected`);
 const config={count:Math.min(2048,session.capacity),width:session.widths.includes(64)?64:32};record('startup-selected',config);return config;
}
