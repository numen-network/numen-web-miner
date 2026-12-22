// Diagnostic only: exercise the same accumulator as the production body pass.
@group(0) @binding(0) var<storage,read> kahan_input:array<f32>;
@group(0) @binding(10) var<storage,read_write> kahan_output:array<u32>;
@compute @workgroup_size(64) fn kahan_probe(@builtin(global_invocation_id) id:vec3<u32>){
 let row=id.x; if(row>=arrayLength(&kahan_input)/40u){return;}
 var a=Kahan(0.0,0.0);
 for(var i=0u;i<40u;i++){
  a=kadd(a,kahan_input[row*40u+i]);let v=kget(a);let j=(row*40u+i)*4u;
  kahan_output[j]=bitcast<u32>(a.s);kahan_output[j+1u]=bitcast<u32>(a.c);kahan_output[j+2u]=v.x;kahan_output[j+3u]=v.y;
 }
}
