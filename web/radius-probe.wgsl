@group(0) @binding(0) var<storage,read> radius_input:array<u32>;
@group(0) @binding(10) var<storage,read_write> radius_output:array<u32>;
@compute @workgroup_size(128) fn radius_probe(@builtin(workgroup_id) g:vec3<u32>,@builtin(local_invocation_index) lane:u32){
 let base=g.x* (2u+128u*33u*2u);var a:Kahan;
 for(var i=0u;i<33u;i++){let o=base+2u+(lane*33u+i)*2u;a=radius_add(a,bitcast<f32>(radius_input[o]),bitcast<f32>(radius_input[o+1u]));}
 let r=radius_block_sum(a,lane);let out=g.x*264u;let v=kget(a);radius_output[out+lane*2u]=v.x;radius_output[out+lane*2u+1u]=v.y;
 if(lane==0u){let mean=mean_radius(r,F64(radius_input[base],radius_input[base+1u]));let bins=radius_bins(mean);radius_output[out+256u]=r.x;radius_output[out+257u]=r.y;radius_output[out+258u]=mean.x;radius_output[out+259u]=mean.y;radius_output[out+260u]=bitcast<u32>(bins.x);radius_output[out+261u]=bitcast<u32>(bins.y);radius_output[out+262u]=0u;radius_output[out+263u]=0u;}
}
