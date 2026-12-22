const K = array<u32,64>(
0x428a2f98u,0x71374491u,0xb5c0fbcfu,0xe9b5dba5u,0x3956c25bu,0x59f111f1u,0x923f82a4u,0xab1c5ed5u,0xd807aa98u,0x12835b01u,0x243185beu,0x550c7dc3u,0x72be5d74u,0x80deb1feu,0x9bdc06a7u,0xc19bf174u,0xe49b69c1u,0xefbe4786u,0x0fc19dc6u,0x240ca1ccu,0x2de92c6fu,0x4a7484aau,0x5cb0a9dcu,0x76f988dau,0x983e5152u,0xa831c66du,0xb00327c8u,0xbf597fc7u,0xc6e00bf3u,0xd5a79147u,0x06ca6351u,0x14292967u,0x27b70a85u,0x2e1b2138u,0x4d2c6dfcu,0x53380d13u,0x650a7354u,0x766a0abbu,0x81c2c92eu,0x92722c85u,0xa2bfe8a1u,0xa81a664bu,0xc24b8b70u,0xc76c51a3u,0xd192e819u,0xd6990624u,0xf40e3585u,0x106aa070u,0x19a4c116u,0x1e376c08u,0x2748774cu,0x34b0bcb5u,0x391c0cb3u,0x4ed8aa4au,0x5b9cca4fu,0x682e6ff3u,0x748f82eeu,0x78a5636fu,0x84c87814u,0x8cc70208u,0x90befffau,0xa4506cebu,0xbef9a3f7u,0xc67178f2u);
fn rr(x:u32,n:u32)->u32{return (x>>n)|(x<<(32u-n));}
@group(0) @binding(8) var<storage,read> prehash:array<u32>;
@group(0) @binding(9) var<storage,read_write> work_out:array<u32>;
fn bucket(x:F64)->F64{if(fnan(x)||fzero(x)){return F64(0u);}let sign=x.y>>31u;let e=i32(fexp(x))-1023;if(e< -1){return F64(0u);}if(e>=63){return select(F64(0xffffffffu,0x7fffffffu),F64(0u,0x80000000u),sign!=0u);}var m=fsig(x);if(e<52){let n=u32(52-e);let round=bit64(m,n-1u);for(var i=0u;i<n;i++){m=shr1(m);}if(round!=0u){m=uadd(m,F64(1u,0u));}}else{for(var i=0;i<e-52;i++){m=shl1(m);}}if(sign!=0u){m=usub(F64(0u),m);}return m;}
fn quantize_feature_step(i:u32)->F64{var step=F64(0xa0b5ed8eu,0x3eb0c6f7u);if(i<2u){step=F64(0xf40d8377u,0x3e9421f5u);}else if(i==2u){step=F64(0x9abcaf49u,0x3eaad7f2u);}else if(i>=15u){step=F64(0xf40d8377u,0x3eb421f5u);}return step;}
fn quantize_feature(x:F64,i:u32)->F64{return bucket(f64_div(x,quantize_feature_step(i)));}
fn hash_bucket_vector(buckets:array<F64,23>)->array<u32,8>{var msg:array<u32,256>;let prefix=array<u32,10>(112u,111u,115u,99u,97u,110u,45u,118u,49u,0u);for(var i=0u;i<10u;i++){msg[i]=prefix[i];}for(var i=0u;i<32u;i++){msg[10u+i]=(prehash[i/4u]>>((i%4u)*8u))&255u;}for(var i=0u;i<23u;i++){let v=buckets[i];for(var j=0u;j<8u;j++){msg[42u+i*8u+j]=(v[j/4u]>>((j%4u)*8u))&255u;}}msg[226]=128u;for(var i=227u;i<254u;i++){msg[i]=0u;}msg[254]=7u;msg[255]=16u;
 var h=array<u32,8>(0x6a09e667u,0xbb67ae85u,0x3c6ef372u,0xa54ff53au,0x510e527fu,0x9b05688cu,0x1f83d9abu,0x5be0cd19u);
 for(var block=0u;block<4u;block++){
 var w:array<u32,64>;for(var i=0u;i<16u;i++){let j=block*64u+i*4u;w[i]=(msg[j]<<24u)|(msg[j+1u]<<16u)|(msg[j+2u]<<8u)|msg[j+3u];}
 for(var i=16u;i<64u;i++){let x=w[i-15u];let y=w[i-2u];w[i]=w[i-16u]+(rr(x,7u)^rr(x,18u)^(x>>3u))+w[i-7u]+(rr(y,17u)^rr(y,19u)^(y>>10u));}
 var a=h[0];var b=h[1];var c=h[2];var d=h[3];var e=h[4];var f=h[5];var g=h[6];var hh=h[7];
 for(var i=0u;i<64u;i++){let t1=hh+(rr(e,6u)^rr(e,11u)^rr(e,25u))+((e&f)^((~e)&g))+K[i]+w[i];let t2=(rr(a,2u)^rr(a,13u)^rr(a,22u))+((a&b)^(a&c)^(b&c));hh=g;g=f;f=e;e=d+t1;d=c;c=b;b=a;a=t1+t2;}
 h[0]+=a;h[1]+=b;h[2]+=c;h[3]+=d;h[4]+=e;h[5]+=f;h[6]+=g;h[7]+=hh;
 }
return h;}
@compute @workgroup_size(16) fn finish_work(@builtin(global_invocation_id) g:vec3<u32>){let k=g.x;if(k>=arrayLength(&work_out)/54u){return;}var buckets:array<F64,23>;for(var i=0u;i<23u;i++){let v=quantize_feature(F64(features[k*46u+i*2u],features[k*46u+i*2u+1u]),i);work_out[k*54u+i*2u]=v.x;work_out[k*54u+i*2u+1u]=v.y;buckets[i]=v;}let h=hash_bucket_vector(buckets);for(var i=0u;i<8u;i++){work_out[k*54u+46u+i]=h[i];}}
