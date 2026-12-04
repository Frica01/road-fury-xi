'use strict';
function classify(paths,rules){
 const out=new Set();
 for(const p of paths){
  if(/^(?:[^/]+\.md|docs\/.+\.md|\.agents\/.+\.md)$/.test(p))continue;
  const matches=rules.filter(([pattern])=>new RegExp(pattern).test(p));
  if(!matches.length)return ["full"];
  for(const [,groups] of matches)for(const g of groups)out.add(g);
 }
 return out.has("full")?["full"]:[...out].sort();
}
const fs=require('node:fs'),cp=require('node:child_process'),assert=require('node:assert/strict');
const cfg=JSON.parse(fs.readFileSync('.github/ci/policy.json','utf8'));
const git=(...a)=>cp.execFileSync('git',a,{encoding:'utf8',maxBuffer:32*1024*1024}).trim();
const api=p=>JSON.parse(cp.execFileSync('gh',['api',p],{encoding:'utf8',maxBuffer:16*1024*1024}));
function ancestor(a,b){try{git('merge-base','--is-ancestor',a,b);return true}catch{return false}}
function selftest(){
 assert.deepEqual(classify(['README.md','docs/DEPLOYMENT.md','.agents/skills/game-development-workflow/SKILL.md'],cfg.rules),[]);
 assert.deepEqual(classify(['unknown/new-core.ts'],cfg.rules),['full']);
 assert.deepEqual(classify(['.github/workflows/ci.yml'],cfg.rules),['full']);
 for(const [p,expected] of cfg.examples)assert.deepEqual(classify([p],cfg.rules),expected,p);
 const union=[...new Set(cfg.examples.slice(0,2).flatMap(([,x])=>x))].sort();
 assert.deepEqual(classify(cfg.examples.slice(0,2).map(([p])=>p),cfg.rules),union.includes('full')?['full']:union);
 for(const [,groups] of cfg.rules)for(const g of groups)assert(g==='full'||cfg.groups.includes(g),g);
 console.log('PASS routing, docs, unknown fallback, mixed changes and group inventory');
}
function checkFiles(paths){
 for(const p of paths){if(!fs.existsSync(p)||!fs.statSync(p).isFile())continue;
  if(/\.(?:mjs|cjs|js)$/.test(p))cp.execFileSync('node',['--check',p],{stdio:'inherit'});
  else if(/\.py$/.test(p))cp.execFileSync('python3',['-c','import sys; from pathlib import Path; p=Path(sys.argv[1]); compile(p.read_bytes(),str(p),"exec")',p],{stdio:'inherit'});
  else if(/\.sh$/.test(p))cp.execFileSync('bash',['-n',p],{stdio:'inherit'});
  else if(/\.json$/.test(p))JSON.parse(fs.readFileSync(p,'utf8'));
 }
}

