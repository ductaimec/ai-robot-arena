import {type Vec,type Rect,EPS,add,mul,rotate,unit,rayRect,rayCircle,segmentRect2,sweptDisks,normAngle,norm2,sub} from './geometry.ts'
export type Pos=[number,number]; // map editor cell [row,col]
export type Sensor={id:string;type:'ray'|'sector';offset:Vec;angle:number;range:number;fov:number;rays:number};
export type Reading={angle:number;distance:number;hit:'wall'|'bot'|'boundary'|null;point:Vec};
export type SensorReading={type:Sensor['type'];origin:Vec;angle:number;range:number;fov:number;readings:Reading[]};
export type BotConfig={id:string;name:string;color:string;sensors:Sensor[];code:string;spawn:Pos;heading:number};
export type Board={rows:number;cols:number;walls:Pos[];goal:Pos};
export type Bot={config:BotConfig;pos:Pos;heading:number;memory:Record<string,unknown>;known:Record<string,string>;moves:number;blocked:number;turns:number;status:'active'|'finished'|'error';finish:number|null;last:string;trail:Pos[]};
export type Observation={position:Vec;heading:number;goal:Vec;tick:number;sensors:Record<string,SensorReading>;last:string;radius:number};
export const RADIUS=.32, STEP=1, TURN=90;
export const ACTIONS=['FORWARD','BACKWARD','TURN_LEFT','TURN_RIGHT','WAIT'];
export const key=(p:Pos)=>p.join(',');
const eq=(a:Pos,b:Pos)=>key(a)===key(b);
export const inside=(b:Board,p:Pos)=>p[0]>=0&&p[0]<b.rows&&p[1]>=0&&p[1]<b.cols;
export const wall=(b:Board,p:Pos)=>!inside(b,p)||b.walls.some(w=>eq(w,p));
export const center=(b:Board,p:Pos):Vec=>[p[1]+.5,b.rows-p[0]-.5];
export const cell=(b:Board,p:Vec):Pos=>[b.rows-1-Math.floor(p[1]),Math.floor(p[0])];
export const cellRect=(b:Board,p:Pos):Rect=>({min:[p[1],b.rows-p[0]-1],max:[p[1]+1,b.rows-p[0]]});
const boardRect=(b:Board):Rect=>({min:[0,0],max:[b.cols,b.rows]});
export const sensor=(id:string,angle=0,type:Sensor['type']='ray'):Sensor=>({id,type,offset:[0,0],angle,range:3,fov:type==='sector'?90:0,rays:type==='sector'?9:1});
export function makeBot(c:BotConfig):Bot{return {config:structuredClone(c),pos:[...c.spawn],heading:c.heading,memory:{},known:{[key(c.spawn)]:'free'},moves:0,blocked:0,turns:0,status:'active',finish:null,last:'READY',trail:[[...c.spawn]]}}
export function validateBoard(b:Board,configs:BotConfig[]){
 if(!b||b.rows!==14||b.cols!==22||!Array.isArray(b.walls)||[b.goal,...b.walls,...configs.map(x=>x.spawn)].some(p=>!Array.isArray(p)||p.length!==2||!p.every(Number.isInteger)||!inside(b,p)))throw Error('Bản đồ không hợp lệ');
 if(wall(b,b.goal))throw Error('Đích không hợp lệ');
 const seen=new Set<string>();for(const c of configs){if(wall(b,c.spawn)||seen.has(key(c.spawn))||eq(c.spawn,b.goal))throw Error('Vị trí xuất phát trùng hoặc không hợp lệ: '+c.name);seen.add(key(c.spawn))}
}
export function cast(board:Board,bots:Bot[],bot:Bot,origin:Vec,angle:number,range:number):Reading{
 const d=unit(angle);let dist=range;let hit:Reading['hit']=null;
 // On equal range, a real hit still counts. Walls win exact ties with a bot.
 const consider=(t:number|null,kind:Reading['hit'])=>{if(t!==null&&t>=-EPS&&t<=range+EPS&&(t<dist-EPS||(hit===null&&t<=dist+EPS))){dist=Math.max(0,Math.min(range,t));hit=kind}};
 const boundary=rayRect(origin,d,boardRect(board));if(boundary)consider(boundary[1],'boundary');
 for(const w of board.walls){const h=rayRect(origin,d,cellRect(board,w));if(h&&h[1]>=-EPS)consider(Math.max(0,h[0]),'wall')}
 for(const x of bots)if(x.config.id!==bot.config.id&&x.status!=='finished')consider(rayCircle(origin,d,center(board,x.pos),RADIUS),'bot');
 return {angle:normAngle(angle),distance:dist,hit,point:add(origin,mul(d,dist))};
}
export function observe(board:Board,bots:Bot[],bot:Bot,tick:number):Observation{
 const pos=center(board,bot.pos),sensors:Record<string,SensorReading>={};
 for(const s of bot.config.sensors){
  const origin=add(pos,rotate(s.offset,bot.heading)),angle=normAngle(bot.heading+s.angle);
  const fov=s.type==='ray'?0:s.fov,n=s.type==='ray'?1:s.rays;
  const readings=Array.from({length:n},(_,i)=>cast(board,bots,bot,origin,n===1?angle:angle-fov/2+i*fov/(n-1),s.range));
  sensors[s.id]={type:s.type,origin,angle,range:s.range,fov,readings};
 }
 return {position:pos,heading:bot.heading,goal:center(board,board.goal),tick,sensors,last:bot.last,radius:RADIUS};
}
// Exact intersection intervals along each ray reveal cells traversed before
// the hit; this visualization is not supplied to Python as a world map.
export function remember(bot:Bot,obs:Observation,board:Board){
 bot.known[key(bot.pos)]='free';
 for(const s of Object.values(obs.sensors))for(const r of s.readings){
  const d=unit(r.angle);
  for(let row=0;row<board.rows;row++)for(let col=0;col<board.cols;col++){
   const p:Pos=[row,col],h=rayRect(s.origin,d,cellRect(board,p));if(!h)continue;
   const lo=Math.max(0,h[0]),hi=Math.min(r.distance,h[1]);
   if(hi-lo>EPS)bot.known[key(p)]='free';
   if(r.hit==='wall'&&wall(board,p)&&h[0]>=-EPS&&Math.abs(h[0]-r.distance)<=EPS)bot.known[key(p)]='wall';
  }
 }
}
// One step along cardinal direction, circular chassis. Static swept capsule;
// conservative start occupancy and symmetric simultaneous trajectory conflict.
export function advance(board:Board,bots:Bot[],actions:Record<string,string>,tick:number){
 const live=bots.filter(b=>b.status!=='finished'),candidates=new Map<string,Pos>(),blocked=new Map<string,string>();
 for(const b of live){if(b.status!=='active')continue;const a=actions[b.config.id]??'WAIT';b.last=a;
  if(a==='TURN_LEFT'||a==='TURN_RIGHT'){b.heading=normAngle(b.heading+(a==='TURN_LEFT'?TURN:-TURN));b.turns++;continue}
  if(a==='WAIT')continue;if(a!=='FORWARD'&&a!=='BACKWARD'){b.status='error';b.last='INVALID_ACTION';continue}
  const v=unit(b.heading),sgn=a==='BACKWARD'?-1:1,p:Pos=[b.pos[0]-Math.round(v[1]*sgn),b.pos[1]+Math.round(v[0]*sgn)];
  const start=center(board,b.pos),end=center(board,p);
  if(!inside(board,p)||[end[0],end[1],board.cols-end[0],board.rows-end[1]].some(x=>x<=RADIUS+EPS)||board.walls.some(w=>segmentRect2(start,end,cellRect(board,w))<=RADIUS*RADIUS+EPS)||live.some(x=>x!==b&&sweptDisks(start,end,center(board,x.pos),center(board,x.pos),2*RADIUS)))blocked.set(b.config.id,'BLOCKED');
  else candidates.set(b.config.id,p);
 }
 const eligible=live.filter(b=>candidates.has(b.config.id));
 for(let i=0;i<eligible.length;i++)for(let j=i+1;j<eligible.length;j++){
  const a=eligible[i],b=eligible[j];
  if(sweptDisks(center(board,a.pos),center(board,candidates.get(a.config.id)!),center(board,b.pos),center(board,candidates.get(b.config.id)!),2*RADIUS)){blocked.set(a.config.id,'CONFLICT');blocked.set(b.config.id,'CONFLICT')}
 }
 for(const b of live){const reason=blocked.get(b.config.id);if(reason){b.blocked++;b.last=reason;continue}const p=candidates.get(b.config.id);if(!p)continue;b.pos=p;b.moves++;b.trail.push([...p]);b.known[key(p)]='free';if(eq(p,board.goal)){b.finish=tick;b.status='finished';b.last='GOAL'}}
}
export const defaultBoard:Board={rows:14,cols:22,goal:[7,20],walls:[...Array.from({length:11},(_,i)=>[i,6] as Pos).filter(p=>p[0]!==4),...Array.from({length:10},(_,i)=>[i+4,12] as Pos).filter(p=>p[0]!==9),...Array.from({length:6},(_,i)=>[3,i+14] as Pos)]};
