// Production geometry pipeline, independent official Rust reference.
export async function checkDeformation(d,pipeline,wasm,base){
 const count=8,seeds=new Uint8Array(count*32);seeds.fill(255,32,64);
 for(let i=64;i<seeds.length;i++)seeds[i]=(Math.imul(i,73)^Math.imul(i>>>3,151))&255;
 const params=wasm.geometry_parameters(seeds),expected=wasm.deformation_probe(seeds);
 if(params.length!==count*406||expected.length!==count*7686)throw Error('Deformation reference layout mismatch');
 const buffers=[],make=(size,usage)=>{const b=d.createBuffer({size,usage});buffers.push(b);return b;};
 try{
 const p=make(params.byteLength,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST),v=make(base.byteLength,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST),out=make(expected.byteLength,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC),read=make(expected.byteLength,GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST);
 d.queue.writeBuffer(p,0,params);d.queue.writeBuffer(v,0,base);
 const group=d.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[{binding:1,resource:{buffer:p}},{binding:2,resource:{buffer:v}},{binding:3,resource:{buffer:out}}]});
 const enc=d.createCommandEncoder(),pass=enc.beginComputePass();pass.setPipeline(pipeline);pass.setBindGroup(0,group);pass.dispatchWorkgroups(41,count);pass.end();enc.copyBufferToBuffer(out,0,read,0,expected.byteLength);d.queue.submit([enc.finish()]);await read.mapAsync(GPUMapMode.READ);
 const actual=new Uint32Array(read.getMappedRange());let first=-1;for(let i=0;i<expected.length;i++)if(actual[i]!==expected[i]){first=i;break;}read.unmap();if(first>=0)throw Error(`GPU deformation parity failed: seed ${Math.floor(first/7686)}, vertex ${Math.floor(first%7686/3)}, axis ${first%3}`);return expected.length;
 }finally{for(const b of buffers)b.destroy();}
}
