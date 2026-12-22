// PCG XSL RR 128/64, little-endian 16-bit limbs.
struct Pcg { state: array<u32,8>, inc: array<u32,8> }
@group(0) @binding(0) var<storage,read> param_input:array<u32>;
@group(0) @binding(1) var<storage,read_write> output:array<f32>;
fn step(p:ptr<function,Pcg>){
 let mul=array<u32,8>(0xf645u,0x9fccu,0xdf64u,0x4385u,0x5da4u,0x1fc6u,0xed05u,0x2360u);
 var v:array<u32,8>;
 for(var i=0u;i<8u;i++){var carry=0u;for(var j=0u;j<8u-i;j++){let t=(*p).state[i]*mul[j]+v[i+j]+carry;v[i+j]=t&65535u;carry=t>>16u;}}
 var c=0u;for(var i=0u;i<8u;i++){let t=v[i]+(*p).inc[i]+c;(*p).state[i]=t&65535u;c=t>>16u;}
}
fn next(p:ptr<function,Pcg>)->vec2<u32>{step(p);let a=(*p).state;let lo=(a[0]|(a[1]<<16u))^(a[4]|(a[5]<<16u));let hi=(a[2]|(a[3]<<16u))^(a[6]|(a[7]<<16u));let r=a[7]>>10u;let x=select(lo,hi,r>=32u);let y=select(hi,lo,r>=32u);let k=r&31u;if(k==0u){return vec2<u32>(x,y);}return vec2<u32>((x>>k)|(y<<(32u-k)),(y>>k)|(x<<(32u-k)));}

const ONE:F64=F64(0x00000000u,0x3ff00000u);
const TWO:F64=F64(0x00000000u,0x40000000u);
const HALF:F64=F64(0x00000000u,0x3fe00000u);
const TAU:F64=F64(0x54442d18u,0x401921fbu);
const C18:F64=F64(0x70a3d70au,0x3fc70a3du);
const C90:F64=F64(0xcccccccdu,0x3fecccccu);
const C08:F64=F64(0x47ae147bu,0x3fb47ae1u);
const C20:F64=F64(0x9999999au,0x3fc99999u);
const C25:F64=F64(0x00000000u,0x3fd00000u);
const C16:F64=F64(0x47ae147bu,0x3fc47ae1u);
const C30:F64=F64(0x33333333u,0x3fd33333u);
const C11:F64=F64(0x9999999au,0x3ff19999u);
const C24:F64=F64(0x33333333u,0x40033333u);
const C15:F64=F64(0x33333333u,0x3fc33333u);
const C45:F64=F64(0xcccccccdu,0x3fdcccccu);
const C40:F64=F64(0x9999999au,0x3fd99999u);
const C10:F64=F64(0x9999999au,0x3fb99999u);

