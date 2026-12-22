import {hex} from './common.js';
import {targetWords} from './target.js';
const swap=x=>((x>>>24)|((x>>>8)&0xff00)|((x&0xff00)<<8)|(x<<24))>>>0;
const integer=b=>{let n=0n;for(let i=31;i>=0;i--)n=(n<<8n)|BigInt(b[i]);return n;};
export function decodeCandidates(words,count,base,target){
 if(!(words instanceof Uint32Array)||words.length!==1+count*16)throw Error('Invalid candidate buffer length');
 if(!(base instanceof Uint8Array)||base.length!==32)throw Error('Invalid candidate nonce base');
 const threshold=targetWords(target),hits=words[0];if(hits>count)throw Error('Candidate overflow');
 const seen=new Set(),result=[],origin=integer(base);
 for(let i=0;i<hits;i++){const pos=1+i*16,nonce=new Uint8Array(32),v=new DataView(nonce.buffer);for(let j=0;j<8;j++)v.setUint32(j*4,words[pos+j],true);
 const offset=BigInt.asUintN(256,integer(nonce)-origin);if(offset>=BigInt(count)||seen.has(offset))throw Error('Invalid or duplicate candidate index');seen.add(offset);
 const hash=Array.from(words.subarray(pos+8,pos+16),swap);for(let j=0;j<8;j++){if(hash[j]>threshold[j])throw Error('GPU target mismatch');if(hash[j]<threshold[j])break;}
 result.push({index:Number(offset),nonce:hex(nonce),work:hash.map(x=>x.toString(16).padStart(8,'0')).join('')});}
 return result;
}
