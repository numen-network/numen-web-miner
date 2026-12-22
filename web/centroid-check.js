// Feed official body moments into the actual prepare_faces pipeline.
export function centroidInputs(physical){
 const rows=Array.from(physical);
 for(const [v,x,y,z] of [[6,24,-48,0],[6,-0,0,-24],[12,1,-1,3],[6,24*2**-149,-24*2**-150,24*2**-126],[6,24*(1+2**-24),24*(1+3*2**-24),-24*(1+2**-24)]]) rows.push(1,v,x,y,z,0,0,0,0,0,0);
 return Float64Array.from(rows);
}
export async function checkCentroid(d,pipeline,wasm){
 const seeds=new Uint8Array(8*32);seeds.fill(255,32,64);for(let i=64;i<seeds.length;i++)seeds[i]=(Math.imul(i,73)^Math.imul(i>>>3,151))&255;
 const words=wasm.deformation_probe(seeds),vertices=new Float32Array(words.buffer,words.byteOffset,words.length);
 const body=centroidInputs(wasm.body_probe(vertices)),count=body.length/11,expected=wasm.centroid_probe(body);
 if(expected.length!==count*3)throw Error('Centroid reference layout mismatch');
 const buffers=[],make=(size,usage)=>{const b=d.createBuffer({size,usage});buffers.push(b);return b;};
 try{
 const input=make(body.byteLength,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST),out=make(count*5124*4,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC),read=make(count*12,GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST);
 d.queue.writeBuffer(input,0,body);
 const group=d.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[{binding:5,resource:{buffer:input}},{binding:14,resource:{buffer:out}}]});
 const enc=d.createCommandEncoder(),pass=enc.beginComputePass();pass.setPipeline(pipeline);pass.setBindGroup(0,group);pass.dispatchWorkgroups(Math.ceil(count/32));pass.end();
 for(let i=0;i<count;i++)enc.copyBufferToBuffer(out,(i*5124+5120)*4,read,i*12,12);
 d.queue.submit([enc.finish()]);await read.mapAsync(GPUMapMode.READ);const actual=new Uint32Array(read.getMappedRange());const errors=[];
 for(let i=0;i<expected.length;i++)if(actual[i]!==expected[i])errors.push(`body ${Math.floor(i/3)} axis ${'XYZ'[i%3]} expected 0x${expected[i].toString(16)} actual 0x${actual[i].toString(16)}`);
 read.unmap();if(errors.length)throw Error(`GPU centroid parity failed ${errors.length}/${expected.length}: ${errors.join('; ')}`);
 return {asteroids:8,synthetic:count-8,coordinates:expected.length,reference:'official centroid / production prepare_faces'};
 }finally{for(const b of buffers)b.destroy();}
}
