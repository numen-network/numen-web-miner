// Validate the production draw kernel, not a separate approximation.
export async function checkDraw(d,pipeline,wasm){
 const count=32,seeds=new Uint8Array(count*32);seeds.fill(255,32,64);
 for(let i=64;i<seeds.length;i++)seeds[i]=(Math.imul(i,73)^Math.imul(i>>>3,151))&255;
 const expected=wasm.geometry_parameters(seeds);
 if(expected.length!==count*406)throw Error('Draw parameter layout mismatch');
 const size=expected.byteLength,buffers=[];
 const make=(size,usage)=>{const b=d.createBuffer({size,usage});buffers.push(b);return b;};
 try{
 const input=make(seeds.byteLength,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST),output=make(size,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC),read=make(size,GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST);
 d.queue.writeBuffer(input,0,seeds);
 const group=d.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:input}},{binding:1,resource:{buffer:output}}]});
 const enc=d.createCommandEncoder(),pass=enc.beginComputePass();pass.setPipeline(pipeline);pass.setBindGroup(0,group);pass.dispatchWorkgroups(Math.ceil(count/32));pass.end();enc.copyBufferToBuffer(output,0,read,0,size);d.queue.submit([enc.finish()]);await read.mapAsync(GPUMapMode.READ);
 const actual=new Uint32Array(read.getMappedRange()),ref=new Uint32Array(expected.buffer,expected.byteOffset,expected.length);let mismatches=0,first=-1;const details=[];
 for(let i=0;i<ref.length;i++)if(actual[i]!==ref[i]){if(first<0)first=i;mismatches++;const k=i%406;const fields=["x.hi","x.lo","y.hi","y.lo","z.hi","z.lo","radiusOrAmp.hi","radiusOrAmp.lo","depthOrSharp.hi","rimOrSharp.lo"];const label=k>=150?`perm[${k-150}]`:k>=50?`crater[${Math.floor((k-50)/10)}].${fields[(k-50)%10]}`:k>=10?`lobe[${Math.floor((k-10)/10)}].${fields[(k-10)%10]}`:`axis/noise[${k}]`;if(details.length<64)details.push(`seed ${Math.floor(i/406)} word ${k} ${label}: expected 0x${ref[i].toString(16).padStart(8,"0")} got 0x${actual[i].toString(16).padStart(8,"0")}`);}
 read.unmap();if(mismatches)throw Error(`GPU draw parity failed: ${mismatches}/${ref.length}, first seed ${Math.floor(first/406)}, parameter ${first%406}. ${details.join("; ")}`);
 return ref.length;
 }finally{for(const b of buffers)b.destroy();}
}
