@group(0) @binding(0) var<storage,read> reduction_input:array<f32>;
@group(0) @binding(10) var<storage,read_write> reduction_output:array<u32>;
@compute @workgroup_size(128) fn reduction_probe(@builtin(local_invocation_index) lane:u32){var acc:array<f32,96>;for(var i=0u;i<96u;i++){acc[i]=reduction_input[lane*96u+i];}reduce96(acc,lane);if(lane<96u){let v=combined_sh(lane);reduction_output[2u*lane]=v.x;reduction_output[2u*lane+1u]=v.y;}}
