import test from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import http from 'node:http';
import {once} from 'node:events';
process.env.NUMEN_PUBLIC='1';
const {api}=await import('./bridge.mjs');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const wallet='nu'+'a'.repeat(46);
test('public gateway routes both exact presets and public Custom, rejects local targets',async t=>{
 const routed=[],sockets=new Set();
 const mockPool=net.createServer(socket=>{
   sockets.add(socket);socket.on('close',()=>sockets.delete(socket));let buf='';
   socket.on('data',data=>{buf+=data.toString();let i;while((i=buf.indexOf('\n'))>=0){
     const req=JSON.parse(buf.slice(0,i));buf=buf.slice(i+1);
     const send=j=>socket.write(JSON.stringify(j)+'\n');
     if(req.method==='mining.subscribe')send({id:req.id,result:[[],'0102030405060708']});
     if(req.method==='mining.authorize'){send({id:req.id,result:true});send({method:'mining.set_difficulty',params:[2]});send({method:'mining.notify',params:['mock','ab'.repeat(32),true]});}
   }});
 });
 mockPool.listen(0,'127.0.0.1');await once(mockPool,'listening');
 const original=net.connect;
 t.mock.method(net,'connect',function(...args){
   if(args[0]?.host==='62.83.165.33'){routed.push(args[0].port);return original.call(net,{host:'127.0.0.1',port:mockPool.address().port});}
   return original.apply(net,args);
 });
 const server=http.createServer((req,res)=>void api(req,res,new URL(req.url,'http://localhost').pathname));
 server.listen(0,'127.0.0.1');await once(server,'listening');
 t.after(()=>{for(const s of sockets)s.destroy();server.closeAllConnections();server.close();mockPool.close();});
 const call=async(path,body)=>{const r=await fetch('http://127.0.0.1:'+server.address().port+'/api/'+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});return {status:r.status,data:await r.json()};};
 for(const address of ['stratum+tcp://127.0.0.1:3333','stratum+tcp://[::1]:3333','http://62.83.165.33:8010'])assert.equal((await call('start',{wallet,worker:'test',pool:'Custom',address})).status,400);
 for(const [pool,address,expected] of [
   [undefined,'',3032],['3DPool-Pool','',3032],['3DPool-Solo','',3033],['Custom','stratum+tcp://62.83.165.33:4444',4444]
 ]){
   const start=await call('start',{wallet,worker:pool==='Custom'?'':'test',pool,address});assert.equal(start.status,200,start.data.error);
   try{
     let state;
     for(let i=0;i<50;i++){state=(await call('status',{token:start.data.token})).data;if(state.job)break;await wait(20);}
     assert.equal(state?.status,'Mining');assert.equal(+new URL(state.address).port,expected);
   }finally{await call('stop',{token:start.data.token});}
 }
 assert.deepEqual(routed,[3032,3032,3033,4444]); // interception guarantees no real external mining connection
});
