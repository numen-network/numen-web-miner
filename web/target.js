// Official miner engine.rs threshold(): checked_div, MAX on zero, big endian.
export const MAX_U256=(1n<<256n)-1n;
export const MAX_U64=(1n<<64n)-1n;
export function difficultyValue(v,max=MAX_U256){
 if(typeof v==='number'&&!Number.isSafeInteger(v))throw Error('Unsafe difficulty');
 if(!['number','string','bigint'].includes(typeof v)||!/^(?:[0-9]+|0x[0-9a-f]+)$/i.test(String(v)))throw Error('Invalid difficulty');
 const n=BigInt(v);if(n<0n||n>max)throw Error('Invalid difficulty');return n;
}
export function stratumDifficulty(v){return difficultyValue(v,MAX_U64);}
export function target(d){const n=difficultyValue(d);return (n===0n?MAX_U256:MAX_U256/n).toString(16).padStart(64,'0');}
export function targetWords(bytes){if(!(bytes instanceof Uint8Array)||bytes.length!==32)throw Error('Expected 32-byte big-endian target');const view=new DataView(bytes.buffer,bytes.byteOffset,32);return Uint32Array.from({length:8},(_,i)=>view.getUint32(i*4,false));}