const os=require('node:os'),path=require('node:path');
function jobsCover(jobs,groups){
 const pass=n=>jobs.some(j=>j.name===n&&j.status==='completed'&&j.conclusion==='success');
 return pass('FAST CI')&&(cfg.fullJobs.every(n=>pass('FULL fallback / '+n))||(!groups.includes('full')&&groups.every(g=>pass('SMART '+g))));
}
function receiptCovers(receipt,run,tree,groups,jobs,repo){
 return receipt?.schema===3&&receipt.repository===repo&&receipt.event==='pull_request'&&receipt.runId===run.id&&receipt.tree===tree&&/^[0-9a-f]{40}$/.test(receipt.head)&&run.status==='completed'&&run.conclusion==='success'&&run.event==='pull_request'&&jobsCover(jobs,groups);
}
function newestBaseline(runs,head,target,currentId,isAncestor){
 return runs.find(r=>r.id!==currentId&&r.head_sha!==head&&r.status==='completed'&&r.conclusion==='success'&&r.event==='push'&&isAncestor(r.head_sha,head)&&isAncestor(r.head_sha,target))?.head_sha||null;
}
function getReceipt(repo,runId){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'rf-ci-receipt-'));
 try{
  cp.execFileSync('gh',['run','download',String(runId),'--repo',repo,'--name','ci-checkout-receipt','--dir',dir],{stdio:'pipe',timeout:30000});
  return JSON.parse(fs.readFileSync(path.join(dir,'ci-checkout-receipt.json'),'utf8'));
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
}
function evidenceSelftest(){
 const repo=cfg.repository,tree='a'.repeat(40),head='b'.repeat(40),receipt={schema:3,repository:repo,event:'pull_request',runId:7,tree,head},run={id:7,event:'pull_request',status:'completed',conclusion:'success'},ok=name=>({name,status:'completed',conclusion:'success'}),jobs=[ok('FAST CI'),ok('SMART audio'),ok('SMART pwa')];
 assert(receiptCovers(receipt,run,tree,['audio','pwa'],jobs,repo));
 assert(!receiptCovers(receipt,run,head,['audio'],jobs,repo));
 assert(!receiptCovers(null,run,tree,['audio'],jobs,repo));
 assert(!receiptCovers(receipt,{...run,conclusion:'cancelled'},tree,['audio'],jobs,repo));
 assert(!receiptCovers(receipt,run,tree,['audio','visual'],jobs,repo));
 assert(!receiptCovers(receipt,run,tree,['audio'],jobs.slice(1),repo));
 assert(!receiptCovers(receipt,run,tree,['full'],jobs,repo));
 const fullJobs=[ok('FAST CI'),...cfg.fullJobs.map(n=>ok('FULL fallback / '+n))];
 assert(receiptCovers(receipt,run,tree,['full'],fullJobs,repo));
 assert(!receiptCovers(receipt,run,tree,['full'],fullJobs.slice(0,-1),repo));
 const runs=[{id:4,head_sha:'bad',event:'push',status:'completed',conclusion:'failure'},{id:3,head_sha:'cancel',event:'push',status:'completed',conclusion:'cancelled'},{id:2,head_sha:'different',event:'push',status:'completed',conclusion:'success'},{id:1,head_sha:'old',event:'push',status:'completed',conclusion:'success'}];
 assert.equal(newestBaseline(runs,'head','target',5,a=>a==='old'),'old');
 assert.equal(newestBaseline(runs,'head','target',5,()=>false),null);
 const mix=['src/mount-voice.js','tests/android_download_test.py','tests/rival_balance_test.mjs'];
 assert.deepEqual(classify(mix,cfg.rules),['apk','audio','balance','pwa']);
 assert.deepEqual(classify([...mix,'src/game.js'],cfg.rules),['full']);
 const shell=fs.readFileSync('.github/ci/smart.sh','utf8');
 for(const g of cfg.groups)assert(shell.includes('  '+g+')'),g);
 for(const m of shell.matchAll(/(?:tests|tools)\/[a-z0-9_]+\.(?:py|mjs|cjs)/g))assert(fs.existsSync(m[0]),m[0]);
 console.log('PASS tree receipts, cumulative failure/cancellation, mixed routing and executable entry inventory');
}
function plan(){
 const head=git('rev-parse','HEAD'),tree=git('rev-parse','HEAD^{tree}'),event=JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH,'utf8')),repo=process.env.GITHUB_REPOSITORY,kind=process.env.GITHUB_EVENT_NAME,target=kind==='pull_request'?event.pull_request.base.sha:head;
 let base=null,why='';
 try{
  if(!ancestor(target,head))throw Error('target is not ancestor of checkout');
  const runs=api('repos/'+repo+'/actions/workflows/smart-ci.yml/runs?branch=main&event=push&status=success&per_page=100').workflow_runs;
  base=newestBaseline(runs,head,target,Number(process.env.GITHUB_RUN_ID),ancestor);
 }catch(e){console.warn('No proven previous main baseline:',e.message)}
 why=base?'cumulative changes since successful main SMART (actual checkout)':'no proven baseline; fail closed to FULL';
 let paths=[],groups=['full'];
 if(base){
  paths=cp.execFileSync('git',['diff','--name-only','--no-renames','-z',base,head],{encoding:'utf8',maxBuffer:32*1024*1024}).split('\0').filter(Boolean);
  groups=classify(paths,cfg.rules);checkFiles(paths);
 }
 const required=[...groups];
 if(groups.length&&kind==='push'){
  try{
   const runs=api('repos/'+repo+'/actions/workflows/smart-ci.yml/runs?event=pull_request&status=success&per_page=30').workflow_runs;
   for(const r of runs){
    if(r.head_repository?.full_name!==repo)continue;
    const artifacts=api('repos/'+repo+'/actions/runs/'+r.id+'/artifacts?per_page=100').artifacts;
    if(!artifacts.some(a=>a.name==='ci-checkout-receipt'&&!a.expired))continue;
    let receipt;try{receipt=getReceipt(repo,r.id)}catch(e){console.warn('Receipt unavailable:',r.id,e.message);continue;}
    if(receipt.tree!==tree)continue;
    const jobs=api('repos/'+repo+'/actions/runs/'+r.id+'/jobs?per_page=100').jobs;
    if(receiptCovers(receipt,r,tree,groups,jobs,repo)){groups=[];why+='; reused identical actual checkout tree '+r.id;break;}
   }
  }catch(e){console.warn('No reusable PR evidence; run planned checks:',e.message)}
 }
 const full=groups.includes('full'),selected=full?[]:groups,receipt={schema:3,repository:repo,event:kind,runId:Number(process.env.GITHUB_RUN_ID),head,tree,base,required,full,groups:selected,why};
 fs.writeFileSync(path.join(process.env.RUNNER_TEMP,'ci-checkout-receipt.json'),JSON.stringify(receipt,null,2));
 console.log(JSON.stringify({...receipt,paths},null,2));
 fs.appendFileSync(process.env.GITHUB_OUTPUT,'full='+full+'\ngroups='+JSON.stringify(selected)+'\ntree='+tree+'\n');
 if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,'## CI plan\n- Base: '+(base||'unproven')+'\n- Head: '+head+'\n- Actual tree: '+tree+'\n- '+why+'\n- '+(full?'FULL fallback':selected.length?'SMART: '+selected.join(', '):'No game tests selected')+'\n');
}
selftest();evidenceSelftest();if(process.argv.includes('--plan'))plan();
