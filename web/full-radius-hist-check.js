// Independent reference for coop.rs radius Kahan and histogram fold on real streams.
const f=Math.fround;
export function radiusHistogramReference(input,area){
 if(input.length%640||!(area>0))throw Error('Invalid radius/histogram input');
 const rounds=input.length/640;
 const reduce=(v)=>{for(const m of [16,8,4,2,1])v=v.map((x,l)=>x+v[l^m]);return [0,1,2,3].reduce((s,w)=>s+v[w*32],0);};
 const radius=reduce(Array.from({length:128},(_,l)=>{let s=0,c=0;for(let i=0;i<rounds;i++){const o=(i*128+l)*5;if(input[o+4]===0)continue;const x=f(input[o+3]*input[o+4]),y=f(x-c),t=f(s+y);c=f(f(t-s)-y);s=t;}return s-c;}));
 const scale=1/(.25*(radius/area)),hi=f(scale),lo=f(scale-hi);
 const lanes=Array.from({length:128},(_,l)=>{const h=Array(8).fill(0);for(let i=0;i<rounds;i++){const o=(i*128+l)*5,r=input[o+3],w=input[o+4];if(w===0)continue;const x=Math.max(0,Math.min(7,f(f(hi*r+f(lo*r))-.5)));for(let b=0;b<8;b++)h[b]=f(w*Math.max(0,f(1-Math.abs(f(x-b))))+h[b]);}return h;});
 return new Uint32Array(Float64Array.from([radius,...Array.from({length:8},(_,b)=>reduce(lanes.map(h=>h[b])))]).buffer);
}
export function compareRadiusHistogram(expected,actual,asteroid){if(expected.length!==18||actual.length!==18)throw Error('Invalid radius/histogram word count');for(let i=0;i<18;i++)if(expected[i]!==actual[i])throw Error(`Asteroid ${asteroid} ${i<2?'radius sum':'histogram bin '+((i>>1)-1)} word ${i%2}: expected ${expected[i].toString(16)}, got ${actual[i].toString(16)}`);}
