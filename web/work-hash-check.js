import {quantizationInputs} from './quantization-check.js';
export function workPreimage(pre,buckets){
 if(pre.length!==32||buckets.length!==23)throw Error('Invalid work input length');
 const bytes=new Uint8Array(226);bytes.set(new TextEncoder().encode('poscan-v1'),0);bytes.set(pre,10);
 const v=new DataView(bytes.buffer);for(let i=0;i<23;i++)v.setBigInt64(42+i*8,buckets[i],true);return bytes;
}
export function workPrehashes(){return [new Uint8Array(32),new Uint8Array(32).fill(255),Uint8Array.from({length:32},(_,i)=>i),Uint8Array.from({length:32},(_,i)=>(i*73+19)&255)];}
export async function checkWorkHash(d,p,wasm){
 const rows=quantizationInputs(),n=rows.length/23,engine=new wasm.Engine(),buffers=[];
 const U=GPUBufferUsage,storage=U.STORAGE|U.COPY_DST|U.COPY_SRC;
 const make=(size,usage)=>{const b=d.createBuffer({size,usage});buffers.push(b);return b;};
 let comparisons=0;
 try{
 const f=make(rows.byteLength,storage),pre=make(32,storage),out=make(n*216,storage),read=make(n*216,U.MAP_READ|U.COPY_DST);
 d.queue.writeBuffer(f,0,rows);
 for(const prefix of workPrehashes()){
 d.queue.writeBuffer(pre,0,prefix);
 const enc=d.createCommandEncoder(),pass=enc.beginComputePass();pass.setPipeline(p);pass.setBindGroup(0,d.createBindGroup({layout:p.getBindGroupLayout(0),entries:[{binding:7,resource:{buffer:f}},{binding:8,resource:{buffer:pre}},{binding:9,resource:{buffer:out}}]}));pass.dispatchWorkgroups(Math.ceil(n/16));pass.end();enc.copyBufferToBuffer(out,0,read,0,n*216);d.queue.submit([enc.finish()]);await read.mapAsync(GPUMapMode.READ);
 try{const v=new DataView(read.getMappedRange());for(let k=0;k<n;k++){
 const buckets=BigInt64Array.from({length:23},(_,i)=>v.getBigInt64(k*216+i*8,true));
 const expected=engine.hash_buckets(prefix,buckets);const actual=new Uint8Array(32),a=new DataView(actual.buffer);
 for(let i=0;i<8;i++)a.setUint32(i*4,v.getUint32(k*216+184+i*4,true),false);
 const independent=new Uint8Array(await crypto.subtle.digest('SHA-256',workPreimage(prefix,buckets)));
 for(let i=0;i<32;i++)if(actual[i]!==expected[i]||actual[i]!==independent[i])throw Error(`Work hash parity failed: prehash ${comparisons/n|0}, row ${k}, byte ${i}`);
 comparisons++;
 }}finally{read.unmap();}
 }
 return {cases:comparisons,bytes:comparisons*32,reference:'official Rust hash_buckets + Web Crypto SHA-256; production finish_work'};
 }finally{engine.free();for(const b of buffers)b.destroy();}
}
