
// Correctly rounded binary32 sqrt for positive normal inputs. Restoring
// integer root of the 48-bit significand, with exact remainder rounding.
fn sqrt_exact32(x:f32)->f32 {
 let b=bitcast<u32>(x);let exp=(b>>23u)&255u;
 if(exp==0u||exp==255u||(b&0x80000000u)!=0u){return sqrt(x);}
 var e=i32(exp)-127;var m=(b&0x7fffffu)|0x800000u;
 if((e&1)!=0){m<<=1u;e--;}
 // radicand = m << 23; consume two bits at a time.
 var root=0u;var rem=0u;
 for(var i=23i;i>=0i;i--){
  let k=2*i-23;var pair=0u;
  if(k>=0){pair|=(m>>u32(k))&1u;}
  if(k+1>=0){pair|=((m>>u32(k+1))&1u)<<1u;}
  rem=(rem<<2u)|pair;let trial=(root<<2u)|1u;root<<=1u;
  if(rem>=trial){rem-=trial;root|=1u;}
 }
 if(rem>root){root++;}
 return bitcast<f32>((u32(e/2+127)<<23u)+(root-0x800000u));
}
// Refine native division using a fused residual; normal finite operands only.
fn div_exact32(a:f32,b:f32)->f32 {
 let x=bitcast<u32>(a);let y=bitcast<u32>(b);let ex=(x>>23u)&255u;let ey=(y>>23u)&255u;
 if(ex==0u||ey==0u||ex==255u||ey==255u){return a/b;}
 var n=(x&0x7fffffu)|0x800000u;let den=(y&0x7fffffu)|0x800000u;var e=i32(ex)-i32(ey)+127;
 if(n<den){n<<=1u;e--;}
 if(e<=0||e>=255){return a/b;}
 var q=0u;for(var i=0u;i<24u;i++){q<<=1u;if(n>=den){n-=den;q|=1u;}n<<=1u;}
 if(n>den||(n==den&&(q&1u)!=0u)){q++;}
 return bitcast<f32>(((x^y)&0x80000000u)|((u32(e)<<23u)+(q-0x800000u)));
}
// Native estimate, certified by exact integer midpoint comparisons.
fn mul25(a:u32,b:u32)->F64 {
 let lo=(a&65535u)*(b&65535u);let cross=(a>>16u)*(b&65535u)+(b>>16u)*(a&65535u);
 return uadd(F64(lo,(a>>16u)*(b>>16u)),F64(cross<<16u,cross>>16u));
}
fn sqrt_rn32(x:f32)->f32 {
 let b=bitcast<u32>(x);let ex=(b>>23u)&255u;
 if(ex==0u||ex==255u||(b>>31u)!=0u){return sqrt_exact32(x);}
 var m=(b&0x7fffffu)|0x800000u;var e=i32(ex)-127;
 if((e&1)!=0){m<<=1u;e--;}
 let y=sqrt(x);let by=bitcast<u32>(y);
 if(i32((by>>23u)&255u)!=e/2+127){return sqrt_exact32(x);}
 let q=(by&0x7fffffu)|0x800000u;
 if(q==0x800000u){return sqrt_exact32(x);}
 let n=left64(F64(m,0u),25u);let l=mul25(2u*q-1u,2u*q-1u);let h=mul25(2u*q+1u,2u*q+1u);
 if(ult(l,n)&&ult(n,h)){return y;}
 return sqrt_exact32(x);
}
fn div_refined32(a:f32,b:f32)->f32 {
 let x=bitcast<u32>(a);let y=bitcast<u32>(b);let ex=(x>>23u)&255u;let ey=(y>>23u)&255u;
 if(ex==0u||ey==0u||ex==255u||ey==255u){return div_exact32(a,b);}
 var n=(x&0x7fffffu)|0x800000u;let den=(y&0x7fffffu)|0x800000u;var e=i32(ex)-i32(ey)+127;
 if(n<den){n<<=1u;e--;}
 if(e<=0||e>=255){return div_exact32(a,b);}
 let v=a/b;let bv=bitcast<u32>(v);
 if(i32((bv>>23u)&255u)!=e||((bv^x^y)>>31u)!=0u){return div_exact32(a,b);}
 let q=(bv&0x7fffffu)|0x800000u;
 if(q==0x800000u){return div_exact32(a,b);}
 let t=left64(F64(n,0u),24u);let l=mul25(2u*q-1u,den);let h=mul25(2u*q+1u,den);
 if(ult(l,t)&&ult(t,h)){return v;}
 return div_exact32(a,b);
}
struct Kahan { s:f32, c:f32 }
fn kadd(a:Kahan,x:f32)->Kahan{let y=x-a.c;let t=a.s+y;return Kahan(t,(t-a.s)-y);}
fn kget(a:Kahan)->F64{return f64_add(f64_from_f32(a.s),f64_from_f32(-a.c));}
fn tree64(v0:array<F64,32>,lane_target:u32)->F64{var v=v0;for(var m=16u;m>0u;m>>=1u){var next:array<F64,32>;for(var l=0u;l<32u;l++){next[l]=f64_add(v[l],v[l^m]);}v=next;}return v[lane_target];}
fn tree32(v0:array<f32,32>,lane_target:u32)->f32{var v=v0;for(var m=16u;m>0u;m>>=1u){var next:array<f32,32>;for(var l=0u;l<32u;l++){next[l]=v[l]+v[l^m];}v=next;}return v[lane_target];}
// Original Params::draw is executed in WASM; transport uses 406 f32 words.
struct Split32 { hi:f32, lo:f32 }
@group(0) @binding(1) var<storage,read> params:array<f32>;
@group(0) @binding(2) var<storage,read> base:array<f32>;
@group(0) @binding(3) var<storage,read_write> verts:array<f32>;
@group(0) @binding(4) var<storage,read> faces:array<u32>;
@group(0) @binding(5) var<storage,read_write> moments:array<u32>;
var<workgroup> geometry_params:array<f32,406>;
fn sp(k:u32,i:u32)->Split32 {return Split32(geometry_params[i],geometry_params[i+1u]);}
fn scale32(s:Split32,x:f32)->f32{return fma(s.hi,x,s.lo*x);}
fn reference_pow(x:f32,y:Split32)->f32{
 let bits=bitcast<u32>(x);var e=i32((bits>>23u)&255u)-127;var m=bitcast<f32>((bits&0x7fffffu)|0x3f800000u);
 if(m>1.4142135623730951){m*=0.5;e+=1;}
 let f=m-1.0;let s=div_refined32(f,2.0+f);let z=s*s;var p=1.0/13.0;
 for(var i=0u;i<5u;i++){let c=array<f32,5>(1.0/11.0,1.0/9.0,1.0/7.0,1.0/5.0,1.0/3.0);p=fma(p,z,c[i]);}
 let t=scale32(y,scale32(Split32(1.4426950216293335,1.9259630335000111e-08),2.0*s+2.0*s*z*p)+f32(e));if(t< -125.0){return 0.0;}
 let n=floor(t+0.5);let r=scale32(Split32(0.69314718246459961,-1.9046542121259336e-09),t-n);var q=1.0/362880.0;
 let c=array<f32,9>(1.0/40320.0,1.0/5040.0,1.0/720.0,1.0/120.0,1.0/24.0,1.0/6.0,0.5,1.0,1.0);
 for(var i=0u;i<9u;i++){q=fma(q,r,c[i]);}return q*bitcast<f32>(u32(i32(n)+127)<<23u);
}
fn mul32(a:Split32,b:Split32)->Split32{let p=a.hi*b.hi;return Split32(p,fma(a.hi,b.hi,-p)+(a.hi*b.lo+a.lo*b.hi));}
fn dot_split32(a:array<Split32,3>,b:array<Split32,3>)->f32{
 let lo=a[0].hi*b[0].lo+a[0].lo*b[0].hi+a[1].hi*b[1].lo+a[1].lo*b[1].hi+a[2].hi*b[2].lo+a[2].lo*b[2].hi;
 return a[0].hi*b[0].hi+a[1].hi*b[1].hi+a[2].hi*b[2].hi+lo;
}
fn dist2_split32(a:array<Split32,3>,b:array<Split32,3>)->f32{
 let x=(a[0].hi-b[0].hi)+(a[0].lo-b[0].lo);let y=(a[1].hi-b[1].hi)+(a[1].lo-b[1].lo);let z=(a[2].hi-b[2].hi)+(a[2].lo-b[2].lo);return x*x+y*y+z*z;
}
// Match perlin.rs: biased floor bits, overlapping permutation pairs,
// quintic fade and nested fused interpolation.
fn lattice_pair(i:u32)->vec2<u32>{return vec2<u32>(u32(geometry_params[150u+(i&255u)]),u32(geometry_params[150u+((i+1u)&255u)]));}
fn grad(h0:u32,p:vec3<f32>)->f32{let h=h0&15u;let u=select(p.y,p.x,h<8u);let v=select(select(p.z,p.x,h==12u||h==14u),p.y,h<4u);return select(u,-u,(h&1u)!=0u)+select(v,-v,(h&2u)!=0u);}
fn noise(p:vec3<f32>)->f32{
 let q=floor(p);let f=p-q;let c=bitcast<vec3<u32>>(q+vec3<f32>(12582912.0))&vec3<u32>(255u);
 let t=f*f*f*fma(f,fma(f,vec3<f32>(6.0),vec3<f32>(-15.0)),vec3<f32>(10.0));
 let px=lattice_pair(c.x);let pa=lattice_pair(px.x+c.y);let pb=lattice_pair(px.y+c.y);
 let aa=lattice_pair(pa.x+c.z);let ab=lattice_pair(pa.y+c.z);let ba=lattice_pair(pb.x+c.z);let bb=lattice_pair(pb.y+c.z);
 let x1=f.x-1.0;let y1=f.y-1.0;let z1=f.z-1.0;
 let g0=grad(aa.x,f);let g1=grad(ba.x,vec3<f32>(x1,f.y,f.z));let g2=grad(ab.x,vec3<f32>(f.x,y1,f.z));let g3=grad(bb.x,vec3<f32>(x1,y1,f.z));
 let g4=grad(aa.y,vec3<f32>(f.x,f.y,z1));let g5=grad(ba.y,vec3<f32>(x1,f.y,z1));let g6=grad(ab.y,vec3<f32>(f.x,y1,z1));let g7=grad(bb.y,vec3<f32>(x1,y1,z1));
 let a=fma(t.x,g1-g0,g0);let b=fma(t.x,g3-g2,g2);let c0=fma(t.x,g5-g4,g4);let d0=fma(t.x,g7-g6,g6);let lo=fma(t.y,b-a,a);let hi=fma(t.y,d0-c0,c0);return fma(t.z,hi-lo,lo);
}
fn fbm32(freq:Split32,dir:vec3<f32>)->f32{
 var point=vec3<f32>(scale32(freq,dir.x),scale32(freq,dir.y),scale32(freq,dir.z));var amp=1.0;var sum=0.0;
 for(var n=0u;n<5u;n++){sum=sum+amp*noise(point);point=point*2.0;amp=amp*0.5;}
 return div_refined32(sum,1.9375);
}
@compute @workgroup_size(64) fn fbm_probe(@builtin(global_invocation_id) id:vec3<u32>,@builtin(local_invocation_index) lane:u32){
 let i=id.x;let k=id.y;for(var j=lane;j<406u;j+=64u){geometry_params[j]=params[k*406u+j];}workgroupBarrier();if(i>=2562u){return;}
 let j=i*3u;verts[k*2562u+i]=fbm32(sp(k,8u),vec3<f32>(base[j],base[j+1u],base[j+2u]));
}
fn blend_min(a:f32,b:f32,w:Split32,slope:Split32)->f32{
 let h=clamp(0.5+scale32(slope,b-a),0.0,1.0);return b*(1.0-h)+a*h-scale32(w,h*(1.0-h));
}
@compute @workgroup_size(64) fn geometry(@builtin(global_invocation_id) id:vec3<u32>,@builtin(local_invocation_index) lane:u32){
 let i=id.x;let k=id.y;for(var j=lane;j<406u;j+=64u){geometry_params[j]=params[k*406u+j];}workgroupBarrier();if(i>=2562u){return;}let j=i*3u;
 var d:array<Split32,3>;for(var q=0u;q<3u;q++){d[q]=Split32(base[j+q],base[7686u+j+q]);}
 var lob=0.0;var cr=0.0;
 for(var n=0u;n<4u;n++){
  let o=10u+n*10u;let b=array<Split32,3>(sp(k,o),sp(k,o+2u),sp(k,o+4u));let x=dot_split32(d,b);
  if(x>0.0){lob+=scale32(sp(k,o+6u),reference_pow(x,sp(k,o+8u)));}
 }
 for(var n=0u;n<10u;n++){
  let o=50u+n*10u;let b=array<Split32,3>(sp(k,o),sp(k,o+2u),sp(k,o+4u));let inv=sp(k,o+6u);let d2=dist2_split32(d,b);
  if(d2*(inv.hi*inv.hi)<=2.25*(1.0+1e-5)){
   let x=scale32(inv,sqrt_rn32(d2));if(x<1.5){let depth=geometry_params[o+8u];let rw=geometry_params[o+9u];let cavity=x*x-1.0;let rx=x-1.0-rw;let rim=select(0.0,0.5*rx*rx,rx<0.0);
   let floor_value=-blend_min(-cavity,depth,Split32(0.5,0.0),Split32(1.0,0.0));
   cr+=blend_min(floor_value,rim,Split32(0.30000001192092896,-1.1920928966180355e-8),Split32(1.6666666269302368,3.9736429924275285e-8));}
  }
 }
 let noise_value=fbm32(sp(k,8u),vec3<f32>(d[0].hi,d[1].hi,d[2].hi));
 let displacement=scale32(sp(k,6u),noise_value+cr)+lob;
 let least=0.3f-1.0f;let e=select(least,displacement,displacement>least);
 let o=k*7686u+j;for(var q=0u;q<3u;q++){let s=mul32(d[q],sp(k,q*2u));verts[o+q]=s.hi+fma(s.hi,e,s.lo*(1.0+e));}
}
fn vertex(k:u32,i:u32)->vec3<f32>{let j=k*7686u+i*3u;return vec3<f32>(verts[j],verts[j+1u],verts[j+2u]);}
fn body_dot(a:vec3<f32>,b:vec3<f32>)->f32{return (a.x*b.x+a.y*b.y)+a.z*b.z;}
fn body_cross(a:vec3<f32>,b:vec3<f32>)->vec3<f32>{return vec3<f32>(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}

// Desktop coop.rs: 128 lanes, strided faces, Kahan per lane, FP64 warp tree.
var<workgroup> body_reduce:array<F64,128>;
@compute @workgroup_size(128) fn body_scalar(@builtin(workgroup_id) g:vec3<u32>, @builtin(local_invocation_index) lane:u32){
 let k=g.x;var sums:array<Kahan,11>;
 for(var i=lane;i<5120u;i+=128u){
  let a=vertex(k,faces[3u*i]);let b=vertex(k,faces[3u*i+1u]);let c=vertex(k,faces[3u*i+2u]);
  let n=body_cross(b-a,c-a);let v=body_dot(a,n);let s=(a+b)+c;
  sums[0]=kadd(sums[0],0.5*sqrt_rn32(body_dot(n,n)));sums[1]=kadd(sums[1],v);
  for(var j=0u;j<3u;j++){sums[2u+j]=kadd(sums[2u+j],v*s[j]);}
  var m=5u;for(var j=0u;j<3u;j++){for(var h=j;h<3u;h++){sums[m]=kadd(sums[m],v*(a[j]*a[h]+b[j]*b[h]+c[j]*c[h]+s[j]*s[h]));m++;}}
 }
 for(var m=0u;m<11u;m++){
  body_reduce[lane]=kget(sums[m]);workgroupBarrier();
  for(var mask=16u;mask>0u;mask>>=1u){
   let x=body_reduce[lane];let y=body_reduce[lane^mask];workgroupBarrier();
   body_reduce[lane]=f64_add(x,y);workgroupBarrier();
  }
  if(lane==0u){var total=F64(0u,0u);for(var w=0u;w<4u;w++){total=f64_add(total,body_reduce[w*32u]);}moments[k*22u+m*2u]=total.x;moments[k*22u+m*2u+1u]=total.y;}
  workgroupBarrier();
 }
}

