// One lookahead seed job; never reuse a mapped GPU buffer concurrently.
export function lookahead(run){let pending;const key=(p,n,c)=>`${p.join(',')}:${n.join(',')}:${c}`;return {async get(p,n,c){const k=key(p,n,c);if(pending){const old=pending;pending=null;const result=await old.promise;if(old.key===k){if(result.error)throw result.error;return result.value;}}return run(p,n,c);},prime(p,n,c){if(pending)return;pending={key:key(p,n,c),promise:Promise.resolve().then(()=>run(p,n,c)).then(value=>({value}),error=>({error}))};},async drain(){const old=pending;pending=null;if(old)await old.promise;}};}
export function queueDepth(count,budget=16*1024*1024){return Math.max(1,Math.min(3,Math.floor(budget/(Math.max(1,count)*4096))));}
// Grow only after sustained fast batches; roll back on throughput regression.
export function adaptiveBatch(cap,target=1500){let streak=0,baseline=0,probe=false,previous=0;return (n,ms)=>{const rate=n/ms;if(ms>target){streak=0;probe=false;baseline=0;return Math.max(1,Math.min(Math.floor(n/2),Math.floor(n*target/ms)));}if(probe){probe=false;if(rate<baseline*1.03){streak=-8;return previous;}baseline=rate;}if(ms<target*.4&&n<cap){if(++streak>=4){streak=0;baseline=rate;previous=n;probe=true;return Math.min(cap,n*2);}}else streak=0;return n;};}
// Live mining: optimize throughput, not a strict latency deadline. Duty sleeps are excluded.
export function liveBatch(cap,{floor=1,ceiling=cap,maxMs=600}={}){
 const lo=Math.min(cap,floor),hi=Math.max(lo,Math.min(cap,ceiling));
 let samples=[],sampleSize=0,baseline=0,previous=0,probe=false,cooldown=0;
 return (n,ms)=>{
   if(n<lo)return lo;if(n>hi)return hi;
   if(!Number.isFinite(ms)||ms<=0)return n;
   if(sampleSize!==n){samples=[];sampleSize=n;}
   // A single very slow batch must not keep a weak adapter stuck.
   if(ms>maxMs*2&&n>lo){samples=[];probe=false;cooldown=3;return Math.max(lo,Math.floor(n/2));}
   samples.push(ms);if(samples.length<3)return n;
   const median=samples.sort((a,b)=>a-b)[1];samples=[];const rate=n/median;
   if(median>maxMs&&n>lo){probe=false;cooldown=3;return Math.max(lo,Math.floor(n/2));}
   if(probe){probe=false;if(rate<baseline*1.03){cooldown=6;return previous;}}
   if(cooldown>0){cooldown--;return n;}
   if(n<hi&&median<maxMs*.75){baseline=rate;previous=n;probe=true;return Math.min(hi,n*2);}
   return n;
 };
}
