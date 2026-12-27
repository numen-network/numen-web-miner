import test from 'node:test';import assert from 'node:assert/strict';import {meets,mineJob} from './mining.js';
const zero=new Uint8Array(32),max=new Uint8Array(32).fill(255);
test('target big endian inclusive',()=>{assert(meets(zero,zero));assert(meets(zero,max));assert(!meets(max,zero));const a=zero.slice(),b=zero.slice();a[31]=255;b[0]=1;assert(meets(a,b));});
test('candidate only verification and contiguous ranges',async()=>{const bases=[],verified=[];const s={capacity:2,run:async(p,n,c)=>{bases.push(n[0]);return [{index:c-1,work:'00'.repeat(32)}];}};const r=await mineJob(s,{pre:zero,nonce:zero,target:max,count:5},{verify:async c=>{verified.push(c.nonce[0]);return true;}});assert.deepEqual(bases,[0,2,4]);assert.deepEqual(verified,[1,3,4]);assert.equal(r.attempts,5);});
test('stale results not submitted',async()=>{let live=true;const s={capacity:2,run:async()=>{live=false;return [{index:0,work:'00'.repeat(32)}];}};const r=await mineJob(s,{pre:zero,nonce:zero,target:max,count:2},{current:()=>live,verify:()=>{throw Error('stale');}});assert(r.stale);assert.equal(r.verifiedCandidates,0);});
test('overflow splits and preserves indices',async()=>{const s={capacity:4,run:async(p,n,c)=>{if(c>2)throw Error('Candidate overflow');return [{index:c-1,work:'00'.repeat(32)}];}};const seen=[];await mineJob(s,{pre:zero,nonce:zero,target:max,count:4},{batch:4,verify:async c=>{seen.push(c.nonce[0]);return true;}});assert.deepEqual(seen,[1,3]);});
test('bounded triple in flight',async()=>{let active=0,peak=0;const s={capacity:2,depth:()=>3,run:async()=>{active++;peak=Math.max(peak,active);await new Promise(r=>setTimeout(r,5));active--;return [];}};const r=await mineJob(s,{pre:zero,nonce:zero,target:max,count:8},{batch:2,verify:async()=>true});assert.equal(peak,3);assert.equal(r.attempts,8);});
test('attempts reported before duty wait',async()=>{const order=[];await mineJob({capacity:2,run:async()=>[]},{pre:zero,nonce:zero,target:max,count:2},{batch:2,duty:40,verify:async()=>true,onAttempts:(n,stale)=>order.push([n,stale]),wait:async()=>order.push('wait')});assert.deepEqual(order,[[2,false],'wait']);});
test('in-flight GPU batches are counted after new clean job invalidates them',async()=>{
 let live=true,started=0;const counts=[];
 const s={capacity:2,depth:()=>2,run:async()=>{started++;await new Promise(r=>setTimeout(r,5));live=false;return [];}};
 const r=await mineJob(s,{pre:zero,nonce:zero,target:max,count:4},{batch:2,current:()=>live,verify:()=>true,onAttempts:(n,stale)=>counts.push([n,stale])});
 assert.equal(started,2);assert.equal(r.attempts,4);assert.deepEqual(counts,[[2,true],[2,true]]);
});
test('batch tuning happens once after a group, avoiding remainder dispatch churn',async()=>{
 const counts=[];let tuned=0;
 const s={capacity:8,depth:()=>2,run:async(p,n,c)=>{counts.push(c);return [];}};
 const r=await mineJob(s,{pre:zero,nonce:zero,target:max,count:8},{batch:4,tuner:()=>{tuned++;return 8;},verify:()=>true});
 assert.deepEqual(counts,[4,4]);assert.equal(tuned,1);assert.equal(r.batch,8);
});
