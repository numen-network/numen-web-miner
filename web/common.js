export const hex=b=>Array.from(b,x=>x.toString(16).padStart(2,'0')).join('');
export function parse(s){if(!/^[0-9a-f]{64}$/i.test(s))throw Error('Expected 64 hex characters');return Uint8Array.from(s.match(/../g),x=>parseInt(x,16));}
export function add(n,i){const b=n.slice();for(let j=0;j<32&&i;j++){const x=b[j]+i;b[j]=x%256;i=Math.floor(x/256);}return b;}
export async function seed(pre,n){if(!(pre instanceof Uint8Array)||pre.length!==32||!(n instanceof Uint8Array)||n.length!==32)throw Error("Expected 32-byte prehash and nonce");const b=new Uint8Array(74);b.set(new TextEncoder().encode('poscan-v1\0'));b.set(pre,10);b.set(n,42);return new Uint8Array(await crypto.subtle.digest('SHA-256',b));}
