// Preserve concurrent compilation and the original entry order.
// Report only actual completed promises, not estimated time or fake progress.
export async function compileWithProgress(stages,compile,report=()=>{},beforeCompile=null){
  const total=stages.length;let completed=0,failed=false;
  report({stage:'compile',completed,total});
  if(beforeCompile)await beforeCompile();
  return Promise.all(stages.map(async stage=>{
    try{
      const pipeline=await compile(stage);
      if(!failed)report({stage:'compile',completed:++completed,total});
      return pipeline;
    }catch(e){failed=true;throw e;}
  }));
}

// Give the browser a chance to paint the preparation card before issuing
// potentially expensive synchronous shader-module creation calls. Hidden tabs
// may throttle animation frames; the timer prevents indefinite waiting.
export function yieldForPaint(){
  return new Promise(resolve=>{
    if(typeof requestAnimationFrame!=='function'){setTimeout(resolve,0);return;}
    let frame,finished=false;
    const done=()=>{if(finished)return;finished=true;clearTimeout(timer);if(frame!==undefined)cancelAnimationFrame(frame);resolve();};
    const timer=setTimeout(done,100);
    frame=requestAnimationFrame(()=>{frame=requestAnimationFrame(done);});
  });
}
