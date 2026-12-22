import {seedSource,seedJob} from './seed-source.js';
export async function gpuSeeds(pre,nonce,count){const session=await createSeedSession();try{return await session.run(pre,nonce,count);}finally{session.close();}}
export async function createSeedSession(sharedDevice,entryPoint="poscan_seed"){
 const ownsDevice=!sharedDevice;
 let device=sharedDevice;
 if(ownsDevice){if(!navigator.gpu)throw Error('WebGPU unavailable');const adapter=await navigator.gpu.requestAdapter({powerPreference:'high-performance'});if(!adapter)throw Error('No adapter');device=await adapter.requestDevice();}
 try{
 const module=device.createShaderModule({code:await seedSource()});const info=await module.getCompilationInfo();const errors=info.messages.filter(x=>x.type==='error');if(errors.length)throw Error(errors.map(x=>x.message).join('\n'));
 const pipeline=await device.createComputePipelineAsync({layout:'auto',compute:{module,entryPoint}});
 let input,out,read,capacity=0,lost=false;device.lost.then(()=>{lost=true;});
 return {get lost(){return lost;},close:()=>{input?.destroy();out?.destroy();read?.destroy();if(ownsDevice)device.destroy();},async run(pre,nonce,count){
 const bytes=seedJob(pre,nonce,count);
 if(!input)input=device.createBuffer({size:68,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});
 if(capacity<count){out?.destroy();read?.destroy();capacity=0;out=device.createBuffer({size:count*32,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC});read=device.createBuffer({size:count*32,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});capacity=count;}
 device.queue.writeBuffer(input,0,bytes);
 try{const bind=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:input}},{binding:1,resource:{buffer:out}}]});const enc=device.createCommandEncoder();const pass=enc.beginComputePass();pass.setPipeline(pipeline);pass.setBindGroup(0,bind);pass.dispatchWorkgroups(Math.ceil(count/128));pass.end();enc.copyBufferToBuffer(out,0,read,0,count*32);device.queue.submit([enc.finish()]);await read.mapAsync(GPUMapMode.READ,0,count*32);const result=new Uint8Array(read.getMappedRange(0,count*32)).slice();read.unmap();return result;
 }finally{if(read.mapState==="mapped")read.unmap();}}};
 }catch(e){if(ownsDevice)device.destroy();throw e;}
}
