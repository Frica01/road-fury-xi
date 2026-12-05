// Presentation only. No authority over simulation, saves or QA hooks.
import {nativeRaceMount,nativeRaceMap} from './native-race-matrix.js';
export function localQA(location){return ['127.0.0.1','localhost','[::1]'].includes(location.hostname)&&new URLSearchParams(location.search).get('qa')==='1';}
export function publicEngineEligible(s){return !!(s.running&&!s.online&&!s.paused&&!s.finished&&!s.hidden&&!s.career&&!s.practice&&!s.tainted&&s.raceType==='free'&&nativeRaceMap(s.map)&&nativeRaceMount(s.mount)&&s.outfit==='classic'&&s.camera==='chase');}
export function createEngineAccess({open,restore,status,now=()=>performance.now(),timeout=30000}){
 let preference='three',active=null,pending=null,failed=false,tier=null,started=0;
 function release(){
  if(pending)pending.cancelled=true;
  const old=active;active=null;tier=null;
  if(old){old.canvas.removeEventListener('webglcontextlost',lost);try{old.show(false);old.dispose();}catch(e){console.warn('Babylon disposal',e);}}
  restore();
 }
 function fail(){failed=true;release();status('fallback');}
 function lost(e){e.preventDefault();fail();}
 function setPreference(value){const next=value==='babylon'?'babylon':'three';if(next!==preference){release();failed=false;preference=next;}status(preference==='three'?'three':failed?'fallback':'standby');}
 function stop(){release();status(preference==='three'?'three':failed?'fallback':'standby');}
 function tick(eligible,quality,frame){
  if(preference!=='babylon'||failed||!eligible){if(active||pending&&!pending.cancelled)release();status(preference==='three'?'three':failed?'fallback':'standby');return false;}
  if(!active){
   if(!pending){const request={cancelled:false,at:now()};pending=request;status('loading');
    Promise.resolve().then(open).then(lab=>{if(request.cancelled||failed||preference!=='babylon'){try{lab.dispose();}finally{restore();}return;}active=lab;started=now();lab.canvas.addEventListener('webglcontextlost',lost);},()=>{if(!request.cancelled)fail();}).catch(()=>{if(!request.cancelled)fail();}).finally(()=>{if(pending===request)pending=null;});
   }else if(!pending.cancelled&&now()-pending.at>timeout)fail();
   return false;
  }
  try{
   if(tier!==quality){active.setNative(quality);active.setWorld(true);active.setLighting(quality);active.setMotion(quality);active.setOptimization(true);tier=quality;started=now();}
   const report=active.draw(frame());
   if(!active.ready()||!(report.activeIndices>0)){active.show(false);if(now()-started>timeout)fail();else status('loading');return false;}
   active.show(true);status('babylon');return true;
  }catch(e){console.warn('Babylon access fallback',e);fail();return false;}
 }
 return {setPreference,stop,tick};
}
