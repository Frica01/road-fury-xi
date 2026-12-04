'use strict';
const fs=require('node:fs'),cp=require('node:child_process'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict');
const scope=require('./scoped.cjs');
const cfg=JSON.parse(fs.readFileSync('.github/ci/policy.json','utf8'));
const git=(...args)=>cp.execFileSync('git',args,{encoding:'utf8',maxBuffer:32*1024*1024}).trim();
const api=p=>JSON.parse(cp.execFileSync('gh',['api',p],{encoding:'utf8',maxBuffer:32*1024*1024,timeout:30000}));
const root='repos/'+cfg.repository;
const hex=s=>typeof s==='string'&&/^[0-9a-f]{40}$/.test(s);
const positive=n=>Number.isSafeInteger(n)&&n>0;
const sorted=x=>[...new Set(x)].sort();
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function requireEvidence(ok,msg){if(!ok)throw Error(msg)}
function classify(paths,rules=cfg.rules){
 const out=new Set();
 for(const p of paths){
  if(/^(?:[^/]+\.md|docs\/.+\.md|\.agents\/.+\.md|android\/README\.md)$/.test(p))continue;
  const matches=rules.filter(([pattern])=>new RegExp(pattern).test(p));
  if(!matches.length)return ['full'];
  for(const [,groups] of matches)for(const g of groups)out.add(g);
 }
 return out.has('full')?['full']:sorted(out);
}
function diff(base,head){return cp.execFileSync('git',['diff','--name-only','--no-renames','-z',base,head],{encoding:'utf8',maxBuffer:32*1024*1024}).split('\0').filter(Boolean)}
function ancestor(a,b){try{git('merge-base','--is-ancestor',a,b);return true}catch{return false}}
function workflowId(file){return api(root+'/actions/workflows/'+file).id}
function trustedRun(run,id,event){return run?.workflow_id===id&&run.event===event&&run.status==='completed'&&run.conclusion==='success'&&run.repository?.full_name===cfg.repository&&run.head_repository?.full_name===cfg.repository&&positive(run.id)&&positive(run.run_attempt)&&hex(run.head_sha)}
function jobNames(groups,prefix='SMART '){return groups.flatMap(g=>g==='android'?[prefix+'android / apk',prefix+'android / emulator']:g==='balance'?[prefix+'balance / balance']:[prefix+g])}
function goodJobs(jobs,names,attempt){return names.every(name=>jobs.filter(j=>j.name===name).length===1&&jobs.some(j=>j.name===name&&j.run_attempt===attempt&&j.status==='completed'&&j.conclusion==='success'))&&jobs.every(j=>j.status==='completed'&&['success','skipped'].includes(j.conclusion))}
function requiredJobs(groups){return ['FAST CI',...(groups.includes('full')?cfg.fullJobs.map(n=>'FULL fallback / '+n):jobNames(groups))]}
function jobsFor(run){const result=api(root+'/actions/runs/'+run.id+'/attempts/'+run.run_attempt+'/jobs?per_page=100');requireEvidence(result.total_count===result.jobs.length,'Incomplete job listing');return result.jobs}
function receiptFor(run){return downloadReceipt(run,'ci-checkout-receipt-'+run.run_attempt,'ci-checkout-receipt.json')}
function downloadReceipt(run,name,filename){
 const a=api(root+'/actions/runs/'+run.id+'/artifacts?per_page=100');
 requireEvidence(a.total_count===a.artifacts.length,'Incomplete artifact listing');
 requireEvidence(a.artifacts.filter(x=>x.name===name&&!x.expired).length===1,'Missing or expired attempt receipt');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'rf-release-'));
 try{
  cp.execFileSync('gh',['run','download',String(run.id),'--repo',cfg.repository,'--name',name,'--dir',dir],{stdio:'pipe',timeout:30000});
  return JSON.parse(fs.readFileSync(path.join(dir,filename),'utf8'));
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
}
function shape(receipt,run,tree,event){
 return receipt?.schema===4&&receipt.repository===cfg.repository&&receipt.event===event&&receipt.runId===run.id&&receipt.attempt===run.run_attempt&&receipt.tree===tree&&hex(receipt.head)&&Array.isArray(receipt.required)&&Array.isArray(receipt.groups)&&typeof receipt.full==='boolean';
}
function verifyPlan(receipt,expected){
 requireEvidence(same(receipt.required,expected),'Receipt required groups differ from recomputed diff');
 const scoped=receipt.scoped||{};
 requireEvidence(Object.keys(scoped).every(g=>scope.eligible.includes(g)&&expected.includes(g))&&(!Object.keys(scoped).length||!receipt.reuse&&!expected.includes('full')),'Unexpected scoped reuse');
 const selected=receipt.reuse?[]:expected.includes('full')?[]:expected.filter(g=>!scoped[g]);
 requireEvidence(same(receipt.groups,selected)&&receipt.full===(!receipt.reuse&&expected.includes('full')),'Receipt selection differs from required groups');
}
function verifyEvidence(run,tree,adapter,depth=0,seen=new Set()){
 requireEvidence(depth<100&&!seen.has(run.id),'Receipt chain cycle or depth exceeded');
 seen=new Set(seen).add(run.id);
 const event=run.event;
 requireEvidence(['push','pull_request','workflow_dispatch'].includes(event)&&trustedRun(run,adapter.smartId,event),'Untrusted or unsuccessful SMART run');
 if(adapter.assertLatest)adapter.assertLatest(run);
 const receipt=adapter.receipt(run);
 requireEvidence(shape(receipt,run,tree,event),'Receipt SHA/tree/attempt mismatch');
 const actual=adapter.commit(receipt.head);
 requireEvidence(actual.tree.sha===tree,'Actual checkout tree mismatch');
 if(event==='push'){
  requireEvidence(run.head_branch==='main'&&receipt.head===run.head_sha,'Not exact main push checkout');
 }else if(event==='pull_request'){
  requireEvidence(actual.parents?.length===2&&actual.parents[1].sha===run.head_sha,'PR checkout not exact tested merge');
 }else{
  requireEvidence(receipt.head===run.head_sha&&/^android-build\//.test(run.head_branch)&&['frica01','github-actions[bot]'].includes((run.actor?.login||'').toLowerCase()),'Unapproved archive dispatch checkout');
 }
 let expected=['full'],baseRun=null;
 if(receipt.base!==null){
  requireEvidence(hex(receipt.base)&&positive(receipt.baseRun?.id)&&positive(receipt.baseRun?.attempt),'Invalid cumulative base reference');
  baseRun=adapter.run(receipt.baseRun.id);
  requireEvidence(trustedRun(baseRun,adapter.smartId,'push')&&baseRun.head_branch==='main'&&baseRun.run_attempt===receipt.baseRun.attempt&&baseRun.head_sha===receipt.base,'Cumulative base changed or failed');
  requireEvidence(adapter.ancestor(receipt.base,receipt.head),'Cumulative base is not an ancestor');
  if(event==='pull_request')requireEvidence(adapter.ancestor(receipt.base,actual.parents[0].sha),'PR base is not on main ancestry');
  expected=classify(adapter.diff(receipt.base,receipt.head));
  if(receipt.scopeContract===cfg.scopeContract&&!expected.includes('full'))expected=scope.cumulative(module.exports,adapter,baseRun,receipt.head,run.id,expected);
 }else requireEvidence(receipt.baseRun===null,'Unexpected base receipt');
 verifyPlan(receipt,expected);
 const jobs=adapter.jobs(run);
 if(receipt.reuse){
  requireEvidence(event==='push'&&positive(receipt.reuse.id)&&positive(receipt.reuse.attempt)&&goodJobs(jobs,['FAST CI'],run.run_attempt),'Invalid reuse or FAST failure');
  const source=adapter.run(receipt.reuse.id);
  requireEvidence(source.run_attempt===receipt.reuse.attempt&&['pull_request','workflow_dispatch'].includes(source.event),'PR evidence attempt changed');
  const result=verifyEvidence(source,tree,adapter,depth+1,seen);
  requireEvidence(result.covered.includes('full')||(!expected.includes('full')&&expected.every(g=>result.covered.includes(g))),'PR evidence missing required groups');
  // A verified full anchor covers all code. Otherwise verify our own ancestor as well.
  if(!result.covered.includes('full')){
   requireEvidence(baseRun,'Missing cumulative base for SMART reuse');
   verifyEvidence(baseRun,adapter.commit(baseRun.head_sha).tree.sha,adapter,depth+1,seen);
  }
  return {covered:result.covered,anchor:result.anchor};
 }
 const scoped=receipt.scoped||{};
 for(const g of Object.keys(scoped)){
  requireEvidence(receipt.scopeContract===cfg.scopeContract&&baseRun,'Missing scope contract or baseline');
  const actualScope=scope.findScope(module.exports,adapter,baseRun,receipt.head,run.id,receipt.environment?.[g],g);
  requireEvidence(actualScope&&same(actualScope,scoped[g]),'Scoped '+g+' evidence cannot be reproduced');
 }
 requireEvidence(goodJobs(jobs,requiredJobs(expected.filter(g=>!scoped[g])),run.run_attempt),'Missing, failed, skipped or wrong-attempt required job');
 if(expected.includes('full'))return {covered:['full'],anchor:run.id};
 requireEvidence(baseRun,'No proven FULL baseline');
 const previous=verifyEvidence(baseRun,adapter.commit(baseRun.head_sha).tree.sha,adapter,depth+1,seen);
 return {covered:expected,anchor:previous.anchor};
}
function adapter(){
 const smartId=workflowId('smart-ci.yml');
 const commits=new Map(),runs=new Map(),receipts=new Map(),jobs=new Map();
 const memo=(map,key,load)=>{if(!map.has(key))map.set(key,load());return map.get(key)};
 // PR synthetic checkout commits may not be reachable by the local clone;
 // fetch that exact commit before verifying ancestry/diff, then confirm its API tree.
 function commit(sha){
  requireEvidence(hex(sha),'Invalid commit');
  return memo(commits,sha,()=>{const c=api(root+'/git/commits/'+sha);requireEvidence(c.sha===sha,'Commit mismatch');try{git('cat-file','-e',sha+'^{commit}')}catch{git('fetch','--no-tags','https://github.com/'+cfg.repository+'.git',sha)}
    requireEvidence(git('rev-parse',sha+'^{tree}')===c.tree.sha,'Local/API tree mismatch');return c;});
 }
 function assertLatest(r){const v=api(root+'/actions/workflows/smart-ci.yml/runs?head_sha='+r.head_sha+'&event='+r.event+'&per_page=100');requireEvidence(v.total_count===v.workflow_runs.length,'Incomplete latest run listing');const newest=v.workflow_runs.filter(x=>x.head_branch===r.head_branch).sort((a,b)=>b.id-a.id)[0];requireEvidence(newest?.id===r.id&&newest.run_attempt===r.run_attempt,'Newer run or attempt invalidates evidence');}
 return {smartId,commit,ancestor,diff,assertLatest,run:id=>memo(runs,id,()=>api(root+'/actions/runs/'+id)),receipt:r=>memo(receipts,r.id+':'+r.run_attempt,()=>receiptFor(r)),jobs:r=>memo(jobs,r.id+':'+r.run_attempt,()=>jobsFor(r))};
}
function selftest(){
 const H='a'.repeat(40),B='b'.repeat(40),P='c'.repeat(40),T='d'.repeat(40),BT='e'.repeat(40),repo=cfg.repository;
 const run=(id,sha,event='push',attempt=1)=>({id,head_sha:sha,event,run_attempt:attempt,workflow_id:9,head_branch:event==='push'?'main':'topic',status:'completed',conclusion:'success',repository:{full_name:repo},head_repository:{full_name:repo}});
 const job=(name,attempt=1)=>({name,run_attempt:attempt,status:'completed',conclusion:'success'});
 const a=run(1,B),b=run(2,H),p=run(3,P,'pull_request');
 const rec=(r,head,tree,base,baseRun,required,reuse=null)=>({schema:4,repository:repo,event:r.event,runId:r.id,attempt:r.run_attempt,head,tree,base,baseRun,required,groups:reuse||required.includes('full')?[]:required,full:!reuse&&required.includes('full'),reuse});
 const full=rec(a,B,BT,null,null,['full']),ref={id:1,attempt:1},smart=rec(b,H,T,B,ref,['audio','pwa']),pr=rec(p,H,T,B,ref,['audio','pwa']);
 const data={runs:{1:a,2:b,3:p},receipts:{1:full,2:smart,3:pr},jobs:{1:requiredJobs(['full']).map(n=>job(n)),2:requiredJobs(['audio','pwa']).map(n=>job(n)),3:requiredJobs(['audio','pwa']).map(n=>job(n))}};
 const make=()=>({smartId:9,run:id=>data.runs[id],receipt:r=>data.receipts[r.id],jobs:r=>data.jobs[r.id],commit:s=>({tree:{sha:s===B?BT:T},parents:[{sha:B},{sha:P}]}),ancestor:(x,y)=>x===B,diff:()=>['src/mount-voice.js']});
 assert.equal(verifyEvidence(b,T,make()).anchor,1);
 for(const [files,groups] of [[['README.md'],[]],[['tools/deploy.py'],['docker']],[['styles/refined.css'],['pwa','ui']],[['src/mount-voice.js','styles/refined.css'],['audio','pwa','ui']],[['unknown.js'],['full']],[['src/game.js'],['full']],[['android/app/build.gradle'],['full']]]){
  const x=make();x.diff=()=>files;data.receipts[2]=rec(b,H,T,B,ref,groups);data.jobs[2]=requiredJobs(groups).map(n=>job(n));assert(verifyEvidence(b,T,x).anchor);
 }
 data.receipts[2]=smart;data.jobs[2]=requiredJobs(['audio','pwa']).map(n=>job(n));
 data.receipts[2]={...smart,groups:[],reuse:{id:3,attempt:1}};data.jobs[2]=[job('FAST CI')];assert.equal(verifyEvidence(b,T,make()).anchor,1);
 for(const change of [()=>data.receipts[3]={...pr,tree:BT},()=>data.receipts[3]={...pr,attempt:2},()=>data.runs[3]={...p,conclusion:'cancelled'},()=>data.jobs[3]=[job('FAST CI')],()=>data.jobs[3]=data.jobs[3].map(x=>({...x,run_attempt:2})),()=>data.runs[3]={...p,workflow_id:99},()=>data.receipts[3]=null,()=>data.runs[1]={...a,conclusion:'failure'}]){
  const original=JSON.parse(JSON.stringify(data));change();assert.throws(()=>verifyEvidence(b,T,make()));Object.assign(data,original);
 }
 data.receipts[2]=smart;data.jobs[2]=[job('FAST CI'),job('SMART audio'),{...job('SMART pwa'),conclusion:'skipped'}];assert.throws(()=>verifyEvidence(b,T,make()));
 assert(!goodJobs([job('FAST CI')],requiredJobs(['full']),1));
 assert.throws(()=>verifyEvidence(b,BT,make()));
 console.log('PASS V4.6 recursive evidence: docs/docker/UI/audio/mixed, same-tree reuse, FULL, exact run/attempt, failed/skipped/missing/expired/unknown rejected');
}
module.exports={cfg,git,api,root,hex,positive,same,sorted,classify,diff,ancestor,workflowId,trustedRun,goodJobs,requiredJobs,jobsFor,receiptFor,downloadReceipt,verifyEvidence,adapter,selftest};
