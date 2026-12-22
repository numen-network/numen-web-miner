// Binary64 bit representation: low word, high word. Round-to-nearest-even.
alias F64 = vec2<u32>;
fn uadd(a:F64,b:F64)->F64 {let l=a.x+b.x;return F64(l,a.y+b.y+u32(l<a.x));}
fn usub(a:F64,b:F64)->F64 {return F64(a.x-b.x,a.y-b.y-u32(a.x<b.x));}
fn ult(a:F64,b:F64)->bool{return a.y<b.y||(a.y==b.y&&a.x<b.x);}
fn shl1(a:F64)->F64{return F64(a.x<<1u,(a.y<<1u)|(a.x>>31u));}
fn shr1(a:F64)->F64{return F64((a.x>>1u)|(a.y<<31u),a.y>>1u);}
fn jam(a:F64,n:u32)->F64 {
 if(n==0u){return a;} if(n>=64u){return F64(u32(any(a!=F64(0u))),0u);}
 if(n==32u){return F64(a.y|u32(a.x!=0u),0u);}
 if(n>32u){let k=n-32u;return F64((a.y>>k)|u32(a.x!=0u||(a.y&((1u<<k)-1u))!=0u),0u);}
 return F64((a.x>>n)|(a.y<<(32u-n))|u32((a.x&((1u<<n)-1u))!=0u),a.y>>n);
}
fn left64(a:F64,n:u32)->F64{if(n==0u){return a;}if(n>=64u){return F64(0u);}if(n>=32u){return F64(0u,a.x<<(n-32u));}return F64(a.x<<n,(a.y<<n)|(a.x>>(32u-n)));}
fn top64(a:F64)->u32{if(a.y!=0u){return 63u-countLeadingZeros(a.y);}return 31u-countLeadingZeros(a.x);}
fn f64_from_f32(x:f32)->F64 {let b=bitcast<u32>(x);let s=b&0x80000000u;let e=(b>>23u)&255u;var m=b&0x7fffffu;if(e==255u){return F64(0u,s|0x7ff00000u|select(0u,0x80000u,m!=0u));}if(e==0u&&m==0u){return F64(0u,s);}var ex=i32(e)-127;if(e==0u){ex=-126;let k=countLeadingZeros(m)-8u;m<<=k;ex-=i32(k);}m&=0x7fffffu;return F64(m<<29u,s|(u32(ex+1023)<<20u)|(m>>3u));}
fn f64_add(a:F64,b:F64)->F64 {
 let ea=(a.y>>20u)&2047u;let eb=(b.y>>20u)&2047u;let sa=a.y>>31u;let sb=b.y>>31u;
 let ma=F64(a.x,a.y&0xfffffu);let mb=F64(b.x,b.y&0xfffffu);
 if(ea==2047u||eb==2047u){if((ea==2047u&&any(ma!=F64(0u)))||(eb==2047u&&any(mb!=F64(0u)))||(ea==2047u&&eb==2047u&&sa!=sb)){return F64(0u,0x7ff80000u);}return select(b,a,ea==2047u);}
 if(ea==0u&&all(ma==F64(0u))){if(eb==0u&&all(mb==F64(0u))){return F64(0u,(sa&sb)<<31u);}return b;}if(eb==0u&&all(mb==F64(0u))){return a;}
 var x=F64(ma.x,ma.y|select(0u,0x100000u,ea!=0u));var y=F64(mb.x,mb.y|select(0u,0x100000u,eb!=0u));var ex=max(ea,1u);var ey=max(eb,1u);var sign=sa;
 if(ex<ey||(ex==ey&&ult(x,y))){let t=x;x=y;y=t;let e=ex;ex=ey;ey=e;sign=sb;}
 x=left64(x,3u);y=jam(left64(y,3u),ex-ey);
 var z=F64(0u);if(sa==sb){z=uadd(x,y);}else{z=usub(x,y);}
 if(all(z==F64(0u))){return F64(0u,select(0u,0x80000000u,sa==1u&&sb==1u));}
 if((z.y&0x1000000u)!=0u){z=jam(z,1u);ex++;}
 if(ex>1u&&(z.y&0x800000u)==0u){let k=min(ex-1u,55u-top64(z));z=left64(z,k);ex-=k;}
 let r=z.x&7u;z=F64((z.x>>3u)|(z.y<<29u),z.y>>3u);if(r>4u||(r==4u&&(z.x&1u)!=0u)){z=uadd(z,F64(1u,0u));}
 if((z.y&0x200000u)!=0u){z=shr1(z);ex++;}if(ex>=2047u){return F64(0u,(sign<<31u)|0x7ff00000u);}if(ex==1u&&(z.y&0x100000u)==0u){ex=0u;}return F64(z.x,(sign<<31u)|(ex<<20u)|(z.y&0xfffffu));
}
// Exact mixed-precision addition for normal FP32 chunks and normal FP64 sums.
// Exceptional values and a larger second operand retain the general implementation.
fn f64_add_f32(a:F64,b:f32)->F64 {
 let bits=bitcast<u32>(b);let eb=(bits>>23u)&255u;let ea=(a.y>>20u)&2047u;
 if(eb==0u||eb==255u||ea==0u||ea==2047u){return f64_add(a,f64_from_f32(b));}
 let ey=eb+896u;let sa=a.y>>31u;let sb=bits>>31u;
 let x=F64(a.x<<3u,(((a.y&0xfffffu)|0x100000u)<<3u)|(a.x>>29u));
 let y=F64(0u,(bits&0x7fffffu)|0x800000u);
 if(ea<ey||(ea==ey&&ult(x,y))){return f64_add(a,f64_from_f32(b));}
 let delta=ea-ey;
 if(delta>=55u){return a;}
 let aligned=jam(y,delta);
 var z=F64(0u);if(sa==sb){z=uadd(x,aligned);}else{z=usub(x,aligned);}
 if(all(z==F64(0u))){return F64(0u);}
 var ex=i32(ea)-1023;
 if((z.y&0x1000000u)!=0u){z=jam(z,1u);ex++;}
 if((z.y&0x800000u)==0u){let k=55u-top64(z);z=left64(z,k);ex-=i32(k);}
 return pack64(z,ex,sa);
}
// Exact integer intermediates for multiplication and fused multiply-add.
// Bit zero represents 2^-2148; 132 words cover every finite binary64 product.
alias Wide = array<u32,132>;
fn fexp(a:F64)->u32{return (a.y>>20u)&2047u;}
fn fsig(a:F64)->F64{return F64(a.x,(a.y&0xfffffu)|select(0u,0x100000u,fexp(a)!=0u));}
fn fzero(a:F64)->bool{return a.x==0u&&(a.y&0x7fffffffu)==0u;}
fn fnan(a:F64)->bool{return fexp(a)==2047u&&(a.x!=0u||(a.y&0xfffffu)!=0u);}
fn finf(a:F64)->bool{return fexp(a)==2047u&&!fnan(a);}
fn qnan()->F64{return F64(0u,0x7ff80000u);}
fn infinity(s:u32)->F64{return F64(0u,(s<<31u)|0x7ff00000u);}
fn bit64(a:F64,i:u32)->u32{if(i<32u){return (a.x>>i)&1u;}return (a.y>>(i-32u))&1u;}
fn wide_bit(a:ptr<function,Wide>,i:u32)->u32{return ((*a)[i/32u]>>(i%32u))&1u;}
fn wide_inc(a:ptr<function,Wide>,i:u32){var k=i/32u;var v=1u<<(i%32u);loop{if(k>=132u){break;}let old=(*a)[k];(*a)[k]=old+v;if((*a)[k]>=old){break;}k++;v=1u;}}
fn wide_cmp(a:ptr<function,Wide>,b:ptr<function,Wide>)->i32{for(var i=132i;i>0i;i--){let k=u32(i-1);if((*a)[k]>(*b)[k]){return 1;}if((*a)[k]<(*b)[k]){return -1;}}return 0;}
fn wide_combine(a:ptr<function,Wide>,b:ptr<function,Wide>,sub:bool){var carry=0u;for(var i=0u;i<132u;i++){let x=(*a)[i];let y=(*b)[i];if(sub){let t=x-y;(*a)[i]=t-carry;carry=u32(x<y||t<carry);}else{let t=x+y;(*a)[i]=t+carry;carry=u32(t<x||(*a)[i]<t);}}}
fn wide_round(a:ptr<function,Wide>,s:u32)->F64{var h=-1i;for(var k=131i;k>=0i;k--){let w=(*a)[u32(k)];if(w!=0u){h=k*32+31-i32(countLeadingZeros(w));break;}}if(h<0){return F64(0u,s<<31u);}let cut=max(1074i,h-52i);var m=F64(0u);for(var i=h;i>=cut;i--){m=shl1(m);m.x|=wide_bit(a,u32(i));}var sticky=false;let limit=u32(cut-1);for(var k=0u;k<limit/32u;k++){if((*a)[k]!=0u){sticky=true;break;}}let tail=limit%32u;if(tail!=0u){sticky=sticky||((*a)[limit/32u]&((1u<<tail)-1u))!=0u;}if(wide_bit(a,u32(cut-1))!=0u&&(sticky||(m.x&1u)!=0u)){m=uadd(m,F64(1u,0u));}var e=max(0i,h-1125i);if((m.y&0x200000u)!=0u){m=shr1(m);e++;}if(e==0&&(m.y&0x100000u)!=0u){e=1;}if(e>=2047){return infinity(s);}return F64(m.x,(s<<31u)|(u32(e)<<20u)|(m.y&0xfffffu));}
// Insert disjoint bit ranges into a zero-initialized accumulator.
fn wide_insert(a:ptr<function,Wide>,v:u32,off:u32){let k=off/32u;let n=off%32u;(*a)[k]|=v<<n;if(n!=0u&&k+1u<132u){(*a)[k+1u]|=v>>(32u-n);}}
fn product64(x:F64,y:F64)->vec4<u32>{
 let u0=x.x&65535u;let u1=x.x>>16u;let u2=x.y&65535u;let u3=x.y>>16u;
 let v0=y.x&65535u;let v1=y.x>>16u;let v2=y.y&65535u;let v3=y.y>>16u;
 var p0=0u;var p1=0u;var p2=0u;var p3=0u;var p4=0u;var p5=0u;var p6=0u;var p7=0u;var carry=0u;var t=0u;
 carry=0u;
 t=u0*v0+p0+carry;p0=t&65535u;carry=t>>16u;
 t=u0*v1+p1+carry;p1=t&65535u;carry=t>>16u;
 t=u0*v2+p2+carry;p2=t&65535u;carry=t>>16u;
 t=u0*v3+p3+carry;p3=t&65535u;carry=t>>16u;
 p4=carry;
 carry=0u;
 t=u1*v0+p1+carry;p1=t&65535u;carry=t>>16u;
 t=u1*v1+p2+carry;p2=t&65535u;carry=t>>16u;
 t=u1*v2+p3+carry;p3=t&65535u;carry=t>>16u;
 t=u1*v3+p4+carry;p4=t&65535u;carry=t>>16u;
 p5=carry;
 carry=0u;
 t=u2*v0+p2+carry;p2=t&65535u;carry=t>>16u;
 t=u2*v1+p3+carry;p3=t&65535u;carry=t>>16u;
 t=u2*v2+p4+carry;p4=t&65535u;carry=t>>16u;
 t=u2*v3+p5+carry;p5=t&65535u;carry=t>>16u;
 p6=carry;
 carry=0u;
 t=u3*v0+p3+carry;p3=t&65535u;carry=t>>16u;
 t=u3*v1+p4+carry;p4=t&65535u;carry=t>>16u;
 t=u3*v2+p5+carry;p5=t&65535u;carry=t>>16u;
 t=u3*v3+p6+carry;p6=t&65535u;carry=t>>16u;
 p7=carry;
 let w0=p0|(p1<<16u);let w1=p2|(p3<<16u);
 let w2=p4|(p5<<16u);let w3=p6|(p7<<16u);
 return vec4<u32>(w0,w1,w2,w3);}
