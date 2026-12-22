// coop.rs block_sum: shuffle both halves of the binary64 word.
fn radius_block_sum(a:Kahan,lane:u32)->F64{
 var v=kget(a);
 for(var mask=16u;mask>0u;mask>>=1u){let partner=F64(subgroupShuffleXor(v.x,mask),subgroupShuffleXor(v.y,mask));v=f64_add(v,partner);}
 if(lane%32u==0u){radius_tree[lane/32u]=v;}workgroupBarrier();
 var total=F64(0u);for(var w=0u;w<4u;w++){total=f64_add(total,radius_tree[w]);}workgroupBarrier();return total;
}
