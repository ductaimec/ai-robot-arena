// A dedicated Worker per bot. Only JSON observations/memory cross the boundary.
let py,fn;
self.onmessage=async ({data:m})=>{
 try {
  if(m.type==='init'){
   importScripts('./runtime/pyodide.js');
   py=await loadPyodide({indexURL:new URL('./runtime/',self.location.href).href});
   const r=await fetch('./sandbox.py');if(!r.ok)throw Error('Missing sandbox.py');
   await py.runPythonAsync(await r.text());
   const prepare=py.globals.get('prepare_source');
   try{fn=prepare(m.code)}finally{prepare.destroy()}
   postMessage({id:m.id,ok:true});
  }else if(m.type==='tick'){
   const run=py.globals.get('run_decision');
   try{const out=run(fn,JSON.stringify(m.obs),JSON.stringify(m.memory));postMessage({id:m.id,ok:true,...JSON.parse(out)})}finally{run.destroy()}
  }
 }catch(e){postMessage({id:m.id,ok:false,error:String(e).slice(0,1000)})}
};