fn f64_fma_wide(a:F64,b:F64,c:F64)->F64{let s=(a.y^b.y)>>31u;let cs=c.y>>31u;if(fnan(a)||fnan(b)||fnan(c)||(finf(a)&&fzero(b))||(finf(b)&&fzero(a))){return qnan();}if(finf(a)||finf(b)){if(finf(c)&&s!=cs){return qnan();}return infinity(s);}if(finf(c)){return c;}var p:Wide;var q:Wide;let x=fsig(a);let y=fsig(b);let z=fsig(c);let off=max(fexp(a),1u)+max(fexp(b),1u)-2u;let product=product64(x,y);for(var i=0u;i<4u;i++){wide_insert(&p,product[i],off+32u*i);}let co=max(fexp(c),1u)+1073u;wide_insert(&q,z.x,co);wide_insert(&q,z.y,co+32u);if(s==cs){wide_combine(&p,&q,false);return wide_round(&p,s);}let cmp=wide_cmp(&p,&q);if(cmp==0){return F64(0u);}if(cmp>0){wide_combine(&p,&q,true);return wide_round(&p,s);}wide_combine(&q,&p,true);return wide_round(&q,cs);}
// Compact exact FMA for overlapping exponent ranges; distant ranges retain the exact fallback.
alias Compact = array<u32,6>;
fn compact_insert(a:ptr<function,Compact>,v:u32,off:u32){let k=off/32u;let n=off%32u;(*a)[k]|=v<<n;if(n!=0u&&k<5u){(*a)[k+1u]|=v>>(32u-n);}}
fn compact_round(a:ptr<function,Compact>,base:u32,s:u32)->F64{
 var h=-1i;for(var k=5i;k>=0i;k--){let w=(*a)[u32(k)];if(w!=0u){h=k*32+31-i32(countLeadingZeros(w));break;}}
 if(h<0){return F64(0u,s<<31u);}var m=F64(0u);let cut=h-55i;
 for(var i=h;i>=max(0i,cut);i--){m=shl1(m);m.x|=((*a)[u32(i)/32u]>>(u32(i)%32u))&1u;}
 if(cut<0){m=left64(m,u32(-cut));}else if(cut>0){let k=u32(cut)/32u;let n=u32(cut)%32u;var sticky=false;for(var j=0u;j<k;j++){sticky=sticky||(*a)[j]!=0u;}if(n!=0u){sticky=sticky||((*a)[k]&((1u<<n)-1u))!=0u;}m.x|=u32(sticky);}
 return pack64(m,i32(base)+h-2148i,s);
}
fn f64_fma(a:F64,b:F64,c:F64)->F64{
 if(fexp(a)==2047u||fexp(b)==2047u||fexp(c)==2047u||fzero(a)||fzero(b)||fzero(c)){return f64_fma_wide(a,b,c);}
 let off=max(fexp(a),1u)+max(fexp(b),1u)-2u;let co=max(fexp(c),1u)+1073u;let base=min(off,co);
 if(max(off+106u,co+53u)-base>191u){return f64_fma_wide(a,b,c);}
 let prod=product64(fsig(a),fsig(b));let z=fsig(c);var p:Compact;var q:Compact;
 for(var i=0u;i<4u;i++){if(prod[i]!=0u){compact_insert(&p,prod[i],off-base+32u*i);}}
 compact_insert(&q,z.x,co-base);compact_insert(&q,z.y,co-base+32u);
 let ps=(a.y^b.y)>>31u;let cs=c.y>>31u;var sign=ps;var swap=false;
 if(ps!=cs){for(var i=6i;i>0i;i--){let k=u32(i-1);if(p[k]!=q[k]){swap=p[k]<q[k];break;}}if(swap){sign=cs;}}
 var carry=0u;for(var i=0u;i<6u;i++){let x=select(p[i],q[i],swap);let y=select(q[i],p[i],swap);if(ps!=cs){let t=x-y;p[i]=t-carry;carry=u32(x<y||t<carry);}else{let t=x+y;p[i]=t+carry;carry=u32(t<x||p[i]<t);}}
 if(ps!=cs&&all(vec4<u32>(p[0],p[1],p[2],p[3])==vec4<u32>(0u))&&p[4]==0u&&p[5]==0u){return F64(0u);}
 return compact_round(&p,base,sign);
}
// Exact 53 x 53 bit product in eight base-65536 limbs. No floating arithmetic.
fn f64_mul(a:F64,b:F64)->F64{
 let s=(a.y^b.y)>>31u;
 if(fnan(a)||fnan(b)||(finf(a)&&fzero(b))||(finf(b)&&fzero(a))){return qnan();}
 if(finf(a)||finf(b)){return infinity(s);}
 if(fzero(a)||fzero(b)){return F64(0u,s<<31u);}
 let x=norm64(a);let y=norm64(b);
 if(all(x.m==F64(0u,0x100000u))){return pack64(left64(y.m,3u),x.e+y.e,s);}
 if(all(y.m==F64(0u,0x100000u))){return pack64(left64(x.m,3u),x.e+y.e,s);}
 let product=product64(x.m,y.m);let w0=product.x;let w1=product.y;let w2=product.z;let w3=product.w;
 let high=(w3&512u)!=0u;
 let shift=select(17u,18u,high);
 var m=F64((w1>>shift)|(w2<<(32u-shift)),(w2>>shift)|(w3<<(32u-shift)));
 if(w0!=0u||(w1&((1u<<shift)-1u))!=0u){m.x|=1u;}
 return pack64(m,x.e+y.e+i32(high),s);
}
struct Norm64 {m:F64,e:i32}
fn norm64(a:F64)->Norm64{var m=fsig(a);var e=i32(max(fexp(a),1u))-1023;if((m.y&0x100000u)==0u){let k=52u-top64(m);m=left64(m,k);e-=i32(k);}return Norm64(m,e);}
// Pack a normalized significand with three rounding bits.
fn pack64(m0:F64,e0:i32,s:u32)->F64{var m=m0;var e=e0+1023;if(e<1){m=jam(m,u32(1-e));e=1;}let r=m.x&7u;m=F64((m.x>>3u)|(m.y<<29u),m.y>>3u);if(r>4u||(r==4u&&(m.x&1u)!=0u)){m=uadd(m,F64(1u,0u));}if((m.y&0x200000u)!=0u){m=shr1(m);e++;}if(e>=2047){return infinity(s);}if(e==1&&(m.y&0x100000u)==0u){e=0;}return F64(m.x,(s<<31u)|(u32(e)<<20u)|(m.y&0xfffffu));}
fn f64_div(a:F64,b:F64)->F64{let s=(a.y^b.y)>>31u;if(fnan(a)||fnan(b)||(fzero(a)&&fzero(b))||(finf(a)&&finf(b))){return qnan();}if(finf(a)||fzero(b)){return infinity(s);}if(fzero(a)||finf(b)){return F64(0u,s<<31u);}if(a.x==b.x&&(a.y&0x7fffffffu)==(b.y&0x7fffffffu)){return F64(0u,(s<<31u)|0x3ff00000u);}let x=norm64(a);let y=norm64(b);if(all(y.m==F64(0u,0x100000u))){return pack64(left64(x.m,3u),x.e-y.e,s);}var r=x.m;var e=x.e-y.e;if(ult(r,y.m)){r=shl1(r);e--;}var q=F64(0u);let d2=shl1(y.m);let d3=uadd(d2,y.m);
 for(var i=0u;i<28u;i++){r=shl1(r);var digit=0u;if(!ult(r,d3)){r=usub(r,d3);digit=3u;}else if(!ult(r,d2)){r=usub(r,d2);digit=2u;}else if(!ult(r,y.m)){r=usub(r,y.m);digit=1u;}q=shl1(shl1(q));q.x|=digit;if(all(r==F64(0u))){q=left64(q,2u*(27u-i));break;}r=shl1(r);}
 if(any(r!=F64(0u))){q.x|=1u;}return pack64(q,e,s);}
