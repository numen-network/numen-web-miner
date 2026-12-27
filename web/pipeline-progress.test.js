import test from 'node:test';
import assert from 'node:assert/strict';
import {compileWithProgress} from './pipeline-progress.js';
const deferred=()=>{let resolve,reject;const promise=new Promise((ok,fail)=>{resolve=ok;reject=fail;});return {promise,resolve,reject};};
test('reports real completed pipeline count including out-of-order finishes and keeps entry order',async()=>{
  const pending=[deferred(),deferred(),deferred()],reports=[];
  const result=compileWithProgress([0,1,2],i=>pending[i].promise,p=>reports.push(p));
  assert.deepEqual(reports,[{stage:'compile',completed:0,total:3}]);
  pending[2].resolve('third');await Promise.resolve();
  assert.equal(reports.at(-1).completed,1);
  pending[0].resolve('first');await Promise.resolve();
  assert.equal(reports.at(-1).completed,2);
  pending[1].resolve('second');
  assert.deepEqual(await result,['first','second','third']);
  assert.deepEqual(reports.map(p=>p.completed),[0,1,2,3]);
});
test('a pipeline failure rejects compilation and suppresses later progress',async()=>{
  const a=deferred(),b=deferred(),reports=[];
  const result=compileWithProgress([a,b],d=>d.promise,p=>reports.push(p.completed));
  a.reject(Error('shader failed'));
  await assert.rejects(result,/shader failed/);
  b.resolve('other');await Promise.resolve();
  assert.deepEqual(reports,[0]);
});
test('the initial progress is published before awaiting the browser paint opportunity',async()=>{
 const paint=deferred(),events=[];
 const pending=compileWithProgress(['kernel'],()=>{events.push('compile');return 'pipeline';},p=>events.push(p.completed),()=>paint.promise);
 assert.deepEqual(events,[0]);
 paint.resolve();assert.deepEqual(await pending,['pipeline']);assert.deepEqual(events,[0,'compile',1]);
});
