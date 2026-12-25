import './style.css';
import {type BotConfig,type Board,type Bot,type Pos,makeBot,observe,remember,advance,validateBoard,defaultBoard,key,wall,center,cell,sensor,RADIUS,type Sensor} from './core.ts';
import {Runtime} from './runtime.ts';
import {defaultBots,WALL_CODE,GREEDY_CODE,sampleSensors} from './examples.ts';
import {parseBot,exportBot,validSensor} from './pack.ts';
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const app=$('app');
app.innerHTML=`<header><div class="brand"><span class="logo">M</span><strong>AI Robot Arena</strong><span class="tag">PoC 0.4 · TEST</span></div><div class="toptools"><button id="run" class="primary">▶ Run</button><button id="pause">Ⅱ Pause</button><button id="step">▸ Step</button><button id="reset">↺ Reset</button><label>Tốc độ <select id="speed"><option value="800">0.5×</option><option value="400" selected>1×</option><option value="120">3×</option></select></label><button id="full">⛶</button></div></header>
<main><aside class="panel robotpanel"><div class="panelTitle"><h2>Robot</h2><button id="add" title="Thêm robot">＋</button></div><button id="arenaTab" class="primary navarena">▦ Mê cung / Arena</button><div id="robotlist"></div><label class="import">Nhập robot .aibot<input id="import" type="file" accept=".aibot,.json"></label><div class="two"><button id="export">Lưu robot chọn</button><button id="remove" class="danger">Xóa</button></div><hr><div id="log" class="log" role="status" aria-live="polite"></div></aside>
<section class="workspace" id="arenaView"><div class="panel arena"><div class="panelTitle"><div><h2>Mê cung</h2><small id="status">READY · Chọn Run hoặc Step</small></div><div class="tick">TICK <b id="tick">000</b></div></div><div class="toolbar editbar"><select id="brush" aria-label="Công cụ bản đồ"><option value="spawn">Đặt điểm xuất phát</option><option value="wall">Tường / xóa tường</option><option value="goal">Đích</option></select><select id="spawnbot" aria-label="Robot cần đặt vị trí"></select><button id="clear">Xóa tường</button><button id="preset">Map mẫu</button><select id="view" aria-label="Góc nhìn"><option value="all">Toàn cảnh trọng tài</option><option value="bot">Góc nhìn robot</option></select></div><div class="spawnhelp" id="spawnhelp">Chọn robot ở mục trên rồi nhấn một ô trống để đặt điểm xuất phát.</div>
<div class="arena-body"><div class="canvaswrap"><canvas id="map" width="880" height="560" aria-label="Bản đồ mô phỏng robot"></canvas></div><section id="monitorwrap" class="livepanel" hidden><h2 id="monitortitle">Thông số robot</h2><div id="monitor"></div><h3>Cảm biến hiện tại</h3><div id="sensorlive" class="sensorlive"></div><details><summary>JSON cảm biến</summary><pre id="sensorjson"></pre></details><details><summary>Bộ nhớ Python</summary><pre id="memoryjson"></pre></details></section></div><div class="legend"><span><i class="wall"></i>Tường</span><span><i class="goal"></i>Đích</span><span><i class="unknown"></i>Chưa biết</span><span>╌ Tia đo thực</span></div></div>
<div class="panel stats"><div class="panelTitle"><h2>Thống kê</h2><small>500 tick tối đa</small></div><div class="tablewrap"><table><thead><tr><th>Robot</th><th>Trạng thái</th><th>Đi</th><th>Quay</th><th>Chặn</th><th>Đích</th></tr></thead><tbody id="stats"></tbody></table></div></div></section>
<section class="panel configview" id="configView" hidden><div class="configtop"><div><h2 id="selectedname">Robot</h2><small>Thiết kế cảm biến + chương trình điều khiển</small></div><button id="backArena">← Mê cung</button><button id="save" class="primary">Lưu robot & về mê cung</button></div>
<div class="identity"><label>Tên robot<input id="name" maxlength="50"></label><label>Màu<input id="color" type="color"></label><label>Hướng xuất phát<select id="heading"><option value="0">Đông →</option><option value="90">Bắc ↑</option><option value="180">Tây ←</option><option value="270">Nam ↓</option></select></label><div class="spawninfo"><small id="spawnlabel"></small><button id="pickspawn">Đặt vị trí trên mê cung</button></div></div>
<div class="designgrid"><div id="hardware" class="designpane"><div class="sensorhead"><h2>1. Cảm biến</h2><button id="addsensor">＋ Thêm</button><button id="delsensor">− Xóa</button></div><div class="directions" id="directions"></div><select id="sensorlist" aria-label="Chọn cảm biến"></select><canvas id="sensorpreview" width="380" height="240" aria-label="Hình học cảm biến trên thân robot"></canvas><div id="sensorfields"><label>Loại cảm biến<select id="stype"><option value="ray">Tia đơn (Ray)</option><option value="sector">Quét góc (Sector)</option></select></label><div class="two"><label>Tầm đo (ô)<input type="number" id="sr" min=".25" max="6" step=".25"></label><label>Hướng (°)<input type="number" id="sa" min="0" max="359.99" step=".01"></label></div><div class="two" id="sectorfields"><label>Góc mở FOV (°)<input type="number" id="sf" min="5" max="180" step="1"></label><label>Số tia N<input type="number" id="sn" min="2" max="31" step="1"></label></div><details><summary>Vị trí lắp nâng cao</summary><div class="two"><label>x (trước)<input type="number" id="sx" min="-.32" max=".32" step=".01"></label><label>y (trái)<input type="number" id="sy" min="-.32" max=".32" step=".01"></label></div><small>Tọa độ trong thân tròn R=0,32; để 0,0 cho code mẫu.</small></details><button id="applysensor">Áp dụng cảm biến</button></div><p class="tiny muted">Góc 0° hướng trước, 90° trái. Click hướng để chọn cảm biến hiện có hoặc lắp thêm ở tâm.</p></div>
<div id="python" class="designpane"><div class="panelTitle"><h2>2. Chương trình Python</h2><button id="validate">Kiểm tra code</button></div><div class="two"><select id="template"><option value="">Nạp code mẫu…</option><option value="wall">Mẫu 1 · Khám phá ưu tiên đích</option><option value="greedy">Mẫu 2 · BFS gần nhất</option></select><label class="import compact">Nạp .py<input id="importpy" type="file" accept=".py"></label></div><button id="sampleconfig">Nạp mẫu code + cảm biến phù hợp</button><textarea id="code" spellcheck="false" aria-label="Python controller code"></textarea><details><summary>API / 5 lệnh điều khiển</summary><p>decide(obs, memory) → FORWARD / BACKWARD / TURN_LEFT / TURN_RIGHT / WAIT. Tọa độ [x,y], x Đông, y Bắc; heading 0 Đông, CCW. sensors["S1"]["readings"] gồm distance, hit, point, angle. hit null nếu không gặp vật cản.</p></details><p class="tiny muted">Mẫu cần cảm biến ở tâm, đủ bốn hướng chính, tầm ≥1,5. Code không biết trước sơ đồ mê cung.</p></div></div></section></main><footer>Mô phỏng hình học 2D · Không kết nối thiết bị thật · Chỉ chạy code đã kiểm duyệt.</footer>`;
const STORAGE='mec-arena-poc-v3';
let board:Board=structuredClone(defaultBoard),configs:BotConfig[]=defaultBots();
try{const s=JSON.parse(localStorage.getItem(STORAGE)||'null');if(s&&Array.isArray(s.bots)&&s.bots.length&&s.bots.length<=4){const c=s.bots.map((b:BotConfig)=>parseBot(exportBot(b)));validateBoard(s.board,c);configs=c;board=s.board}}catch{/* invalid backup ignored */}
let selected=configs[0].id,bots:Bot[]=[],tick=0,epoch=0,runToken=0,initialized=false,playing=false,busy=false,locked=false;
const runners=new Map<string,Runtime>();
const rayVisible=new Map<string,boolean>();
const raysOn=(id:string)=>rayVisible.get(id)!==false;
const raceLocked=()=>locked||playing||initialized||tick>0;
let validator:Runtime|null=null;
const byId=()=>configs.find(c=>c.id===selected)!;
const ctx=$<HTMLCanvasElement>('map').getContext('2d')!;
const C=40;
const escape=(s:unknown)=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
function log(s:string){$('log').textContent=s}
function save(){try{localStorage.setItem(STORAGE,JSON.stringify({board,bots:configs}));return true}catch{log('Không lưu được trình duyệt; hãy xuất file .aibot.');return false}}
function readSetup(){const c=byId();c.name=$<HTMLInputElement>('name').value.trim()||'Robot';c.color=$<HTMLInputElement>('color').value;c.heading=Number($<HTMLSelectElement>('heading').value);c.code=$<HTMLTextAreaElement>('code').value}
function fresh(){bots=configs.map(makeBot);tick=0}
function showArena(){ $('configView').hidden=true;$('arenaView').hidden=false;$('arenaTab').classList.add('primary');$('monitorwrap').hidden=!raceLocked();draw() }
function showConfig(){if(raceLocked()){showArena();return} $('monitorwrap').hidden=true;$('arenaView').hidden=true;$('configView').hidden=false;$('arenaTab').classList.remove('primary');populate(); }
function leaveConfig(){if(!$('configView').hidden&&!locked&&!busy){readSetup();if(!commitSensor())return false}showArena();return true}
$('arenaTab').onclick=leaveConfig;$('backArena').onclick=leaveConfig;
$('pickspawn').onclick=()=>{if(locked||busy)return;readSetup();if(!commitSensor())return;$<HTMLSelectElement>('brush').value='spawn';$<HTMLSelectElement>('spawnbot').value=selected;showArena();log('Chọn ô trống cho '+byId().name);};

