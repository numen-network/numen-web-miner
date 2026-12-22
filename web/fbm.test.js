import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const shader=readFileSync(new URL('./geometry.wgsl',import.meta.url),'utf8');
test('production and diagnostic use the same five-octave fBm',()=>{
 assert.equal((shader.match(/fn fbm32\(/g)||[]).length,1);
 assert.match(shader,/n<5u;n\+\+\)\{sum=sum\+amp\*noise\(point\);point=point\*2\.0;amp=amp\*0\.5;/);
 assert.match(shader,/return div_refined32\(sum,1\.9375\)/);
 assert.match(shader,/verts\[k\*2562u\+i\]=fbm32\(/);
 assert.match(shader,/let noise_value=fbm32\(/);
});
test('biased lattice cell and overlapping pairs match wrapped integer indexing',()=>{
 const f=new Float32Array(1),u=new Uint32Array(f.buffer);
 const p=Array.from({length:256},(_,i)=>(i*73+151)&255);
 for(let i=-40;i<=40;i++){f[0]=i+12582912;assert.equal(u[0]&255,i&255);}
 for(let i=0;i<=510;i++){assert.equal(p[i&255],p[i%256]);assert.equal(p[(i+1)&255],p[(i+1)%256]);}
 assert.match(shader,/12582912\.0/);assert.match(shader,/lattice_pair\(pb\.y\+c\.z\)/);
});
