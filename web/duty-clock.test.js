import test from 'node:test';import assert from 'node:assert/strict';import {createDutyClock} from './duty-clock.js';
test('bounded compensation for timer overshoot',()=>{const c=createDutyClock();assert.equal(c.delay(40,40,40),60);assert.equal(c.delay(40,40,150),50);assert.equal(c.delay(40,40,1200),45);assert.equal(c.delay(40,100,1300),0);assert.equal(c.delay(40,40,1400),60);});
