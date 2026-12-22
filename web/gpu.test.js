import test from 'node:test';
import assert from 'node:assert/strict';
import {createSeedSession} from './gpu.js';
test('seed session borrows existing device without requesting or destroying it',async()=>{
 const old=globalThis.fetch;let destroyed=0;
 globalThis.fetch=async()=>({text:async()=>''});
 const device={lost:new Promise(()=>{}),createShaderModule:()=>({getCompilationInfo:async()=>({messages:[]})}),createComputePipelineAsync:async()=>({}),destroy:()=>destroyed++};
 try{const session=await createSeedSession(device);session.close();assert.equal(destroyed,0);}finally{globalThis.fetch=old;}
});
