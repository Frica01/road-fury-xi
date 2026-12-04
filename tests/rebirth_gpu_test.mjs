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
