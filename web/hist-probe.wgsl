@group(0) @binding(0) var<storage,read> hist_input:array<f32>;
@group(0) @binding(10) var<storage,read_write> hist_output:array<u32>;
@compute @workgroup_size(128) fn hist_probe(@builtin(workgroup_id) g:vec3<u32>,@builtin(local_invocation_index) lane:u32){
 let base=g.x*(2u+128u*17u*2u);let bins=vec2<f32>(hist_input[base],hist_input[base+1u]);var a:array<f32,8>;
 for(var i=0u;i<17u;i++){let o=base+2u+(lane*17u+i)*2u;a=hist_add(a,bins,hist_input[o],hist_input[o+1u]);}
 let out=g.x*1104u;for(var b=0u;b<8u;b++){hist_output[out+lane*8u+b]=bitcast<u32>(a[b]);}reduce_hist(a,lane);
 if(lane<32u){let v=warp_hist[lane];hist_output[out+1024u+lane*2u]=v.x;hist_output[out+1025u+lane*2u]=v.y;}
 if(lane<8u){let v=combined_hist(lane);hist_output[out+1088u+lane*2u]=v.x;hist_output[out+1089u+lane*2u]=v.y;}
}
