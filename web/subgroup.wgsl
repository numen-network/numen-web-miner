@compute @workgroup_size(64) fn filter_subgroup(@builtin(global_invocation_id) g:vec3<u32>){
 let k=g.x;var hit=false;
 if(k<arrayLength(&work_out)/54u){hit=!fnan(es(k,12u))&&!finf(es(k,12u))&&!f64_lt(f64_abs(es(k,12u)),F64(0x812dea11u,0x3d719799u));hit=hit&&valid_eigenvalues(k);hit=hit&&meets_target(k);}
 let flag=select(0u,1u,hit);let total=subgroupAdd(flag);let offset=subgroupExclusiveAdd(flag);var base=0u;
 if(subgroupElect() && total>0u){base=atomicAdd(&candidates[0],total);}
 base=subgroupBroadcastFirst(base);
 if(hit){store_candidate(base+offset,k);}
}

// Integer prefix only: no floating-point reduction order changes.
@compute @workgroup_size(64) fn prefix_faces_subgroup(@builtin(workgroup_id) g:vec3<u32>,@builtin(local_invocation_index) lane:u32,@builtin(subgroup_invocation_id) sl:u32){
 let k=g.x;let base=k*5124u+lane*80u;var sum=0u;
 for(var i=0u;i<80u;i++){let n=face_offsets[base+i];face_offsets[base+i]=sum;sum+=n;}
 let local=subgroupExclusiveAdd(sum);
 let first=subgroupBroadcastFirst(lane);let ordered=subgroupAll(lane==first+sl);face_sums[lane]=sum;workgroupBarrier();
 var offset=0u;if(ordered){offset=local;for(var j=0u;j<first;j++){offset+=face_sums[j];}}else{for(var j=0u;j<lane;j++){offset+=face_sums[j];}}
 for(var i=0u;i<80u;i++){face_offsets[base+i]+=offset;}if(lane==63u){stream_counts[k]=offset+sum;}
}
