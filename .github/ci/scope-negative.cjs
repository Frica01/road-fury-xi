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
 console.log('PASS real Git different-tree docs, isolated audio, shared core, added/deleted resources, modes and CI changes');
}finally{fs.rmSync(tmp,{recursive:true,force:true})}
