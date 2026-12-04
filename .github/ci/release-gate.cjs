'use strict';
const cp=require('node:child_process'),assert=require('node:assert/strict');
const E=require('./evidence.cjs'),{cfg,git,api,root,ancestor,diff}=E;
function fullAccepted(run,sha,id){return run.head_sha===sha&&['workflow_dispatch','push'].includes(run.event)&&E.trustedRun(run,id,run.event)&&run.path?.split('@')[0]==='.github/workflows/ci.yml'}
function isFormalChange(paths){return paths.some(p=>p.startsWith('android/')&&!p.endsWith('.md')||p.startsWith('downloads/')||p==='.github/workflows/android-stable.yml')}
const trio=new Set(['downloads/ROAD-FURY-XI.apk','downloads/ROAD-FURY-XI-SHA256.txt','downloads/android-update.json']);
function archiveOnlyFormal(paths){const formal=paths.filter(p=>isFormalChange([p]));return formal.length>0&&formal.every(p=>trio.has(p))&&[...trio].every(p=>formal.includes(p));}
function selftest(){
 E.selftest();
 require('./scoped.cjs').selftest();
 assert(isFormalChange(['downloads/ROAD-FURY-XI.apk']));assert(archiveOnlyFormal([...trio]));assert(!archiveOnlyFormal(['downloads/ROAD-FURY-XI.apk']));assert(!archiveOnlyFormal([...trio,'android/app/build.gradle']));assert(!archiveOnlyFormal([...trio,'downloads/unknown.apk']));assert(isFormalChange(['android/app/src/main/java/A.java']));assert(!isFormalChange(['README.md','src/ui.js']));
 const run={head_sha:'a'.repeat(40),workflow_id:9,event:'workflow_dispatch',status:'completed',conclusion:'success',path:'.github/workflows/ci.yml',id:1,run_attempt:1,repository:{full_name:cfg.repository},head_repository:{full_name:cfg.repository}};
 assert(fullAccepted(run,run.head_sha,9));assert(!fullAccepted({...run,event:'pull_request'},run.head_sha,9));assert(!fullAccepted({...run,workflow_id:8},run.head_sha,9));assert(!fullAccepted({...run,conclusion:'cancelled'},run.head_sha,9));
 console.log('PASS formal release cannot use SMART or changed SHA');
}
function runGate(){
 const sha=git('rev-parse','HEAD'),tree=git('rev-parse','HEAD^{tree}'),sep=process.argv.indexOf('--'),opts=process.argv.slice(2,sep<0?undefined:sep);
 if(opts.some(x=>x!=='--formal'))throw Error('Unknown release option');
 if(git('status','--porcelain','--untracked-files=all'))throw Error('Production requires clean pinned checkout');
 const fullId=E.workflowId('ci.yml');
 function fullProof(r,s){return fullAccepted(r,s,fullId)&&E.goodJobs(E.jobsFor(r),cfg.fullJobs,r.run_attempt)}
 // Exact candidate FULL is still sufficient for formal releases.
 const exact=api(root+'/actions/workflows/ci.yml/runs?head_sha='+sha+'&per_page=100').workflow_runs;
 const latestExact=exact.find(r=>['workflow_dispatch','push'].includes(r.event));
 if(latestExact&&fullProof(latestExact,sha)){
  console.log('Verified independent FULL '+latestExact.html_url+' attempt '+latestExact.run_attempt+' SHA '+sha+' tree '+tree);
 }else{
  if(opts.includes('--formal'))throw Error('Formal release requires successful independent FULL for exact SHA '+sha);
  if(latestExact)throw Error('Exact independent FULL exists but latest run is not successful');
  const remote=api(root+'/branches/main').commit.sha;
  if(remote!==sha)throw Error('Routine release requires exact current main');
  // Formal artifact/native changes cannot become routine merely by a later docs commit.
  let formalBase=cfg.formalBaseline;
  if(!ancestor(formalBase,sha))throw Error('Unproven legacy formal baseline');
  const fullRuns=api(root+'/actions/workflows/ci.yml/runs?status=success&per_page=100').workflow_runs;
  for(const r of fullRuns){
   if(r.head_sha!==sha&&ancestor(formalBase,r.head_sha)&&ancestor(r.head_sha,sha)&&fullProof(r,r.head_sha)){formalBase=r.head_sha;break;}
  }
  const formalPaths=diff(formalBase,sha);
  if(isFormalChange(formalPaths)){
   // Only exact known trio may use the routine gate, with actual independent
   // FULL at signing source, verified immutable artifact and exact main evidence.
   // Native/build/signing policy changes and --formal still require exact FULL.
   if(!archiveOnlyFormal(formalPaths))throw Error('Native/signing/unknown artifact changes since independent FULL baseline; exact independent FULL required');
   cp.execFileSync('python3',['tools/archive_signed_apk.py','--verify-committed'],{stdio:'inherit',timeout:180000});
  }
  const smart=api(root+'/actions/workflows/smart-ci.yml/runs?branch=main&event=push&head_sha='+sha+'&per_page=100').workflow_runs[0];
  if(!smart||smart.head_sha!==sha)throw Error('No exact main SMART evidence');
  const evidence=E.verifyEvidence(smart,tree,E.adapter());
  console.log('Verified main SMART '+smart.html_url+' attempt '+smart.run_attempt+' SHA '+sha+' tree '+tree+' FULL anchor '+evidence.anchor);
 }
 console.log('Manual release approval, device, public HTTPS and rollback checks remain required.');
 if(sep>=0){
  const args=process.argv.slice(sep+1);if(!args.length)throw Error('Missing explicit deployment command');
  if(git('rev-parse','HEAD')!==sha||git('status','--porcelain','--untracked-files=all'))throw Error('Checkout changed during evidence verification');
  const p=cp.spawnSync(args[0],args.slice(1),{stdio:'inherit'});if(p.error)throw p.error;process.exitCode=p.status??1;
 }
}
try{selftest();if(!process.argv.includes('--self-test'))runGate();}catch(e){console.error('RELEASE BLOCKED:',e.message);process.exitCode=1;}
