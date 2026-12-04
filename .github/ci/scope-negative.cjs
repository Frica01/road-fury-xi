'use strict';
const cp=require('node:child_process'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict');
const S=require('./scoped.cjs');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'rf-scope-negative-'));
const env={...process.env,GIT_INDEX_FILE:path.join(tmp,'index'),GIT_AUTHOR_NAME:'RF fixture',GIT_AUTHOR_EMAIL:'fixture@example.invalid',GIT_COMMITTER_NAME:'RF fixture',GIT_COMMITTER_EMAIL:'fixture@example.invalid'};
const git=(args,input)=>cp.execFileSync('git',args,{env,input,encoding:'utf8',maxBuffer:16*1024*1024}).trim();
try{
 const head=git(['rev-parse','HEAD']),fixtureEnv={imageOS:'fixture',imageVersion:'fixture'};
 const original=Object.fromEntries(S.eligible.map(g=>[g,S.manifest(head,fixtureEnv,g)]));
 function mutate(file,{mode='100644',data='fixture change',remove=false}={}){
  git(['read-tree',head]);
  if(remove)git(['update-index','--force-remove','--',file]);
  else{const blob=git(['hash-object','-w','--stdin'],data);git(['update-index','--add','--cacheinfo',mode+','+blob+','+file]);}
  return git(['commit-tree',git(['write-tree']),'-p',head],'isolated negative fixture\n');
 }
 const docs=mutate('docs/CI-SCOPE-FIXTURE.md');
 assert.notEqual(git(['rev-parse',docs+'^{tree}']),git(['rev-parse',head+'^{tree}']));
 for(const g of S.eligible)assert(S.compareProof(original[g],S.manifest(docs,fixtureEnv,g)));
 const audio=mutate('src/mount-voice.js');
 assert(S.compareProof(original.balance,S.manifest(audio,fixtureEnv,'balance')));
 assert(!S.compareProof(original.pwa,S.manifest(audio,fixtureEnv,'pwa')));
 const game=mutate('src/game.js');
 for(const g of S.eligible)assert(!S.compareProof(original[g],S.manifest(game,fixtureEnv,g)));
 const asset=mutate('assets/fixture-extra.png');
 assert(!S.compareProof(original.pwa,S.manifest(asset,fixtureEnv,'pwa')));
 const deleted=mutate('src/game.js',{remove:true});
 assert.throws(()=>S.manifest(deleted,fixtureEnv,'balance'));
 assert(!S.compareProof(original.pwa,S.manifest(deleted,fixtureEnv,'pwa')));
 const mode=mutate('src/game.js',{mode:'100755',data:cp.execFileSync('git',['show',head+':src/game.js'],{env})});
 assert(!S.compareProof(original.balance,S.manifest(mode,fixtureEnv,'balance')));
 assert.throws(()=>S.manifest(mutate('sw.js',{remove:true}),fixtureEnv,'pwa'));
 const ci=mutate('.github/workflows/ci.yml');
 for(const g of S.eligible)assert(!S.compareProof(original[g],S.manifest(ci,fixtureEnv,g)));

 // Inject API records only; fingerprints/ancestry/tree objects are real Git.
 const E=require('./evidence.cjs'),repo=E.cfg.repository,sourceTree=git(['rev-parse',head+'^{tree}']);
 const run=(id,conclusion)=>({id,created_at:'2026-12-04T00:00:00Z',head_sha:head,head_branch:'main',event:'push',workflow_id:9,path:'.github/workflows/smart-ci.yml',run_attempt:1,status:'completed',conclusion,repository:{full_name:repo},head_repository:{full_name:repo}});
 const b=run(1,'success'),partial=run(2,'failure'),newer=run(3,'failure');
 const plan=(r,required)=>({schema:4,repository:repo,runId:r.id,attempt:1,event:r.event,head,tree:sourceTree,required});
 const job=(name,conclusion='success',id=1,steps=[])=>({name,id,run_attempt:1,status:'completed',conclusion,steps});
 const balance=job('SMART balance / balance','success',22,[{name:'Run actual isolated balance tests',conclusion:'success'},{name:'Upload balance scope evidence',conclusion:'success'}]);
 const pwaFail=job('SMART pwa','failure',23);
 const plans={1:plan(b,['full']),2:plan(partial,['balance','pwa']),3:plan(newer,['balance'])};
 const jj={1:[],2:[job('FAST CI'),balance,pwaFail],3:[job('FAST CI'),job('SMART balance / balance','failure',33)]};
 let history=[b,partial],incomplete=false;
 const adapter={smartId:9,run:id=>history.find(x=>x.id===id),receipt:r=>plans[r.id],jobs:r=>jj[r.id],commit:sha=>({tree:{sha:git(['rev-parse',sha+'^{tree}'])}})};
 const fake={...E,api:()=>({total_count:history.length+(incomplete?1:0),workflow_runs:history}),ancestor:(x,y)=>cp.spawnSync('git',['merge-base','--is-ancestor',x,y],{env}).status===0,downloadReceipt:(r,name)=>({schema:1,repository:repo,runId:r.id,attempt:1,head,tree:sourceTree,proof:original[name.startsWith('balance')?'balance':'pwa']})};
 assert.deepEqual(S.cumulative(fake,adapter,b,docs,4,[]),['balance','pwa']);
 assert.equal(S.findScope(fake,adapter,b,docs,4,fixtureEnv,'balance')?.jobId,22);
 assert.equal(S.findScope(fake,adapter,b,docs,4,fixtureEnv,'pwa'),null);
 history=[b,partial,newer];
 assert.equal(S.findScope(fake,adapter,b,docs,4,fixtureEnv,'balance'),null);
 plans[3]=plan(newer,['full']);assert.deepEqual(S.cumulative(fake,adapter,b,docs,4,[]),['full']);
 incomplete=true;assert.throws(()=>S.cumulative(fake,adapter,b,docs,4,[]));
 incomplete=false;const approval={...run(3,'action_required'),event:'pull_request',head_branch:'android-build/fixture'};history=[b,partial,approval];jj[3]=[];adapter.diff=()=>['downloads/ROAD-FURY-XI.apk','downloads/ROAD-FURY-XI-SHA256.txt','downloads/android-update.json'];assert.deepEqual(S.cumulative(fake,adapter,b,docs,4,[]),['apk','balance','docker','https','pwa']);assert.equal(S.findScope(fake,adapter,b,docs,4,fixtureEnv,'balance')?.jobId,22);jj[3]=[job('FAST CI','failure')];assert.throws(()=>S.cumulative(fake,adapter,b,docs,4,[]));
 console.log('PASS actual Git fingerprints with fixture API: partial success retained, latest failure blocks reuse, FULL and incomplete history fail closed');
 console.log('PASS real Git different-tree docs, isolated audio, shared core, added/deleted resources, modes and CI changes');
}finally{fs.rmSync(tmp,{recursive:true,force:true})}
