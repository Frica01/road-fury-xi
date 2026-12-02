
import {summarizeTiming} from './performance.js';

// Explicitly opt-in, isolated native API experiment. Never imports Three.js,
// switches the game's renderer, touches save data, or transmits results.
const profiles=Object.freeze({light:Object.freeze({width:640,height:360,grid:32,warmup:3,samples:16}),heavy:Object.freeze({width:1280,height:720,grid:64,warmup:3,samples:16})});
export function labProfile(id){return {...(Object.hasOwn(profiles,id)?profiles[id]:profiles.light)};}
function check(signal){if(signal?.aborted)throw new Error('cancelled');}
function bounded(promise,signal,ms=8000,late=()=>{}){
 return new Promise((resolve,reject)=>{
  let done=false,timer;
  const finish=(fn,value)=>{if(done)return;done=true;clearTimeout(timer);signal?.removeEventListener('abort',abort);fn(value);};
  const abort=()=>finish(reject,new Error('cancelled'));
  timer=setTimeout(()=>finish(reject,new Error('timeout')),ms);
  signal?.addEventListener('abort',abort,{once:true});
  if(signal?.aborted)abort();
  Promise.resolve(promise).then(v=>{if(done){try{late(v);}catch{}return;}finish(resolve,v);},e=>finish(reject,e));
 });
}
const reason=e=>String(e?.message||e||'unknown').slice(0,200);
export async function probeWebGPU({secure=globalThis.isSecureContext,gpu=globalThis.navigator?.gpu,signal}={}){
 if(!secure)return {status:'insecure-context'};
 if(!gpu||typeof gpu.requestAdapter!=='function')return {status:'unsupported'};
 try{
  check(signal);const adapter=await bounded(gpu.requestAdapter({powerPreference:'high-performance'}),signal);
  if(!adapter)return {status:'no-adapter'};
  return {status:'adapter-ready',timestampQuery:!!adapter.features?.has('timestamp-query'),adapter};
 }catch(e){return {status:signal?.aborted?'cancelled':reason(e)==='timeout'?'timeout':'adapter-failed'};}
}
const vs=(grid)=>`#version 300 es
precision highp float;
out vec2 uv;flat out float shade;
void main(){vec2 q[6]=vec2[6](vec2(0,0),vec2(1,0),vec2(0,1),vec2(0,1),vec2(1,0),vec2(1,1));
 vec2 cell=vec2(float(gl_InstanceID % ${grid}),float(gl_InstanceID / ${grid}));
 uv=q[gl_VertexID];shade=float(gl_InstanceID % 17)/16.0;
 vec2 p=(cell+uv*.86+.07)/float(${grid})*2.0-1.0;gl_Position=vec4(p,0,1);}`;
