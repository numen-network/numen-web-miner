// Single GPU producer, single CPU consumer, bounded FIFO. GPU buffers never overlap.
export async function pipeline({produce,consume,stopped=()=>false,depth=2}){
 const limit=()=>typeof depth==='function'?depth():depth;
 if(!Number.isInteger(limit())||limit()<1)throw Error('Invalid queue depth');
 const queue=[];let done=false,error,peak=0;
 // Both loops may wait; use independent waiter sets.
 const waiters=new Set();const wait=()=>new Promise(r=>waiters.add(r));
 const signal=()=>{for(const r of waiters)r();waiters.clear();};
 const producer=(async()=>{try{while(!stopped()&&!error){while(queue.length>=limit()&&!error&&!stopped())await wait();if(error||stopped())break;const item=await produce();if(item==null)break;if(error||stopped())break;queue.push(item);peak=Math.max(peak,queue.length);signal();}}catch(e){error=e;}finally{done=true;signal();}})();
 try{while(!stopped()&&!error){if(!queue.length){if(done)break;await wait();continue;}const item=queue.shift();signal();await consume(item);}}catch(e){error=e;}finally{if(stopped()||error){queue.length=0;signal();}await producer;}
 if(error)throw error;return {peak};
}
