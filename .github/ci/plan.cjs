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
function plan(){
 const head=git('rev-parse','HEAD'),event=JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH,'utf8')),repo=process.env.GITHUB_REPOSITORY;
 let base=null,why='';
 if(process.env.GITHUB_EVENT_NAME==='pull_request'){
  const candidate=event.pull_request.base.sha;if(ancestor(candidate,head))base=candidate;
  why='PR merged-tree comparison';
 }else{
  try{const runs=api('repos/'+repo+'/actions/workflows/smart-ci.yml/runs?branch=main&event=push&status=success&per_page=100').workflow_runs;
   base=runs.find(r=>r.id!==Number(process.env.GITHUB_RUN_ID)&&r.head_sha!==head&&ancestor(r.head_sha,head))?.head_sha||null;
  }catch(e){console.warn('No proven previous baseline:',e.message)}
  why=base?'cumulative main changes since successful SMART CI':'no proven baseline; fail closed to FULL';
 }
 let paths=[],groups=['full'];
 if(base){
  paths=cp.execFileSync('git',['diff','--name-only','--no-renames','-z',base,head],{encoding:'utf8',maxBuffer:32*1024*1024}).split('\0').filter(Boolean);
  groups=classify(paths,cfg.rules);checkFiles(paths);
 }
 // Reuse only a successful FULL PR with identical tree, not as release evidence.
 if(groups.includes('full')&&process.env.GITHUB_EVENT_NAME==='push'){
  try{const tree=git('rev-parse','HEAD^{tree}'),runs=api('repos/'+repo+'/actions/workflows/smart-ci.yml/runs?event=pull_request&status=success&per_page=30').workflow_runs;
   for(const r of runs){if(api('repos/'+repo+'/git/commits/'+r.head_sha).tree.sha!==tree)continue;
    const jobs=api('repos/'+repo+'/actions/runs/'+r.id+'/jobs?per_page=100').jobs;
    if(cfg.fullJobs.every(n=>jobs.some(j=>j.name==='FULL fallback / '+n&&j.status==='completed'&&j.conclusion==='success'))){groups=[];why+='; reused identical fully tested PR tree '+r.id;break;}
   }
  }catch(e){console.warn('No reusable FULL evidence; running fallback:',e.message)}
 }
 const full=groups.includes('full'),selected=full?[]:groups;
 console.log(JSON.stringify({head,base,why,paths,full,groups:selected},null,2));
 fs.appendFileSync(process.env.GITHUB_OUTPUT,'full='+full+'\ngroups='+JSON.stringify(selected)+'\n');
 if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,'## CI plan\n- Base: '+(base||'unproven')+'\n- Head: '+head+'\n- '+why+'\n- '+(full?'FULL fallback':selected.length?'SMART: '+selected.join(', '):'No game tests selected')+'\n');
}
selftest();if(process.argv.includes('--plan'))plan();
