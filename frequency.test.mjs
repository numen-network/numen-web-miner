import {test} from 'node:test';import assert from 'node:assert/strict';import {validFrequency} from './frequency.mjs';
test('frequency bounds and integer step',()=>{for(const n of [900,1800,2700])assert.equal(validFrequency(n),true);for(const n of [899,2701,1801,'1800',null,NaN])assert.equal(validFrequency(n),false);});
