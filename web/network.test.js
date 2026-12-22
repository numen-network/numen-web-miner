import {test} from 'node:test';import assert from 'node:assert/strict';import {littleEndian} from './network.js';
test('network SCALE storage decoding',()=>{assert.equal(littleEndian('0x01020000',4),513n);assert.throws(()=>littleEndian('0x01',4));assert.throws(()=>littleEndian(null,4));});
