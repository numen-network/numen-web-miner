import test from 'node:test';import assert from 'node:assert/strict';import {lookahead,queueDepth,adaptiveBatch} from './async-control.js';
test('lookahead reuses exact job and discards changed batch',async()=>{let calls=0;const q=lookahead(async(p,n,c)=>{calls++;return c;});q.prime([0],[1],4);assert.equal(await q.get([0],[1],4),4);assert.equal(calls,1);q.prime([0],[2],4);assert.equal(await q.get([0],[2],2),2);assert.equal(calls,3);await q.drain();});
test('lookahead failure handled and drain safe',async()=>{const q=lookahead(async()=>{throw Error('lost');});q.prime([0],[1],4);await assert.rejects(q.get([0],[1],4),/lost/);q.prime([0],[2],4);await q.drain();});
test('queue depth bounded by estimate',()=>{assert.equal(queueDepth(32),3);assert.equal(queueDepth(8192),1);});
test('adaptive growth and rollback',()=>{const a=adaptiveBatch(256);for(let i=0;i<3;i++)assert.equal(a(32,100),32);assert.equal(a(32,100),64);assert.equal(a(64,300),32);assert.equal(a(32,3000),16);});
import {liveBatch} from './async-control.js';
test('live batch floor and capacity',()=>{const a=liveBatch(2048);assert.equal(a(1,200),256);for(let i=0;i<9;i++)assert.equal(a(256,3000),256);assert.equal(liveBatch(64)(1,200),64);});
test('live batch probes throughput and ignores isolated slow sample',()=>{const a=liveBatch(2048);assert.equal(a(256,200),256);assert.equal(a(256,5000),256);assert.equal(a(256,200),512);assert.equal(a(512,500),512);assert.equal(a(512,500),512);assert.equal(a(512,500),256);});
