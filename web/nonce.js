// Shared::next_job / set_task (official miner engine.rs).
const MASK=(1n<<64n)-1n;
export function createNonceAllocator(random=bytes=>globalThis.crypto.getRandomValues(bytes),initialCursor=0n){
 const limbs=new Uint8Array(16);random(limbs);
 let cursor=BigInt.asUintN(64,initialCursor),task=null,lastTask=null;
 return {
  setTask(job){
   if(job===null){task=null;return;}
   if(!/^[0-9a-f]{64}$/i.test(job.pre)||!/^[0-9a-f]{16}$/i.test(job.extra))throw Error('Invalid nonce task');
   const pre=job.pre.toLowerCase();
   if(!lastTask||lastTask.pre!==pre||lastTask.extra!==job.extra.toLowerCase())cursor=0n;
   lastTask=task={pre,extra:job.extra.toLowerCase()};
  },
  reserve(count){
   if(!task)throw Error('No active nonce task');
   if(!Number.isSafeInteger(count)||count<1)throw Error('Invalid nonce count');
   const nonce=new Uint8Array(32),view=new DataView(nonce.buffer);
   view.setBigUint64(0,cursor,true);nonce.set(limbs,8);view.setBigUint64(24,BigInt('0x'+task.extra),true);
   cursor=(cursor+BigInt(count))&MASK;
   return nonce;
  }
 };
}
