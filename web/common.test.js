import test from 'node:test';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {seed,add,hex,parse} from './common.js';
test('nonce carry and wrap',()=>{assert.equal(hex(add(parse('ff'.repeat(32)),1)),'00'.repeat(32));assert.equal(hex(add(parse('ff'+'00'.repeat(31)),1)),'0001'+'00'.repeat(30));});
test('seed domain',async()=>{const p=new Uint8Array(32),n=add(p,42);assert.equal(hex(await seed(p,n)),createHash('sha256').update('poscan-v1\0').update(p).update(n).digest('hex'));});
