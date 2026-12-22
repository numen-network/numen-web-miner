// Supply the upstream eigenvalues and scale directly; test production assembly only.
@compute @workgroup_size(32) fn assemble_probe(@builtin(global_invocation_id) g:vec3<u32>){
 let k=g.x;if(k>=arrayLength(&features)/46u){return;}
 assemble_axes(k,array<F64,3>(es(k,0u),es(k,1u),es(k,2u)));
 assemble_radius(k,es(k,3u));
}
