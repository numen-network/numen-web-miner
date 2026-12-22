const THRESHOLD=F64(0xc2f8f359u,0x01a56e1fu);
const TWO_PI_THIRDS=F64(0x382d7365u,0x4000c152u);
// WebGPU spectrum pipeline.
@group(0) @binding(6) var<storage,read_write> partial:array<f32>;
@group(0) @binding(7) var<storage,read_write> features:array<u32>;
fn d(x:f32)->F64{return f64_from_f32(x);}
fn neg64(x:F64)->F64{return F64(x.x,x.y^0x80000000u);}
fn sub64(a:F64,b:F64)->F64{return f64_add(a,neg64(b));}
// Exact binary64 to binary32 rounding for normal-range spectrum values.
fn as32(x:F64)->f32{let sign=x.y&0x80000000u;if(fzero(x)){return bitcast<f32>(sign);}let e=i32(fexp(x))-1023+127;if(e<=0||e>=255){return bitcast<f32>(sign|select(0u,0x7f800000u,e>=255));}var m=((x.y&0xfffffu)<<3u)|(x.x>>29u);let rem=x.x&0x1fffffffu;if(rem>0x10000000u||(rem==0x10000000u&&(m&1u)!=0u)){m++;}return bitcast<f32>(sign|((u32(e)<<23u)+m));}
fn centroid_narrow(a:F64)->f32 {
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
fn split32(x:F64)->vec2<f32>{let hi=as32(x);return vec2<f32>(hi,as32(f64_add(x,f64_neg(d(hi)))));}
fn dot_order(a:vec3<f32>,b:vec3<f32>)->f32{return a.x*b.x+a.y*b.y+a.z*b.z;}
fn mom(k:u32,i:u32)->F64{return F64(moments[k*22u+i*2u],moments[k*22u+i*2u+1u]);}
fn center(k:u32)->vec3<f32>{let v=f64_div(mom(k,1u),d(6.0));return vec3<f32>(centroid_narrow(f64_div(f64_div(mom(k,2u),d(24.0)),v)),centroid_narrow(f64_div(f64_div(mom(k,3u),d(24.0)),v)),centroid_narrow(f64_div(f64_div(mom(k,4u),d(24.0)),v)));}
fn harmonics_1(u:vec3<f32>)->array<f32,3>{let x=u.x;let y=u.y;let z=u.z;let x2=x*x;let y2=y*y;let z2=z*z;let xy=x*y;let yz=y*z;let xz=x*z;var h:array<f32,3>;
h[0]=y;h[1]=z;h[2]=x;return h;}
fn harmonics_2(u:vec3<f32>)->array<f32,5>{let x=u.x;let y=u.y;let z=u.z;let x2=x*x;let y2=y*y;let z2=z*z;let xy=x*y;let yz=y*z;let xz=x*z;var h:array<f32,5>;
h[0]=xy;h[1]=yz;h[2]=fma(3.0,z2,-1.0);h[3]=xz;h[4]=x2-y2;return h;}
fn harmonics_3(u:vec3<f32>)->array<f32,7>{let x=u.x;let y=u.y;let z=u.z;let x2=x*x;let y2=y*y;let z2=z*z;let xy=x*y;let yz=y*z;let xz=x*z;var h:array<f32,7>;
 let a=fma(5.0,z2,-1.0);h[0]=y*fma(3.0,x2,-y2);h[1]=xy*z;h[2]=y*a;h[3]=z*fma(5.0,z2,-3.0);h[4]=x*a;h[5]=z*(x2-y2);h[6]=x*fma(-3.0,y2,x2);return h;}
fn harmonics_4(u:vec3<f32>)->array<f32,9>{let x=u.x;let y=u.y;let z=u.z;let x2=x*x;let y2=y*y;let z2=z*z;let xy=x*y;let yz=y*z;let xz=x*z;var h:array<f32,9>;
 let b=fma(7.0,z2,-1.0);let c=fma(7.0,z2,-3.0);h[0]=xy*(x2-y2);h[1]=yz*fma(3.0,x2,-y2);h[2]=xy*b;h[3]=yz*c;h[4]=fma(fma(35.0,z2,-30.0),z2,3.0);h[5]=xz*c;h[6]=(x2-y2)*b;h[7]=xz*fma(-3.0,y2,x2);h[8]=fma(x2,fma(-6.0,y2,x2),y2*y2);return h;}
fn harmonics_5(u:vec3<f32>)->array<f32,11>{let x=u.x;let y=u.y;let z=u.z;let x2=x*x;let y2=y*y;let z2=z*z;let xy=x*y;let yz=y*z;let xz=x*z;var h:array<f32,11>;

 let re1=x;let im1=y;
 let re2=fma(x,re1,-y*im1);let im2=fma(x,im1,y*re1);
 let re3=fma(x,re2,-y*im2);let im3=fma(x,im2,y*re2);
 let re4=fma(x,re3,-y*im3);let im4=fma(x,im3,y*re3);
 let re5=fma(x,re4,-y*im4);let im5=fma(x,im4,y*re4);
 let p=array<f32,6>(z*fma(fma(63.0,z2,-70.0),z2,15.0),fma(fma(315.0,z2,-210.0),z2,15.0),z*fma(1260.0,z2,-420.0),fma(3780.0,z2,-420.0),945.0*z,945.0);
 h[5u]=p[0u];
 h[6u]=re1*p[1u];h[4u]=im1*p[1u];
 h[7u]=re2*p[2u];h[3u]=im2*p[2u];
 h[8u]=re3*p[3u];h[2u]=im3*p[3u];
 h[9u]=re4*p[4u];h[1u]=im4*p[4u];
 h[10u]=re5*p[5u];h[0u]=im5*p[5u];
return h;}
fn harmonics_6(u:vec3<f32>)->array<f32,13>{let x=u.x;let y=u.y;let z=u.z;let x2=x*x;let y2=y*y;let z2=z*z;let xy=x*y;let yz=y*z;let xz=x*z;var h:array<f32,13>;

 let re1=x;let im1=y;
 let re2=fma(x,re1,-y*im1);let im2=fma(x,im1,y*re1);
 let re3=fma(x,re2,-y*im2);let im3=fma(x,im2,y*re2);
 let re4=fma(x,re3,-y*im3);let im4=fma(x,im3,y*re3);
 let re5=fma(x,re4,-y*im4);let im5=fma(x,im4,y*re4);
 let re6=fma(x,re5,-y*im5);let im6=fma(x,im5,y*re5);
 let q=array<f32,7>(fma(fma(fma(231.0,z2,-315.0),z2,105.0),z2,-5.0),z*fma(fma(1386.0,z2,-1260.0),z2,210.0),fma(fma(6930.0,z2,-3780.0),z2,210.0),z*fma(27720.0,z2,-7560.0),fma(83160.0,z2,-7560.0),10395.0*z,10395.0);
 h[6u]=q[0u];
 h[7u]=re1*q[1u];h[5u]=im1*q[1u];
 h[8u]=re2*q[2u];h[4u]=im2*q[2u];
 h[9u]=re3*q[3u];h[3u]=im3*q[3u];
 h[10u]=re4*q[4u];h[2u]=im4*q[4u];
 h[11u]=re5*q[5u];h[1u]=im5*q[5u];
 h[12u]=re6*q[6u];h[0u]=im6*q[6u];
return h;}
@group(0) @binding(11) var<storage,read_write> stream:array<f32>;
@group(0) @binding(12) var<storage,read_write> stream_counts:array<u32>;
struct FaceData { a:vec3<f32>, e1:vec3<f32>, e2:vec3<f32>, area:f32, n:u32 }
fn face_data(k:u32,i:u32,c:vec3<f32>,per:f32)->FaceData{let a=vertex(k,faces[3u*i]);let e1=vertex(k,faces[3u*i+1u])-a;let e2=vertex(k,faces[3u*i+2u])-a;let normal=body_cross(e1,e2);let area=0.5*sqrt_rn32(dot_order(normal,normal));var n=1u;if(area>per){n=2u;if(area>4.0*per){n=u32(clamp(ceil(sqrt_rn32(div_refined32(area,per))),1.0,64.0));}}return FaceData(a-c,e1,e2,area,n);}
const norms=array<F64,49>(F64(0x50429b6du,0x3fd20dd7u),F64(0x7857749au,0x3fdf4543u),F64(0x7857749au,0x3fdf4543u),F64(0x7857749au,0x3fdf4543u),F64(0x102b0694u,0x3ff17b14u),F64(0x102b0694u,0x3ff17b14u),F64(0x1a8c679bu,0x3fd42f60u),F64(0x102b0694u,0x3ff17b14u),F64(0x102b0694u,0x3fe17b14u),F64(0x183e613bu,0x3fe2e1a3u),F64(0xe45cad2du,0x40071ff8u),F64(0x065e56eau,0x3fdd403du),F64(0xfc0768b0u,0x3fd7e21eu),F64(0x065e56eau,0x3fdd403du),F64(0xe45cad2du,0x3ff71ff8u),F64(0x183e613bu,0x3fe2e1a3u),F64(0xaa0d83a4u,0x400406d8u),F64(0xa45d91d8u,0x3ffc5274u),F64(0x27d29b68u,0x3fee4710u),F64(0x4c02929cu,0x3fe568d4u),F64(0xf863e924u,0x3fbb14c2u),F64(0x4c02929cu,0x3fe568d4u),F64(0x27d29b68u,0x3fde4710u),F64(0xa45d91d8u,0x3ffc5274u),F64(0xaa0d83a4u,0x3fe406d8u),F64(0x2f1c5950u,0x3f46c298u),F64(0xcf3c8d1fu,0x3f61fe53u),F64(0x7c58bfb5u,0x3f5315bfu),F64(0x77b03183u,0x3f775fcbu),F64(0x03a87f94u,0x3f9eebd1u),F64(0xd231b11eu,0x3fbdf074u),F64(0x03a87f94u,0x3f9eebd1u),F64(0x77b03183u,0x3f775fcbu),F64(0x7c58bfb5u,0x3f5315bfu),F64(0xcf3c8d1fu,0x3f61fe53u),F64(0x2f1c5950u,0x3f46c298u),F64(0xd54a85acu,0x3f113a8du),F64(0xbdf188cau,0x3f2dd74du),F64(0x54f9133fu,0x3f117ef0u),F64(0x1ebb6f6fu,0x3f37f50au),F64(0x970c9394u,0x3f61f7c7u),F64(0xe4f24b29u,0x3f8c68e3u),F64(0x3cc5b3b1u,0x3fb04612u),F64(0xe4f24b29u,0x3f8c68e3u),F64(0x970c9394u,0x3f61f7c7u),F64(0x1ebb6f6fu,0x3f37f50au),F64(0x54f9133fu,0x3f117ef0u),F64(0xbdf188cau,0x3f2dd74du),F64(0xd54a85acu,0x3f113a8du));
fn store(k:u32,i:u32,v:F64){features[k*46u+2u*i]=v.x;features[k*46u+2u*i+1u]=v.y;}
@group(0) @binding(13) var<storage,read_write> eigen_state:array<F64>;
fn es(k:u32,i:u32)->F64{return eigen_state[k*20u+i];}
fn ew(k:u32,i:u32,v:F64){eigen_state[k*20u+i]=v;}
@compute @workgroup_size(32) fn eigen_covariance(@builtin(global_invocation_id) g:vec3<u32>){let k=g.x;if(k>=arrayLength(&eigen_state)/20u){return;}let vol=f64_div(mom(k,1u),d(6.0));if(fnan(vol)||finf(vol)||f64_lt(f64_abs(vol),F64(0x812dea11u,0x3d719799u))){for(var i=0u;i<9u;i++){ew(k,i,qnan());}ew(k,12u,vol);return;}var cov:array<F64,9>;var idx=5u;var c:array<F64,3>;for(var i=0u;i<3u;i++){c[i]=f64_div(f64_div(mom(k,2u+i),d(24.0)),vol);}for(var i=0u;i<3u;i++){for(var j=i;j<3u;j++){let v=sub64(f64_div(f64_div(mom(k,idx),d(120.0)),vol),f64_mul(c[i],c[j]));cov[i*3u+j]=v;cov[j*3u+i]=v;idx++;}}
for(var i=0u;i<9u;i++){ew(k,i,cov[i]);}ew(k,12u,vol);}
fn eigen_prepare(g:vec3<u32>){let k=g.x;if(k>=arrayLength(&eigen_state)/20u){return;}var cov:array<F64,9>;for(var i=0u;i<9u;i++){cov[i]=es(k,i);}let q=f64_div(f64_add(f64_add(cov[0],cov[4]),cov[8]),d(3.0));var b=cov;for(var i=0u;i<3u;i++){b[i*4u]=sub64(b[i*4u],q);}let p1=f64_add(f64_add(f64_mul(cov[1],cov[1]),f64_mul(cov[2],cov[2])),f64_mul(cov[5],cov[5]));let p2=f64_add(f64_add(f64_add(f64_mul(b[0],b[0]),f64_mul(b[4],b[4])),f64_mul(b[8],b[8])),f64_mul(d(2.0),p1));ew(k,9u,q);ew(k,10u,p2);if(f64_lt(THRESHOLD,p2)){let p=f64_sqrt(f64_div(p2,d(6.0)));ew(k,11u,p);for(var i=0u;i<9u;i++){ew(k,i,f64_div(b[i],p));}}}
fn eigen_determinant(g:vec3<u32>){let k=g.x;if(k>=arrayLength(&eigen_state)/20u){return;}if(!f64_lt(THRESHOLD,es(k,10u))){return;}var b:array<F64,9>;for(var i=0u;i<9u;i++){b[i]=es(k,i);}let det=f64_add(sub64(f64_mul(b[0],sub64(f64_mul(b[4],b[8]),f64_mul(b[5],b[7]))),f64_mul(b[1],sub64(f64_mul(b[3],b[8]),f64_mul(b[5],b[6])))),f64_mul(b[2],sub64(f64_mul(b[3],b[7]),f64_mul(b[4],b[6]))));var r=f64_div(det,d(2.0));if(f64_lt(r,d(-1.0))){r=d(-1.0);}if(f64_lt(d(1.0),r)){r=d(1.0);}ew(k,13u,r);}
@compute @workgroup_size(32) fn eigen_acos(@builtin(global_invocation_id) g:vec3<u32>){let k=g.x;if(k>=arrayLength(&eigen_state)/20u){return;}if(f64_lt(THRESHOLD,es(k,10u))){ew(k,14u,f64_div(f64_acos(es(k,13u)),d(3.0)));}}
@compute @workgroup_size(32) fn eigen_cos(@builtin(global_invocation_id) g:vec3<u32>){let k=g.x/2u;let lane=g.x%2u;if(k>=arrayLength(&eigen_state)/20u){return;}if(f64_lt(THRESHOLD,es(k,10u))){var phi=es(k,14u);if(lane==1u){phi=f64_add(phi,TWO_PI_THIRDS);}ew(k,15u+lane,f64_cos(phi));}}
@compute @workgroup_size(32) fn eigen_finalize(@builtin(global_invocation_id) g:vec3<u32>){let k=g.x;if(k>=arrayLength(&eigen_state)/20u){return;}let q=es(k,9u);var ev=array<F64,3>(q,q,q);if(fnan(es(k,10u))||finf(es(k,10u))){ev=array<F64,3>(qnan(),qnan(),qnan());}if(f64_lt(THRESHOLD,es(k,10u))&&!finf(es(k,10u))){let pp=f64_mul(d(2.0),es(k,11u));ev[0]=f64_add(q,f64_mul(pp,es(k,15u)));ev[2]=f64_add(q,f64_mul(pp,es(k,16u)));ev[1]=sub64(sub64(f64_mul(d(3.0),q),ev[0]),ev[2]);}for(var i=0u;i<3u;i++){for(var j=i+1u;j<3u;j++){if(f64_lt(ev[i],ev[j])){let t=ev[i];ev[i]=ev[j];ev[j]=t;}}}ew(k,18u,ev[0]);ew(k,19u,ev[1]);ew(k,16u,ev[2]);assemble_axes(k,ev);}
fn volume_cbrt(g:vec3<u32>){let k=g.x;if(k>=arrayLength(&eigen_state)/20u){return;}ew(k,17u,f64_cbrt(f64_abs(es(k,12u))));}
fn assemble_axes(k:u32,ev:array<F64,3>){store(k,0u,f64_div(ev[1],ev[0]));store(k,1u,f64_div(ev[2],ev[0]));}
fn assemble_radius(k:u32,scale:F64){store(k,2u,f64_mul(mean_radius(scalar_total(k,96u),mom(k,0u)),scale));}
fn volume_normalize(g:vec3<u32>){let k=g.x;if(k>=arrayLength(&eigen_state)/20u){return;}assemble_radius(k,f64_div(d(1.0),es(k,17u)));}
// Independent degree/channel sums: preserve each original ordered FP64 chain.
@compute @workgroup_size(32) fn finish_harmonics(@builtin(global_invocation_id) g:vec3<u32>){
 let k=g.x/12u;let lane=g.x%12u;if(k>=arrayLength(&features)/46u){return;}
 let l=lane%6u+1u;let radial=lane>=6u;let area=mom(k,0u);var sum=F64(0u);
 let first=l*l;let offset=select(0u,48u,radial);
 for(var j=0u;j<2u*l+1u;j++){let n=first+j;let x=f64_mul(norms[n],scalar_total(k,n-1u+offset));sum=f64_add(sum,f64_mul(x,x));}
 var denominator=area;if(radial){let rbar=mean_radius(scalar_total(k,96u),area);denominator=f64_mul(area,rbar);}
 store(k,2u+l+select(0u,6u,radial),f64_div(f64_sqrt(sum),denominator));
}
@compute @workgroup_size(32) fn finish_histogram(@builtin(global_invocation_id) g:vec3<u32>){let k=g.x/8u;let j=g.x%8u;if(k>=arrayLength(&features)/46u){return;}let area=mom(k,0u);store(k,15u+j,f64_div(scalar_total(k,97u+j),area));}

// Scalar WASM-compatible ordering.
const CPU_STREAM:u32=16384u;
// CUDA ptx.rs and HIP gcn.rs share this Newton refinement. WGSL cannot
// expose either native reciprocal estimate; use a certified binary32 seed.
fn reciprocal_newton32(x:f32,seed:f32)->f32{return fma(seed,fma(-x,seed,1.0),seed);}
fn surface_reciprocal32(x:f32)->f32{
 let seed=div_refined32(1.0,x);
 let e=(bitcast<u32>(x)>>23u)&255u;let se=(bitcast<u32>(seed)>>23u)&255u;
 if(e==0u||e==255u||se==0u||se==255u){return seed;}
 return reciprocal_newton32(x,seed);
}
fn normalize_surface(p:vec3<f32>)->vec4<f32>{let r=sqrt_rn32(dot_order(p,p));return vec4<f32>(p*surface_reciprocal32(r),r);}
fn sample_uv(i:u32,j:u32,d:u32,step:f32)->vec2<f32>{return vec2<f32>(f32(3u*i+d)*step,f32(3u*j+d)*step);}
fn put_scalar(k:u32,slot:u32,f:FaceData,u:f32,v:f32,w:f32){
 if(slot>=CPU_STREAM){return;}
 let p=fma(vec3<f32>(v),f.e2,fma(vec3<f32>(u),f.e1,f.a));
 let normalized=normalize_surface(p);let r=normalized.w;let dir=normalized.xyz;let stride=arrayLength(&stream)/(5u*arrayLength(&stream_counts));if(slot>=stride){return;}let o=k*stride*5u+slot;
 stream[o]=dir.x;stream[o+stride]=dir.y;stream[o+2u*stride]=dir.z;stream[o+3u*stride]=r;stream[o+4u*stride]=w;
}
// Count and exclusive prefix preserve the exact original face/sample order.
@group(0) @binding(14) var<storage,read_write> face_offsets:array<u32>;
@compute @workgroup_size(32) fn prepare_faces(@builtin(global_invocation_id) g:vec3<u32>){let k=g.x;if(k>=arrayLength(&face_offsets)/5124u){return;}let c=center(k);let o=k*5124u+5120u;face_offsets[o]=bitcast<u32>(c.x);face_offsets[o+1u]=bitcast<u32>(c.y);face_offsets[o+2u]=bitcast<u32>(c.z);face_offsets[o+3u]=bitcast<u32>(as32(f64_div(mom(k,0u),d(4096.0))));}
fn face_center(k:u32)->vec3<f32>{let o=k*5124u+5120u;return vec3<f32>(bitcast<f32>(face_offsets[o]),bitcast<f32>(face_offsets[o+1u]),bitcast<f32>(face_offsets[o+2u]));}
fn face_per(k:u32)->f32{return bitcast<f32>(face_offsets[k*5124u+5123u]);}
@compute @workgroup_size(64) fn count_faces(@builtin(global_invocation_id) g:vec3<u32>){let k=g.y;let i=g.x;if(i>=5120u||k>=arrayLength(&face_offsets)/5124u){return;}let f=face_data(k,i,face_center(k),face_per(k));face_offsets[k*5124u+i]=f.n*f.n;}
var<workgroup> face_sums:array<u32,64>;
@compute @workgroup_size(64) fn prefix_faces(@builtin(workgroup_id) g:vec3<u32>,@builtin(local_invocation_index) lane:u32){let k=g.x;let base=k*5124u+lane*80u;var sum=0u;for(var i=0u;i<80u;i++){let n=face_offsets[base+i];face_offsets[base+i]=sum;sum+=n;}face_sums[lane]=sum;workgroupBarrier();var offset=0u;for(var j=0u;j<lane;j++){offset+=face_sums[j];}for(var i=0u;i<80u;i++){face_offsets[base+i]+=offset;}if(lane==63u){stream_counts[k]=offset+sum;}}
@compute @workgroup_size(64) fn build_scalar(@builtin(global_invocation_id) g:vec3<u32>){let k=g.y;let i=g.x;if(i>=5120u||k>=arrayLength(&stream_counts)){return;}let c=face_center(k);let per=face_per(k);var slot=face_offsets[k*5124u+i];
  let f=face_data(k,i,c,per);let step=div_refined32(1.0,f32(3u*f.n));let weight=div_refined32(f.area,f32(f.n*f.n));
  for(var a=0u;a<f.n;a++){for(var b=0u;b<f.n-a;b++){for(var off=1u;off<=2u;off++){if(off==2u&&a+b+1u==f.n){continue;}let uv=sample_uv(a,b,off,step);put_scalar(k,slot,f,uv.x,uv.y,weight);slot++;}}}
}
fn scalar_write(k:u32,b:u32,v:F64){let o=k*210u+2u*b;partial[o]=bitcast<f32>(v.x);partial[o+1u]=bitcast<f32>(v.y);}
fn scalar_total(k:u32,b:u32)->F64{let o=k*210u+2u*b;return F64(bitcast<u32>(partial[o]),bitcast<u32>(partial[o+1u]));}
// Evaluate each degree once per sample, without per-coefficient recomputation.
fn harmonic_basis(u:vec3<f32>)->array<f32,48>{
 var h:array<f32,48>;let a=harmonics_1(u);let b=harmonics_2(u);let c=harmonics_3(u);let e=harmonics_4(u);let f=harmonics_5(u);let g=harmonics_6(u);
 for(var i=0u;i<3u;i++){h[i]=a[i];}for(var i=0u;i<5u;i++){h[3u+i]=b[i];}for(var i=0u;i<7u;i++){h[8u+i]=c[i];}for(var i=0u;i<9u;i++){h[15u+i]=e[i];}for(var i=0u;i<11u;i++){h[24u+i]=f[i];}for(var i=0u;i<13u;i++){h[35u+i]=g[i];}return h;
}
fn accumulate_sh(acc:ptr<function,array<f32,96>>,h:array<f32,48>,w:f32,wr:f32){for(var j=0u;j<48u;j++){(*acc)[j]=fma(w,h[j],(*acc)[j]);(*acc)[48u+j]=fma(wr,h[j],(*acc)[48u+j]);}}
// Official walk: 4 independent streams, 4096 records per warp.
var<workgroup> walk_n:array<u32,128>;
fn warp_put(k:u32,warp:u32,slot:u32,f:FaceData,i:u32,j:u32,off:u32,step:f32,w:f32){
 if(slot>=4096u){return;}let uv=sample_uv(i,j,off,step);let p=fma(vec3<f32>(uv.y),f.e2,fma(vec3<f32>(uv.x),f.e1,f.a));let v=normalize_surface(p);
 let stride=16384u;let o=k*stride*5u+warp*4096u+slot;
 stream[o]=v.x;stream[o+stride]=v.y;stream[o+2u*stride]=v.z;stream[o+3u*stride]=v.w;stream[o+4u*stride]=w;
}
@compute @workgroup_size(128) fn build_warp_stream(@builtin(workgroup_id) g:vec3<u32>,@builtin(local_invocation_index) lane:u32){
 let k=g.x;let warp=lane/32u;let l=lane%32u;let c=face_center(k);let per=face_per(k);var cursor=0u;
 for(var round=0u;round<40u;round++){
  let f=face_data(k,round*128u+lane,c,per);let n=f.n;walk_n[lane]=n;
  let step=div_refined32(1.0,f32(3u*n));var w=f.area;if(n==2u){w=f.area*0.25;}else if(n>2u){w=div_refined32(f.area,f32(n*n));}
  warp_put(k,warp,cursor+l,f,0u,0u,1u,step,w);workgroupBarrier();
  var small=0u;var big=0u;var before_small=0u;var before_big=0u;
  for(var j=0u;j<32u;j++){let m=walk_n[warp*32u+j];if(m==2u){small+=3u;if(j<l){before_small+=3u;}}if(m>2u){big+=m*m-1u;if(j<l){before_big+=m*m-1u;}}}
  if(n==2u){let o=cursor+32u+before_small;warp_put(k,warp,o,f,0u,0u,2u,step,w);warp_put(k,warp,o+1u,f,0u,1u,1u,step,w);warp_put(k,warp,o+2u,f,1u,0u,1u,step,w);}
  if(n>2u){var q=0u;for(var i=0u;i<n;i++){for(var j=0u;j<n-i;j++){for(var off=1u;off<=2u;off++){if(off==2u&&i+j+1u==n){continue;}if(q>0u){warp_put(k,warp,cursor+32u+small+before_big+q-1u,f,i,j,off,step,w);}q++;}}}}
  cursor+=32u+small+big;workgroupBarrier();
 }
 if(l==0u){stream_counts[k*4u+warp]=min(cursor,4096u);}
}
// Full XOR tree per coefficient is equivalent to fold at the destination lane.
// 24 coefficients per tile keep shared storage below the WebGPU 16 KiB minimum.
var<workgroup> reduce_tile:array<f32,3072>;
var<workgroup> warp_sh:array<f32,384>;
var<workgroup> radius_tree:array<F64,128>;
var<workgroup> scan_bins:vec2<f32>;
fn radius_add(a:Kahan,w:f32,r:f32)->Kahan{return kadd(a,w*r);}
fn mean_radius(r:F64,area:F64)->F64{return f64_div(r,area);}
fn radius_bins(mean:F64)->vec2<f32>{return split32(f64_div(d(1.0),f64_mul(d(0.25),mean)));}
fn radius_block_sum(a:Kahan,lane:u32)->F64{
 radius_tree[lane]=kget(a);workgroupBarrier();
 for(var mask=16u;mask>0u;mask>>=1u){let v=f64_add(radius_tree[lane],radius_tree[lane^mask]);workgroupBarrier();radius_tree[lane]=v;workgroupBarrier();}
 var r=F64(0u);for(var w=0u;w<4u;w++){r=f64_add(r,radius_tree[w*32u]);}workgroupBarrier();return r;
}
fn reduce96(acc:array<f32,96>,lane:u32){
 for(var tile=0u;tile<4u;tile++){
  for(var j=0u;j<24u;j++){reduce_tile[lane*24u+j]=acc[tile*24u+j];}workgroupBarrier();
  for(var mask=16u;mask>0u;mask>>=1u){var next:array<f32,24>;for(var j=0u;j<24u;j++){next[j]=reduce_tile[lane*24u+j]+reduce_tile[(lane^mask)*24u+j];}workgroupBarrier();for(var j=0u;j<24u;j++){reduce_tile[lane*24u+j]=next[j];}workgroupBarrier();}
  let l=lane%32u;for(var j=0u;j<3u;j++){let c=l*3u+j;if(c/24u==tile){warp_sh[(lane/32u)*96u+c]=reduce_tile[lane*24u+c%24u];}}workgroupBarrier();
 }
}
fn combined_sh(c:u32)->F64{var total=F64(0u);for(var w=0u;w<4u;w++){total=f64_add_f32(total,warp_sh[w*96u+c]);}return total;}
fn hist_add(a:array<f32,8>,bins:vec2<f32>,r:f32,w:f32)->array<f32,8>{var v=a;let x=clamp(fma(bins.x,r,bins.y*r)-0.5,0.0,7.0);for(var b=0u;b<8u;b++){v[b]=fma(w,max(1.0-abs(x-f32(b)),0.0),v[b]);}return v;}
var<workgroup> warp_hist:array<F64,32>;
fn reduce_hist(a:array<f32,8>,lane:u32){
 for(var b=0u;b<8u;b++){radius_tree[lane]=d(a[b]);workgroupBarrier();for(var mask=16u;mask>0u;mask>>=1u){let v=f64_add(radius_tree[lane],radius_tree[lane^mask]);workgroupBarrier();radius_tree[lane]=v;workgroupBarrier();}if(lane%32u==b*4u){warp_hist[(lane/32u)*8u+b]=radius_tree[lane];}workgroupBarrier();}
}
fn combined_hist(b:u32)->F64{var total=F64(0u);for(var w=0u;w<4u;w++){total=f64_add(total,warp_hist[w*8u+b]);}return total;}
@compute @workgroup_size(128) fn scan_sh_all(@builtin(workgroup_id) g:vec3<u32>,@builtin(local_invocation_index) lane:u32){
 let k=g.x;let warp=lane/32u;let l=lane%32u;let count=stream_counts[k*4u+warp];let stride=16384u;let base=k*stride*5u+warp*4096u;
 var acc:array<f32,96>;var radius:Kahan;
 for(var i=l;i<count;i+=32u){let o=base+i;let h=harmonic_basis(vec3<f32>(stream[o],stream[o+stride],stream[o+2u*stride]));let w=stream[o+4u*stride];let wr=w*stream[o+3u*stride];radius=radius_add(radius,w,stream[o+3u*stride]);accumulate_sh(&acc,h,w,wr);}
 reduce96(acc,lane);if(lane<96u){scalar_write(k,lane,combined_sh(lane));}
 let r=radius_block_sum(radius,lane);
 if(lane==0u){scalar_write(k,96u,r);scan_bins=radius_bins(mean_radius(r,mom(k,0u)));}workgroupBarrier();
 var hist:array<f32,8>;
 for(var i=l;i<count;i+=32u){let o=base+i;hist=hist_add(hist,scan_bins,stream[o+3u*stride],stream[o+4u*stride]);}
 reduce_hist(hist,lane);if(lane<8u){scalar_write(k,97u+lane,combined_hist(lane));}
}
@compute @workgroup_size(32) fn volume_fused(@builtin(global_invocation_id) g:vec3<u32>){volume_cbrt(g);volume_normalize(g);}

@compute @workgroup_size(32) fn eigen_prepare_det(@builtin(global_invocation_id) g:vec3<u32>){eigen_prepare(g);eigen_determinant(g);}

fn valid_eigenvalues(k:u32)->bool{for(var i=0u;i<3u;i++){let v=es(k,array<u32,3>(18u,19u,16u)[i]);if(fnan(v)||finf(v)||!f64_lt(F64(0u),v)){return false;}}return true;}
