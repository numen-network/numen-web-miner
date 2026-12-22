@group(0) @binding(0) var<storage,read> sh_input:array<f32>;
@group(0) @binding(10) var<storage,read_write> sh_output:array<u32>;
@compute @workgroup_size(64) fn harmonic_probe(@builtin(global_invocation_id) id:vec3<u32>){let i=id.x;if(i>=arrayLength(&sh_input)/3u){return;}let j=i*3u;let h=harmonic_basis(vec3<f32>(sh_input[j],sh_input[j+1u],sh_input[j+2u]));for(var k=0u;k<48u;k++){sh_output[i*48u+k]=bitcast<u32>(h[k]);}}
