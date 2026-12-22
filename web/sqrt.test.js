import test from 'node:test';import assert from 'node:assert/strict';
const b=new ArrayBuffer(4), f=new Float32Array(b), u=new Uint32Array(b);
function root(bits){let e=((bits>>>23)&255)-127,m=(bits&0x7fffff)|0x800000;if(e&1){m<<=1;e--;}let q=0,r=0;for(let i=23;i>=0;i--){let k=2*i-23,p=0;if(k>=0)p|=(m>>>k)&1;if(k+1>=0)p|=((m>>>(k+1))&1)<<1;r=(r<<2)|p;let t=(q<<2)|1;q<<=1;if(r>=t){r-=t;q|=1;}}if(r>q)q++;return (((e/2+127)<<23)+(q-0x800000))>>>0;}
test('restoring sqrt matches rounded binary32 on normal inputs',()=>{let x=123456789;for(let i=0;i<100000;i++){x=(Math.imul(x,1664525)+1013904223)>>>0;const bits=(x&0x7fffff)|((1+(x>>>24)%254)<<23);u[0]=bits;f[0]=Math.sqrt(f[0]);assert.equal(root(bits),u[0]);}});
