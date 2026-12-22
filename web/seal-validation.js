import {hex,parse} from './common.js';
// Miner-side equivalent of the pinned reference's exact work and target checks.
// Not a substitute for node consensus or block import.
export function validateSeal(engine,pre,seal,target){
 if(!(pre instanceof Uint8Array)||pre.length!==32||!(seal instanceof Uint8Array)||seal.length!==64||!(target instanceof Uint8Array)||target.length!==32)return false;
 const nonce=seal.slice(0,32),work=seal.slice(32);
 if(!engine.meets_target(work,target))return false;
 const expected=engine.scan(pre,nonce);
 return expected.length===32&&hex(expected)===hex(work);
}
export function validateCandidate(engine,{pre,nonce,work,target=new Uint8Array(32).fill(255)},nodeVerify){
 if(!(nonce instanceof Uint8Array)||nonce.length!==32||typeof work!=='string'||!/^[0-9a-f]{64}$/i.test(work))return false;
 const seal=new Uint8Array(64);seal.set(nonce);seal.set(parse(work),32);return nodeVerify ? (pre instanceof Uint8Array && pre.length===32 && target instanceof Uint8Array && target.length===32 && engine.meets_target(seal.slice(32),target) && nodeVerify(pre,seal)) : validateSeal(engine,pre,seal,target);
}

// Replay returns the authoritative candidate, never the original GPU hash.
export function replayCandidate(candidate, canonicalWork, observe=()=>{}) {
 const {pre,nonce,work,target}=candidate;
 if (![pre,nonce,target].every(v=>v instanceof Uint8Array&&v.length===32)||typeof work!=='string'||!/^[0-9a-f]{64}$/i.test(work)) return null;
 const expected=canonicalWork(pre,nonce);
 const detail={pre:hex(pre),nonce:hex(nonce),gpuWork:work,target:hex(target)};
 if (!(expected instanceof Uint8Array)||expected.length!==32){observe({...detail,result:'scan-failed'});return null;}
 const canonical=hex(expected), mismatch=canonical!==work.toLowerCase();
 const valid=canonical<=hex(target);
 observe({...detail,canonicalWork:canonical,mismatch,result:valid?'valid':'target-miss'});
 return valid?{...candidate,work:canonical}:null;
}