function syncControls(){
 $('monitorwrap').hidden=!raceLocked()||!$('configView').hidden;
 if(raceLocked())$('spawnhelp').textContent='Nhấn robot để xem thông số trực tiếp · Reset để sửa cấu hình.';else if($<HTMLSelectElement>('brush').value==='spawn')$('spawnhelp').textContent='Chọn robot rồi nhấn một ô trống để đặt điểm xuất phát.';
 for(const id of ['add','remove','name','color','heading','code','template','import','importpy','save','validate','clear','preset','brush','addsensor','delsensor','stype','sx','sy','sa','sr','sf','sn','applysensor','sampleconfig','pickspawn','spawnbot']){($ as any)(id).disabled=locked||busy}
 document.querySelectorAll<HTMLButtonElement>('#directions button').forEach(e=>e.disabled=locked||busy);
 $('addsensor').toggleAttribute('disabled',locked||busy||byId().sensors.length>=8);$('delsensor').toggleAttribute('disabled',locked||busy||byId().sensors.length<=1);
 $<HTMLButtonElement>('run').disabled=playing||busy;$<HTMLButtonElement>('step').disabled=playing||busy;$<HTMLButtonElement>('pause').disabled=!playing;
 $<HTMLButtonElement>('add').disabled=locked||busy||configs.length>=4;
 $<HTMLButtonElement>('remove').disabled=locked||busy||configs.length<=1;
}
function renderRobotList(){
 $('robotlist').innerHTML=configs.map(x=>'<div class="robotentry '+(x.id===selected?'current':'')+'"><button class="robot '+(x.id===selected?'chosen':'')+'" data-id="'+escape(x.id)+'"><span class="dot" style="background:'+x.color+'"></span><span>'+escape(x.name)+'</span><small>'+x.sensors.length+' CB</small></button><div class="robotactions"><label title="Hiển thị tia cảm biến của robot này"><input class="ray-toggle" type="checkbox" data-id="'+escape(x.id)+'" '+(raysOn(x.id)?'checked':'')+'> Cảm biến</label><button class="save-one" data-id="'+escape(x.id)+'" title="Lưu riêng cấu hình và Python">↓ Lưu</button></div></div>').join('');
 $('robotlist').querySelectorAll<HTMLButtonElement>('.robot').forEach(e=>e.onclick=()=>{
  const id=e.dataset.id!;
  if(raceLocked()){selected=id;renderRobotList();$<HTMLSelectElement>('spawnbot').value=id;showArena();$('monitorwrap').hidden=false;$('monitorwrap').scrollTop=0;return}
  if(busy){log('Đang kiểm tra Python; chờ hoàn tất hoặc Reset.');return}
  readSetup();if(!$('configView').hidden&&!commitSensor())return;selected=id;showConfig();draw()
 });
 $('robotlist').querySelectorAll<HTMLInputElement>('.ray-toggle').forEach(e=>e.onchange=()=>{rayVisible.set(e.dataset.id!,e.checked);draw()});
 $('robotlist').querySelectorAll<HTMLButtonElement>('.save-one').forEach(e=>e.onclick=()=>saveRobot(e.dataset.id!));
}
function populate(){
 const c=byId();renderRobotList();
 $<HTMLInputElement>('name').value=c.name;$<HTMLInputElement>('color').value=c.color;$<HTMLSelectElement>('heading').value=String(c.heading);$<HTMLTextAreaElement>('code').value=c.code;$('selectedname').textContent=c.name;
 $('spawnbot').innerHTML=configs.map(x=>'<option value="'+escape(x.id)+'">'+escape(x.name)+'</option>').join('');$<HTMLSelectElement>('spawnbot').value=selected;$('spawnlabel').textContent='Xuất phát: hàng '+(c.spawn[0]+1)+' · cột '+(c.spawn[1]+1);
 sensorId=c.sensors.some(s=>s.id===sensorId)?sensorId:c.sensors[0].id;populateSensors();
 syncControls()
}
let sensorId='S1';
function populateSensors(){
 const c=byId();if(!c.sensors.some(s=>s.id===sensorId))sensorId=c.sensors[0].id;
 const s=c.sensors.find(s=>s.id===sensorId)!;
 $('sensorlist').innerHTML=c.sensors.map(x=>'<option value="'+x.id+'">'+x.id+' · '+x.type+' · '+x.angle+'°</option>').join('');
 $<HTMLSelectElement>('sensorlist').value=s.id;
 for(const [id,val] of Object.entries({stype:s.type,sx:s.offset[0],sy:s.offset[1],sa:s.angle,sr:s.range,sf:s.fov,sn:s.rays}))$<HTMLInputElement>(''+id).value=String(val);
 $('sectorfields').hidden=s.type==='ray';drawPreview();
 const layout:[[number,string],[number,string],[number,string],[number,string],[number,string],[number,string],[number,string],[number,string],[number,string]]=[[45,'↖ Trước trái'],[0,'↑ Trước'],[315,'↗ Trước phải'],[90,'← Trái'],[-1,'ROBOT'],[270,'Phải →'],[135,'↙ Sau trái'],[180,'↓ Sau'],[225,'Sau phải ↘']];
 $('directions').innerHTML=layout.map(([a,label])=>a<0?'<span class="dircenter">ROBOT</span>':'<button data-angle="'+a+'" class="'+(c.sensors.some(x=>Math.abs(x.angle-a)<1e-8)?'installed':'')+' '+(Math.abs(s.angle-a)<1e-8?'selected':'')+'">'+label+'</button>').join('');
 $('directions').querySelectorAll<HTMLButtonElement>('button').forEach(b=>b.onclick=()=>{if(locked||busy)return;const angle=Number(b.dataset.angle);const match=c.sensors.find(x=>Math.abs(x.angle-angle)<1e-8);if(match)sensorId=match.id;else{if(c.sensors.length>=8){log('Tối đa 8 cảm biến');return}let n=1;while(c.sensors.some(x=>x.id==='S'+n))n++;sensorId='S'+n;c.sensors.push(sensor(sensorId,angle));save();fresh()}populate();draw()});

}
function drawPreview(){
 const cv=$<HTMLCanvasElement>('sensorpreview'),c=cv.getContext('2d')!,all=byId().sensors;
 const W=cv.width,H=cv.height,cx=W/2,cy=H/2,scale=(H/2-23)/(Math.max(...all.map(s=>s.range),1)+RADIUS),p=(x:number,y:number)=>[cx-y*scale,cy-x*scale] as const;
 c.clearRect(0,0,W,H);c.fillStyle='#0b1421';c.fillRect(0,0,W,H);c.strokeStyle='#334155';c.beginPath();c.moveTo(cx,14);c.lineTo(cx,H-14);c.moveTo(10,cy);c.lineTo(W-10,cy);c.stroke();
 for(const s of all){const [x,y]=p(...s.offset);const n=s.type==='ray'?1:s.rays;c.strokeStyle=s.id===sensorId?'#fbbf24':'#38bdf8';c.lineWidth=s.id===sensorId?1.8:1;
 for(let i=0;i<n;i++){const a=(s.angle+(n===1?0:-s.fov/2+i*s.fov/(n-1)))*Math.PI/180;c.beginPath();c.moveTo(x,y);c.lineTo(x-s.range*scale*Math.sin(a),y-s.range*scale*Math.cos(a));c.stroke()}c.fillStyle=c.strokeStyle;c.beginPath();c.arc(x,y,3,0,2*Math.PI);c.fill();const a=s.angle*Math.PI/180;c.fillText(s.id,x-(RADIUS*scale+12)*Math.sin(a)-5,y-(RADIUS*scale+12)*Math.cos(a))}
 c.strokeStyle='#e2e8f0';c.lineWidth=1.5;c.beginPath();c.arc(cx,cy,RADIUS*scale,0,2*Math.PI);c.stroke();c.fillStyle='#e2e8f0';c.fillText('↑ Trước · 0°',cx+5,12);c.fillText('Trái · 90°',6,cy-5);c.fillText('Sau · 180°',cx+5,H-6);
}
$('sensorlist').onchange=()=>{sensorId=$<HTMLSelectElement>('sensorlist').value;populateSensors();draw()};
$('stype').onchange=()=>{const sector=$<HTMLSelectElement>('stype').value==='sector';$('sectorfields').hidden=!sector;if(sector&&Number($<HTMLInputElement>('sf').value)<5){$<HTMLInputElement>('sf').value='90';$<HTMLInputElement>('sn').value='9'}};
function commitSensor(){if(busy||locked)return false;const num=(id:string)=>{const v=$<HTMLInputElement>(id).value;return v.trim()===''?NaN:Number(v)};const type=$<HTMLSelectElement>('stype').value as Sensor['type'];const s:Sensor={id:sensorId,type,offset:[num('sx'),num('sy')],angle:num('sa'),range:num('sr'),fov:type==='ray'?0:num('sf'),rays:type==='ray'?1:num('sn')};if(!validSensor(s)){log('Lỗi: offset phải nằm trong đĩa R=.32; góc [0,360), tầm .25–6; FOV 5–180°, 2–31 tia.');return false}const c=byId();c.sensors=c.sensors.map(x=>x.id===s.id?s:x);save();fresh();populate();draw();log('Đã áp dụng '+s.id);return true}
$('applysensor').onclick=()=>commitSensor();

