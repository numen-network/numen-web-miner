import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
test('deformation probe uses the production geometry pipeline and official scalar displacement',()=>{
 assert.match(read('./geometry.js'),/checkDeformation\(d,pipelines\[stages.findIndex\(s=>s\[0\]==="geometry"\)\]/);
 assert.match(read('../wasm/src/lib.rs'),/p\.displace_with\(dir,&lattice,0x3fff\)/);
 assert.match(read('./deformation-check.js'),/expected.length!==count\*7686/);
});
test('radius clamp matches reference select including NaN',()=>{
 const least=Math.fround(Math.fround(.3)-1);
 for(const x of [-1,-.7,0,1,NaN]) assert.equal(x>least?x:least,Number.isNaN(x)?least:Math.max(least,x));
 assert.match(read('./geometry.wgsl'),/select\(least,displacement,displacement>least\)/);
});
