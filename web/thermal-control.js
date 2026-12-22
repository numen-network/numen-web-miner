export function thermalStep(state,temp,ceiling){
 if(!Number.isFinite(temp))return {...state,paused:true,reason:'Sensor unavailable'};
 if(temp>=80)return {...state,duty:Math.min(state.duty,20),paused:true,reason:'Cooling'};
 if(state.paused&&temp>72)return state;
 let duty=Math.min(ceiling,state.duty);
 if(temp>=76)duty=Math.max(1,duty-10);else if(temp<72)duty=Math.min(ceiling,duty+5);
 return {duty,paused:false,reason:'Adaptive'};
}
export let reading={temp:null,at:0};
export function updateReading(temp,at){reading={temp,at:Number.isFinite(at)?at:0};}

export let activeDuty=0;
export function setActiveDuty(value){activeDuty=value; if(typeof document!=='undefined')document.dispatchEvent(new Event('gpu-duty-change'));}
