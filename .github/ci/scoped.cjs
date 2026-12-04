'use strict';
// V4.7 initial isolated pilot. Only Balance has a hermetic, reviewed closure.
// Browser/Android/Docker environment equivalence is not yet established.
const cp=require('node:child_process'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const config=JSON.parse(fs.readFileSync(path.join(__dirname,'scope-contracts.json'),'utf8'));
const contract=config.contract,groups=config.groups,eligible=Object.keys(groups).filter(g=>groups[g].mode==='isolated').sort();
const sha256=b=>crypto.createHash('sha256').update(b).digest('hex');
const run=(cmd,args,opts={})=>cp.execFileSync(cmd,args,{maxBuffer:64*1024*1024,...opts});
const git=(...args)=>run('git',args);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const validSha=s=>typeof s==='string'&&/^[0-9a-f]{40}$/.test(s);
const validDigest=s=>typeof s==='string'&&/^[0-9a-f]{64}$/.test(s);
function environment(group='balance'){
 const python=group==='pwa'?JSON.parse(run('python',['-I','-c','import sys,json,hashlib,pathlib; p=pathlib.Path(sys.executable).resolve();print(json.dumps(dict(version=sys.version,implementation=sys.implementation.name,binary=hashlib.sha256(p.read_bytes()).hexdigest())))'],{encoding:'utf8'})):null;
 const e={node:process.version,nodeBinary:sha256(fs.readFileSync(process.execPath)),versions:process.versions,arch:process.arch,platform:process.platform,runnerOS:process.env.RUNNER_OS||'',runnerArch:process.env.RUNNER_ARCH||'',imageOS:process.env.ImageOS||'',imageVersion:process.env.ImageVersion||'',kernel:os.release(),locale:'C',tz:'UTC',python};
 if(process.env.GITHUB_ACTIONS==='true'&&(!e.imageOS||!e.imageVersion||process.env.RUNNER_ENVIRONMENT!=='github-hosted'))throw Error('Unproven runner image');
 return e;
}
function manifest(commit,env,group='balance'){
 const rule=groups[group];if(!rule)throw Error('Unknown group '+group);
 if(!validSha(commit))throw Error('Invalid git object');
 const entries=git('ls-tree','-r','-z',commit).toString('utf8').split('\0').filter(Boolean).map(line=>{const i=line.indexOf('\t'),[mode,type,oid]=line.slice(0,i).split(' ');return {name:line.slice(i+1),mode,type,oid}});
 const by=new Map(entries.map(e=>[e.name,e]));
 // Include all CI definitions and lockfiles. A changed workflow/action, test
 // contract or dependency therefore invalidates the fingerprint.
 const selected=rule.mode==='observe'?entries.map(e=>e.name).sort():[...new Set([...rule.files,...entries.filter(e=>e.name.startsWith('.github/')||/^(?:package-lock\.json|npm-shrinkwrap\.json|pnpm-lock\.yaml|yarn\.lock|\.npmrc)$/.test(e.name)||(rule.prefixes||[]).some(p=>e.name.startsWith(p))).map(e=>e.name)])].sort();
 const files=selected.map(name=>{const e=by.get(name);if(!e||e.type!=='blob'||!['100644','100755'].includes(e.mode))throw Error('Missing/nonregular balance input '+name);return {path:name,mode:e.mode,sha256:sha256(git('cat-file','blob',e.oid))}});
 const payload={contract,group,environment:env,files};
 return {...payload,fingerprint:sha256(JSON.stringify(payload))};
}
function runIsolated(group){
 if(!eligible.includes(group))throw Error('Scope not isolated');
 const rule=groups[group],head=git('rev-parse','HEAD').toString().trim(),tree=git('rev-parse','HEAD^{tree}').toString().trim(),env=environment(group),proof=manifest(head,env,group);
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'rf-'+group+'-isolated-'));
 try{
  for(const entry of proof.files){
   const name=entry.path;if(name.startsWith('.github/')||/^(?:package-lock\.json|npm-shrinkwrap\.json|pnpm-lock\.yaml|yarn\.lock|\.npmrc)$/.test(name))continue;
   const out=path.join(temp,name);if(!out.startsWith(temp+path.sep))throw Error('Unsafe scope path');
   fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,git('show',head+':'+name),{mode:entry.mode==='100755'?0o755:0o644});
  }
  const isolatedEnv={PATH:process.env.PATH||'/usr/bin:/bin',HOME:temp,TZ:'UTC',LANG:'C',LC_ALL:'C'};
  for(const [cmd,file] of rule.commands)cp.execFileSync(cmd==='node'?process.execPath:'python',[...(cmd==='python'?['-I']:[]),file],{cwd:temp,env:isolatedEnv,stdio:'inherit',timeout:120000});
  const receipt={schema:1,repository:process.env.GITHUB_REPOSITORY,runId:Number(process.env.GITHUB_RUN_ID),attempt:Number(process.env.GITHUB_RUN_ATTEMPT),head,tree,proof};
  fs.writeFileSync(path.join(process.env.RUNNER_TEMP||temp,group+'-scope.json'),JSON.stringify(receipt,null,2));
  console.log('PASS actual isolated '+group+' tests; fingerprint '+proof.fingerprint);
 }finally{fs.rmSync(temp,{recursive:true,force:true})}
}
function observe(group){
 if(groups[group]?.mode!=='observe')throw Error('Not an observation scope');
 const head=git('rev-parse','HEAD').toString().trim(),tree=git('rev-parse','HEAD^{tree}').toString().trim(),versions={};
 for(const [name,cmd,args] of [['python','python',['--version']],['docker','docker',['--version']],['playwright','python',['-m','playwright','--version']],['java','java',['-version']]]){
  try{versions[name]=run(cmd,args,{encoding:'utf8',timeout:5000,stdio:['ignore','pipe','pipe']}).trim()||'present'}catch{versions[name]='unavailable'}
 }
 const proof=manifest(head,{...environment(),versions,externalEquivalence:'unproven'},group);
 fs.writeFileSync(path.join(process.env.RUNNER_TEMP,group+'-observation.json'),JSON.stringify({schema:1,repository:process.env.GITHUB_REPOSITORY,runId:Number(process.env.GITHUB_RUN_ID),attempt:Number(process.env.GITHUB_RUN_ATTEMPT),head,tree,reusable:false,proof},null,2));
 console.log('Observed '+group+' input fingerprint '+proof.fingerprint+'; not reusable across SHA');
}
function reference(r){return {id:r.id,attempt:r.run_attempt}}
function sourceJob(run,jobs,full,group='balance'){
 const name=group==='balance'?(full?'FULL fallback / balance / balance':'SMART balance / balance'):(full?'FULL fallback / pwa':'SMART pwa');
 const matches=jobs.filter(j=>j.name===name);
 if(matches.length!==1)return null;
 const j=matches[0];
 if(j.run_attempt!==run.run_attempt||j.status!=='completed'||j.conclusion!=='success'||!Number.isSafeInteger(j.id))return null;
 if(!j.steps?.some(s=>s.name==='Run actual isolated '+group+' tests'&&s.conclusion==='success')||!j.steps?.some(s=>s.name==='Upload '+group+' scope evidence'&&s.conclusion==='success'))return null;
 return j;
}
function compareProof(source,target){
 return source?.contract===contract&&eligible.includes(source.group)&&validDigest(source.fingerprint)&&same(source,target);
}
function validateSource(E,ad,run,receipt,artifact,head,env,group){
 if(!receipt||!artifact||artifact.schema!==1||artifact.repository!==E.cfg.repository||artifact.runId!==run.id||artifact.attempt!==run.run_attempt||artifact.head!==receipt.head||artifact.tree!==receipt.tree)throw Error('Scope artifact identity mismatch');
 if(!E.ancestor(run.head_sha,head)||!E.ancestor(receipt.head,head)&&run.event!=='pull_request')throw Error('Unproven scope ancestor');
 const c=ad.commit(receipt.head);
 if(c.tree.sha!==receipt.tree)throw Error('Scope tree mismatch');
 if(run.event==='pull_request'&&(c.parents?.length!==2||c.parents[1].sha!==run.head_sha||!E.ancestor(c.parents[0].sha,head)))throw Error('PR checkout source mismatch');
 if(run.event==='push'&&receipt.head!==run.head_sha)throw Error('Main checkout source mismatch');
 const target=manifest(head,env,group),source=manifest(receipt.head,env,group);
 if(!compareProof(artifact.proof,source)||!compareProof(source,target))throw Error('Scope inputs or environment changed');
 return {id:run.id,attempt:run.run_attempt,head:receipt.head,tree:receipt.tree,fingerprint:source.fingerprint};
}
function relatedRuns(E,ad,baseRun,head,currentId){
 // Explicit bounded window. Refuse if pagination cannot be proven complete.
 const since=baseRun.created_at;
 if(typeof since!=='string'||!since.match(/^\d{4}-\d\d-\d\dT/))throw Error('Missing baseline timestamp');
 const q=E.root+'/actions/workflows/smart-ci.yml/runs?created='+encodeURIComponent('>='+since)+'&per_page=100';
 const list=E.api(q);
 if(list.total_count!==list.workflow_runs.length)throw Error('Incomplete scoped history');
 return list.workflow_runs.filter(r=>r.id!==currentId&&r.id<currentId&&r.id>=baseRun.id&&validSha(r.head_sha)&&E.ancestor(r.head_sha,head)&&(r.event==='push'&&r.head_branch==='main'||r.event==='pull_request'||r.event==='workflow_dispatch'&&/^android-build\//.test(r.head_branch))).sort((a,b)=>b.id-a.id);
}
function trustedPartial(E,ad,r){
 return r.workflow_id===ad.smartId&&r.repository?.full_name===E.cfg.repository&&r.head_repository?.full_name===E.cfg.repository&&r.status==='completed'&&['success','failure','cancelled','timed_out'].includes(r.conclusion)&&r.path?.split('@')[0]==='.github/workflows/smart-ci.yml';
}
function inspect(E,ad,r){
 const rr=ad.run(r.id);
 if(!trustedPartial(E,ad,rr)||rr.run_attempt!==r.run_attempt)throw Error('Untrusted/latest attempt changed');
 if(rr.event==='workflow_dispatch'&&!['frica01','github-actions[bot]'].includes((rr.actor?.login||'').toLowerCase()))throw Error('Unapproved archive dispatch');
 const p=ad.receipt(rr);
 if(p.schema!==4||p.repository!==E.cfg.repository||p.runId!==rr.id||p.attempt!==rr.run_attempt||p.event!==rr.event||!validSha(p.head)||ad.commit(p.head).tree.sha!==p.tree||!Array.isArray(p.required))throw Error('Invalid scoped plan');
 const c=ad.commit(p.head);
 if(['push','workflow_dispatch'].includes(rr.event)&&p.head!==rr.head_sha||rr.event==='pull_request'&&(c.parents?.length!==2||c.parents[1].sha!==rr.head_sha))throw Error('Scoped checkout mismatch');
 return {run:rr,plan:p,jobs:ad.jobs(rr)};
}
// GitHub may require approval for a bot-generated PR event before any job runs.
 // It is never evidence of success. If no job executed, recover affected groups
 // from actual Git ancestry/diff and execute them, rather than inventing a FULL failure.
function unexecuted(E,ad,r,baseRun){
 if(r.conclusion!=='action_required')return null;
 const rr=ad.run(r.id);
 if(rr.workflow_id!==ad.smartId||rr.repository?.full_name!==E.cfg.repository||rr.head_repository?.full_name!==E.cfg.repository||rr.event!=='pull_request'||rr.status!=='completed'||rr.conclusion!=='action_required'||rr.run_attempt!==r.run_attempt||rr.path?.split('@')[0]!=='.github/workflows/smart-ci.yml'||ad.jobs(rr).length||!E.ancestor(baseRun.head_sha,rr.head_sha))throw Error('Unverifiable unexecuted PR');
 ad.commit(rr.head_sha);
 return E.classify(ad.diff(baseRun.head_sha,rr.head_sha));
}
function cumulative(E,ad,baseRun,head,id,required){
 if(required.includes('full'))return ['full'];
 const groups=new Set(required);
 for(const r of relatedRuns(E,ad,baseRun,head,id)){
  if(r.id===baseRun.id)continue;
  const unrun=unexecuted(E,ad,r,baseRun);
  if(unrun){if(unrun.includes('full'))return ['full'];for(const g of unrun)groups.add(g);continue;}
  // A newer incomplete run is not a successful baseline, even if its diff was
  // reverted. Never clear previously required FULL or unresolved groups.
  const x=inspect(E,ad,r);
  if(x.run.conclusion==='success')continue;
  if(x.plan.required.includes('full'))return ['full'];
  for(const g of x.plan.required)groups.add(g);
 }
 return [...groups].sort();
}
function findScope(E,ad,baseRun,head,id,env,group){
 if(!eligible.includes(group))return null;
 if(!env||!env.imageOS||!env.imageVersion)return null;
 for(const r of relatedRuns(E,ad,baseRun,head,id)){
  const unrun=unexecuted(E,ad,r,baseRun);
  if(unrun){if(unrun.includes('full')||unrun.includes(group))return null;continue;}
  const x=inspect(E,ad,r),p=x.plan;
  if(!p.required.includes(group)&&!p.required.includes('full'))continue;
  // Latest relevant failure, cancellation, skipped job or unverifiable source
  // blocks reuse. A failed FULL may never be assembled from partial jobs.
  if(p.required.includes('full')&&x.run.conclusion!=='success')return null;
  const job=sourceJob(x.run,x.jobs,p.required.includes('full'),group);
  if(!job){
   if(x.run.conclusion==='success'&&p.reuse)continue; // same-tree reuse is verified by the existing chain
   if(x.run.conclusion==='success'&&p.scoped?.[group])continue; // recurse to original executed job
   return null;
  }
  if(!E.goodJobs(x.jobs,['FAST CI'],x.run.run_attempt)&&!x.jobs.some(j=>j.name==='FAST CI'&&j.status==='completed'&&j.conclusion==='success'&&j.run_attempt===x.run.run_attempt))return null;
  try{
   const artifact=E.downloadReceipt(x.run,group+'-scope-'+x.run.run_attempt,group+'-scope.json');
   return {...validateSource(E,ad,x.run,p,artifact,head,env,group),jobId:job.id};
  }catch(e){console.warn(group+' reuse rejected',e.message);return null}
 }
 return null;
}
function selftest(){
 const env={imageOS:'fixture',imageVersion:'fixture'},head=git('rev-parse','HEAD').toString().trim(),a=manifest(head,env);
 assert(validDigest(a.fingerprint));assert(compareProof(a,manifest(head,env)));
 assert(!compareProof(a,manifest(head,{...env,imageVersion:'other'})));
 assert(!compareProof({...a,fingerprint:'0'.repeat(64)},a));
 const r={run_attempt:2},j={name:'SMART balance / balance',id:1,run_attempt:2,status:'completed',conclusion:'success',steps:[{name:'Run actual isolated balance tests',conclusion:'success'},{name:'Upload balance scope evidence',conclusion:'success'}]};
 assert(sourceJob(r,[j],false));assert(!sourceJob(r,[{...j,run_attempt:1}],false));assert(!sourceJob(r,[{...j,conclusion:'failure'}],false));assert(!sourceJob(r,[{...j,steps:[]}],false));assert(!sourceJob(r,[j,j],false));
 const pwa=manifest(head,env,'pwa');assert(validDigest(pwa.fingerprint));assert(!compareProof(a,pwa));
 for(const g of Object.keys(groups))assert(groups[g].reason);
 const obs=manifest(head,env,'docker');assert(!compareProof(obs,obs));
 console.log('PASS scoped real Git manifest determinism; environment, forgery, wrong attempt, observation-only and missing actual job rejected');
}
module.exports={environment,manifest,compareProof,sourceJob,cumulative,findScope,selftest,eligible};
if(require.main===module){if(process.argv.includes('--run'))runIsolated(process.argv[3]||'balance');else if(process.argv.includes('--observe'))observe(process.argv[3]);else selftest();}