fn init_pcg(words:array<u32,8>)->Pcg {var p:Pcg;for(var i=0u;i<8u;i++){let shift=(i&1u)*16u;p.state[i]=(words[i/2u]>>shift)&65535u;p.inc[i]=(words[4u+i/2u]>>shift)&65535u;}p.inc[0]|=1u;var carry=0u;for(var i=0u;i<8u;i++){let t=p.state[i]+p.inc[i]+carry;p.state[i]=t&65535u;carry=t>>16u;}step(&p);return p;}
fn unit(p:ptr<function,Pcg>)->F64 {let r=next(p);let m=F64((r.x>>11u)|(r.y<<21u),r.y>>11u);if(all(m==F64(0u))){return m;}let k=top64(m);let n=left64(m,52u-k);return F64(n.x,((970u+k)<<20u)|(n.y&0xfffffu));}
// Exact integer index as in Rng::index, for n <= 256.
fn pcg_index(r:vec2<u32>,n:u32)->u32 {
 let low=r.x&0xfffff800u;let a=(low&65535u)*n;let z=(low>>16u)*n+(a>>16u);let h=(r.y&65535u)*n+(z>>16u);return ((r.y>>16u)*n+(h>>16u))>>16u;
}
fn range64(p:ptr<function,Pcg>,a:F64,b:F64)->F64{return f64_add(a,f64_mul(unit(p),f64_sub(b,a)));}
fn next_seed(p:ptr<function,Pcg>)->array<u32,8>{var seed:array<u32,8>;for(var i=0u;i<4u;i++){let w=next(p);seed[i*2u]=w.x;seed[i*2u+1u]=w.y;}return seed;}
// Mixed calls verify both values and stream consumption.
@group(0) @binding(2) var<storage,read_write> pcg_probe_output:array<u32>;
fn probe_pair(o:u32,v:vec2<u32>){pcg_probe_output[o]=v.x;pcg_probe_output[o+1u]=v.y;}
@compute @workgroup_size(1) fn pcg_probe(@builtin(global_invocation_id) g:vec3<u32>){
 let id=g.x; if(id>=arrayLength(&param_input)/8u){return;}
 var words:array<u32,8>; for(var i=0u;i<8u;i++){words[i]=param_input[id*8u+i];}
 var p=init_pcg(words); var o=id*272u;
 for(var i=0u;i<16u;i++){probe_pair(o,next(&p));o+=2u;}
 for(var i=0u;i<16u;i++){
  probe_pair(o,unit(&p));o+=2u;
  pcg_probe_output[o]=pcg_index(next(&p),1u+(i*17u)%256u);o+=1u;
  probe_pair(o,range64(&p,C18,C90));o+=2u;
  let seed=next_seed(&p);for(var j=0u;j<8u;j++){pcg_probe_output[o+j]=seed[j];}o+=8u;
  probe_pair(o,next(&p));o+=2u;
 }
}
// IEEE binary64 -> binary32, round nearest ties even, including subnormal carry.
fn narrow(a:F64)->f32 {
 let sign=a.y&0x80000000u;
 if(fexp(a)==2047u){return bitcast<f32>(sign|0x7f800000u|select(0u,0x400000u,(a.y&0xfffffu)!=0u||a.x!=0u));}
 if(fzero(a)){return bitcast<f32>(sign);}
 let n=norm64(a);
 if(n.e>127){return bitcast<f32>(sign|0x7f800000u);}
 if(n.e< -150){return bitcast<f32>(sign);}
 let shift=29u+u32(max(0,-126-n.e));
 let m=jam(n.m,shift-3u);var q=m.x>>3u;let r=m.x&7u;
 if(r>4u||(r==4u&&(q&1u)!=0u)){q++;}
 if(n.e< -126){return bitcast<f32>(sign|q);}
 return bitcast<f32>(sign|((u32(n.e+127)<<23u)+q-0x800000u));
}
fn put(o:u32,x:F64){let hi=narrow(x);output[o]=hi;output[o+1u]=narrow(f64_sub(x,f64_from_f32(hi)));}
// fdlibm-style reduced-angle kernels; retain the reduction tail.
fn direction(p:ptr<function,Pcg>)->array<F64,3>{let z=f64_sub(f64_mul(TWO,unit(p)),ONE);let phi=f64_mul(TAU,unit(p));let r=f64_sqrt(f64_sub(ONE,f64_mul(z,z)));let sc=eig_draw_sincos(phi);return array<F64,3>(f64_mul(r,sc[1]),f64_mul(r,sc[0]),z);}
@compute @workgroup_size(32) fn draw_geometry(@builtin(global_invocation_id) g:vec3<u32>){let id=g.x;if(id>=arrayLength(&param_input)/8u){return;}let o=id*406u;var words:array<u32,8>;for(var i=0u;i<8u;i++){words[i]=param_input[id*8u+i];}var p=init_pcg(words);
let l31=range64(&p,C18,C90);let l21=range64(&p,l31,f64_mul(f64_add(ONE,l31),HALF));var axes=array<F64,3>(ONE,f64_sqrt(l21),f64_sqrt(l31));for(var i=2u;i>0u;i--){let v=f64_mul(unit(&p),f64_from_f32(f32(i+1u)));var j=0u;for(var k=1u;k<=i;k++){if(!f64_lt(v,f64_from_f32(f32(k)))){j=k;}}let t=axes[i];axes[i]=axes[j];axes[j]=t;}for(var i=0u;i<3u;i++){put(o+2u*i,axes[i]);}
for(var i=0u;i<4u;i++){let d=direction(&p);let amp=range64(&p,C08,C20);let sharp=range64(&p,ONE,TWO);let neg=f64_lt(unit(&p),C25);let b=o+10u+i*10u;for(var j=0u;j<3u;j++){put(b+j*2u,d[j]);}put(b+6u,select(amp,f64_neg(amp),neg));put(b+8u,sharp);}
put(o+6u,range64(&p,C16,C30));put(o+8u,range64(&p,C11,C24));let noise=next_seed(&p);
for(var i=0u;i<10u;i++){let d=direction(&p);let rad=range64(&p,C15,C45);let dep=range64(&p,C40,C90);let rim=range64(&p,C10,C30);let b=o+50u+i*10u;for(var j=0u;j<3u;j++){put(b+j*2u,d[j]);}put(b+6u,f64_div(ONE,rad));output[b+8u]=narrow(dep);output[b+9u]=narrow(rim);}p=init_pcg(noise);
 var perm:array<u32,256>;for(var i=0u;i<256u;i++){perm[i]=i;}
 for(var i=255u;i>0u;i--){let r=next(&p);let n=i+1u; // floor((r >> 11)*n / 2^53) == floor(r*n/2^64) for n<=256 except discarded low bits can cross; use explicit truncation.
 let j=pcg_index(r,n);
 let t=perm[i];perm[i]=perm[j];perm[j]=t;}
 for(var i=0u;i<256u;i++){output[o+150u+i]=f32(perm[i]);}
}

@compute @workgroup_size(32) fn split_probe(@builtin(global_invocation_id) id:vec3<u32>){
 let i=id.x;if(i>=arrayLength(&param_input)/2u){return;}
 put(i*2u,F64(param_input[i*2u],param_input[i*2u+1u]));
}
