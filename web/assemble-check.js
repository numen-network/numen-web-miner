export function assemblyInputs(){
 const rows=new Float64Array(32*110);
 for(let k=0;k<32;k++){
  const o=k*110,area=1+k/8;
  rows.set([4+k/4,2+k/8,1+k/16,0.5+k/32,area,area*(0.75+k/16)],o);
  for(let j=0;j<96;j++)rows[o+6+j]=k===0?0:((j*37+k*19)%101-50)*2**((j%9)-8);
  for(let j=0;j<8;j++)rows[o+102+j]=area*(k===1?Number(j===7):(j+1)/36);
 }
 return rows;
}
export async function checkAssembly(d,pipelines,wasm){
 const rows=assemblyInputs(),n=rows.length/110,expected=wasm.assemble_probe(rows),state=new Float64Array(n*20),mom=new Float64Array(n*11),partial=new Float64Array(n*105);
 for(let k=0;k<n;k++){const o=k*110;state.set(rows.subarray(o,o+4),k*20);mom[k*11]=rows[o+4];partial.set(rows.subarray(o+6,o+102),k*105);partial[k*105+96]=rows[o+5];partial.set(rows.subarray(o+102,o+110),k*105+97);}
 const buffers=[],make=(size,usage)=>{const b=d.createBuffer({size,usage});buffers.push(b);return b;};const storage=GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC;
 try{const m=make(mom.byteLength,storage),s=make(state.byteLength,storage),h=make(partial.byteLength,storage),f=make(n*184,storage),read=make(n*184,GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST);d.queue.writeBuffer(m,0,mom);d.queue.writeBuffer(s,0,state);d.queue.writeBuffer(h,0,partial);
 const enc=d.createCommandEncoder();for(let i=0;i<3;i++){const p=pipelines[i],pass=enc.beginComputePass();pass.setPipeline(p);const entries=[{binding:5,resource:{buffer:m}},{binding:6,resource:{buffer:h}},{binding:7,resource:{buffer:f}}];if(i===0)entries.push({binding:13,resource:{buffer:s}});pass.setBindGroup(0,d.createBindGroup({layout:p.getBindGroupLayout(0),entries}));pass.dispatchWorkgroups(Math.ceil(n*[1,12,8][i]/32));pass.end();}
 enc.copyBufferToBuffer(f,0,read,0,n*184);d.queue.submit([enc.finish()]);await read.mapAsync(GPUMapMode.READ);const a=new Float64Array(read.getMappedRange()),errors=[];for(let i=0;i<a.length;i++)if(!Object.is(a[i],expected[i]))errors.push(`${Math.floor(i/23)}:${i%23}`);read.unmap();if(errors.length)throw Error(`Assembly bit parity failed (${errors.length}): ${errors.slice(0,16).join(', ')}`);return {cases:n,comparisons:n*23,reference:'official Rust assemble; supplied upstream totals'};}finally{for(const b of buffers)b.destroy();}
}
