import type {Observation} from './core.ts';
export class Runtime{
 private worker:Worker;private seq=0;private pending=new Map<number,{resolve:(v:any)=>void;reject:(e:Error)=>void;timer:number}>();
 constructor(){
  this.worker=new Worker(new URL('robot-worker.js',new URL(import.meta.env.BASE_URL,location.href)));
  this.worker.onmessage=e=>{const p=this.pending.get(e.data.id);if(!p)return;clearTimeout(p.timer);this.pending.delete(e.data.id);if(e.data.ok)p.resolve(e.data);else p.reject(Error(e.data.error))};
  this.worker.onerror=e=>{this.stop(e.message||'Worker error')};
 }
 private request(data:object,ms:number):Promise<any>{return new Promise((resolve,reject)=>{
  const id=++this.seq;const timer=window.setTimeout(()=>{this.stop('TIMEOUT – thuật toán vượt giới hạn')},ms);
  this.pending.set(id,{resolve,reject,timer});this.worker.postMessage({...data,id});
 })}
 init(code:string){return this.request({type:'init',code},60000)}
 tick(obs:Observation,memory:Record<string,unknown>){return this.request({type:'tick',obs,memory},700)}
 stop(reason='Đã dừng'){this.worker.terminate();for(const p of this.pending.values()){clearTimeout(p.timer);p.reject(Error(reason))}this.pending.clear()}
}
