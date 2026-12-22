import {createNonceAllocator} from './nonce.js';
import {createSeedSession} from './gpu.js';
import {add,hex} from './common.js';
export function checkNonceAllocator(){
 const a=createNonceAllocator(b=>b.fill(0x42)),pre='ab'.repeat(32),extra='0123456789abcdef',j={pre,extra};
 const check=(count,start,e=extra)=>{const expected=new Uint8Array(32).fill(0x42),v=new DataView(expected.buffer);v.setBigUint64(0,start,true);v.setBigUint64(24,BigInt('0x'+e),true);if(hex(a.reserve(count))!==hex(expected))throw Error('Nonce allocator mismatch at '+start);};
 a.setTask(j);check(4,0n);check(1024,4n);a.setTask({...j,difficulty:'2'});check(4,1028n);a.setTask({...j,extra:'00'.repeat(8)});check(1,0n,'00'.repeat(8));a.setTask({...j,pre:'cd'.repeat(32)});check(1,0n);a.setTask(null);a.setTask(j);check(1,0n);
 return {allocator:'PASS',reservations:6};
}
export async function checkNonceGpu(device,wasm){
 const allocator=checkNonceAllocator(),session=await createSeedSession(device,'nonce_probe');let checked=0;
 try{for(const prefix of [0,4,8,12,16,20,24,28,32]){const n=new Uint8Array(32).fill(0x42);n.fill(255,0,prefix);const count=129,expected=wasm.nonce_probe(n,count),actual=await session.run(new Uint8Array(32),n,count);for(let i=0;i<count;i++){const ref=hex(expected.subarray(i*32,i*32+32));if(ref!==hex(add(n,i))||ref!==hex(actual.subarray(i*32,i*32+32)))throw Error(`Nonce parity failed: prefix ${prefix}, lane ${i}, expected ${ref}, GPU ${hex(actual.subarray(i*32,i*32+32))}`);checked++;}}return {...allocator,gpuNonces:checked,bytes:checked*32};}finally{session.close();}
}
