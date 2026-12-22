const device=document.getElementById('device');
const buttons=[...document.querySelectorAll('[data-device]')];
function sync(){for(const b of buttons){b.setAttribute('aria-pressed',String(b.dataset.device===device.value));b.disabled=device.disabled;}}
for(const b of buttons)b.addEventListener('click',()=>{if(device.disabled)return;device.value=b.dataset.device;device.dispatchEvent(new Event('change'));sync();});
device.addEventListener('change',sync);new MutationObserver(sync).observe(device,{attributes:true,attributeFilter:['disabled']});sync();
for(const id of ['threads','cpuDuty','gpuDuty']){const el=document.getElementById(id),out=document.getElementById(id+'Value');const update=()=>{out.value=el.value+(id==='threads'?' / '+el.max:'%');};el.addEventListener('input',update);new MutationObserver(update).observe(el,{attributes:true,attributeFilter:['max']});update();}


