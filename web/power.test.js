import test from 'node:test';
import assert from 'node:assert/strict';
import {parseGpu} from '../thermal.mjs';
test('power telemetry parses watts and unavailable values',()=>{assert.equal(parseGpu('RTX, 75, 1800, 40, 32.5')[0].powerW,32.5);assert.equal(parseGpu('RTX, 75, 1800, 40, [N/A]')[0].powerW,null);});
