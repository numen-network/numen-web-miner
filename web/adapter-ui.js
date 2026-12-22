import {discoverAdapters,adapterIdentity} from './adapter-choice.js';
const select=document.getElementById('gpuAdapter');
const status=document.getElementById('gpuDetectionStatus');
let choices=[], scanning=false;
async function scan(){
 if(scanning)return;
 scanning=true;status.hidden=false;
 const previous=select.value;
 status.textContent='Detecting GPUs…';
 try{
  choices=await discoverAdapters(navigator.gpu);
  select.replaceChildren(...choices.map(x=>new Option(x.label,x.id)));
  if(!choices.length)select.add(new Option('No WebGPU adapter available',''));
  if(choices.some(x=>x.id===previous))select.value=previous;
  status.textContent=choices.length?'':'No accessible WebGPU adapter. CPU mining remains available.';
  status.hidden=choices.length>0;
 }finally{scanning=false;}
}
export let ready=scan();
export async function selectedAdapter(){
 await ready;const choice=choices.find(x=>x.id===select.value);
 if(!choice)throw Error('No WebGPU adapter available');
 const adapter=await navigator.gpu.requestAdapter(choice.options);
 if(!adapter||adapter.info?.isFallbackAdapter||adapter.isFallbackAdapter||adapterIdentity(adapter)!==choice.key)throw Error('Selected GPU unavailable or changed; reload the page');
 return adapter;
}
