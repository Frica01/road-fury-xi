import assert from 'node:assert/strict';
import {mountProfiles,mountCatalog,mountOwned,mountUsable,mountPurchase,completeMounts,cleanMountCollection,mountClaim,mountAccess} from '../src/vehiclefx.js';
import {cleanSave,exportBackup,parseBackup,restoreBackup} from '../src/quality.js';
const tiers={free:5,coin:7,challenge:5,achievement:3};
assert.equal(mountProfiles.length,20);assert(mountProfiles.every(p=>Object.hasOwn(mountCatalog,p.id)));
for(const [tier,n] of Object.entries(tiers))assert.equal(Object.values(mountCatalog).filter(p=>p.tier===tier).length,n);
for(const p of mountProfiles){const s=cleanSave({vehicle:p.id,cash:123,level:3,stage:7});assert.equal(s.vehicle,p.id);assert(mountOwned(s,p.id));assert.equal(s.cash,123);assert.equal(s.level,3);assert.equal(s.stage,7);assert.deepEqual(cleanSave(s),s);}
const initial=cleanSave({cash:20000});assert.equal(mountProfiles.filter(p=>mountOwned(initial,p.id)).length,5);
assert.equal(cleanSave({vehicle:'eagle',mounts:[]}).vehicle,'sport');
assert.deepEqual(cleanMountCollection(['horse','horse','sport','__proto__',null,'eagle']),['horse','eagle']);
let s=initial,spent=0;
for(const p of Object.values(mountCatalog).filter(p=>p.tier==='coin')){
 assert.equal(mountPurchase(s,p.id,true).reason,'blocked');assert.equal(mountPurchase({...s,cash:p.price-1},p.id).reason,'cash');
 const old=s,r=mountPurchase(s,p.id);assert(r.ok);s=r.save;spent+=p.price;assert.equal(s.cash,old.cash-p.price);assert.equal(s.vehicle,p.id);assert.equal(mountPurchase(s,p.id).reason,'owned');
}
assert.equal(s.cash,20000-spent);
for(const p of mountProfiles){assert(mountUsable(initial,p.id,true));assert.equal(mountUsable(initial,p.id,true,true),mountOwned(initial,p.id));}
const stats={completed:true,mode:'classic',map:'heaven',distance:3000,difficulty:2,rank:2,contacts:0,rescues:0,flights:3,falls:2};
const valid={...initial,progress:{maps:['road','rift','jungle','india','tibet','heaven'],medals:['road','rift','jungle','india','tibet','heaven'],glory:{clean:5}}};
const result=completeMounts(valid,stats);assert.equal(result.fresh.length,8);assert.equal(completeMounts({...valid,mounts:result.owned},stats).fresh.length,0);
for(const bad of [{tainted:true},{online:true},{completed:false},{mode:'free'},{distance:0}])assert.equal(completeMounts(valid,{...stats,...bad}).fresh.length,0);
assert(!completeMounts(initial,{...stats,mode:'time'}).fresh.includes('eagle'));assert(!completeMounts(initial,{...stats,contacts:1}).fresh.includes('owl'));
assert(!completeMounts(initial,{...stats,difficulty:0}).fresh.includes('shuttle'));assert(!completeMounts(initial,{...stats,falls:1}).fresh.includes('toilet'));
const storage=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};};
const src=storage(),dst=storage();src.setItem('roadfury8',JSON.stringify({...s,mounts:[...s.mounts,...result.owned]}));const data=parseBackup(JSON.stringify(exportBackup(src)));restoreBackup(dst,data);assert.deepEqual(JSON.parse(dst.getItem('roadfury8')),data.roadfury8);assert.equal(data.roadfury8.mounts.length,15);
const prices=Object.values(mountCatalog).filter(p=>p.tier==='coin').map(p=>p.price);
console.log('PASS 20 mount migration, 7 transactional exchanges, 8 unlock conditions, online/taint isolation, backup; economy',JSON.stringify({total:spent,rounds:[453,513,926,1048].map(income=>({income,first:Math.ceil(prices[0]/income),last:Math.ceil(prices.at(-1)/income),all:Math.ceil(spent/income)}))}));

const deferred=completeMounts(valid,stats,true);assert.equal(deferred.owned.length,0);assert.equal(deferred.pending.length,8);
const entitled=cleanSave({...valid,mountClaims:deferred.pending});assert.equal(entitled.mountClaims.length,8);assert(!mountOwned(entitled,'eagle'));assert(mountAccess(entitled,'eagle').enabled);
assert(!mountClaim(entitled,'eagle',true).ok);const claimed=mountClaim(entitled,'eagle');assert(claimed.ok);assert(mountOwned(claimed.save,'eagle'));assert.equal(claimed.save.mountClaims.length,7);assert.equal(claimed.save.cash,entitled.cash);assert(!mountClaim(claimed.save,'eagle').ok);
src.setItem('roadfury8',JSON.stringify(entitled));assert.deepEqual(parseBackup(JSON.stringify(exportBackup(src))).roadfury8.mountClaims,entitled.mountClaims);
assert(!mountAccess(initial,'eagle').enabled);assert(mountAccess(initial,'horse').enabled);
assert.equal(completeMounts(entitled,{...stats,tainted:true},true).pending.length,8);
console.log('PASS deferred claim eligibility, persistence, no duplicate grant, no cheat claim');
