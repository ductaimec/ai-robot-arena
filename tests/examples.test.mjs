import test from 'node:test';
import assert from 'node:assert/strict';
import {loadPyodide} from 'pyodide';
import {readFile} from 'node:fs/promises';
import {defaultBots} from '../src/examples.ts';
import {makeBot,defaultBoard,observe,advance} from '../src/core.ts';
test('both sample Python programs on default maze',async()=>{
 const py=await loadPyodide();
 await py.runPythonAsync(await readFile('public/sandbox.py','utf8'));
 const prepare=py.globals.get('prepare_source'),run=py.globals.get('run_decision');
 const configs=defaultBots();
 for(let i=0;i<2;i++)assert.equal(configs[i].code,await readFile(i?'examples/robot2_bfs.py':'examples/robot1_goal.py','utf8'));
 for(const group of [[configs[0]],[configs[1]],configs,[{...configs[0],spawn:[11,2]},{...configs[1],spawn:[2,2]}],[{...configs[0],spawn:[1,1]},{...configs[1],spawn:[12,1]}]]){
  const bots=group.map(makeBot),fns=bots.map(b=>prepare(b.config.code));
  for(let tick=1;tick<=500&&bots.some(b=>b.status==='active');tick++){
   const actions={};
   bots.forEach((b,i)=>{if(b.status!=='active')return;const result=JSON.parse(run(fns[i],JSON.stringify(observe(defaultBoard,bots,b,tick-1)),JSON.stringify(b.memory)));actions[b.config.id]=result.action;b.memory=result.memory});
   advance(defaultBoard,bots,actions,tick);
  }
  console.log(bots.map(b=>({name:b.config.name,status:b.status,finish:b.finish,moves:b.moves,blocked:b.blocked,pos:b.pos})));
  assert.ok(bots.every(b=>b.status==='finished'));
  fns.forEach(f=>f.destroy());
 }
 prepare.destroy();run.destroy();
});
