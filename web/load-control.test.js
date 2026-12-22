import {test} from 'node:test';import assert from 'node:assert/strict';import {loadStep} from './load-control.js';
test('high measured load reduces duty once per sample',()=>{let s=loadStep({},40,{value:73,at:1000},1000);assert.ok(s.duty<40);assert.deepEqual(loadStep(s,40,{value:73,at:1000},1100),s);assert.ok(loadStep(s,40,{value:75,at:1500},1500).duty<s.duty);});
test('missing or stale telemetry falls back to manual duty',()=>{assert.equal(loadStep({},40,{value:73,at:1000},4000).duty,40);assert.equal(loadStep({},100,{value:90,at:1000},1000).duty,100);});
