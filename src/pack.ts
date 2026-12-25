import {RADIUS,sensor,type BotConfig,type Pos,type Sensor} from './core.ts';
export const FORMAT='mec.aibot',VERSION=2;
const isPos=(p:unknown):p is Pos=>Array.isArray(p)&&p.length===2&&p.every(x=>Number.isInteger(x)&&x>=0&&x<100);
const between=(x:unknown,a:number,b:number)=>typeof x==='number'&&Number.isFinite(x)&&x>=a&&x<=b;
export function validSensor(s:any):s is Sensor{return !!s&&typeof s.id==='string'&&/^S[1-9][0-9]?$/.test(s.id)&&['ray','sector'].includes(s.type)&&Array.isArray(s.offset)&&s.offset.length===2&&s.offset.every((v:unknown)=>between(v,-RADIUS,RADIUS))&&Math.hypot(...s.offset)<=RADIUS+1e-9&&between(s.angle,0,359.999999)&&between(s.range,.25,6)&&(s.type==='ray'?s.fov===0&&s.rays===1:between(s.fov,5,180)&&Number.isInteger(s.rays)&&between(s.rays,2,31))}
export function parseBot(raw:string):BotConfig{
 if(raw.length>100000)throw Error('File quá lớn (100 KB)');
 const p=JSON.parse(raw);if(!p||p.format!==FORMAT||p.version!==VERSION)throw Error('Cần .aibot phiên bản 2; v1 dùng API khác, hãy chuyển code thủ công.');
 const c=p.robot;if(!c||typeof c.name!=='string'||c.name.length<1||c.name.length>50||typeof c.code!=='string'||c.code.length>20000||typeof c.color!=='string'||!/^#[0-9a-fA-F]{6}$/.test(c.color)||!isPos(c.spawn)||![0,90,180,270].includes(c.heading)||!Array.isArray(c.sensors)||c.sensors.length<1||c.sensors.length>8||!c.sensors.every(validSensor)||new Set(c.sensors.map((s:Sensor)=>s.id)).size!==c.sensors.length)throw Error('Cấu hình robot không hợp lệ');
 return {id:crypto.randomUUID(),name:c.name,color:c.color,code:c.code,spawn:c.spawn,heading:c.heading,sensors:c.sensors};
}
export function exportBot(c:BotConfig){return JSON.stringify({format:FORMAT,version:VERSION,robot:c},null,2)}