const fs=`#version 300 es
precision highp float;
in vec2 uv;flat in float shade;out vec4 color;
void main(){float glow=.35+.65*pow(max(0.0,1.0-length(uv-.5)),2.0);color=vec4(vec3(.12+.5*shade,.25+.3*uv.x,.65+.2*uv.y)*glow,1.0);}`;
const wgsl=grid=>`
struct VOut { @builtin(position) position:vec4<f32>, @location(0) uv:vec2<f32>, @location(1) @interpolate(flat) shade:f32 };
@vertex fn vs(@builtin(vertex_index) v:u32,@builtin(instance_index) i:u32)->VOut{
 var q=array<vec2<f32>,6>(vec2<f32>(0,0),vec2<f32>(1,0),vec2<f32>(0,1),vec2<f32>(0,1),vec2<f32>(1,0),vec2<f32>(1,1));
 var o:VOut;let cell=vec2<f32>(f32(i% ${grid}u),f32(i/ ${grid}u));o.uv=q[v];o.shade=f32(i%17u)/16.0;
 let p=(cell+o.uv*.86+.07)/f32(${grid})*2.0-1.0;o.position=vec4<f32>(p,0,1);return o;
}
@fragment fn fs(o:VOut)->@location(0) vec4<f32>{
 let glow=.35+.65*pow(max(0.0,1.0-length(o.uv-vec2<f32>(.5))),2.0);
 return vec4<f32>(vec3<f32>(.12+.5*o.shade,.25+.3*o.uv.x,.65+.2*o.uv.y)*glow,1.0);
}`;
async function measure(draw,profile,signal){
 const submit=[],complete=[];
 const start=performance.now();
 for(let i=0;i<profile.warmup+profile.samples;i++){
  check(signal);if(performance.now()-start>12000)throw Error('timeout');
  // Yield to the browser between samples; the measured interval excludes this yield.
  await bounded(new Promise(r=>setTimeout(r,0)),signal);
  const t=performance.now();const work=draw();const submitted=performance.now();
  await bounded(work,signal);const end=performance.now();
  if(i>=profile.warmup){submit.push(submitted-t);complete.push(end-t);}
 }
 return {status:'measured',submitMs:summarizeTiming(submit),completionMs:summarizeTiming(complete)};
}
async function webgl(profile,signal){
 const canvas=document.createElement('canvas');canvas.width=profile.width;canvas.height=profile.height;
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:false,depth:false,stencil:false,powerPreference:'high-performance'});
 if(!gl)return {status:'unsupported'};
 let program,vertex,fragment,texture,framebuffer,vao,sync;
 const shader=(type,source)=>{const s=gl.createShader(type);if(!s)throw Error('shader allocation');gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const log=gl.getShaderInfoLog(s);gl.deleteShader(s);throw Error(log||'shader compile');}return s;};
 try{
  check(signal);vertex=shader(gl.VERTEX_SHADER,vs(profile.grid));fragment=shader(gl.FRAGMENT_SHADER,fs);
  program=gl.createProgram();gl.attachShader(program,vertex);gl.attachShader(program,fragment);gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program)||'program link');
  vao=gl.createVertexArray();gl.bindVertexArray(vao);gl.useProgram(program);
  texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,profile.width,profile.height);
  framebuffer=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,framebuffer);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0);
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('framebuffer incomplete');
  gl.viewport(0,0,profile.width,profile.height);gl.clearColor(.02,.03,.05,1);
  const draw=()=>{check(signal);if(gl.isContextLost())throw Error('context lost');gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArraysInstanced(gl.TRIANGLES,0,6,profile.grid**2);
   sync=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);if(!sync)throw Error('fence unavailable');gl.flush();
   return new Promise((resolve,reject)=>{const poll=()=>{if(signal?.aborted||gl.isContextLost()||!sync){reject(Error('cancelled or context lost'));return;}
    const state=gl.clientWaitSync(sync,0,0);if(state===gl.ALREADY_SIGNALED||state===gl.CONDITION_SATISFIED){gl.deleteSync(sync);sync=null;resolve();}else if(state===gl.WAIT_FAILED){reject(Error('fence failed'));}else setTimeout(poll,0);};poll();});
  };
  const result=await measure(draw,profile,signal);
  // An interior pixel of the first tile must differ from the clear color.
  const rgba=new Uint8Array(4);gl.readPixels(Math.floor(profile.width/profile.grid/2),Math.floor(profile.height/profile.grid/2),1,1,gl.RGBA,gl.UNSIGNED_BYTE,rgba);
  if(gl.getError()!==gl.NO_ERROR||rgba[2]<50||rgba[3]!==255)throw Error('render verification failed');
  return {...result,verified:true};
 }catch(e){return {status:signal?.aborted?'cancelled':'failed',reason:reason(e)};}
 finally{if(sync){gl.deleteSync(sync);sync=null;}if(vao)gl.deleteVertexArray(vao);if(framebuffer)gl.deleteFramebuffer(framebuffer);if(texture)gl.deleteTexture(texture);if(program)gl.deleteProgram(program);if(vertex)gl.deleteShader(vertex);if(fragment)gl.deleteShader(fragment);gl.getExtension('WEBGL_lose_context')?.loseContext();canvas.width=canvas.height=1;}
}
async function webgpu(profile,signal){
 const probe=await probeWebGPU({signal});
 if(!probe.adapter)return probe;
 let device,target,readback,scope=false,lost=false,uncaptured=false;
 try{
  device=await bounded(probe.adapter.requestDevice(),signal,8000,d=>d?.destroy());
  device.lost.then(()=>{lost=true;});
  device.addEventListener('uncapturederror',e=>{uncaptured=true;e.preventDefault();});
  device.pushErrorScope('validation');scope=true;
  const module=device.createShaderModule({code:wgsl(profile.grid)});
  const pipeline=await bounded(device.createRenderPipelineAsync({layout:'auto',vertex:{module,entryPoint:'vs'},fragment:{module,entryPoint:'fs',targets:[{format:'rgba8unorm'}]},primitive:{topology:'triangle-list'}}),signal);
  target=device.createTexture({size:[profile.width,profile.height],format:'rgba8unorm',usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC});
  const view=target.createView();
  const draw=()=>{check(signal);if(lost||uncaptured)throw Error('device lost or validation error');
   const encoder=device.createCommandEncoder(),pass=encoder.beginRenderPass({colorAttachments:[{view,clearValue:{r:.02,g:.03,b:.05,a:1},loadOp:'clear',storeOp:'store'}]});
   pass.setPipeline(pipeline);pass.draw(6,profile.grid**2);pass.end();device.queue.submit([encoder.finish()]);return device.queue.onSubmittedWorkDone();
  };
  const result=await measure(draw,profile,signal);
  readback=device.createBuffer({size:256,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});
  const encoder=device.createCommandEncoder();encoder.copyTextureToBuffer({texture:target,origin:[Math.floor(profile.width/profile.grid/2),Math.floor(profile.height/profile.grid/2),0]},{buffer:readback,bytesPerRow:256},[1,1,1]);device.queue.submit([encoder.finish()]);
  await bounded(readback.mapAsync(GPUMapMode.READ),signal);const rgba=new Uint8Array(readback.getMappedRange()).slice(0,4);readback.unmap();
  const validation=await bounded(device.popErrorScope(),signal);scope=false;
  if(validation||lost||uncaptured||rgba[2]<50||rgba[3]!==255)throw Error(validation?.message||'render verification failed');
  return {...result,verified:true,timestampQuerySupported:probe.timestampQuery};
 }catch(e){return {status:signal?.aborted?'cancelled':'failed',reason:reason(e),timestampQuerySupported:probe.timestampQuery};}
 finally{if(scope&&device)try{device.popErrorScope().catch(()=>{});}catch{}if(readback)readback.destroy();target?.destroy();device?.destroy();}
}
export async function runGraphicsLab(id='light',{signal,onPhase=()=>{},reverse=false}={}){
 const profile=labProfile(id),report={schema:1,kind:'synthetic-native-api-not-game-fps',profile,instances:profile.grid**2,triangles:profile.grid**2*2,order:reverse?['webgpu','webgl2']:['webgl2','webgpu'],webgl2:{status:'not-run'},webgpu:{status:'not-run'}};
 for(const key of report.order){if(signal?.aborted)break;onPhase(key);try{report[key]=await (key==='webgl2'?webgl:webgpu)(profile,signal);}catch(e){report[key]={status:signal?.aborted?'cancelled':'failed',reason:reason(e)};}}
 report.cancelled=!!signal?.aborted;return report;
}
