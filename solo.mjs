export const TIMESTAMP_KEY='0xf0c365c3cf59d671eb72da0e7a4113c49f1f0515f462cdcf84e0f1d6045dfcbb';
const hex32=x=>typeof x==='string'&&/^[0-9a-f]{64}$/i.test(x);
export function sealParams(pre,nonce,work){if(![pre,nonce,work].every(hex32))throw Error('Invalid seal bytes');return ['0x'+pre.toLowerCase(),'0x'+(nonce+work).toLowerCase()];}
export function localSolo(url){return ['ws://127.0.0.1:9944/','ws://localhost:9944/'].includes(new URL(url).href);}
export async function readLocalTask(request,now=()=>Date.now()){
 const head=await request('chain_getBlockHash',[]);if(typeof head!=='string'||!hex32(head.slice(2))||!head.startsWith('0x'))throw Error('Invalid head');
 const raw=await request('state_getStorage',[TIMESTAMP_KEY,head]);if(typeof raw!=='string'||!/^0x[0-9a-f]{16}$/i.test(raw))throw Error('Invalid timestamp');
 const timestamp=Buffer.from(raw.slice(2),'hex').readBigUInt64LE();
 const task=await request('mining_getTask',[]);const after=await request('chain_getBlockHash',[]);
 if(head!==after)throw Error('Head changed during task read');
 if(timestamp>BigInt(now()))throw Error('Parent timestamp ahead of local clock');
 return {head,task};
}
export function soloVerdict(value){if(typeof value!=='boolean')throw Error('Invalid mining_submitSeal response');return value;}
