export function kahanInputs(){
 const a=new Float32Array(128*40);
 for(let r=0;r<128;r++)for(let i=0;i<40;i++){
  const x=((Math.imul(r+1,7919)^Math.imul(i+1,104729))>>>0)%65521;
  a[r*40+i]=r===0?1:r===1?[16777216,1,-16777216,1][i%4]:r===2?0:r===3?(-1)**i*2**(-i):((x-32760)/32768)*2**((r%25)-12);
 }return a;
}
export async function checkKahan(d,pipeline,wasm){
 const input=kahanInputs(),expected=wasm.kahan_probe(input),buffers=[];
 if(expected.length!==input.length*4)throw Error('Kahan reference layout mismatch');
 const U=GPUBufferUsage,make=(size,usage)=>{const b=d.createBuffer({size,usage});buffers.push(b);return b;};
 try{
 const src=make(input.byteLength,U.STORAGE|U.COPY_DST),out=make(expected.byteLength,U.STORAGE|U.COPY_SRC),read=make(expected.byteLength,U.COPY_DST|U.MAP_READ);
 d.queue.writeBuffer(src,0,input);
 const group=d.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:src}},{binding:10,resource:{buffer:out}}]});
 const enc=d.createCommandEncoder(),p=enc.beginComputePass();p.setPipeline(pipeline);p.setBindGroup(0,group);p.dispatchWorkgroups(2);p.end();enc.copyBufferToBuffer(out,0,read,0,expected.byteLength);d.queue.submit([enc.finish()]);await read.mapAsync(GPUMapMode.READ);
 const actual=new Uint32Array(read.getMappedRange());let errors=0,first=[];
 for(let i=0;i<expected.length;i++)if(actual[i]!==expected[i]){errors++;if(first.length<16)first.push(`lane ${Math.floor(i/160)} term ${Math.floor(i/4)%40} ${['sum','correction','FP64 low','FP64 high'][i%4]} expected ${expected[i].toString(16)} actual ${actual[i].toString(16)}`);}
 read.unmap();if(errors)throw Error(`Kahan parity failed ${errors}/${expected.length}: ${first.join('; ')}`);
 return {lanes:128,terms:input.length,words:expected.length};
 }finally{for(const b of buffers)b.destroy();}
}
