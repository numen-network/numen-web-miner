import test from 'node:test';import assert from 'node:assert/strict';import {parseWire,difficultyValue,openJob,clearJobs} from './job-protocol.mjs';
test('wire difficulty preserves u64',()=>assert.equal(difficultyValue(parseWire('{"d":18446744073709551615}').d),18446744073709551615n));
test('invalid difficulty rejected',()=>{for(const d of [-1,1.5,Number.MAX_SAFE_INTEGER+1])assert.throws(()=>difficultyValue(d));});
test('nonclean retains old jobs; clean invalidates',()=>{const s={jobs:new Map(),gen:0};openJob(s,{pre:'a'});openJob(s,{pre:'b'},false);assert.equal(s.jobs.size,2);openJob(s,{pre:'c'});assert.equal(s.jobs.size,1);clearJobs(s);assert.equal(s.jobs.size,0);});
test('official eight job limit',()=>{const s={jobs:new Map(),gen:0};for(let i=0;i<10;i++)openJob(s,{pre:String(i)},false);assert.equal(s.jobs.size,8);assert.equal(s.jobs.has(1),false);});
