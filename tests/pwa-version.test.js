// Run: node tests/pwa-version.test.js
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const code=fs.readFileSync(path.join(__dirname,'..','sw.js'),'utf8');
const base='https://example.test/exercise-timer/';
const lists=['index.html','pwa.js','manifest.webmanifest'];
const maps=new Map(), network=new Map();
const key=k=>typeof k==='string'?k:k.url;
const caches={
 async open(n){if(!maps.has(n))maps.set(n,new Map());const m=maps.get(n);return {
  async match(k){const r=m.get(key(k));return r&&r.clone();},
  async put(k,r){m.set(key(k),r.clone());}
 };},
 async delete(n){return maps.delete(n);},async keys(){return [...maps.keys()];}
};
let windows=[{id:'a',url:base}];
function publish(v,missing){
 network.set(base+'version.json',JSON.stringify({version:v,files:lists}));
 for(const f of lists){const u=base+'releases/v'+v+'/'+f;if(f===missing)network.delete(u);else network.set(u,f==='index.html'?'<html data-pwa-version="'+v+'">':v+' '+f);}
 network.set(base+'index.html','network latest '+v);
}
function boot(){
 const handlers={};
 const self={location:{href:base+'sw.js'},clients:{claim:async()=>{},matchAll:async()=>windows},addEventListener:(n,fn)=>handlers[n]=fn};
 const fetch=async i=>{const u=key(i);return network.has(u)?new Response(network.get(u),{status:200}):new Response('missing',{status:404});};
 vm.runInNewContext(code,{self,caches,URL,Response,fetch,AbortController,setTimeout,clearTimeout,console});
 return {
  async event(n){let p;handlers[n]({waitUntil:x=>p=x});await p;},
  async message(type,expected){let p,out;handlers.message({data:{type,expected},source:windows[0],ports:[{postMessage:x=>out=x}],waitUntil:x=>p=x});await p;return out;},
  async page(){let p;handlers.fetch({request:{url:base,method:'GET',mode:'navigate'},respondWith:x=>p=x});return (await p).text();}
 };
}
(async()=>{
 publish('1.92');let w=boot();await w.event('install');await w.event('activate');
 assert.match(await w.page(),/1\.92/);
 publish('1.93');assert.equal((await w.message('PWA_STATUS')).available,true);
 assert.match(await w.page(),/1\.92/);
 // New worker execution and install must not promote the new release.
 w=boot();await w.event('install');assert.equal((await w.message('PWA_STATUS')).current,'1.92');assert.match(await w.page(),/1\.92/);
 publish('1.93','pwa.js');let reply=await w.message('PWA_UPDATE','1.93');assert.equal(reply.ok,false);assert.match(await w.page(),/1\.92/);
 publish('1.93');windows.push({id:'b',url:base+'?tab=2'});reply=await w.message('PWA_UPDATE','1.93');assert.equal(reply.ok,false);assert.match(await w.page(),/1\.92/);
 windows.pop();reply=await w.message('PWA_UPDATE','1.92');assert.equal(reply.ok,false);
 reply=await w.message('PWA_UPDATE','1.93');assert.equal(reply.ok,true);assert.equal(reply.changed,true);assert.match(await w.page(),/1\.93/);
 w=boot();assert.equal((await w.message('PWA_STATUS')).current,'1.93');
 network.delete(base+'version.json');let s=await w.message('PWA_STATUS');assert.equal(s.offline,true);assert.match(await w.page(),/1\.93/);
 assert.ok(maps.has('exercise-timer-managed:release:1.92'),'Previous release must remain cached');
 console.log('PASS: initial install, automatic check, version pin after restart, failed download, multi-window safeguard, changed latest, explicit update, offline access, previous release retention');
})().catch(e=>{console.error(e);process.exitCode=1;});
