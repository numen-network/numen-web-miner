export {difficultyValue,stratumDifficulty} from "./web/target.js";
export function parseWire(raw){return JSON.parse(raw,(key,value,context)=>typeof value==='number'&&!Number.isSafeInteger(value)&&context?.source&&/^\d+$/.test(context.source)?context.source:value);}
export function openJob(s,next,clean=true){if(clean)s.jobs.clear();for(const [g,j] of s.jobs)if(next.id!==undefined?j.id===next.id:j.pre===next.pre)s.jobs.delete(g);s.job={generation:++s.gen,...next};s.jobs.set(s.gen,s.job);while(s.jobs.size>8)s.jobs.delete(s.jobs.keys().next().value);}
export function clearJobs(s){s.job=null;s.jobs.clear();}
