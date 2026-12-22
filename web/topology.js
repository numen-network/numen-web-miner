export const VERTICES=2562, FACES=5120, COORDS=VERTICES*3;
// Independent reconstruction of the pinned host topology, in insertion order.
export function referenceTopology(){
 const t=(1+Math.sqrt(5))/2;
 const unit=v=>{const l=Math.sqrt(v[0]*v[0]+v[1]*v[1]+v[2]*v[2]);return v.map(x=>x/l);};
 const v=[[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]].map(unit);
 let f=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];
 for(let level=0;level<4;level++){
  const cache=new Map(),next=[];
  const mid=(a,b)=>{const key=Math.min(a,b)*VERTICES+Math.max(a,b);if(cache.has(key))return cache.get(key);const i=v.length;v.push(unit(v[a].map((x,k)=>(x+v[b][k])*0.5)));cache.set(key,i);return i;};
  for(const [x,y,z] of f){const a=mid(x,y),b=mid(y,z),c=mid(z,x);next.push([x,a,c],[y,b,a],[z,c,b],[a,b,c]);}f=next;
 }
 const xyz=v.flat(),base=new Float32Array(COORDS*2);for(let i=0;i<COORDS;i++){base[i]=xyz[i];base[COORDS+i]=xyz[i]-base[i];}
 return {base,faces:Uint32Array.from(f.flat())};
}
export function validateTopology(base,faces){
 if(!(base instanceof Float32Array)||base.length!==COORDS*2||!(faces instanceof Uint32Array)||faces.length!==FACES*3)throw Error('Icosphere layout mismatch');
 const ref=referenceTopology();const a=new Uint32Array(base.buffer,base.byteOffset,base.length),b=new Uint32Array(ref.base.buffer);
 for(let i=0;i<a.length;i++)if(a[i]!==b[i])throw Error(`Icosphere coordinate mismatch at ${i}`);
 for(let i=0;i<faces.length;i++)if(faces[i]!==ref.faces[i])throw Error(`Icosphere face mismatch at ${i}`);
 return {vertices:VERTICES,faces:FACES,coordinateWords:a.length,indexWords:faces.length};
}
