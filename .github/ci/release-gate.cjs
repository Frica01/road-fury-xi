'use strict';
const cp=require('node:child_process'),fs=require('node:fs'),assert=require('node:assert/strict');
const cfg=JSON.parse(fs.readFileSync('.github/ci/policy.json','utf8'));
function accepted(r,sha){return r.head_sha===sha&&r.name==='FULL CI'&&r.status==='completed'&&r.conclusion==='success'&&['workflow_dispatch','push'].includes(r.event);}
function jobsAccepted(jobs){return cfg.fullJobs.every(n=>jobs.some(j=>j.name===n&&j.status==='completed'&&j.conclusion==='success'))&&jobs.every(j=>j.status==='completed'&&j.conclusion==='success');}
const good={head_sha:'a',name:'FULL CI',status:'completed',conclusion:'success',event:'workflow_dispatch'};
assert(accepted(good,'a'));assert(!accepted(good,'b'));assert(!accepted({...good,event:'pull_request'},'a'));assert(!accepted({...good,name:'SMART CI'},'a'));assert(!accepted({...good,conclusion:'cancelled'},'a'));
const jobs=cfg.fullJobs.map(name=>({name,status:'completed',conclusion:'success'}));assert(jobsAccepted(jobs));assert(!jobsAccepted(jobs.slice(1)));assert(!jobsAccepted([{...jobs[0],conclusion:'failure'},...jobs.slice(1)]));
if(process.argv.includes('--self-test')){console.log('PASS release gate exact SHA, FULL-only and complete jobs');process.exit(0);}
const run=(cmd,args)=>cp.execFileSync(cmd,args,{encoding:'utf8',maxBuffer:16*1024*1024}).trim();
const api=p=>JSON.parse(run('gh',['api',p]));
try{
 const sha=run('git',['rev-parse','HEAD']);if(run('git',['status','--porcelain','--untracked-files=all']))throw Error('Production requires clean pinned checkout');
 const runs=api('repos/'+cfg.repository+'/actions/workflows/ci.yml/runs?head_sha='+sha+'&status=success&per_page=100').workflow_runs;
 const receipt=runs.filter(r=>accepted(r,sha)).find(r=>jobsAccepted(api('repos/'+cfg.repository+'/actions/runs/'+r.id+'/jobs?per_page=100').jobs));
 if(!receipt)throw Error('No successful manual/tag FULL CI for exact SHA '+sha);
 console.log('Verified FULL CI '+receipt.html_url+' for '+sha+'; real-device and manual release approval still required.');
 const sep=process.argv.indexOf('--');if(sep>=0){const args=process.argv.slice(sep+1);if(!args.length)throw Error('Missing explicit deployment command');const p=cp.spawnSync(args[0],args.slice(1),{stdio:'inherit'});if(p.error)throw p.error;process.exitCode=p.status??1;}
}catch(e){console.error('RELEASE BLOCKED:',e.message);process.exitCode=1;}
