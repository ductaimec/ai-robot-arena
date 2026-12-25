// Cartesian world: x east, y north; angle in degrees CCW from +x.
export type Vec=[number,number];
export type Rect={min:Vec;max:Vec};
export const EPS=1e-9;
export const add=(a:Vec,b:Vec):Vec=>[a[0]+b[0],a[1]+b[1]];
export const sub=(a:Vec,b:Vec):Vec=>[a[0]-b[0],a[1]-b[1]];
export const mul=(a:Vec,s:number):Vec=>[a[0]*s,a[1]*s];
export const dot=(a:Vec,b:Vec)=>a[0]*b[0]+a[1]*b[1];
export const norm2=(a:Vec)=>dot(a,a);
export const unit=(deg:number):Vec=>[Math.cos(deg*Math.PI/180),Math.sin(deg*Math.PI/180)];
export const rotate=(v:Vec,deg:number):Vec=>{const [c,s]=unit(deg);return [v[0]*c-v[1]*s,v[0]*s+v[1]*c]};
export const normAngle=(a:number)=>(a%360+360)%360;
// Slab intersection. Direction must be unit length. Tangency counts.
export function rayRect(o:Vec,d:Vec,r:Rect):[number,number]|null{
 let lo=-Infinity,hi=Infinity;
 for(let i=0;i<2;i++){
  if(Math.abs(d[i])<EPS){if(o[i]<r.min[i]-EPS||o[i]>r.max[i]+EPS)return null;continue}
  const a=(r.min[i]-o[i])/d[i],b=(r.max[i]-o[i])/d[i];lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));
  if(lo>hi+EPS)return null;
 }
 return [lo,hi];
}
export function rayCircle(o:Vec,d:Vec,c:Vec,r:number):number|null{
 const m=sub(o,c);const q=norm2(m)-r*r;if(q<=EPS)return 0;
 const b=dot(m,d),disc=b*b-q;if(disc < -EPS)return null;
 const t=-b-Math.sqrt(Math.max(0,disc));return t>=-EPS?Math.max(0,t):null;
}
export function pointSegment2(p:Vec,a:Vec,b:Vec):number{
 const d=sub(b,a),n=norm2(d);const t=n<EPS?0:Math.max(0,Math.min(1,dot(sub(p,a),d)/n));return norm2(sub(p,add(a,mul(d,t))));
}
const pointRect2=(p:Vec,r:Rect)=>norm2([p[0]-Math.max(r.min[0],Math.min(r.max[0],p[0])),p[1]-Math.max(r.min[1],Math.min(r.max[1],p[1]))]);
export function segmentRect2(a:Vec,b:Vec,r:Rect):number{
 const d=sub(b,a),len=Math.sqrt(norm2(d));if(len<EPS)return pointRect2(a,r);
 const hit=rayRect(a,mul(d,1/len),r);if(hit&&hit[1]>=-EPS&&hit[0]<=len+EPS)return 0;
 return Math.min(pointRect2(a,r),pointRect2(b,r),...([r.min,r.max,[r.min[0],r.max[1]],[r.max[0],r.min[1]]] as Vec[]).map(c=>pointSegment2(c,a,b)));
}
export function sweptDisks(a:Vec,b:Vec,c:Vec,d:Vec,radiusSum:number):boolean{
 return pointSegment2([0,0],sub(a,c),sub(b,d))<=radiusSum*radiusSum+EPS;
}
