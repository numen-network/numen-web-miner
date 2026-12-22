import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {kahanInputs} from './kahan-check.js';
test('Kahan probe inputs cover 128 lanes of 40 finite terms',()=>{const a=kahanInputs();assert.equal(a.length,5120);assert.ok(a.every(Number.isFinite));assert.deepEqual([...a.slice(40,44)],[16777216,1,-16777216,1]);assert.ok(a.slice(80,120).every(x=>x===0));});
test('Kahan diagnostic shares production accumulator and checks all moments',()=>{const read=n=>readFileSync(new URL(n,import.meta.url),'utf8');assert.match(read('./kahan-probe.wgsl'),/a=kadd\(a,kahan_input/);assert.match(read('./kahan-probe.wgsl'),/kget\(a\)/);assert.match(read('./geometry.js'),/stageCheck\(12/);assert.match(read('./body-check.js'),/all\?11:2/);});
