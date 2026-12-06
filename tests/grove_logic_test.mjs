import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {PARTS,PACK_BYTES,PACK_SHA,RAW_SHA,buildGroveGeometry,placements,MAX_WIND} from '../src/soul/grove.js';
const sha=x=>createHash('sha256').update(x).digest('hex');
const pack=Buffer.concat(Array.from({length:PARTS},(_,i)=>readFileSync(new URL('../src/soul/grove-assets/part-'+i+'.bin',import.meta.url))));
assert.equal(pack.length,PACK_BYTES);assert.equal(sha(pack),PACK_SHA);const raw=gunzipSync(pack);assert.equal(sha(raw),RAW_SHA);
const data=JSON.parse(raw),meta=JSON.parse(readFileSync(new URL('../src/soul/grove-assets/source.json',import.meta.url),'utf8'));
assert.equal(meta.compressedSHA256,PACK_SHA);assert.equal(meta.rawSHA256,RAW_SHA);assert.deepEqual(meta.source,data.source);
for(const [name,t] of Object.entries(data.textures)){assert.equal(sha(Buffer.from(t.png,'base64')),meta.textures[name].runtimeSHA256);assert.equal(t.cut,meta.textures[name].cut);assert.ok(Math.abs(t.sourceCoverage-t.runtimeCoverage)<.02);assert.ok(t.runtimeSize.every(x=>x<=256));}
const {batches,audit}=buildGroveGeometry(data);assert.equal(placements().length,36);assert.equal(audit.triangles,70892);assert.equal(audit.batches,5);assert.ok(audit.clearance>=.3&&audit.rootAbove<=.1&&audit.rootFar<=15&&audit.rootBelow>=-.3);assert.ok(audit.zeroWeights>0);
for(const b of batches.values()){assert.equal(b.pos.length,b.normal.length);assert.equal(b.uv.length/2,b.pos.length/3);assert.equal(b.weight.length,b.pos.length/3);assert.equal(b.phase.length,b.weight.length);assert.ok(b.weight.every(w=>w>=0&&w<=MAX_WIND+1e-6));assert.ok(b.indices.every(i=>i>=0&&i<b.weight.length));}
assert.throws(()=>buildGroveGeometry({...data,archiveSHA256:'bad'}));
assert.throws(()=>buildGroveGeometry({...data,models:{}}));
const bad=structuredClone(data);bad.models.Pine_1[0].vertices++;assert.throws(()=>buildGroveGeometry(bad));
console.log(JSON.stringify({source:'actual CC0 runtime payload',...audit},null,2));
