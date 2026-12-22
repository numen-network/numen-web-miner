import test from 'node:test';import assert from 'node:assert/strict';import {pipeline} from './pipeline.js';
test('bounded FIFO preserves every item',async()=>{let i=0;const out=[];const s=await pipeline({produce:async()=>i<20?i++:null,consume:async x=>{await new Promise(r=>setTimeout(r,1));out.push(x);}});assert.deepEqual(out,Array.from({length:20},(_,i)=>i));assert.equal(s.peak,2);});
test('consumer failure drains producer safely',async()=>{await assert.rejects(pipeline({produce:async()=>1,consume:async()=>{throw Error('CPU');}}),/CPU/);});
test('producer failure propagates',async()=>{await assert.rejects(pipeline({produce:async()=>{throw Error('GPU');},consume:async()=>{}}),/GPU/);});
test('stop prevents new work',async()=>{let stop=false;await pipeline({stopped:()=>stop,produce:async()=>1,consume:async()=>{stop=true;}});});
