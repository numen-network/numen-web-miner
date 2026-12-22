import {test} from 'node:test';import assert from 'node:assert/strict';import {thermalStep} from './thermal-control.js';
test('thermal hysteresis and missing sensor',()=>{let s={duty:40,paused:false};s=thermalStep(s,70,65);assert.equal(s.duty,45);s=thermalStep(s,77,65);assert.equal(s.duty,35);s=thermalStep(s,80,65);assert.equal(s.paused,true);assert.equal(thermalStep(s,73,65).paused,true);assert.equal(thermalStep(s,72,65).paused,false);assert.equal(thermalStep(s,null,65).paused,true);});

test('hot pause reduces restart duty',()=>{const s=thermalStep({duty:90,paused:false},81,100);assert.equal(s.duty,20);assert.equal(thermalStep(s,72,100).duty,20);});
