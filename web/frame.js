// Diagnostic only: same GPU body, independent binary64 JS eigensolver.
export function frameRatios(body){
 const vol=body[1]/6,c=body.slice(2,5).map(x=>x/24/vol),a=Array.from({length:3},()=>Array(3).fill(0));let idx=5;
 for(let i=0;i<3;i++)for(let j=i;j<3;j++)a[i][j]=a[j][i]=body[idx++]/120/vol-c[i]*c[j];
 const p1=a[0][1]**2+a[0][2]**2+a[1][2]**2,q=(a[0][0]+a[1][1]+a[2][2])/3;
 const p2=(a[0][0]-q)**2+(a[1][1]-q)**2+(a[2][2]-q)**2+2*p1;
 if(p2<=1e-300)return [1,1];const p=Math.sqrt(p2/6),b=a.map((row,i)=>row.map((x,j)=>(x-(i===j?q:0))/p));
 const det=b[0][0]*(b[1][1]*b[2][2]-b[1][2]*b[2][1])-b[0][1]*(b[1][0]*b[2][2]-b[1][2]*b[2][0])+b[0][2]*(b[1][0]*b[2][1]-b[1][1]*b[2][0]);
 const phi=Math.acos(Math.max(-1,Math.min(1,det/2)))/3,e1=q+2*p*Math.cos(phi),e3=q+2*p*Math.cos(phi+2*Math.PI/3),e2=3*q-e1-e3;
 const ev=[e1,e2,e3].sort((x,y)=>y-x);return [ev[1]/ev[0],ev[2]/ev[0]];
}
