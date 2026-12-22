import {readFileSync} from 'node:fs';
import {reciprocalNewton} from '../web/normalization-check.js';
const b=readFileSync(process.argv[2]||'native-reciprocal.bin');if(b.length!==8*(1<<23))throw Error('Incomplete native capture');
const v=new DataView(new ArrayBuffer(4));const float=u=>{v.setUint32(0,u,true);return v.getFloat32(0,true);};const bits=x=>{v.setFloat32(0,x,true);return v.getUint32(0,true);};
let seedMismatch=0,finalMismatch=0,referenceMismatch=0;const examples=[];
for(let i=0;i<1<<23;i++){const x=float(0x3f800000+i),seed=b.readUInt32LE(8*i),native=b.readUInt32LE(8*i+4),q=Math.fround(1/x),web=bits(reciprocalNewton(x,q));if(seed!==bits(q))seedMismatch++;if(native!==bits(reciprocalNewton(x,float(seed))))referenceMismatch++;if(native!==web){finalMismatch++;if(examples.length<16)examples.push({input:(0x3f800000+i).toString(16),native:native.toString(16),web:web.toString(16)});}}
console.log(JSON.stringify({inputs:1<<23,seedMismatch,finalMismatch,referenceMismatch,examples,scope:'normalized mantissas [1,2); JS reference, not actual WebGPU'},null,2));if(finalMismatch||referenceMismatch)process.exitCode=1;
