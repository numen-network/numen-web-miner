import {gpuProfile,createSessionCache} from './session-cache.js';
import {selectedAdapter,ready as adaptersReady} from './adapter-ui.js';
import {createPreciseWait} from './precise-wait.js';
import {target as expectedTarget} from './target.js';
import {record,reset,enabled,setEnabled} from './diagnostics.js';
import {loadStep,loadReading} from './load-control.js';
import {DEFAULT_POOL,pools,poolNames,poolFeeLabel} from './pools.js';
import {createNonceAllocator} from './nonce.js';
import {parse,hex} from './common.js';
import {mineJob,createCandidateVerifier} from './mining.js';
import {createGeometrySession} from './geometry.js';
import {createDutyClock} from './duty-clock.js';
import {liveBatch} from './async-control.js';
import {createCpuWorker} from './worker-client.js';
import {nextCpuBatch,gpuBatchConfig,isNewerSnapshot} from './live-scheduler.js';
import {createPreparationUI} from './preparation-ui.js';
import {yieldForPaint} from './pipeline-progress.js';

const $=id=>document.getElementById(id);
const preparation=createPreparationUI({
  card:$('preparationStatus'),title:$('preparationTitle'),message:$('preparationMessage'),
  progress:$('preparationProgress'),count:$('preparationCount'),elapsed:$('preparationElapsed'),hint:$('preparationHint')
});
function showPreparation(stage,options={}){
  preparation.show(stage,options);
  $('state').textContent=preparation.header;
}
const cache=createSessionCache(),mobile=/Android|iPhone|iPad/i.test(navigator.userAgent);
setEnabled(false);
const fmt=n=>n>=1e9?(n/1e9).toFixed(2)+' GH/s':n>=1e6?(n/1e6).toFixed(2)+' MH/s':n>=1e3?(n/1e3).toFixed(2)+' KH/s':n.toFixed(1)+' H/s';

$('pool').replaceChildren(...poolNames.map(name=>new Option(name==='Custom'?name:name+' · '+poolFeeLabel(name),name)));
$('pool').value=DEFAULT_POOL;
function endpointUI(){
  const name=$('pool').value,custom=name==='Custom';
  $('customEndpoint').hidden=!custom;
  $('endpoint').required=custom;
  $('worker').placeholder=custom?'Leave empty for wallet-only login':'web';
  $('poolAddress').textContent=custom?$('endpoint').value.trim():pools[name];
  $('poolFee').textContent='Pool fee: '+poolFeeLabel(name);
}
$('pool').addEventListener('change',endpointUI);
$('endpoint').addEventListener('input',endpointUI);
endpointUI();
$('threads').max=Math.max(1,navigator.hardwareConcurrency||1);
$('threads').value=Math.max(1,Math.floor(Number($('threads').max)/2));
function settings(){$('cpuSettings').hidden=$('device').value==='gpu';$('gpuSettings').hidden=$('device').value==='cpu';}
$('device').addEventListener('change',settings);settings();
void adaptersReady.then(()=>{
  if(!$('gpuAdapter').value&&!$('device').disabled&&$('device').value==='gpu'){
    $('device').value='cpu';$('device').dispatchEvent(new Event('change'));
  }
});

async function api(path,data,{keepalive=false}={}){
  const r=await fetch('/api/'+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(15000),keepalive});
  let j;try{j=await r.json();}catch{throw Error('Gateway HTTP '+r.status);}
  if(!r.ok){const e=Error(j.error||('Gateway HTTP '+r.status));e.status=r.status;throw e;}return j;
}
async function acquireGPU(progress){
  await adaptersReady;const id=$('gpuAdapter').value;
  return cache.acquire(id,async()=>{
    if($('gpuAdapter').value!==id)throw Error('GPU selection changed');
    const adapter=await selectedAdapter(),p=gpuProfile(adapter,mobile);
    return createGeometrySession(true,progress,true,p.budget,16384,true,false,adapter);
  });
}
let active=false,requestStop=null;
$('mineStop').onclick=()=>requestStop?.();
window.addEventListener('pagehide',()=>requestStop?.(true));
$('wallet').addEventListener('input',()=>{$('walletError').hidden=true;$('wallet').removeAttribute('aria-invalid');});

