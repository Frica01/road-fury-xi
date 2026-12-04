import * as api from '../src/performance.js';
function testSectors(api){
 const check=(v,m)=>{if(!v)throw Error(m)},events=[],chunks=new Map(),create=z=>({z,visible:true,disposed:false});
 for(let z=-100;z<500;z+=10)chunks.set(z,create(z));
 const mgr=api.createSectorBatches({assemble:(members,key)=>{check(members.length===3&&members.every((m,i)=>m.z===key+i*10&&m.visible&&!m.disposed),"source order");members.forEach(m=>m.visible=false);events.push(['make',key]);return {members,sources:members.length*4,meshes:4};},release:e=>{check(e.members.every(m=>!m.visible&&!m.disposed),"restore before eviction");e.members.forEach(m=>m.visible=true);events.push(['release',e.members[0].z]);}});
 let count=0;for(let i=0;i<60;i++){let n=mgr.sync(chunks,1);check(n<=1,"per callback budget");count+=n;}
 const first=mgr.report();check(first.sectors===19&&first.sources===228&&first.meshes===76&&first.avoided===152,"60 chunk fixture");
 check(count===19&&mgr.sync(chunks,1)===0,"stable no rebuild");
 for(let i=0;i<300;i++){let z=-100+i*10,o=chunks.get(z);mgr.invalidate(z);check(o.visible,"source restored");o.disposed=true;chunks.delete(z);chunks.set(z+600,create(z+600));mgr.sync(chunks,1);let a=mgr.report();check(a.sectors<=20&&a.avoided===a.sectors*8,"bounded");}
 const steady=mgr.report();mgr.clear();const end=mgr.report();check(end.sectors===0&&end.attempted===0&&end.built===end.released&&[...chunks.values()].every(o=>o.visible),"menu clear");
 const fail=api.createSectorBatches({assemble:()=>null,release:()=>{throw Error("failed assembly released");}});fail.sync(chunks,100);check(fail.report().failed>0&&fail.sync(chunks,100)===0,"no repeated failed merge");fail.clear();
 return {first,steady,end,events:events.length};
}
console.log(JSON.stringify(testSectors(api)));
console.log('PASS GPU I fixed-sector coverage, streaming bound and disposal lifecycle');

function gpu2Checks(api){
 const check=(v,m)=>{if(!v)throw Error(m)},chunks=new Map(Array.from({length:100},(_,i)=>[i*10,{z:i*10}]));let builds=0,releases=0;
 const m=api.createSectorBatches({assemble:(members,k)=>{builds++;return {members,sources:12,meshes:4}},release:e=>{releases++;}});
 m.sync(chunks,100);const a=m.report();for(let i=0;i<10000;i++)check(m.sync(chunks,1)===0,"stable");const b=m.report();check(b.fastHits-a.fastHits===10000&&b.scans===a.scans&&b.built===a.built,"no stable rebuild");
 chunks.set(20,{z:20});m.sync(chunks,0);check(releases===1&&m.report().sectors===a.sectors-1,"replace same key invalidates at zero budget");m.sync(chunks,1);check(m.report().sectors===a.sectors,"replacement rebuild");m.clear();check(builds===releases,"all released");
 let clock=0,calls=0,triangles=0;const shadow={render(){calls+=2;triangles+=18;clock+=3;}},scene={render(){shadow.render();calls+=5;triangles+=70;clock+=7;}},post={render(){calls++;triangles+=2;clock++;}};
 const originals=[scene.render,shadow.render,post.render],read=()=>({calls,triangles}),targets=[{name:'scene',target:scene},{name:'shadow',target:shadow,nested:true},{name:'post',target:post}];
 const result=api.measureRenderCalls(targets,read,()=>clock,()=>{scene.render();post.render();});
 check(result.passes[0].calls===7&&result.passes[0].triangles===88&&result.passes[0].cpuMs===10&&result.passes[1].calls===2&&result.passes[2].calls===1,"inclusive counts");
 check([scene,shadow,post].every((o,i)=>o.render===originals[i]),"restore after pass");let thrown=false;try{api.measureRenderCalls(targets,read,()=>clock,()=>{scene.render();throw Error('fixture');});}catch{thrown=true;}check(thrown&&[scene,shadow,post].every((o,i)=>o.render===originals[i]),"restore on exception");
 return {stableFastHits:b.fastHits-a.fastHits,scans:b.scans-a.scans,builds,releases,passFixture:result.passes};
}
console.log(JSON.stringify(gpu2Checks(api)));
console.log('PASS GPU II stable topology, replacement invalidation and temporary pass restoration');
