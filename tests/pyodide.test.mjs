import {test} from 'node:test';
import assert from 'node:assert/strict';
import {loadPyodide} from 'pyodide';
import {readFile} from 'node:fs/promises';
test('real WASM Python, independent memory, action and syntax errors', async()=>{
 const py=await loadPyodide();
 await py.runPythonAsync(await readFile('public/sandbox.py','utf8'));
 const prepare=py.globals.get('prepare_source'),run=py.globals.get('run_decision');
 const a=prepare('def decide(obs, memory):\n memory["n"] = memory.get("n", 0)+1\n return "FORWARD"');
 const b=prepare('def decide(obs, memory):\n memory["n"] = memory.get("n", 0)+2\n return "WAIT"');
 assert.deepEqual(JSON.parse(run(a,'{}','{}')),{action:'FORWARD',memory:{n:1}});
 assert.deepEqual(JSON.parse(run(b,'{}','{}')),{action:'WAIT',memory:{n:2}});
 assert.deepEqual(JSON.parse(run(a,'{}','{"n":1}')),{action:'FORWARD',memory:{n:2}});
 assert.throws(()=>prepare('def decide('));
 const bad=prepare('def decide(obs, memory):\n return "BAD"');assert.throws(()=>run(bad,'{}','{}'));
 for(const x of [a,b,bad,prepare,run])x.destroy();
});
