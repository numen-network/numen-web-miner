export function covarianceInputs(physical=[]){
 const rows=Array.from(physical);
 for(const [v,x,y,z] of [[6,0,0,0],[6,24,-48,12],[-6,24,-48,12],[12,1,-1,3],[6e-12,0,0,0],[3e-12,0,0,0],[0,0,0,0],[Infinity,0,0,0],[NaN,0,0,0]])rows.push(1,v,x,y,z,120,15,-30,240,45,360);
 return Float64Array.from(rows);
}
export function covarianceReference(row){const vol=row[1]/6;if(!Number.isFinite(vol)||Math.abs(vol)<1e-12)return Array(9).fill(NaN);const c=[2,3,4].map(i=>row[i]/24/vol),out=Array(9);let n=5;for(let i=0;i<3;i++)for(let j=i;j<3;j++)out[i*3+j]=out[j*3+i]=row[n++]/120/vol-c[i]*c[j];return out;}
export async function checkCovariance(d,pipeline,wasm){
 const seeds=new Uint8Array(8*32);seeds.fill(255,32,64);for(let i=64;i<seeds.length;i++)seeds[i]=(Math.imul(i,73)^Math.imul(i>>>3,151))&255;
 const words=wasm.deformation_probe(seeds),vertices=new Float32Array(words.buffer,words.byteOffset,words.length),body=covarianceInputs(wasm.body_probe(vertices)),count=body.length/11,expected=wasm.covariance_probe(body);
 if(expected.length!==count*9)throw Error('Covariance reference layout mismatch');
 const buffers=[],make=(size,usage)=>{const b=d.createBuffer({size,usage});buffers.push(b);return b;};
 try{const input=make(body.byteLength,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST),out=make(count*160,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC),read=make(count*160,GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST);d.queue.writeBuffer(input,0,body);
 const group=d.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[{binding:5,resource:{buffer:input}},{binding:13,resource:{buffer:out}}]});const enc=d.createCommandEncoder(),pass=enc.beginComputePass();pass.setPipeline(pipeline);pass.setBindGroup(0,group);pass.dispatchWorkgroups(Math.ceil(count/32));pass.end();enc.copyBufferToBuffer(out,0,read,0,count*160);d.queue.submit([enc.finish()]);await read.mapAsync(GPUMapMode.READ);
 const actual=new DataView(read.getMappedRange()),ref=new DataView(expected.buffer,expected.byteOffset,expected.byteLength),errors=[];for(let i=0;i<count;i++){for(let j=0;j<9;j++){const a=i*160+j*8,b=(i*9+j)*8;if(Number.isNaN(ref.getFloat64(b,true))? !Number.isNaN(actual.getFloat64(a,true)):actual.getBigUint64(a,true)!==ref.getBigUint64(b,true))errors.push(`${i}:${j}`);}const v=body[i*11+1]/6;if(!Object.is(actual.getFloat64(i*160+96,true),v))errors.push(`${i}:volume`);}read.unmap();if(errors.length)throw Error(`Covariance parity failed: ${errors.join(', ')}`);return {asteroids:8,synthetic:count-8,matrixElements:count*9,volumes:count,reference:'official Frame covariance / production eigen_covariance; NaN class for invalid volume'};
 }finally{for(const b of buffers)b.destroy();}
}
