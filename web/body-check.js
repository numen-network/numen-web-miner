// Use identical official vertices to isolate the production body kernel.
export async function checkBody(d,pipeline,wasm,faces,all=false){
 const count=8,seeds=new Uint8Array(count*32);seeds.fill(255,32,64);
 for(let i=64;i<seeds.length;i++)seeds[i]=(Math.imul(i,73)^Math.imul(i>>>3,151))&255;
 const words=wasm.deformation_probe(seeds),vertices=new Float32Array(words.buffer,words.byteOffset,words.length),expected=wasm.body_probe(vertices);
 if(expected.length!==count*11)throw Error('Body reference layout mismatch');
 const buffers=[],make=(size,usage)=>{const b=d.createBuffer({size,usage});buffers.push(b);return b;};
 try{
 const v=make(vertices.byteLength,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST),f=make(faces.byteLength,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST),out=make(expected.byteLength,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC),read=make(expected.byteLength,GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST);
 d.queue.writeBuffer(v,0,vertices);d.queue.writeBuffer(f,0,faces);
 const group=d.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[{binding:3,resource:{buffer:v}},{binding:4,resource:{buffer:f}},{binding:5,resource:{buffer:out}}]});
 const enc=d.createCommandEncoder(),pass=enc.beginComputePass();pass.setPipeline(pipeline);pass.setBindGroup(0,group);pass.dispatchWorkgroups(count);pass.end();enc.copyBufferToBuffer(out,0,read,0,expected.byteLength);d.queue.submit([enc.finish()]);await read.mapAsync(GPUMapMode.READ);
 const actual=new DataView(read.getMappedRange()),ref=new DataView(expected.buffer,expected.byteOffset,expected.byteLength);let errors=[];
 for(let i=0;i<count;i++)for(let m=0;m<(all?11:2);m++){const j=(i*11+m)*8; if(actual.getBigUint64(j,true)!==ref.getBigUint64(j,true))errors.push(`seed ${i} ${['area','volume*6','first X','first Y','first Z','second XX','second XY','second XZ','second YY','second YZ','second ZZ'][m]} expected ${ref.getBigUint64(j,true).toString(16)} actual ${actual.getBigUint64(j,true).toString(16)}`);}
 read.unmap();if(errors.length)throw Error(`GPU body parity failed ${errors.length}/${count*(all?11:2)}: ${errors.join('; ')}`);return {seeds:count,moments:count*(all?11:2),reference:'official 128-lane cooperative order'};
 }finally{for(const b of buffers)b.destroy();}
}
