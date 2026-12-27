// Startup state is separate from the pool's status: "Mining" is not displayed
// while engines are still preparing or waiting for their first work batch.
const views={
  'gpu-setup':{title:'Preparing GPU',header:'Preparing GPU',message:'Setting up the WebGPU engine. Please keep this page open. Mining will start automatically.',gpu:true},
  'compile':{title:'Compiling GPU pipelines',header:'Preparing GPU',message:'Mining has not started yet. First-time GPU preparation may take several minutes. Keep this tab open; mining will start automatically.',gpu:true},
  'gpu-finalize':{title:'Finalizing GPU engine',header:'Preparing GPU',message:'GPU pipelines are ready. Finishing engine preparation before mining begins.',gpu:true},
  'cpu-setup':{title:'Preparing CPU workers',header:'Preparing CPU',message:'Loading the CPU mining engine. Please wait; mining will start automatically.'},
  'engine-finalize':{title:'Finalizing mining engine',header:'Preparing engine',message:'Finishing engine setup. The pool connection will start automatically.'},
  'connect':{title:'Connecting to pool',header:'Connecting',message:'Mining engine ready. Waiting for the pool to send the first mining job.'},
  'first-job':{title:'Starting mining',header:'Starting mining',message:'Pool connected. Waiting for the first completed batch. Hashrate will appear shortly.'},
  'stopping':{title:'Stopping mining',header:'Stopping',message:'Waiting for pending operations to finish.'},
  'error':{title:'Mining could not start',header:'Error',message:''}
};
export function elapsedText(ms){
  const seconds=Math.max(0,Math.floor(ms/1000));
  return [Math.floor(seconds/60),seconds%60].map(n=>String(n).padStart(2,'0')).join(':');
}
const setText=(el,text)=>{if(el.textContent!==text)el.textContent=text;};
export function createPreparationUI(els,now=()=>performance.now()){
  let stage=null,started=0,details={};
  function tick(){
    if(!stage||stage==='error')return;
    const seconds=now()-started;
    setText(els.elapsed,'Elapsed: '+elapsedText(seconds));
    if(stage==='compile'&&seconds>=60000){
      setText(els.hint,'Still waiting for the browser to complete compilation. Duration depends on your GPU and driver.');
    }else if(views[stage].gpu&&!details.recovering){
      setText(els.hint,'0 H/s and low GPU activity are normal during preparation.');
    }else setText(els.hint,'');
    els.hint.hidden=!els.hint.textContent;
  }
  function show(next,options={}){
    if(!views[next])throw Error('Unknown preparation stage');
    if(!stage||stage==='error')started=now();
    stage=next;details=options;
    const view=views[stage],recovering=!!details.recovering;
    els.card.hidden=false;els.card.dataset.phase=stage;
    const recoveryTitle={'gpu-setup':'Recovering GPU','compile':'Recompiling GPU pipelines','gpu-finalize':'Finalizing GPU recovery'};
    setText(els.title,stage==='error'&&details.afterStart?'Mining stopped with an error':recovering&&view.gpu?recoveryTitle[stage]:view.title);
    const message=stage==='error'?(details.message||'An unexpected error occurred.'):
      stage==='stopping'&&details.compiling?'No new mining work will start. Waiting for the browser to finish the pending GPU preparation.':
      recovering&&view.gpu?'The GPU device is being reinitialized. GPU mining will resume automatically when ready.':view.message;
    setText(els.message,message);
    const count=stage==='compile'&&Number.isInteger(details.total)&&details.total>0&&Number.isInteger(details.completed)&&details.completed>=0&&details.completed<=details.total;
    els.progress.hidden=!count;els.count.hidden=!count;
    if(count){els.progress.max=details.total;els.progress.value=details.completed;setText(els.count,details.completed+' / '+details.total+' pipelines ready');}
    setText(els.hint,'');els.hint.hidden=true;els.elapsed.hidden=stage==='error';
    tick();
  }
  function hide(){stage=null;details={};els.card.hidden=true;els.hint.hidden=true;}
  return {show,hide,tick,get stage(){return stage;},get gpuBusy(){return !!stage&&!!views[stage].gpu;},
    get header(){return stage?(details.recovering&&views[stage].gpu?'Recovering GPU':views[stage].header):null;}};
}
