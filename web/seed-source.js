// One canonical SHA-256 shader; only storage binding locations differ.
export async function seedSource(direct=false){
 const response=await fetch('./seed.wgsl');
 if(response.ok===false)throw Error(`Cannot load seed shader: ${response.status}`);
 const source=await response.text();
 return direct?source.replace('@binding(0) var<storage,read> job','@binding(17) var<storage,read> job').replace('@binding(1) var<storage,read_write> output','@binding(0) var<storage,read_write> output'):source;
}
export function seedJob(pre,nonce,count){
 if(!(pre instanceof Uint8Array)||pre.length!==32||!(nonce instanceof Uint8Array)||nonce.length!==32)throw Error('Expected 32-byte prehash and nonce');
 if(!Number.isInteger(count)||count<1||count>0xffffffff)throw Error('Invalid seed count');
 const bytes=new Uint8Array(68);bytes.set(pre);bytes.set(nonce,32);new DataView(bytes.buffer).setUint32(64,count,true);return bytes;
}
