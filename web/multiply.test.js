import {test} from 'node:test';
import assert from 'node:assert/strict';
const buf=new DataView(new ArrayBuffer(8));
function bits(x){buf.setFloat64(0,x,true);return buf.getBigUint64(0,true)}
function number(x){buf.setBigUint64(0,x,true);return buf.getFloat64(0,true)}
const mask=(1n<<52n)-1n;
function norm(b){let e=Number((b>>52n)&2047n);let m=(b&mask)|(e?1n<<52n:0n);e=Math.max(e,1)-1023;while(m<1n<<52n){m<<=1n;e--}return [m,e]}
function jam(m,n){if(n<=0)return m;let k=BigInt(n);return (m>>k)|((m&((1n<<k)-1n))?1n:0n)}
function mul(a,b){let aa=bits(a),bb=bits(b),sign=(aa^bb)&(1n<<63n);if(!Number.isFinite(a)||!Number.isFinite(b)||a===0||b===0)return bits(a*b);let [x,e]=norm(aa),[y,f]=norm(bb);let p=new Uint32Array(8);for(let i=0;i<4;i++){let c=0;for(let j=0;j<4;j++){let t=Number((x>>BigInt(16*i))&65535n)*Number((y>>BigInt(16*j))&65535n)+p[i+j]+c;assert.ok(t<=4294967295);p[i+j]=t&65535;c=t>>>16}p[i+4]=c}let w=Array.from({length:4},(_,i)=>(p[2*i]|p[2*i+1]<<16)>>>0);let high=!!(w[3]&512),s=high?18:17;let lo=((w[1]>>>s)|(w[2]<<(32-s)))>>>0,hi=((w[2]>>>s)|(w[3]<<(32-s)))>>>0;if(w[0]||(w[1]&((1<<s)-1)))lo|=1;let m=(BigInt(hi)<<32n)|BigInt(lo>>>0);let ex=e+f+Number(high)+1023;if(ex<1){m=jam(m,1-ex);ex=1}let r=m&7n;m>>=3n;if(r>4n||(r===4n&&(m&1n)))m++;if(m>=1n<<53n){m>>=1n;ex++}if(ex>=2047)return sign|(2047n<<52n);if(ex===1&&m<1n<<52n)ex=0;return sign|(BigInt(ex)<<52n)|(m&mask)}
test('exact limb multiplication vs native binary64, 100000 random pairs and edge cases',()=>{let state=123456789n;const next=()=>{state=(state*6364136223846793005n+1442695040888963407n)&((1n<<64n)-1n);return number(state)};const check=(a,b)=>{if(!Number.isNaN(a*b))assert.equal(mul(a,b),bits(a*b))};let edge=[0,-0,1,-1,2,0.5,Number.MIN_VALUE,Number.MAX_VALUE,2**-1022,2**-1023,Infinity,-Infinity];for(let a of edge)for(let b of edge)check(a,b);for(let i=0;i<100000;i++)check(next(),next())});
