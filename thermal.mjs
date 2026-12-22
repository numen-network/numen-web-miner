import {execFile} from 'node:child_process';
import path from 'node:path';
import os from 'node:os';
const run=(exe,args)=>new Promise(resolve=>execFile(exe,args,{timeout:5000,windowsHide:true},(err,out)=>resolve(err?null:String(out).trim())));
const number=s=>s!=null&&/^\d+(\.\d+)?$/.test(String(s).trim())?Number(s):null;
export function parseGpu(out){return (out||'').split(/\r?\n/).filter(Boolean).map(row=>{const [name,temp,clock,util,power]=row.split(',').map(s=>s.trim());return {name,temperature:number(temp),clockMHz:number(clock),utilization:number(util),powerW:number(power)};});}
async function nvidia(){const args=['--query-gpu=name,temperature.gpu,clocks.current.graphics,utilization.gpu,power.draw','--format=csv,noheader,nounits'];const candidates=['nvidia-smi'];if(process.platform==='win32')candidates.push(path.join(process.env.SystemRoot||'C:\\Windows','System32','nvidia-smi.exe'),path.join(process.env.ProgramFiles||'C:\\Program Files','NVIDIA Corporation','NVSMI','nvidia-smi.exe'));for(const exe of candidates){const out=await run(exe,args);if(out)return parseGpu(out);}return [];}
async function cpu(){if(process.platform==='win32'){const out=await run('powershell.exe',['-NoProfile','-NonInteractive','-Command',"$p=Get-CimInstance Win32_PerfFormattedData_Counters_ProcessorInformation | Where-Object Name -eq '_Total'; if($p.ProcessorFrequency -gt 0){$p.ProcessorFrequency}else{if($p.PercentProcessorPerformance -gt 0){[math]::Round((Get-CimInstance Win32_Processor | Measure-Object MaxClockSpeed -Average).Average * $p.PercentProcessorPerformance / 100)}}"]);return number(out);}const speeds=os.cpus().map(c=>c.speed).filter(n=>n>0);return speeds.length?speeds.reduce((a,b)=>a+b,0)/speeds.length:null;}
let cpuMHz=null,cpuAt=0,cpuPending=null,gpuAt=0,gpuPending=null,gpus=[];
export async function hardware(){if(!gpuPending&&Date.now()-gpuAt>350){gpuPending=nvidia().then(v=>{gpus=v;gpuAt=Date.now();}).finally(()=>gpuPending=null);}if(gpuPending)await gpuPending;return {cpuMHz:Date.now()-cpuAt<5000?cpuMHz:null,gpus,gpuAt};}
export async function localTemperature(){const {gpus}=await hardware();return gpus.length===1?gpus[0].temperature:null;}
