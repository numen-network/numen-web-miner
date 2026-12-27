import test from 'node:test';
import assert from 'node:assert/strict';
import {DEFAULT_POOL,pools,poolNames,poolFees,poolFeeLabel,target,reverseHex} from './pools.js';
test('exact 3DPool defaults and Custom fee',()=>{
  assert.equal(DEFAULT_POOL,'3DPool-Pool');
  assert.deepEqual(poolNames,['3DPool-Pool','3DPool-Solo','Custom']);
  assert.equal(pools['3DPool-Pool'],'stratum+tcp://62.83.165.33:3032');
  assert.equal(pools['3DPool-Solo'],'stratum+tcp://62.83.165.33:3033');
  assert.deepEqual(poolFees,{'3DPool-Pool':1,'3DPool-Solo':1});
  assert.equal(poolFeeLabel('3DPool-Solo'),'1%');
  assert.equal(poolFeeLabel('Custom'),'Set by pool (unknown)');
});
test('native difficulty and nonce encoding',()=>{assert.equal(target(1),'f'.repeat(64));assert.equal(target(2),'7'+'f'.repeat(63));assert.equal(reverseHex('01020304'),'04030201');});
