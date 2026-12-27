import test from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import http from 'node:http';
import {once} from 'node:events';
import {api} from './bridge.mjs';

const wallet='nu'+'a'.repeat(46);
const pre='ab'.repeat(32),extra='0102030405060708';
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function waitFor(fn){for(let i=0;i<100;i++){const value=await fn();if(value)return value;await pause(15);}throw Error('Timed out waiting for mock pool');}
async function listen(server){server.listen(0,'127.0.0.1');await once(server,'listening');return server.address().port;}
test('Custom gateway authorizes, forwards job and canonical-shaped share, then stops',async(t)=>{
 const received=[];const peers=new Set();
 const upstream=net.createServer(socket=>{
   peers.add(socket);socket.on('close',()=>peers.delete(socket));let buffer='';
   const send=x=>socket.write(JSON.stringify(x)+'\n');
   socket.on('data',data=>{
     buffer+=data.toString();let n;
     while((n=buffer.indexOf('\n'))!==-1){
       const j=JSON.parse(buffer.slice(0,n));buffer=buffer.slice(n+1);received.push(j);
       if(j.method==='mining.subscribe')send({id:j.id,result:[[],extra],error:null});
       if(j.method==='mining.authorize'){
         send({id:j.id,result:true,error:null});send({method:'mining.set_difficulty',params:[2]});
         send({method:'mining.notify',params:['job-1',pre,true]});
       }
       if(j.method==='mining.submit')send({id:j.id,result:true,error:null});
     }
   });
 });
 const port=await listen(upstream);
 const gateway=http.createServer((req,res)=>{void api(req,res,new URL(req.url,'http://localhost').pathname);});
 const gatewayPort=await listen(gateway);
 t.after(()=>{for(const p of peers)p.destroy();gateway.closeAllConnections();gateway.close();upstream.close();});
 const base='http://127.0.0.1:'+gatewayPort;
 const call=async(path,body)=>{
   const r=await fetch(base+'/api/'+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
   return {code:r.status,data:await r.json()};
 };
 const start=await call('start',{pool:'Custom',address:'stratum+tcp://127.0.0.1:'+port,wallet,worker:'integration'});
 assert.equal(start.code,200);const {token}=start.data;
 t.after(async()=>{try{await call('stop',{token});}catch{}});
 const job=await waitFor(async()=>{const {data}=await call('status',{token});return data.job?data:null;});
 assert.equal(job.job.pre,pre);assert.equal(job.job.difficulty,'2');assert.equal(job.activePool,'Custom');
 assert.equal(received.find(j=>j.method==='mining.authorize').params[0],wallet+'.integration');
 const sseAbort=new AbortController();
 const sse=await fetch(base+'/api/events?token='+token,{signal:sseAbort.signal});
 assert.equal(sse.status,200);
 const reader=sse.body.getReader();
 const chunk=await reader.read();
 const event=JSON.parse(new TextDecoder().decode(chunk.value).split('\n')[0].slice(6));
 assert(event.revision>job.revision);assert.equal(event.job.generation,job.job.generation);
 await reader.cancel();sseAbort.abort();
 const nonce='00'.repeat(24)+'0807060504030201',work='00'.repeat(32);
 const submitted=await call('share',{token,generation:job.job.generation,nonce,work,device:'cpu'});
 assert.equal(submitted.code,200);
 const accepted=await waitFor(async()=>{const {data}=await call('status',{token});return data.accepted===1?data:null;});
 assert(accepted.revision>event.revision);
 assert.equal(received.find(j=>j.method==='mining.submit').params[2],extra+'00'.repeat(24));
 const duplicate=await call('share',{token,generation:job.job.generation,nonce,work,device:'cpu'});
 assert.equal(duplicate.data.duplicate,true);
 const stale=await call('share',{token,generation:999,nonce,work,device:'cpu'});
 assert.equal(stale.data.stale,true);
 assert.equal((await call('stop',{token})).code,200);
 assert.equal((await call('status',{token})).code,400);
});
