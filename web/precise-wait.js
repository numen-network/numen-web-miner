// Worker timers avoid some main-thread contention; all waits are cancellable.
export function createPreciseWait(){
 let worker,seq=0,closed=false;const pending=new Map();
 function settle(id){const item=pending.get(id);if(!item)return;clearTimeout(item.timer);pending.delete(id);item.resolve();}
 function drain(){for(const id of [...pending.keys()])settle(id);}
 try{
   worker=new Worker(new URL('./timer-worker.js',import.meta.url),{type:'module'});
   worker.onmessage=({data})=>settle(data);
   worker.onerror=()=>{worker?.terminate();worker=null;drain();};
 }catch{}
 return {wait(ms){
   if(closed)return Promise.resolve();
   return new Promise(resolve=>{
     const id=++seq,item={resolve,timer:null};pending.set(id,item);
     if(worker){try{worker.postMessage({id,ms:Math.max(0,ms)});return;}catch{}}
     item.timer=setTimeout(()=>settle(id),Math.max(0,ms));
   });
 },close(){closed=true;worker?.terminate();worker=null;drain();}};
}
