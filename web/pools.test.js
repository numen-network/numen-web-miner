import test from 'node:test';import assert from 'node:assert/strict';import {pools,target,reverseHex} from './pools.js';
test('pool order and solo ports',()=>{assert.deepEqual(Object.keys(pools),['AxeHub','DiffPool','Local Node SOLO','NinjaRaider','NitoPool PPLNSBF (Pool)','NitoPool SOLO – Low','NitoPool SOLO – High','RPlant']);assert.ok(pools['NitoPool SOLO – Low'].endsWith(':3023'));});
test('native difficulty and nonce encoding',()=>{assert.equal(target(1),'f'.repeat(64));assert.equal(target(2),'7'+'f'.repeat(63));assert.equal(reverseHex('01020304'),'04030201');});