$('mineStart').onclick=async()=>{
  if(active)return;
  preparation.hide();
  const wallet=$('wallet').value.trim(),workerName=$('worker').value.trim(),pool=$('pool').value,address=$('endpoint').value.trim(),mode=$('device').value;
  if(!/^[1-9A-HJ-NP-Za-km-z]{35,80}$/.test(wallet)){
    const e=$('walletError');e.textContent=wallet?'Enter a valid NUMN wallet address.':'Reward wallet is required.';e.hidden=false;$('wallet').setAttribute('aria-invalid','true');$('wallet').focus();return;
  }
  $('walletError').hidden=true;$('wallet').removeAttribute('aria-invalid');
  if(!(pool==='Custom'&&workerName==='')&&!/^[\w-]{1,32}$/.test(workerName)){$('miningLog').textContent='Worker name must contain 1–32 letters, numbers, underscores or hyphens.';$('worker').focus();return;}
  if(pool==='Custom'){
    try{
      const url=new URL(address);
      const local=['localhost','127.0.0.1','[::1]'].includes(location.hostname);
      const stratum=['stratum+tcp:','stratum+ssl:'].includes(url.protocol);
      if((!stratum&&!(local&&['http:','https:'].includes(url.protocol)))||!url.hostname||url.username||url.password||url.hash||(stratum&&(!url.port||url.search||(url.pathname&&url.pathname!=='/'))))throw Error();
    }catch{$('miningLog').textContent='Enter a valid Custom Stratum address (stratum+tcp://host:port or stratum+ssl://host:port).';$('endpoint').focus();return;}
  }
  const threads=Number($('threads').value),cpuDuty=Number($('cpuDuty').value),gpuDuty=Number($('gpuDuty').value);
  if(!Number.isInteger(threads)||threads<1||threads>Number($('threads').max)||[cpuDuty,gpuDuty].some(n=>!Number.isFinite(n)||n<1||n>100)){
    $('miningLog').textContent='Invalid thread or duty settings';return;
  }

  active=true;let stop=false,failure,token,session,events,timer,job,status={},started=performance.now();
  let gpuAttempts=0,cpuAttempts=0,staleAttempts=0,verifyMs=0,submitMs=0,batch=1,recoveries=0;
  let loadState={target:0,duty:0,at:0},lastSample=0,lastReject=0,lastHistory='',lastStatus='';
  const workers=[],samples=[],history=[],nonceAllocator=createNonceAllocator(),seenVerdicts=new Set();
  const controller=new AbortController(),signal=controller.signal;
  const wait=ms=>signal.aborted?Promise.resolve():new Promise(resolve=>{
    const done=()=>{clearTimeout(timerId);signal.removeEventListener('abort',done);resolve();};
    const timerId=setTimeout(done,Math.max(0,ms));signal.addEventListener('abort',done,{once:true});
  });
  const gpuWait=mode==='cpu'?null:createPreciseWait();
  let recoveringGPU=false;
  const preparationTimer=setInterval(()=>preparation.tick(),1000);
  const controls=['pool','endpoint','wallet','worker','device','gpuAdapter','threads','cpuDuty','mineStart'];
  for(const k of controls)$(k).disabled=true;
  $('mineStop').disabled=false;
  requestStop=(leaving=false)=>{
    if(stop)return;stop=true;controller.abort();gpuWait?.close();
    for(const w of workers)w.close();
    events?.close();clearInterval(timer);
    showPreparation('stopping',{compiling:preparation.gpuBusy});$('mineStop').disabled=true;
    if(leaving&&token)void api('stop',{token},{keepalive:true}).catch(()=>{});
  };
  reset();record('start',{mode,threads,cpuDuty,gpuDuty,pool});
  $('shares').replaceChildren();$('line').removeAttribute('points');$('gpuInfo').textContent='';
  for(const k of ['rate','cpuRate','gpuRate','average'])$(k).textContent=fmt(0);
  for(const k of ['accepted','rejected','attempts'])$(k).textContent='0';
  showPreparation(mode==='cpu'?'cpu-setup':'gpu-setup');
  $('chartNote').textContent='Preparing mining engine. Hashrate will appear when work begins.';
  $('miningLog').textContent='Preparing mining engine…';
  document.dispatchEvent(new CustomEvent('frequency-mining',{detail:mode!=='cpu'}));

  function render(){
    const now=performance.now(),total=gpuAttempts+cpuAttempts;
    if(total>0&&['first-job','connect'].includes(preparation.stage))preparation.hide();
    if(now-lastSample>=1000||!samples.length){
      lastSample=now;samples.push({now,gpuAttempts,cpuAttempts});
      while(samples.length>2&&samples[1].now<now-5000)samples.shift();
      const a=samples[0],dt=Math.max(1,now-a.now);
      const g=(gpuAttempts-a.gpuAttempts)*1000/dt,c=(cpuAttempts-a.cpuAttempts)*1000/dt;
      $('rate').textContent=fmt(g+c);$('gpuRate').textContent=fmt(g);$('cpuRate').textContent=fmt(c);
      document.dispatchEvent(new CustomEvent('gpu-rate',{detail:g}));
      if(enabled())record('rate',{gpuRate:g,cpuRate:c,gpuAttempts,cpuAttempts,staleAttempts,verifyMs,submitMs,batch,duty:loadState.duty});
      history.push(g+c);if(history.length>120)history.shift();
      const max=Math.max(1,...history);$('line').setAttribute('points',history.map((v,i)=>`${i*800/Math.max(1,history.length-1)},${145-v/max*135}`).join(' '));
      $('chartNote').textContent=total===0&&preparation.stage?'Waiting for first completed mining batch.':'Rolling ~5 s rate · peak '+fmt(max);
    }
    $('average').textContent=fmt(total*1000/Math.max(1,now-started));$('attempts').textContent=total.toLocaleString();
    $('state').textContent=stop?'Stopping':preparation.header??status.status??'Connecting';
    for(const k of ['accepted','rejected'])$(k).textContent=status[k]??0;
    $('gpuInfo').textContent=session?`Target: ${$('gpuDuty').value}% · Applied duty: ${Math.round(loadState.duty)}% · Batch: ${batch}`:'';
    const rows=status.history??[],historyKey=JSON.stringify(rows.map(r=>[r.time,r.job,r.nonce,r.result]));
    if(historyKey!==lastHistory){
      lastHistory=historyKey;$('shares').replaceChildren(...rows.map(row=>{
        const tr=document.createElement('tr');for(const v of [new Date(row.time).toLocaleTimeString(),row.device,row.job,row.result]){
          const td=document.createElement('td');td.textContent=v;tr.append(td);
        }return tr;
      }));
    }
    const log=`${status.status??'Connecting'}\n${status.lastError??''}`;
    if(!preparation.gpuBusy&&log!==lastStatus){lastStatus=log;$('miningLog').textContent=log;}
  }

  try{
    // Paint the startup card before any potentially expensive GPU work.
    await yieldForPaint();if(stop)return;
    // Do not compile GPU shaders or create mining workers on page load.
    // Initialize CPU workers and GPU pipelines in parallel, before connecting.
    if(mode!=='gpu')for(let i=0;i<threads;i++)workers.push(createCpuWorker());
    const progress=(value,detail)=>{
      if(stop)return;
      $('miningLog').textContent=value;
      if(detail?.stage)showPreparation(detail.stage,{...detail,recovering:recoveringGPU});
    };
    const results=await Promise.allSettled([
      mode==='cpu'?Promise.resolve(null):acquireGPU(progress).then(s=>{session=s;return s;}),
      Promise.all(workers.map(w=>w.ready()))
    ]);
    const failedInit=results.find(r=>r.status==='rejected');if(failedInit)throw failedInit.reason;
    session=results[0].value;if(stop)return;
    showPreparation('engine-finalize');
    const originalVerify=session?await createCandidateVerifier():null;
    const verify=async c=>{const t=performance.now();try{return await originalVerify(c);}finally{verifyMs+=performance.now()-t;}};
    if(stop)return;
    showPreparation('connect');
    ({token}=await api('start',{pool,wallet,worker:workerName,address,failovers:[]}));
    if(stop)return;
    started=performance.now();samples.length=0;
    let polling=false,lastPoll=0,streamConnected=false,lastGeneration=null;
    const apply=next=>{
      if(stop||!isNewerSnapshot(status,next))return;
      status=next;job=next.job;
      if(job&&job.generation!==lastGeneration){
        try{
          if(expectedTarget(job.difficulty)!==job.target)throw Error('Target mismatch');
          lastGeneration=job.generation;record('stage-check',{step:2,state:'PASS',result:'Live target recomputed'});
        }catch(e){failure=e;requestStop();job=null;return;}
      }
      nonceAllocator.setTask(job??null);
      if(gpuAttempts+cpuAttempts===0&&!recoveringGPU){
        if(job&&preparation.stage==='connect')showPreparation('first-job');
        else if(!job&&preparation.stage==='first-job')showPreparation('connect');
      }
      if(next.address)$('poolAddress').textContent=next.address;
      $('poolFee').textContent='Pool fee: '+poolFeeLabel(next.activePool??pool);
      if(enabled()){
        for(const row of next.history??[]){
          if(!['Accepted','Rejected','Unknown'].includes(row.result)||!row.protocol)continue;
          const key=`${row.time}:${row.job}:${row.nonce}:${row.result}`;
          if(seenVerdicts.has(key))continue;
          if(seenVerdicts.size>=2048)seenVerdicts.delete(seenVerdicts.values().next().value);
          seenVerdicts.add(key);record('share-verdict',row);
        }
        if((next.rejected??0)>lastReject){lastReject=next.rejected;record('share-rejected',{count:next.rejected,error:next.lastError});}
      }
    };
    const poll=async()=>{
      if(polling||stop)return;polling=true;lastPoll=Date.now();
      try{apply(await api('status',{token}));}
      catch(e){
        if(!streamConnected){job=null;nonceAllocator.setTask(null);status={...status,validGenerations:[],status:'Reconnecting: '+e.message};if(preparation.stage==='first-job')showPreparation('connect');}
        if(/Session expired/.test(e.message)){failure=e;requestStop();}
      }finally{polling=false;}
    };
    events=new EventSource('/api/events?token='+encodeURIComponent(token));
    events.onopen=()=>{streamConnected=true;};
    events.onmessage=e=>{try{apply(JSON.parse(e.data));}catch(err){failure=err;requestStop();}};
    events.onerror=()=>{streamConnected=false;if(!stop){job=null;nonceAllocator.setTask(null);status={...status,validGenerations:[],status:'Reconnecting to bridge'};if(preparation.stage==='first-job')showPreparation('connect');void poll();}};
    await poll();render();
    timer=setInterval(()=>{if(Date.now()-lastPoll>=(streamConnected?8000:1000))void poll();render();},1000);

    const current=j=>!stop&&job?.generation===j.generation;
    const valid=j=>!stop&&status.validGenerations?.includes(j.generation);
    const submit=async(j,c,device)=>{
      if(!valid(j))return;
      const t=performance.now();
      try{await api('share',{token,generation:j.generation,nonce:typeof c.nonce==='string'?c.nonce:hex(c.nonce),work:c.work,gpuWork:c.gpuWork,device});}
      catch(e){
        // Do not terminate all mining over a lost share response. Transient
        // network failures may be ambiguous, so do not blindly resend.
        if(e.name==='TypeError'||e.name==='TimeoutError'||e.status===429||e.status>=500||/^Gateway HTTP (429|5)/.test(e.message)){
          status={...status,lastError:'Share response unavailable: '+e.message};record('share-transport-error',{message:e.message});
          if(e.status===429)await wait(1000);
        }else throw e;
      }finally{submitMs+=performance.now()-t;}
    };
    async function cpuLoop(worker){
      let size=4;
      while(!stop){
        const j=job;if(!j){await wait(50);continue;}
        const count=size,nonce=nonceAllocator.reserve(count),t=performance.now();
        const result=await worker.run({pre:parse(j.pre),nonce,target:parse(j.target),count});
        cpuAttempts+=count;if(!current(j))staleAttempts+=count;
        size=nextCpuBatch(count,result.elapsedMs);
        if(valid(j))for(const c of result.hits){if(!valid(j))break;await submit(j,c,'cpu');}
        if(cpuDuty<100&&!stop)await wait((performance.now()-t)*(100/cpuDuty-1));
      }
    }
    async function gpuLoop(){
      let config=gpuBatchConfig(session.capacity,mobile),tuner=liveBatch(session.capacity,config);
      batch=config.initial;const dutyClock=createDutyClock();
      while(!stop){
        const j=job;if(!j){await wait(50);continue;}
        loadState=loadStep(loadState,Number($('gpuDuty').value),loadReading,Date.now());
        const count=Math.min(batch,session.capacity)*(loadState.duty===100?Math.min(2,session.depth(batch)):1);
        const nonce=nonceAllocator.reserve(count);
        try{
          await mineJob(session,{pre:parse(j.pre),nonce,target:parse(j.target),count},{
            stopped:()=>stop,current:()=>current(j),valid:()=>valid(j),verify,onCandidate:c=>submit(j,c,'gpu'),
            batch,tuner,dutyClock,wait:ms=>signal.aborted?Promise.resolve():gpuWait.wait(ms),duty:loadState.duty,
            targetMs:config.maxMs,onBatch:n=>{batch=n;},
            onAttempts:(n,stale)=>{gpuAttempts+=n;if(stale)staleAttempts+=n;}
          });
          recoveries=0;
        }catch(e){
          if(stop)return;
          if(!session.lost||recoveries++>=2)throw e;
          recoveringGPU=true;showPreparation('gpu-setup',{recovering:true});
          session=await acquireGPU(progress);
          if(stop)return;
          recoveringGPU=false;
          if(gpuAttempts+cpuAttempts===0)showPreparation(job?'first-job':'connect');
          else {preparation.hide();lastStatus='';}
          config=gpuBatchConfig(session.capacity,mobile);tuner=liveBatch(session.capacity,config);batch=config.initial;
        }
      }
    }
    const tasks=[...workers.map(w=>cpuLoop(w)),...(session?[gpuLoop()]:[])];
    await Promise.allSettled(tasks.map(p=>p.catch(e=>{if(!stop){failure=e;requestStop();}})));
    if(failure)throw failure;
  }catch(e){if(!stop||failure){failure??=e;record('error',{message:String(e)});}}
  finally{
    requestStop();record('stop',{gpuAttempts,cpuAttempts,staleAttempts,verifyMs,submitMs});
    clearInterval(timer);clearInterval(preparationTimer);events?.close();gpuWait?.close();for(const w of workers)w.close();
    if(token)await api('stop',{token},{keepalive:true}).catch(()=>{});
    // Wait for any shared initialization before releasing GPU buffers.
    if(session)await cache.release().catch(e=>{failure??=e;});
    active=false;requestStop=null;
    for(const k of controls)$(k).disabled=false;
    $('attempts').textContent=(gpuAttempts+cpuAttempts).toLocaleString();
    if(token)$('average').textContent=fmt((gpuAttempts+cpuAttempts)*1000/Math.max(1,performance.now()-started));
    for(const k of ['rate','cpuRate','gpuRate'])$(k).textContent=fmt(0);
    if(failure)showPreparation('error',{message:failure.message||String(failure),afterStart:gpuAttempts+cpuAttempts>0});
    else preparation.hide();
    $('state').textContent=failure?'Error':'Stopped';$('mineStop').disabled=true;
    if(gpuAttempts+cpuAttempts===0)$('chartNote').textContent='Start mining to collect samples.';
    $('miningLog').textContent=failure?'Error: '+failure.message:'Stopped';endpointUI();
    document.dispatchEvent(new CustomEvent('frequency-mining',{detail:false}));
    document.dispatchEvent(new CustomEvent('gpu-rate',{detail:null}));
  }
};

async function refreshNetwork(){
  try{
    const {networkStats}=await import('./network.js'),n=await networkStats();
    $('networkRate').textContent=fmt(n.rate);$('networkDiff').textContent=n.diff.toLocaleString();
  }catch{$('networkRate').textContent=$('networkDiff').textContent='Unavailable';}
  finally{setTimeout(refreshNetwork,15000);}
}
refreshNetwork();
