import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
const live=readFileSync(new URL('./live.js',import.meta.url),'utf8');
test('simple dashboard removes hardware gauges and native GPU frequency controls',()=>{
 for(const id of ['hardwareGauges','powerValue','efficiencyValue','frequencyMode','gpuFrequency','frequencyValue','frequencyStatus'])assert(!html.includes('id="'+id+'"'),id);
 assert(!html.includes('class="temperature-panel"'));
 assert(!html.includes('src="temperature.js"'));
 assert(!html.includes('src="frequency-ui.js"'));
});
test('simple dashboard retains required live mining UI elements and preparation panel',()=>{
 for(const id of ['gpuInfo','gpuAdapter','gpuDuty','rate','gpuRate','cpuRate','accepted','rejected','attempts','average','mineStart','mineStop','preparationStatus','preparationProgress'])assert(html.includes('id="'+id+'"'),id);
 for(const match of live.matchAll(/\$\('([^']+)'\)/g))assert(html.includes('id="'+match[1]+'"'),match[1]);
 assert(html.includes('src="live.js"'));assert(html.includes('src="controls.js"'));
});
