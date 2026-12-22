@group(0) @binding(17) var<storage,read> candidate_job:array<u32>;
fn nonce_lane(base:array<u32,8>,id:u32)->array<u32,8>{
 var nonce=base;var carry=id;
 for(var i=0u;i<8u;i++){let old=nonce[i];nonce[i]=old+carry;carry=select(0u,1u,nonce[i]<old);}
 return nonce;
}
fn store_candidate(slot:u32,k:u32){
 if(slot>=(arrayLength(&candidates)-1u)/16u){return;}
 var base:array<u32,8>;for(var i=0u;i<8u;i++){base[i]=candidate_job[8u+i];}
 let nonce=nonce_lane(base,k);let pos=1u+slot*16u;
 for(var i=0u;i<8u;i++){atomicStore(&candidates[pos+i],nonce[i]);let h=work_out[k*54u+46u+i];atomicStore(&candidates[pos+8u+i],((h&255u)<<24u)|((h&65280u)<<8u)|((h>>8u)&65280u)|(h>>24u));}
}
@group(0) @binding(15) var<storage,read> mining_target:array<u32>;
@group(0) @binding(16) var<storage,read_write> candidates:array<atomic<u32>>;
fn meets_target(k:u32)->bool{for(var i=0u;i<8u;i++){let w=work_out[k*54u+46u+i];let t=mining_target[i];if(w!=t){return w<t;}}return true;}
@compute @workgroup_size(64) fn filter_work(@builtin(global_invocation_id) g:vec3<u32>){
 let k=g.x;if(k>=arrayLength(&work_out)/54u){return;}
 if(!(!fnan(es(k,12u))&&!finf(es(k,12u))&&!f64_lt(f64_abs(es(k,12u)),F64(0x812dea11u,0x3d719799u)))){return;}
 if(!valid_eigenvalues(k)){return;}
 if(!meets_target(k)){return;}
 let slot=atomicAdd(&candidates[0],1u);store_candidate(slot,k);
}

// Signed i64 -> binary64, ties-to-even via the existing packer.
fn recovery_float(v:F64)->F64{let sign=v.y>>31u;let m=select(v,usub(F64(0u),v),sign!=0u);if(all(m==F64(0u))){return F64(0u);}let top=top64(m);var q=F64(0u);if(top<=55u){q=left64(m,55u-top);}else{q=jam(m,top-55u);}return pack64(q,i32(top),sign);}
fn recovery_meets(h:array<u32,8>)->bool{for(var i=0u;i<8u;i++){if(h[i]!=mining_target[i]){return h[i]<mining_target[i];}}return true;}
@compute @workgroup_size(16) fn recover_work(@builtin(global_invocation_id) g:vec3<u32>){
 let k=g.x;if(k>=arrayLength(&work_out)/54u){return;}if(meets_target(k)){return;}
 let volume=es(k,12u);if(fnan(volume)||finf(volume)||f64_lt(f64_abs(volume),F64(0x812dea11u,0x3d719799u))||!valid_eigenvalues(k)){return;}
 var buckets:array<F64,23>;var distances:array<F64,3>;var indices:array<u32,3>;var deltas:array<F64,3>;var eligible=0u;
 for(var j=0u;j<3u;j++){distances[j]=F64(0x9999999au,0x3fb99999u);}
 for(var i=0u;i<23u;i++){let b=F64(work_out[k*54u+i*2u],work_out[k*54u+i*2u+1u]);buckets[i]=b;
 let r=f64_sub(f64_div(F64(features[k*46u+i*2u],features[k*46u+i*2u+1u]),quantize_feature_step(i)),recovery_float(b));let a=f64_abs(r);let neg=f64_lt(r,F64(0u));
 if(fnan(r)||finf(r)||f64_lt(F64(0x0089705fu,0x3fe00000u),a)||(neg&&all(b==F64(0u,0x80000000u)))||(!neg&&all(b==F64(0xffffffffu,0x7fffffffu)))){continue;}
 let distance=f64_abs(f64_sub(F64(0u,0x3fe00000u),a));let delta=select(F64(1u,0u),F64(0xffffffffu),neg);
 for(var j=0u;j<3u;j++){if(f64_lt(distance,distances[j])){for(var z=2u;z>j;z--){distances[z]=distances[z-1u];indices[z]=indices[z-1u];deltas[z]=deltas[z-1u];}distances[j]=distance;indices[j]=i;deltas[j]=delta;eligible=min(eligible+1u,3u);break;}}
 }
 let masks=array<u32,7>(1u,2u,4u,3u,5u,6u,7u);for(var t=0u;t<7u;t++){let mask=masks[t];if(mask>=(1u<<eligible)){continue;}var b=buckets;for(var j=0u;j<eligible;j++){if((mask&(1u<<j))!=0u){b[indices[j]]=uadd(b[indices[j]],deltas[j]);}}let h=hash_bucket_vector(b);if(recovery_meets(h)){for(var i=0u;i<8u;i++){work_out[k*54u+46u+i]=h[i];}return;}}
}
