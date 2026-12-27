import test from 'node:test';
import assert from 'node:assert/strict';
import {nextCpuBatch,gpuBatchConfig,isNewerSnapshot} from './live-scheduler.js';
import {createCpuWorker} from './worker-client.js';
import {createPreciseWait} from './precise-wait.js';
test('CPU work grows for fast cores and shrinks for slow cores',()=>{
 assert.equal(nextCpuBatch(4,15),8);assert.equal(nextCpuBatch(64,10),64);
 assert.equal(nextCpuBatch(8,250),4);assert.equal(nextCpuBatch(1,900),1);
 assert.equal(nextCpuBatch(16,100),16);
});
test('GPU tuning uses adapter capacity and mobile latency constraints',()=>{
 assert.equal(gpuBatchConfig(32).initial,32);assert.equal(gpuBatchConfig(512,true).initial,16);
 assert.equal(gpuBatchConfig(512,true).floor,1);
 assert.ok(gpuBatchConfig(512,true).maxMs<gpuBatchConfig(512).maxMs);
});
test('out of order status response never replaces newer mining job',()=>{
 assert(isNewerSnapshot({}, {revision:1}));assert(!isNewerSnapshot({revision:4},{revision:3}));
 assert(!isNewerSnapshot({revision:4},{revision:4}));assert(!isNewerSnapshot({},{}));
});
test('CPU worker readiness, response and immediate stop',async()=>{
 const mock={postMessage(data){if(data.type==='init')queueMicrotask(()=>this.onmessage({data:{ready:true}}));},terminate(){this.terminated=true;}};
 const w=createCpuWorker(mock);assert.deepEqual(await w.ready(),{ready:true});
 const pending=w.run({count:8});mock.onmessage({data:{hits:[],elapsedMs:5}});
 assert.equal((await pending).elapsedMs,5);
 const aborted=w.run({count:8});w.close();await assert.rejects(aborted,/stopped/);assert(mock.terminated);
});
test('closing GPU wait cancels fallback timer',async()=>{
 const w=createPreciseWait();const p=w.wait(60000);w.close();await p;
});
