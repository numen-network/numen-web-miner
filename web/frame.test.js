import test from 'node:test';import assert from 'node:assert/strict';import {frameRatios} from './frame.js';
test('diagonal covariance ratios',()=>{const r=frameRatios([1,6,0,0,0,360,0,0,240,0,120]);assert.ok(Math.abs(r[0]-2/3)<1e-14);assert.ok(Math.abs(r[1]-1/3)<1e-14);});
test('isotropic covariance',()=>assert.deepEqual(frameRatios([1,6,0,0,0,120,0,0,120,0,120]),[1,1]));
