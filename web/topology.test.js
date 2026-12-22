import test from 'node:test';
import assert from 'node:assert/strict';
import {referenceTopology,validateTopology,VERTICES,FACES,COORDS} from './topology.js';
test('pinned icosphere dimensions, unit radius and closed oriented manifold',()=>{
 const {base,faces}=referenceTopology();assert.equal(base.length,15372);assert.equal(faces.length,15360);
 const edges=new Map();for(let i=0;i<VERTICES;i++){const v=[0,1,2].map(k=>base[3*i+k]+base[COORDS+3*i+k]);assert.ok(Math.abs(Math.hypot(...v)-1)<1e-14);}
 for(let i=0;i<faces.length;i+=3){const f=faces.subarray(i,i+3);assert.equal(new Set(f).size,3);for(let j=0;j<3;j++){const a=f[j],b=f[(j+1)%3];assert.ok(a<VERTICES&&b<VERTICES);const k=Math.min(a,b)*VERTICES+Math.max(a,b);const e=edges.get(k)||[0,0];e[0]++;e[1]+=a<b?1:-1;edges.set(k,e);}}
 assert.equal(edges.size,7680);for(const e of edges.values())assert.deepEqual(e,[2,0]);assert.equal(VERTICES-edges.size+FACES,2);
});
test('topology validation rejects altered coordinates and face order',()=>{const {base,faces}=referenceTopology();assert.equal(validateTopology(base,faces).vertices,2562);const bits=new Uint32Array(base.buffer);bits[0]^=1;assert.throws(()=>validateTopology(base,faces),/coordinate mismatch/);bits[0]^=1;[faces[0],faces[1]]=[faces[1],faces[0]];assert.throws(()=>validateTopology(base,faces),/face mismatch/);});
