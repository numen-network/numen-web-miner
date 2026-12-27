import init,{Engine,node_canonical_work} from './pkg/numen_web_cpu.js';
import {add,hex} from './common.js';
import {meets} from './mining.js';
import {replayCandidate} from './seal-validation.js';
let engine;
self.onmessage=async({data:{type,pre,nonce,target,count}})=>{
  try {
    if(!engine){await init();engine=new Engine();}
    if(type==='init'){postMessage({ready:true});return;}
    const start=performance.now(),hits=[];
    for(let i=0;i<count;i++){
      const n=add(nonce,i),w=engine.scan(pre,n);
      if(w.length===32&&meets(w,target)){
        const c=replayCandidate({pre,nonce:n,work:hex(w),target},node_canonical_work);
        if(c)hits.push({nonce:hex(n),work:c.work});
      }
    }
    postMessage({hits,elapsedMs:performance.now()-start});
  } catch(e){postMessage({error:String(e)});}
};
