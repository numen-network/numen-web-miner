export const steps=Array.from({length:23},(_,i)=>(i<2?.03:i===2?.08:i<15?.10:.12)*1e-5);
const bits=new DataView(new ArrayBuffer(8));
function adjacent(x,delta){bits.setFloat64(0,x,true);bits.setBigUint64(0,bits.getBigUint64(0,true)+BigInt(delta),true);return bits.getFloat64(0,true);}
export function quantizationInputs(){
 const rows=[];
 for(const q of [0,-0,0.5,-0.5,1.5,-1.5,2.5,-2.5,1000000.5,-1000000.5,2**52, -(2**52),2**63,-(2**63),2**64,-(2**64),Infinity,-Infinity,NaN,Number.MIN_VALUE,-Number.MIN_VALUE])rows.push(steps.map(s=>q*s));
 for(const q of [.5,-.5,1.5,-1.5,1000000.5,-1000000.5,2**63,-(2**63)])for(const delta of [-1,1])rows.push(steps.map(s=>adjacent(q*s,delta)));
 for(let k=0;k<32;k++)rows.push(steps.map((s,i)=>((k*7919+i*104729)%2000001-1000000)*s/7));
 return Float64Array.from(rows.flat());
}
export async function checkQuantization(d,p,wasm){
 const rows=quantizationInputs(),n=rows.length/23,engine=new wasm.Engine(),expected=new BigInt64Array(rows.length);const buffers=[];
 try{for(let k=0;k<n;k++)expected.set(engine.buckets(rows.subarray(k*23,k*23+23)),k*23);
 const U=GPUBufferUsage,make=(size,usage)=>{const b=d.createBuffer({size,usage});buffers.push(b);return b;};const storage=U.STORAGE|U.COPY_DST|U.COPY_SRC;
 const f=make(rows.byteLength,storage),pre=make(32,storage),out=make(n*216,storage),read=make(n*216,U.MAP_READ|U.COPY_DST);
 d.queue.writeBuffer(f,0,rows);d.queue.writeBuffer(pre,0,new Uint32Array(8));
 const enc=d.createCommandEncoder(),pass=enc.beginComputePass();pass.setPipeline(p);pass.setBindGroup(0,d.createBindGroup({layout:p.getBindGroupLayout(0),entries:[{binding:7,resource:{buffer:f}},{binding:8,resource:{buffer:pre}},{binding:9,resource:{buffer:out}}]}));pass.dispatchWorkgroups(Math.ceil(n/16));pass.end();enc.copyBufferToBuffer(out,0,read,0,n*216);d.queue.submit([enc.finish()]);await read.mapAsync(GPUMapMode.READ);
 const view=new DataView(read.getMappedRange());let mismatches=0;const errors=[];for(let k=0;k<n;k++)for(let i=0;i<23;i++){const actual=view.getBigInt64(k*216+i*8,true),want=expected[k*23+i];if(actual!==want){mismatches++;if(errors.length<12)errors.push(`${k}:${i} ${actual} != ${want}`);}}read.unmap();if(mismatches)throw Error(`Quantization parity failed (${mismatches}): ${errors.join(', ')}`);return {cases:n,comparisons:n*23,bytes:n*184,reference:'official Rust quantize / libm round; production finish_work'};
 }finally{engine.free();for(const b of buffers)b.destroy();}
}
