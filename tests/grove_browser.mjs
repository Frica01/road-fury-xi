// Actual existing Babylon.js runtime and ordinary public driving. Software WebGL2 only.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdirSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const out=process.env.RF_GROVE_EVIDENCE||'artifacts/grove';mkdirSync(out,{recursive:true});
const report={renderer:null,normal:[],cases:[],pixelDiffs:[],errors:[],failures:[],lifecycle:null,softwareWebGL:true};
const save=()=>writeFileSync(join(out,'report.json'),JSON.stringify(report,null,2));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const profile=mkdtempSync(join(tmpdir(),'rf-grove-'));const server=spawn('python3',['-m','http.server','18763','--bind','127.0.0.1'],{stdio:'ignore'});
const chrome=spawn(process.env.CHROME_BIN||'google-chrome',['--headless=new','--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--remote-debugging-port=18764','--user-data-dir='+profile,'about:blank'],{stdio:['ignore','ignore','pipe']});
let stderr='';chrome.stderr.on('data',x=>{stderr=(stderr+x).slice(-300000);});
let ws,seq=0;const pending=new Map();
const cdp=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq;const t=setTimeout(()=>{pending.delete(id);reject(Error('CDP timeout '+method));},100000);pending.set(id,{resolve:x=>{clearTimeout(t);resolve(x);},reject:x=>{clearTimeout(t);reject(x);}});ws.send(JSON.stringify({id,method,params}));});
async function ev(expression){const r=await cdp('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,userGesture:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;}
async function until(fn,ms=90000){const end=Date.now()+ms;while(Date.now()<end){try{const a=await fn();if(a)return a;}catch{}await sleep(100);}throw Error('condition timeout '+String(fn).slice(0,140));}
async function shot(name){const r=await cdp('Page.captureScreenshot',{format:'png',captureBeyondViewport:false,fromSurface:true});writeFileSync(join(out,name+'.png'),Buffer.from(r.data,'base64'));return r.data;}
async function touch(id,hold=false){const p=await ev("(()=>{const r=document.querySelector('#"+id+"').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()");await cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...p,id:0}]});if(!hold)await cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
const ready=()=>ev("typeof soulMetrics==='function'&&!document.querySelector('#start').disabled");
const metrics=()=>ev('soulMetrics()');
async function open(query=''){await cdp('Page.navigate',{url:'http://127.0.0.1:18763/src/soul/index.html'+query});await until(ready,90000);const m=await metrics();report.lastBoot=m;save();assert.equal(m.engine,2);assert.ok(m.grove.ready&&m.grove.shaderReady,m.grove.error);return m;}
const diffExpr="async ([a,b])=>{const pixels=async s=>{const im=await createImageBitmap(await(await fetch('data:image/png;base64,'+s)).blob());const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const x=c.getContext('2d');x.drawImage(im,0,0);im.close();return x.getImageData(0,Math.floor(c.height*.18),c.width,Math.floor(c.height*.64)).data;};const x=await pixels(a),y=await pixels(b);let n=0;for(let i=0;i<x.length;i+=4)if(Math.abs(x[i]-y[i])+Math.abs(x[i+1]-y[i+1])+Math.abs(x[i+2]-y[i+2])>24)n++;return n/(x.length/4);}";
const diff=(a,b)=>ev('('+diffExpr+')('+JSON.stringify([a,b])+')');
const p95=a=>[...a].sort((x,y)=>x-y)[Math.floor((a.length-1)*.95)];
try{
 await until(async()=>{const r=await fetch('http://127.0.0.1:18764/json/version');return r.ok;},15000);
 await until(async()=>{const r=await fetch('http://127.0.0.1:18763/src/soul/index.html');return r.ok;},15000);
 const targets=await(await fetch('http://127.0.0.1:18764/json/list')).json();ws=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);
 await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject;});
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);if(p){pending.delete(m.id);m.error?p.reject(Error(JSON.stringify(m.error))):p.resolve(m.result);}}else if(m.method==='Runtime.exceptionThrown')report.errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);else if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')report.errors.push(m.params.args.map(x=>x.value??x.description).join(' '));};
 await cdp('Page.enable');await cdp('Runtime.enable');
 await cdp('Emulation.setDeviceMetricsOverride',{width:844,height:390,deviceScaleFactor:1,mobile:true});
 await cdp('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
 const initial=await open();report.initial=initial;report.renderer=await ev("(()=>{const gl=document.querySelector('#view').getContext('webgl2'),e=gl.getExtension('WEBGL_debug_renderer_info');return {version:gl.getParameter(gl.VERSION),renderer:e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),width:gl.drawingBufferWidth,height:gl.drawingBufferHeight};})()");
 assert.ok(/SwiftShader/i.test(report.renderer.renderer),report.renderer.renderer);
 assert.equal(await ev("typeof groveQA==='undefined'&&typeof worldQA==='undefined'"),true);
 await shot('grove-lobby');await touch('start');await until(()=>ev("soulMetrics().mode==='race'"),90000);await touch('boost',true);
 for(const [name,d] of [['approach',275],['forest',330],['exit',420]]){
  await until(()=>ev('soulMetrics().player?.d>='+d),90000);const before=await metrics();await shot('normal-'+name);const after=await metrics();report.normal.push({name,before,after});save();
 }
 await cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await touch('pause');await until(()=>ev("soulMetrics().mode==='paused'"),10000);report.paused=await metrics();
 await touch('again');await until(()=>ev("soulMetrics().mode==='race'"),90000);report.restart=await metrics();assert.equal(report.restart.meshes,initial.meshes);assert.equal(report.restart.materials,initial.materials);
 await open('?qa=1');await touch('start');await until(()=>ev("soulMetrics().mode==='race'"),90000);
 const imgs={};for(const [label,on] of [['A',false],['B',true],['A-return',false]]){
  const cases=[];for(const d of [280,335,415])for(const t of [1,4]){
   const q=await ev('groveQA('+[on,d,t].join(',')+')');cases.push(q);imgs[label+':'+d+':'+t]=await shot('grove-'+label+'-'+d+'-'+t);
   assert.equal(q.grove.enabled,on);assert.equal(q.grove.activeMeshes,on?5:0);assert.ok(q.grove.clearance>=.3&&q.grove.shaderReady);assert.equal(q.grove.triangles,70892);
  }
  await ev('groveQA('+[on,335,1].join(',')+')');const raf=await ev('groveFrames(60)');assert.equal(raf.length,60);assert.ok(raf.every(x=>Number.isFinite(x)&&x>0));report.cases.push({label,cases,raf,p95:p95(raf)});save();
 }
 for(const d of [280,335,415])for(const t of [1,4]){
  const AB=await diff(imgs['A:'+d+':'+t],imgs['B:'+d+':'+t]),AA=await diff(imgs['A:'+d+':'+t],imgs['A-return:'+d+':'+t]);report.pixelDiffs.push({d,t,AB,AA});if(AA>=.005)report.failures.push('static return '+d+'/'+t);
 }
 const mid=report.pixelDiffs.filter(x=>x.d===335);if(mid.some(x=>x.AB<=.01))report.failures.push('forest not visibly different');
 const motion=await diff(imgs['B:335:1'],imgs['B:335:4']);report.motion=motion;if(motion<=.001)report.failures.push('dynamic pixels insufficient');
 const a=report.cases[0],b=report.cases[1],r=report.cases[2];if(b.p95>Math.max(a.p95,r.p95)*1.30+12)report.failures.push('relative software RAF budget exceeded');
 assert.equal(new Set(report.cases.flatMap(x=>x.cases.map(q=>[q.meshes,q.materials,q.textures].join(',')))).size,1);
 for(let i=0;i<a.cases.length;i++){assert.deepEqual(a.cases[i].camera,b.cases[i].camera);assert.deepEqual(a.cases[i].player,b.cases[i].player);assert.deepEqual(a.cases[i].camera,r.cases[i].camera);}
 report.lifecycle=await ev('groveDisposeQA()');for(const k of ['meshes','materials','textures'])assert.equal(report.lifecycle.before[k]-report.lifecycle.after[k],5,k);
 report.glError=await ev("document.querySelector('#view').getContext('webgl2').getError()");assert.equal(report.glError,0);
 assert.equal(report.errors.length,0,JSON.stringify(report.errors));
 if(report.failures.length)throw Error(report.failures.join('; '));
}catch(e){report.failures.push(String(e.stack||e));process.exitCode=1;}
finally{save();writeFileSync(join(out,'chrome-stderr.txt'),stderr);ws?.close();chrome.kill('SIGTERM');server.kill('SIGTERM');await sleep(300);try{rmSync(profile,{recursive:true,force:true});}catch{}}
