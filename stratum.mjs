import {target,stratumDifficulty} from './web/target.js';
import {reverseHex} from './web/pools.js';
const hex=(s,n)=>typeof s==='string'&&s.length===n&&/^[0-9a-f]+$/i.test(s);
export function poolJob(params,difficulty,extra){
 if(!Array.isArray(params)||params.length!==3)throw Error('Invalid notify');
 const [id,pre,cleanJob]=params;const h=typeof pre==='string'?pre.replace(/^0x/i,''):'';
 if(typeof id!=='string'||typeof cleanJob!=='boolean'||!hex(h,64)||!hex(extra,16))throw Error('Invalid job');
 const d=stratumDifficulty(difficulty);return {cleanJob,next:{id,pre:h.toLowerCase(),target:target(d),difficulty:String(d),extra:extra.toLowerCase()}};
}
export function poolSubmit(user,job,nonce,work){
 if(!hex(nonce,64)||!hex(work,64)||typeof job.id!=='string')throw Error('Invalid share');
 const wire=reverseHex(nonce).toLowerCase();if(wire.slice(0,16)!==job.extra.toLowerCase()||BigInt('0x'+work)>BigInt('0x'+job.target))throw Error('Invalid share target or extranonce');
 return [user,job.id,wire,work.toLowerCase()];
}
export function poolVerdict(j){const e=j.error;return {accepted:e==null&&j.result===true,reason:e==null?JSON.stringify(j.result??null):typeof (e?.[1]??e?.message)==='string'?(e[1]??e.message):JSON.stringify(e)};}
