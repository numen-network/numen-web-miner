import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createPreparationUI,elapsedText} from './preparation-ui.js';
function setup(){
 const els=Object.fromEntries(['card','title','message','progress','count','elapsed','hint'].map(key=>[key,{hidden:true,textContent:'',dataset:{}}]));
 let time=0;return {els,ui:createPreparationUI(els,()=>time),advance:ms=>{time+=ms;}};
}
test('actual compile progress and long wait are clear, elapsed time is not reset on progress',()=>{
 const {els,ui,advance}=setup();
 ui.show('gpu-setup');
 assert.equal(els.card.hidden,false);assert.equal(ui.header,'Preparing GPU');assert(els.progress.hidden);
 advance(3000);ui.show('compile',{completed:0,total:20});
 assert.equal(els.title.textContent,'Compiling GPU pipelines');
 assert.match(els.message.textContent,/Mining has not started yet/);
 assert.equal(els.progress.value,0);assert.equal(els.progress.max,20);
 assert.equal(els.elapsed.textContent,'Elapsed: 00:03');
 assert.match(els.hint.textContent,/0 H\/s/);
 advance(60000);ui.tick();assert.match(els.hint.textContent,/Still waiting/);
 ui.show('compile',{completed:5,total:20});
 assert.equal(els.count.textContent,'5 / 20 pipelines ready');
 assert.equal(els.elapsed.textContent,'Elapsed: 01:03');
 ui.show('gpu-finalize');assert(els.progress.hidden);
 ui.show('connect');assert.equal(ui.header,'Connecting');
 ui.show('first-job');assert.equal(ui.header,'Starting mining');
 ui.hide();assert.equal(ui.header,null);assert(els.card.hidden);
});
test('stop during preparation and failure states never show misleading progress',()=>{
 const {els,ui}=setup();
 ui.show('compile',{completed:2,total:20});assert(ui.gpuBusy);
 ui.show('stopping',{compiling:ui.gpuBusy});assert.match(els.message.textContent,/No new mining work will start/);
 assert(els.progress.hidden);assert.equal(ui.header,'Stopping');
 ui.show('error',{message:'WebGPU unavailable'});assert.equal(els.title.textContent,'Mining could not start');
 assert.equal(els.message.textContent,'WebGPU unavailable');assert(els.elapsed.hidden);
 assert(!els.card.hidden);ui.hide();assert(els.card.hidden);
});
test('CPU preparing and GPU recovery use appropriate messages',()=>{
 const {els,ui}=setup();
 ui.show('cpu-setup');assert.equal(ui.header,'Preparing CPU');assert(els.progress.hidden);assert(!ui.gpuBusy);
 ui.show('compile',{completed:1,total:4,recovering:true});assert.equal(ui.header,'Recovering GPU');
 assert.match(els.message.textContent,/resume automatically/);assert.doesNotMatch(els.message.textContent,/not started yet/);
 ui.show('error',{message:'Lost device',afterStart:true});assert.match(els.title.textContent,/stopped with an error/);
});
test('elapsed time format is real duration, including long preparation',()=>{assert.equal(elapsedText(3723456),'62:03');assert.equal(elapsedText(0),'00:00');});
test('preparation status is adjacent to mining controls, not hidden in the mining log',()=>{
 const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
 const card=html.indexOf('id="preparationStatus"'),start=html.indexOf('id="mineStart"'),stop=html.indexOf('id="mineStop"'),log=html.indexOf('id="miningLog"');
 assert(card>0&&card<start&&start<stop&&stop<log);
 for(const id of ['preparationTitle','preparationMessage','preparationProgress','preparationCount','preparationElapsed','preparationHint'])assert(html.includes('id="'+id+'"'));
});
