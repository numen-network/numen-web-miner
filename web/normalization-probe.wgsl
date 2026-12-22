@group(0) @binding(0) var<storage,read> norm_input:array<f32>;
@group(0) @binding(10) var<storage,read_write> norm_output:array<u32>;
@compute @workgroup_size(64) fn normalization_probe(@builtin(global_invocation_id) id:vec3<u32>){
 let i=id.x;if(i>=arrayLength(&norm_input)/3u){return;}let j=i*3u;
 let v=normalize_surface(vec3<f32>(norm_input[j],norm_input[j+1u],norm_input[j+2u]));
 for(var k=0u;k<4u;k++){norm_output[i*4u+k]=bitcast<u32>(v[k]);}
}

@compute @workgroup_size(64) fn reciprocal_probe(@builtin(global_invocation_id) id:vec3<u32>){
 let i=id.x;if(i>=arrayLength(&norm_input)/2u){return;}
 norm_output[i]=bitcast<u32>(reciprocal_newton32(norm_input[2u*i],norm_input[2u*i+1u]));
}
