// Feedback uses whole-device NVIDIA utilization, not a per-process counter.
export let loadReading={value:null,at:0};
export function updateLoad(value,at){loadReading={value:Number.isFinite(value)&&value>=0&&value<=100?value:null,at:Number.isFinite(at)?at:0};}
export function loadStep(state,target,reading,now){
 const fresh=Number.isFinite(reading.value)&&now-reading.at>=0&&now-reading.at<2500;
 if(!fresh||target===100)return {target,duty:target,at:0};
 let duty=state.target===target?state.duty:target;
 if(state.target!==target||state.at!==reading.at){const error=target-reading.value;if(Math.abs(error)>4)duty+=Math.max(-12,Math.min(5,error*.25));}
 return {target,duty:Math.max(1,Math.min(target,duty)),at:reading.at};
}