$('addsensor').onclick=()=>{const c=byId();if(locked||busy||c.sensors.length>=8)return;let i=1;while(c.sensors.some(s=>s.id==='S'+i))i++;sensorId='S'+i;c.sensors.push(sensor(sensorId));save();fresh();populate();draw()};
$('delsensor').onclick=()=>{const c=byId();if(locked||busy||c.sensors.length<=1)return;c.sensors=c.sensors.filter(s=>s.id!==sensorId);sensorId=c.sensors[0].id;save();fresh();populate();draw()};
$('full').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});else document.documentElement.requestFullscreen().catch(()=>log('Fullscreen không khả dụng'))};
function draw(){
 const view=$<HTMLSelectElement>('view').value,b=bots.find(x=>x.config.id===selected),fog=view==='bot',known=b?.known??{},goalKey=key(board.goal);
 const shown:string[]=[]; const screen=(p:[number,number]):[number,number]=>[p[0]*C,(board.rows-p[1])*C];
 ctx.clearRect(0,0,880,560);ctx.fillStyle='#101926';ctx.fillRect(0,0,880,560);
 for(let r=0;r<board.rows;r++)for(let c=0;c<board.cols;c++){const p:Pos=[r,c],k=key(p);const info=fog?known[k]:wall(board,p)?'wall':'free';ctx.fillStyle=info==='wall'?'#53657a':info==='free'?'#1b293b':'#0b121e';ctx.fillRect(c*C+1,r*C+1,C-2,C-2);if(k===goalKey){ctx.fillStyle='#15815e';ctx.fillRect(c*C+5,r*C+5,C-10,C-10);ctx.fillStyle='#dcfce7';ctx.font='bold 12px system-ui';ctx.textAlign='center';ctx.fillText('EXIT',c*C+20,r*C+24)}}
 for(const bot of bots){if(fog&&bot!==b)continue;ctx.strokeStyle=bot.config.color+'80';ctx.lineWidth=2;ctx.beginPath();bot.trail.forEach((p,i)=>{const [x,y]=screen(center(board,p));if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y)});ctx.stroke();if(bot.status==='finished')continue;
  const ob=observe(board,bots,bot,tick),[cx,cy]=screen(ob.position);
  if(raysOn(bot.config.id)){shown.push(bot.config.id);for(const [id,s] of Object.entries(ob.sensors)){const [sx,sy]=screen(s.origin);ctx.strokeStyle=bot.config.color+'aa';ctx.lineWidth=1.25;for(const r of s.readings){const [x,y]=screen(r.point);ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(x,y);ctx.stroke();if(r.hit){ctx.fillStyle=r.hit==='bot'?'#f97316':'#fbbf24';ctx.beginPath();ctx.arc(x,y,2.2,0,2*Math.PI);ctx.fill()}}ctx.fillStyle=ctx.strokeStyle;ctx.beginPath();ctx.arc(sx,sy,2,0,2*Math.PI);ctx.fill()}}
  ctx.save();ctx.translate(cx,cy);ctx.rotate(-bot.heading*Math.PI/180);ctx.fillStyle=bot.config.color;ctx.beginPath();ctx.arc(0,0,RADIUS*C,0,2*Math.PI);ctx.fill();ctx.fillStyle='#0c1424';ctx.beginPath();ctx.moveTo(RADIUS*C-2,0);ctx.lineTo(-4,-6);ctx.lineTo(-4,6);ctx.fill();ctx.restore();if(bot===b){ctx.strokeStyle='#fff';ctx.lineWidth=1;ctx.beginPath();ctx.arc(cx,cy,RADIUS*C+3,0,2*Math.PI);ctx.stroke()}
 }
 $('map').dataset.rayRobots=JSON.stringify(shown);
 $('tick').textContent=String(tick).padStart(3,'0');$('stats').innerHTML=bots.map(x=>'<tr><td><span class="dot" style="background:'+x.config.color+'"></span>'+escape(x.config.name)+'</td><td>'+escape(x.status)+'</td><td>'+x.moves+'</td><td>'+x.turns+'</td><td>'+x.blocked+'</td><td>'+(x.finish??'—')+'</td></tr>').join('');
 if(b){
 const ob=observe(board,bots,b,tick);$('monitortitle').textContent=b.config.name;
 $('monitor').innerHTML='<div class="monitorgrid"><span>Trạng thái <b>'+escape(b.status)+'</b></span><span>Tick <b>'+tick+'</b></span><span>Vị trí [x,y] <b>['+ob.position+']</b></span><span>Hướng <b>'+b.heading+'°</b></span><span>Di chuyển <b>'+b.moves+'</b></span><span>Quay <b>'+b.turns+'</b></span><span>Bị chặn <b>'+b.blocked+'</b></span><span>Lệnh cuối <b>'+escape(b.last)+'</b></span><span>Ô đã biết <b>'+Object.keys(b.known).length+'</b></span><span>Đến đích <b>'+(b.finish??'—')+'</b></span></div>';
 $('sensorlive').innerHTML=Object.entries(ob.sensors).map(([id,s])=>{const nearest=s.readings.reduce((a,r)=>r.distance<a.distance?r:a,s.readings[0]);return '<div class="reading"><b>'+escape(id)+' · '+(s.type==='ray'?'Tia đơn':'Quét góc')+'</b><span>'+nearest.distance.toFixed(2)+' ô · '+(nearest.hit==='wall'?'Tường':nearest.hit==='bot'?'Robot':nearest.hit==='boundary'?'Biên':'Không chạm')+'</span></div>'}).join('');
 $('sensorjson').textContent=JSON.stringify(ob.sensors,null,2);$('memoryjson').textContent=JSON.stringify(b.memory,null,2);
 }

}
function reset(){epoch++;runToken++;validator?.stop();validator=null;playing=false;busy=false;locked=false;initialized=false;for(const r of runners.values())r.stop();runners.clear();fresh();populate();showArena();$('status').textContent='READY · cấu hình được mở khóa';syncControls();draw()}
async function init(runEpoch:number){
 if(initialized)return true;validateBoard(board,configs);save();fresh();locked=true;syncControls();$('status').textContent='Đang tải Python riêng cho từng robot…';
 await Promise.all(bots.map(async b=>{const r=new Runtime();runners.set(b.config.id,r);try{await r.init(b.config.code)}catch(e){if(runEpoch!==epoch)return;b.status='error';b.last='INIT ERROR';log(b.config.name+': '+String(e));r.stop()}}));
 if(runEpoch!==epoch)return false;initialized=true;return true;
}
async function step(){
 if(busy)return;busy=true;const e=epoch;syncControls();
 try{
 if(!await init(e)||e!==epoch)return;
 if(tick>=500||!bots.some(b=>b.status==='active')){playing=false;$('status').textContent='Kết thúc trận';return}
 const active=bots.filter(b=>b.status==='active');const observations=active.map(b=>observe(board,bots,b,tick));const actions:Record<string,string>={};
 await Promise.all(active.map(async(b,i)=>{try{remember(b,observations[i],board);const res=await runners.get(b.config.id)!.tick(observations[i],b.memory);if(e!==epoch)return;b.memory=res.memory;actions[b.config.id]=res.action}catch(err){if(e!==epoch)return;b.status='error';b.last='RUNTIME ERROR';log(b.config.name+': '+String(err));runners.get(b.config.id)?.stop()}}));
 if(e!==epoch)return;tick++;advance(board,bots,actions,tick);draw();
 if(tick>=500||!bots.some(b=>b.status==='active')){playing=false;$('status').textContent='Kết thúc trận';for(const r of runners.values())r.stop()}else $('status').textContent=playing?'RUNNING':'PAUSED · Step để tiếp tục';
 }catch(err){if(e===epoch){playing=false;locked=false;log(String(err));$('status').textContent='Lỗi cấu hình'}}
 finally{if(e===epoch){busy=false;syncControls()}}
}
async function run(){if(playing||busy)return;playing=true;const e=epoch;const token=++runToken;syncControls();while(playing&&e===epoch&&token===runToken){await step();if(!playing||e!==epoch||token!==runToken)break;await new Promise(r=>setTimeout(r,Number($<HTMLSelectElement>('speed').value)))}}
$('run').onclick=()=>{if(leaveConfig())run()};$('pause').onclick=()=>{runToken++;playing=false;syncControls();$('status').textContent='PAUSED · tick hiện tại có thể hoàn tất'};$('step').onclick=()=>{if(leaveConfig())step()};$('reset').onclick=reset;
$('view').onchange=draw;
for(const id of ['name','color','heading','code'])$(id).oninput=()=>{if(locked)return;readSetup();$('selectedname').textContent=byId().name;save();fresh();draw()};
$('name').onchange=populate;$('color').onchange=populate;
$('save').onclick=()=>{readSetup();if(!commitSensor())return;if(save()){populate();showArena();log('Đã lưu cấu hình và Python trên trình duyệt.')}};
$('template').onchange=()=>{const v=$<HTMLSelectElement>('template').value;if(!v)return;byId().code=v==='wall'?WALL_CODE:GREEDY_CODE;$<HTMLTextAreaElement>('code').value=byId().code;save();log('Đã nạp code mẫu; giữ cảm biến hiện tại.')};
$('sampleconfig').onclick=()=>{if(locked||busy)return;const v=$<HTMLSelectElement>('template').value||'wall';byId().code=v==='wall'?WALL_CODE:GREEDY_CODE;byId().sensors=sampleSensors(v==='greedy');sensorId='S1';save();fresh();populate();draw();log('Đã nạp code và cảm biến phù hợp.');};
$('spawnbot').onchange=()=>{if(locked||busy)return;selected=$<HTMLSelectElement>('spawnbot').value;populate();draw()};
$('brush').onchange=()=>{$('spawnhelp').textContent=$<HTMLSelectElement>('brush').value==='spawn'?'Chọn robot ở mục trên rồi nhấn một ô trống để đặt điểm xuất phát.':$<HTMLSelectElement>('brush').value==='wall'?'Nhấn ô để đặt hoặc xóa tường.':'Nhấn ô trống để đặt đích.'};