fn f64_sqrt(a:F64)->F64{if(fnan(a)){return qnan();}if(fzero(a)){return a;}if((a.y>>31u)!=0u){return qnan();}if(finf(a)){return a;}let n=norm64(a);if(all(n.m==F64(0u,0x100000u))&&(n.e&1)==0){return pack64(F64(0u,0x800000u),n.e/2,0u);}var m=n.m;var e=n.e;if((e&1)!=0){m=shl1(m);e--;}var r=F64(0u);var q=F64(0u);var stream=left64(m,10u);for(var i=55i;i>=0i;i--){r=shl1(shl1(r));r.x|=stream.y>>30u;stream=shl1(shl1(stream));let t=uadd(shl1(shl1(q)),F64(1u,0u));q=shl1(q);if(!ult(r,t)){r=usub(r,t);q.x|=1u;}if(all(r==F64(0u))&&all(stream==F64(0u))){q=left64(q,u32(i));break;}}if(any(r!=F64(0u))){q.x|=1u;}return pack64(q,e/2,0u);}

const PI=F64(0x54442d18u,0x400921fbu);
const PI_HALF=F64(0x54442d18u,0x3ff921fbu);

// Binary64 transcendental approximations for the bounded PoScan eigenvalue domain.
fn f64_neg(a:F64)->F64{return F64(a.x,a.y^0x80000000u);}
fn f64_sub(a:F64,b:F64)->F64{if(all(a==b)&&fexp(a)!=2047u){return F64(0u);}return f64_add(a,f64_neg(b));}
fn f64_abs(a:F64)->F64{return F64(a.x,a.y&0x7fffffffu);}
fn f64_lt(a:F64,b:F64)->bool{if(fnan(a)||fnan(b)||(fzero(a)&&fzero(b))){return false;}let sa=a.y>>31u;let sb=b.y>>31u;if(sa!=sb){return sa>sb;}if(sa!=0u){return ult(b,a);}return ult(a,b);}
const AC_ONE:F64=F64(0x00000000u,0x3ff00000u);
const AC_HALF:F64=F64(0x00000000u,0x3fe00000u);
const AC_TWO:F64=F64(0x00000000u,0x40000000u);
const AC_P0:F64=F64(0x55555555u,0x3fc55555u);
const AC_P1:F64=F64(0x03eb6f7du,0xbfd4d612u);
const AC_P2:F64=F64(0x0e884455u,0x3fc9c155u);
const AC_P3:F64=F64(0xb5688f3bu,0xbfa48228u);
const AC_P4:F64=F64(0x7501b288u,0x3f49efe0u);
const AC_P5:F64=F64(0x0dfdf709u,0x3f023de1u);
const AC_Q1:F64=F64(0x1c8a2d4bu,0xc0033a27u);
const AC_Q2:F64=F64(0x9c598ac8u,0x40002ae5u);
const AC_Q3:F64=F64(0x1b8d0159u,0xbfe6066cu);
const AC_Q4:F64=F64(0xb12e9282u,0x3fb3b8c5u);
const AC_LO:F64=F64(0x33145c07u,0x3c91a626u);
fn acos_ratio(z:F64)->F64{
 let p=f64_mul(z,f64_add(AC_P0,f64_mul(z,f64_add(AC_P1,f64_mul(z,f64_add(AC_P2,f64_mul(z,f64_add(AC_P3,f64_mul(z,f64_add(AC_P4,f64_mul(z,AC_P5)))))))))));
 let q=f64_add(AC_ONE,f64_mul(z,f64_add(AC_Q1,f64_mul(z,f64_add(AC_Q2,f64_mul(z,f64_add(AC_Q3,f64_mul(z,AC_Q4))))))));return f64_div(p,q);
}
fn f64_acos(x:F64)->F64{
 let ix=x.y&0x7fffffffu;
 if(ix>=0x3ff00000u){if(ix==0x3ff00000u&&x.x==0u){if((x.y>>31u)==0u){return F64(0u);}return PI;}return qnan();}
 if(ix<0x3fe00000u){if(ix<=0x3c600000u){return PI_HALF;}let r=acos_ratio(f64_mul(x,x));return f64_sub(PI_HALF,f64_sub(x,f64_sub(AC_LO,f64_mul(x,r))));}
 if((x.y>>31u)!=0u){let z=f64_mul(f64_add(AC_ONE,x),AC_HALF);let s=f64_sqrt(z);let w=f64_sub(f64_mul(acos_ratio(z),s),AC_LO);return f64_mul(AC_TWO,f64_sub(PI_HALF,f64_add(s,w)));}
 let z=f64_mul(f64_sub(AC_ONE,x),AC_HALF);let s=f64_sqrt(z);let df=F64(0u,s.y);let correction=f64_div(f64_sub(z,f64_mul(df,df)),f64_add(s,df));let w=f64_add(f64_mul(acos_ratio(z),s),correction);return f64_mul(AC_TWO,f64_add(df,w));
}
const eig_DS1:F64=F64(0x55555549u,0xbfc55555u);
const eig_DS2:F64=F64(0x1110f8a6u,0x3f811111u);
const eig_DS3:F64=F64(0x19c161d5u,0xbf2a01a0u);
const eig_DS4:F64=F64(0x57b1fe7du,0x3ec71de3u);
const eig_DS5:F64=F64(0x8a2b9cebu,0xbe5ae5e6u);
const eig_DS6:F64=F64(0x5acfd57cu,0x3de5d93au);
const eig_DC1:F64=F64(0x5555554cu,0x3fa55555u);
const eig_DC2:F64=F64(0x16c15177u,0xbf56c16cu);
const eig_DC3:F64=F64(0x19cb1590u,0x3efa01a0u);
const eig_DC4:F64=F64(0x809c52adu,0xbe927e4fu);
const eig_DC5:F64=F64(0xbdb4b1c4u,0x3e21ee9eu);
const eig_DC6:F64=F64(0xbe8838d4u,0xbda8fae9u);
const eig_DP1:F64=F64(0x54400000u,0x3ff921fbu);
const eig_DP1T:F64=F64(0x1a626331u,0x3dd0b461u);
const eig_DP2:F64=F64(0x1a600000u,0x3dd0b461u);
const eig_DP2T:F64=F64(0x2e037073u,0x3ba3198au);
const eig_DP3:F64=F64(0x2e000000u,0x3ba3198au);
const eig_DP3T:F64=F64(0x252049c1u,0x397b839au);
fn eig_draw_sin_kernel(x:F64,y:F64,tail:bool)->F64 {
 let z=f64_mul(x,x);let w=f64_mul(z,z);let v=f64_mul(z,x);
 let r=f64_add(f64_add(eig_DS2,f64_mul(z,f64_add(eig_DS3,f64_mul(z,eig_DS4)))),f64_mul(f64_mul(z,w),f64_add(eig_DS5,f64_mul(z,eig_DS6))));
 if(!tail){return f64_add(x,f64_mul(v,f64_add(eig_DS1,f64_mul(z,r))));}
 return f64_sub(x,f64_sub(f64_sub(f64_mul(z,f64_sub(f64_mul(AC_HALF,y),f64_mul(v,r))),y),f64_mul(v,eig_DS1)));
}
fn eig_draw_cos_kernel(x:F64,y:F64)->F64 {
 let z=f64_mul(x,x);let w=f64_mul(z,z);
 let r=f64_add(f64_mul(z,f64_add(eig_DC1,f64_mul(z,f64_add(eig_DC2,f64_mul(z,eig_DC3))))),f64_mul(f64_mul(w,w),f64_add(eig_DC4,f64_mul(z,f64_add(eig_DC5,f64_mul(z,eig_DC6))))));
 let hz=f64_mul(AC_HALF,z);let a=f64_sub(AC_ONE,hz);
 return f64_add(a,f64_add(f64_sub(f64_sub(AC_ONE,a),hz),f64_sub(f64_mul(z,r),f64_mul(x,y))));
}
// libm 0.2.16 sincos/cos/rem_pio2, restricted to mining angles |x| <= 2*pi.
fn eig_draw_sincos(phi:F64)->array<F64,2>{
 let ix=phi.y&0x7fffffffu;let neg=(phi.y>>31u)!=0u;let a=f64_abs(phi);
 if(ix<=0x3fe921fbu){if(ix<0x3e46a09eu){return array<F64,2>(phi,AC_ONE);}return array<F64,2>(eig_draw_sin_kernel(phi,F64(0u),false),eig_draw_cos_kernel(phi,F64(0u)));}
 if(ix>0x401921fbu || (ix==0x401921fbu && a.x>0x54442d18u)){return array<F64,2>(qnan(),qnan());}
 var q=4u;if(ix<=0x4002d97cu){q=1u;}else if(ix<=0x400f6a7au){q=2u;}else if(ix<=0x4015fdbcu){q=3u;}
 let medium=(ix<=0x400f6a7au && (ix&0xfffffu)==0x921fbu)||ix==0x4012d97cu||ix==0x401921fbu;
 let n=f64_from_f32(f32(q));var r=f64_sub(a,f64_mul(n,eig_DP1));var w=f64_mul(n,eig_DP1T);var x=f64_sub(r,w);
 if(medium && i32(fexp(a))-i32(fexp(x))>16){let t=r;w=f64_mul(n,eig_DP2);r=f64_sub(t,w);w=f64_sub(f64_mul(n,eig_DP2T),f64_sub(f64_sub(t,r),w));x=f64_sub(r,w);
 if(i32(fexp(a))-i32(fexp(x))>49){let t2=r;w=f64_mul(n,eig_DP3);r=f64_sub(t2,w);w=f64_sub(f64_mul(n,eig_DP3T),f64_sub(f64_sub(t2,r),w));x=f64_sub(r,w);}}
 let y=f64_sub(f64_sub(r,x),w);let si=eig_draw_sin_kernel(x,y,true);let co=eig_draw_cos_kernel(x,y);var out:array<F64,2>;
 switch(q&3u){case 0u:{out=array<F64,2>(si,co);}case 1u:{out=array<F64,2>(co,f64_neg(si));}case 2u:{out=array<F64,2>(f64_neg(si),f64_neg(co));}default:{out=array<F64,2>(f64_neg(co),si);}}
 if(neg){out[0]=f64_neg(out[0]);}return out;
}
fn f64_cos(x:F64)->F64{return eig_draw_sincos(x)[1];}
// libm 0.2.16 CORE-MATH cbrt_round, Round::Nearest only.
// Copyright (c) 2021-2022 Alexei Sibidanov; Rust port Trevor Gross (2025), MIT.
fn cbrt_refine(y:F64,zz:F64,rr:F64)->array<F64,2>{
 let y2=f64_mul(y,y);let y2l=f64_fma(y,y,f64_neg(y2));let y3=f64_mul(y2,y);
 let y3l=f64_add(f64_fma(y,y2,f64_neg(y3)),f64_mul(y,y2l));
 let h=f64_mul(f64_add(f64_sub(y3,zz),y3l),rr);let dy=f64_mul(h,f64_mul(y,F64(0x55555555u,0x3fd55555u)));
 let y1=f64_sub(y,dy);return array<F64,2>(y1,f64_sub(f64_sub(y,y1),dy));
}
fn cbrt_close(dy:F64,limit:F64)->bool{let a=f64_abs(dy);let off=F64(0x00000000u,0x3ca00000u);return f64_lt(f64_abs(f64_sub(a,off)),limit)||f64_lt(f64_abs(f64_sub(a,f64_add(F64(0x00000000u,0x3cb00000u),off))),limit);}
fn f64_cbrt(x:F64)->F64{
 if(fnan(x)||finf(x)||fzero(x)){return f64_add(x,x);}
 let sign=x.y&0x80000000u;let norm=norm64(f64_abs(x));let e=u32(norm.e+4095);let et=e/3u;let it=e%3u;
 let z=F64(norm.m.x,(norm.m.y&0xfffffu)|0x3ff00000u);let zz=F64(z.x,(z.y+(it<<20u))|sign);
 let scales=array<F64,3>(AC_ONE,F64(0xf98d728bu,0x3ff428a2u),F64(0xa53d6e3du,0x3ff965feu));let sc=F64(scales[it].x,scales[it].y|sign);
 let r=f64_div(AC_ONE,z);let rr=f64_mul(r,F64(0u,(0x3ff00000u-(it<<20u))|sign));let z2=f64_mul(z,z);
 let c0=f64_add(F64(0xbccfef9cu,0x3fe1b0bau),f64_mul(z,F64(0xe94d1da5u,0x3fe2c9a3u)));let c2=f64_add(F64(0xb1a1ddbau,0xbfc4dc30u),f64_mul(z,F64(0xe4ec9b07u,0x3f97a8d3u)));
 var y=f64_add(c0,f64_mul(z2,c2));let h=f64_sub(f64_mul(f64_mul(y,y),f64_mul(y,r)),AC_ONE);
 y=f64_sub(y,f64_mul(f64_mul(h,y),f64_sub(F64(0x55555555u,0x3fd55555u),f64_mul(F64(0x1c71c71cu,0x3fcc71c7u),h))));y=f64_mul(y,sc);
 var pair=cbrt_refine(y,zz,rr);if(cbrt_close(pair[1],F64(0x00000000u,0x3b400000u))){pair=cbrt_refine(pair[0],zz,rr);if(cbrt_close(pair[1],F64(0x00000000u,0x39d00000u))){let az=f64_abs(zz);if(all(az==F64(0x23aa307cu,0x4009b782u))){pair[0]=F64(0xd0e8d59cu,0x3ff79d15u);pair[0].y|=sign;}if(all(az==F64(0xfc89ddffu,0x401a202bu))){pair[0]=F64(0xa837820fu,0x3ffde87au);pair[0].y|=sign;}}}
 var result=F64(pair[0].x,pair[0].y+((et-1365u)<<20u));let m0=left64(result,30u);let m1=m0.y>>31u;
 if(!ult(F64(0x40000000u,0u),F64(m0.x^m1,m0.y))){var cvt4=uadd(pair[0],F64(164u<<15u,0u));cvt4.x&=0xffff0000u;if(f64_lt(f64_abs(f64_sub(f64_sub(cvt4,pair[0]),pair[1])),F64(0x00000000u,0x3c300000u))||all(f64_abs(zz)==AC_ONE)){result=uadd(result,F64(1u<<15u,0u));result.x&=0xffff0000u;}}
 return result;
}
