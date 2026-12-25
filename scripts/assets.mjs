import {mkdir,copyFile} from 'node:fs/promises';
const names=['pyodide.js','pyodide.asm.js','pyodide.asm.wasm','python_stdlib.zip','pyodide-lock.json'];
await mkdir('public/runtime',{recursive:true});
for(const n of names) await copyFile('node_modules/pyodide/'+n,'public/runtime/'+n);