function download(name:string,data:string){const u=URL.createObjectURL(new Blob([data],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
function saveRobot(id:string){
 const target=configs.find(x=>x.id===id);if(!target)return;
 if(id===selected&&!raceLocked()&&!busy&&!$('configView').hidden){readSetup();if(!commitSensor())return}
 try{parseBot(exportBot(target))}catch(e){log(String(e));return}
 const name=target.name.normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-zA-Z0-9_-]/g,'_');
 download((name||'robot')+'.aibot',exportBot(target));log('Đã yêu cầu lưu riêng '+target.name+' (cấu hình + Python).');
}
$('export').onclick=()=>saveRobot(selected);
function freeSpawn():Pos{for(let r=1;r<board.rows-1;r++)for(let c=1;c<board.cols-1;c++){const p:Pos=[r,c];if(!wall(board,p)&&key(p)!==key(board.goal)&&!configs.some(x=>key(x.spawn)===key(p)))return p}throw Error('Không còn vị trí trống')}
$('add').onclick=()=>{try{readSetup();const spawn=freeSpawn();const id=crypto.randomUUID();configs.push({id,name:'Bot '+(configs.length+1),color:'#a78bfa',spawn,heading:0,sensors:sampleSensors(true),code:GREEDY_CODE});selected=id;fresh();showConfig();draw();save()}catch(e){log(String(e))}};
$('remove').onclick=()=>{configs=configs.filter(c=>c.id!==selected);selected=configs[0].id;fresh();populate();draw();save()};
$<HTMLInputElement>('import').onchange=async e=>{const input=e.target as HTMLInputElement;try{if(locked||configs.length>=4)throw Error('Tối đa 4 robot; Reset trước khi nhập');const f=input.files?.[0];if(!f)return;if(f.size>100000)throw Error('File quá lớn');const c=parseBot(await f.text());if(wall(board,c.spawn)||key(c.spawn)===key(board.goal)||configs.some(x=>key(x.spawn)===key(c.spawn)))c.spawn=freeSpawn();configs.push(c);selected=c.id;fresh();showConfig();save();draw();log('Đã nhập '+c.name+' (bản sao độc lập)')}catch(err){log(String(err))}finally{input.value=''}};
$<HTMLInputElement>('importpy').onchange=async e=>{const input=e.target as HTMLInputElement;try{const f=input.files?.[0];if(!f)return;if(f.size>20000)throw Error('Code quá lớn');byId().code=await f.text();populate();save()}catch(err){log(String(err))}finally{input.value=''}};
$('clear').onclick=()=>{board.walls=[];save();fresh();draw()};
$('preset').onclick=()=>{board=structuredClone(defaultBoard);for(const c of configs){if(wall(board,c.spawn)||key(c.spawn)===key(board.goal))c.spawn=freeSpawn()}save();fresh();draw()};
$<HTMLCanvasElement>('map').onclick=e=>{if(locked||busy)return;const rect=$('map').getBoundingClientRect();const p:Pos=[Math.floor((e.clientY-rect.top)/rect.height*board.rows),Math.floor((e.clientX-rect.left)/rect.width*board.cols)];if(p[0]<0||p[0]>=board.rows||p[1]<0||p[1]>=board.cols)return;const brush=$<HTMLSelectElement>('brush').value;const hasBot=configs.some(c=>key(c.spawn)===key(p));if(brush==='wall'){if(hasBot||key(p)===key(board.goal))return;board.walls=board.walls.some(w=>key(w)===key(p))?board.walls.filter(w=>key(w)!==key(p)):[...board.walls,p]}else if(brush==='goal'){if(hasBot||wall(board,p))return;board.goal=p}else{if(hasBot||wall(board,p)||key(p)===key(board.goal)){log('Điểm xuất phát phải là ô trống, không trùng robot hoặc đích.');return}byId().spawn=p;log('Đã đặt '+byId().name+' tại hàng '+(p[0]+1)+', cột '+(p[1]+1))}save();fresh();populate();draw()};
$('validate').onclick=async()=>{readSetup();const r=new Runtime();validator=r;const e=epoch;busy=true;syncControls();log('Đang kiểm tra bằng Python thực…');try{const c=structuredClone(byId());await r.init(c.code);if(e!==epoch)return;const b=makeBot(c);await r.tick(observe(board,[b],b,0),{});if(e===epoch)log('PASS: nạp code và 1 quyết định mẫu hợp lệ; chưa chứng minh thuật toán tối ưu.')}catch(err){if(e===epoch)log(String(err))}finally{r.stop();if(validator===r)validator=null;if(e===epoch){busy=false;syncControls()}}};
fresh();populate();draw();
