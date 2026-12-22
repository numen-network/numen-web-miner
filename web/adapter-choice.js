// WebGPU exposes adapter preferences, not a physical-device enumeration API.
export function adapterIdentity(adapter){
 const i=adapter.info??{};
 return JSON.stringify([[i.vendor,i.architecture,i.device,i.description].map(v=>String(v??'').trim().toLowerCase()),[i.subgroupMinSize,i.subgroupMaxSize],Array.from(adapter.features??[]).sort(),['maxBufferSize','maxStorageBufferBindingSize','maxComputeInvocationsPerWorkgroup','maxComputeWorkgroupStorageSize'].map(k=>adapter.limits?.[k])]);
}
export async function discoverAdapters(gpu){
 if(!gpu)return [];
 const choices=[],seen=new Set();
 for(const options of [{powerPreference:'high-performance'},{powerPreference:'low-power'},{}]){
  try{
   const adapter=await gpu.requestAdapter(options);
   if(!adapter||adapter.info?.isFallbackAdapter||adapter.isFallbackAdapter)continue;
   const key=adapterIdentity(adapter);if(seen.has(key))continue;seen.add(key);
   const info=adapter.info??{};
   const label=info.description?.trim()||[info.vendor,info.architecture,info.device].filter(Boolean).join(' ')||'WebGPU adapter';
   choices.push({id:key,options,label,adapter,key});
  }catch{}
 }
 return choices;
}
