import test from 'node:test';
import assert from 'node:assert/strict';
import {endpoint,publicIPv4,resolvePublicPool} from './endpoint-policy.mjs';
test('Custom protocol and public port policy',()=>{
 assert.equal(endpoint('stratum+ssl://pool.example:443','Custom',true).port,'443');
 assert.equal(endpoint('stratum+tcp://pool.example:3333','Custom',true).hostname,'pool.example');
 for(const address of ['http://127.0.0.1:8080','ws://pool.example:9944','stratum+tcp://pool.example:22','stratum+tcp://user:pass@pool.example:3333','stratum+tcp://pool.example:3333/abc','stratum+tcp://pool.example:3333?q=1','stratum+tcp://pool.example:3333#frag','stratum+tcp://pool.example','stratum+tcp://pool.example:65536'])assert.throws(()=>endpoint(address,'Custom',true),address);
 assert.equal(endpoint('http://127.0.0.1:8010','Custom',false).protocol,'http:');
});
test('public address blocks private and special networks',()=>{
 for(const ip of ['0.0.0.0','10.0.0.1','100.64.2.3','127.0.0.1','169.254.169.254','172.31.1.1','192.168.1.1','192.0.2.3','198.18.0.1','203.0.113.1','224.1.1.1','255.255.255.255','::1','::ffff:127.0.0.1'])assert.equal(publicIPv4(ip),false,ip);
 assert.equal(publicIPv4('62.83.165.33'),true);
});
test('DNS resolution is pinned and rejects mixed private/public results',async()=>{
 const url=endpoint('stratum+tcp://pool.example:3333','Custom',true);
 assert.equal(await resolvePublicPool(url,async()=>[{address:'62.83.165.33'}]),'62.83.165.33');
 await assert.rejects(resolvePublicPool(url,async()=>[{address:'62.83.165.33'},{address:'127.0.0.1'}]),/public IPv4/);
 await assert.rejects(resolvePublicPool(endpoint('stratum+tcp://127.0.0.1:3333','Custom',true)),/public IPv4/);
 await assert.rejects(resolvePublicPool(endpoint('stratum+tcp://[::1]:3333','Custom',true)),/public IPv4/);
});
