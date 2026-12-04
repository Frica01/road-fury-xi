'use strict';
const fs=require('node:fs'),cp=require('node:child_process'),assert=require('node:assert/strict'),path=require('node:path');
const scope=require('./scoped.cjs');
const E=require('./evidence.cjs'),{cfg,git,api,root,classify,diff,ancestor}=E;
function selftest(){
 assert.deepEqual(classify(['README.md','docs/DEPLOYMENT.md','.agents/skills/game-development-workflow/SKILL.md']),[]);
 assert.deepEqual(classify(['unknown/new-core.ts']),['full']);
 assert.deepEqual(classify(['.github/workflows/ci.yml']),['full']);
 for(const [p,g] of cfg.examples)assert.deepEqual(classify([p]),g,p);
 assert.deepEqual(classify(['src/mount-voice.js','tests/android_download_test.py','tests/rival_balance_test.mjs']),['apk','audio','balance','pwa']);
 assert.deepEqual(classify(['src/mount-voice.js','src/game.js']),['full']);
 const shell=fs.readFileSync('.github/ci/smart.sh','utf8');
 for(const g of cfg.groups)if(g!=='android')assert(shell.includes('  '+g+')'),g);
 for(const m of shell.matchAll(/(?:tests|tools)\/[a-z0-9_]+\.(?:py|mjs|cjs)/g))assert(fs.existsSync(m[0]),m[0]);
 assert(fs.readFileSync('.github/workflows/smart-ci.yml','utf8').includes('SMART android'));
 console.log('PASS precise routing and executable entry inventory');
}
function checkFiles(paths){
 for(const p of paths){if(!fs.existsSync(p)||!fs.statSync(p).isFile())continue;
  if(/\.(?:mjs|cjs|js)$/.test(p))cp.execFileSync('node',['--check',p],{stdio:'inherit'});
  else if(/\.py$/.test(p))cp.execFileSync('python3',['-c','import sys; from pathlib import Path; p=Path(sys.argv[1]); compile(p.read_bytes(),str(p),"exec")',p],{stdio:'inherit'});
  else if(/\.sh$/.test(p))cp.execFileSync('bash',['-n',p],{stdio:'inherit'});
  else if(/\.json$/.test(p))JSON.parse(fs.readFileSync(p,'utf8'));
 }
}
function plan(){
 const head=git('rev-parse','HEAD'),tree=git('rev-parse','HEAD^{tree}'),event=JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH,'utf8')),repo=process.env.GITHUB_REPOSITORY,kind=process.env.GITHUB_EVENT_NAME,target=kind==='pull_request'?event.pull_request.base.sha:head,id=Number(process.env.GITHUB_RUN_ID),attempt=Number(process.env.GITHUB_RUN_ATTEMPT);
 if(repo!==cfg.repository)throw Error('Unexpected repository');
 if(kind==='workflow_dispatch'&&(!/^android-build\//.test(process.env.GITHUB_REF_NAME||'')||process.env.EXPECTED_SHA!==head||!['frica01','github-actions[bot]'].includes((process.env.GITHUB_ACTOR||'').toLowerCase())))throw Error('Unapproved or moved APK archive dispatch');
 if(!['push','pull_request','workflow_dispatch'].includes(kind))throw Error('Unexpected event');
 let base=null,baseRun=null,why='No proven baseline; FULL',paths=[],required=['full'],reuse=null,scoped={},environment={};
 try{
  if(!ancestor(target,head))throw Error('Target not ancestor');
  const ad=E.adapter(),runs=api(root+'/actions/workflows/smart-ci.yml/runs?branch=main&event=push&status=success&per_page=100').workflow_runs;
  for(const r of runs){
   if(r.id===id||r.head_sha===head||r.head_sha===cfg.formalBaseline||!ancestor(cfg.formalBaseline,r.head_sha)||!ancestor(r.head_sha,head)||!ancestor(r.head_sha,target)||!E.trustedRun(r,ad.smartId,'push'))continue;
   // Only the new attempt-bound schema is a usable release baseline. The migration
   // itself intentionally has no baseline and runs all original + new gates.
   try{E.verifyEvidence(ad.run(r.id),ad.commit(r.head_sha).tree.sha,ad);base=r.head_sha;baseRun={id:r.id,attempt:r.run_attempt};break;}catch(e){console.warn('Baseline rejected',r.id,e.message)}
  }
  if(base){paths=diff(base,head);required=classify(paths);why='Cumulative changes since verified main baseline';
   if(!required.includes('full')){try{required=scope.cumulative(E,ad,ad.run(baseRun.id),head,id,required)}catch(e){console.warn('Cannot prove cumulative scopes',e.message);base=null;baseRun=null;required=['full'];why='Incomplete cumulative scope evidence; FULL';}}
  }
  if(kind==='push'&&required.length){
   const prs=[...api(root+'/actions/workflows/smart-ci.yml/runs?event=pull_request&status=success&per_page=30').workflow_runs,...api(root+'/actions/workflows/smart-ci.yml/runs?event=workflow_dispatch&status=success&per_page=30').workflow_runs].sort((a,b)=>b.id-a.id);
   for(const r of prs){
    if(!E.trustedRun(r,ad.smartId,r.event))continue;
    try{
     const result=E.verifyEvidence(ad.run(r.id),tree,ad);
     if(result.covered.includes('full')||!required.includes('full')&&required.every(g=>result.covered.includes(g))){reuse={id:r.id,attempt:r.run_attempt};why+='; reused exact tree PR '+r.id;break;}
    }catch(e){console.warn('PR reuse rejected',r.id,e.message)}
   }
  }
  if(base&&!reuse&&!required.includes('full'))for(const g of required.filter(x=>scope.eligible.includes(x))){
   try{environment[g]=scope.environment(g);const s=scope.findScope(E,ad,ad.run(baseRun.id),head,id,environment[g],g);if(s){scoped[g]=s;why+='; '+g+' inputs/environment matched actual job '+s.jobId;}}catch(e){console.warn(g+' must execute',e.message)}
  }
 }catch(e){console.warn('Evidence unavailable; planned gates retained',e.message)}
 // Read-only archive provenance is checked before selecting or reusing narrow gates.
 // Migration touching the archive verifier must exercise the actual committed V4 receipt.
 const archiveRequired=kind==='workflow_dispatch'||(base&&!required.includes('full')&&paths.some(p=>p.startsWith('downloads/')))||(kind==='pull_request'&&diff(target,head).includes('tools/archive_signed_apk.py'));
 if(archiveRequired)cp.execFileSync('python3',['tools/archive_signed_apk.py','--verify-committed'],{stdio:'inherit',timeout:150000});
 if(!base)paths=git('ls-files').split('\n').filter(Boolean);
 checkFiles(paths);
 const full=!reuse&&required.includes('full'),groups=full||reuse?[]:required.filter(g=>!scoped[g]),receipt={schema:4,scopeContract:cfg.scopeContract,environment,scoped,repository:repo,event:kind,runId:id,attempt,head,tree,base,baseRun,required,full,groups,reuse,why};
 fs.writeFileSync(path.join(process.env.RUNNER_TEMP,'ci-checkout-receipt.json'),JSON.stringify(receipt,null,2));
 console.log(JSON.stringify({...receipt,paths},null,2));
 fs.appendFileSync(process.env.GITHUB_OUTPUT,'full='+full+'\ngroups='+JSON.stringify(groups.filter(g=>!['android','balance'].includes(g)))+'\nbalance='+groups.includes('balance')+'\nandroid='+groups.includes('android')+'\ntree='+tree+'\n');
 if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,'## CI plan\n- Actual tree: '+tree+'\n- '+why+'\n- '+(full?'FULL fallback':groups.length?'SMART: '+groups.join(', '):'FAST only / verified reuse')+'\n');
}
selftest();if(process.argv.includes('--plan'))plan();
