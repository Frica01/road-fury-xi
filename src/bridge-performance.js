// VII: exact geometry equivalence and conservative render batching. No LOD or visibility downgrade.
// Versioned immutable borrowed buffers have the same lifetime contract as render-frame.js.
const fields=['positions','normals','colors','uvs','indices'];
const bytes=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
function sameArray(a,b){
 if(a===b)return true;if(!a||!b||a.constructor!==b.constructor||a.byteLength!==b.byteLength)return false;
 const x=bytes(a),y=bytes(b);for(let i=0;i<x.length;i++)if(x[i]!==y[i])return false;return true;
}
export function sameGeometry(a,b){return a.vertices===b.vertices&&a.triangles===b.triangles&&a.colorSize===b.colorSize&&fields.every(k=>sameArray(a[k],b[k]));}
function fingerprint(g){
 let h=2166136261;
 for(const k of fields){const a=g[k];h=Math.imul(h^(a?.byteLength||0),16777619);if(a){const b=bytes(a);for(let i=0;i<b.length;i++)h=Math.imul(h^b[i],16777619);}}
 return [g.vertices,g.triangles,g.colorSize,h>>>0].join(':');
}
export function createGeometryAliases(hash=fingerprint){
 let previous=new Map(),next=null,buckets=null,checks=0,hashes=0;
 function begin(){next=new Map();buckets=new Map();checks=hashes=0;for(const record of new Set(previous.values())){const a=buckets.get(record.hash)||[];a.push(record);buckets.set(record.hash,a);}}
 function resolve(g){
  if(!next)throw Error('Alias frame not begun');let row=next.get(g.id)||previous.get(g.id);
  if(!row){const key=hash(g);hashes++;let a=buckets.get(key);if(!a){a=[];buckets.set(key,a);}
   row=a.find(r=>{checks++;return sameGeometry(r.geometry,g);});
   if(!row){row={hash:key,geometry:g};a.push(row);}
  }
  next.set(g.id,row);return row.geometry;
 }
 function end(){previous=next||new Map();next=buckets=null;return audit();}
 function clear(){previous.clear();next=buckets=null;checks=hashes=0;}
 function audit(){const unique=new Set(previous.values()).size;return {sourceGeometries:previous.size,uniqueGeometries:unique,aliases:previous.size-unique,hashes,comparisons:checks};}
 return {begin,resolve,end,clear,audit};
}
export function batchable(e){
 const m=e.material,a=e.matrix;
 // Actual Tibet A/B/A proved thin instancing drops some prayer flags. Keep those meshes individually drawn; exact geometry sharing is still safe.
 if(e.prayerFlag||e.hero||e.ground||e.roadStart!=null||!m||m.transparent||m.textured||m.wireframe||m.alphaTest>0||m.depthWrite===false||m.alpha!==1||!Array.isArray(a)||a.length!==16||!a.every(Number.isFinite))return false;
 // Only positive uniform orthogonal transforms; no shear, reflection or degenerate scale.
 if(Math.abs(a[3])+Math.abs(a[7])+Math.abs(a[11])+Math.abs(a[15]-1)>1e-8)return false;
 const x=a.slice(0,3),y=a.slice(4,7),z=a.slice(8,11),dot=(u,v)=>u.reduce((n,t,i)=>n+t*v[i],0),s=dot(x,x);
 if(s<1e-8||Math.abs(dot(y,y)-s)>s*1e-7||Math.abs(dot(z,z)-s)>s*1e-7||Math.abs(dot(x,y))+Math.abs(dot(x,z))+Math.abs(dot(y,z))>s*1e-7)return false;
 const det=x[0]*(y[1]*z[2]-y[2]*z[1])-x[1]*(y[0]*z[2]-y[2]*z[0])+x[2]*(y[0]*z[1]-y[1]*z[0]);return det>0;
}
export function planBridge(entries,aliases,on,policy='full'){
 if(!on){aliases.clear();return {rows:entries.map(entry=>({entry,members:null})),audit:{enabled:false,sourceGeometries:new Set(entries.map(e=>e.geometry.id)).size,uniqueGeometries:new Set(entries.map(e=>e.geometry.id)).size,aliases:0,hashes:0,comparisons:0,batches:0,instances:0,savedOwners:0}};}
 const reuse=policy!=='no-alias';if(reuse)aliases.begin();else aliases.clear();const groups=new Map(),rows=[];
 for(const e of entries){const geometry=reuse?aliases.resolve(e.geometry):e.geometry,entry=geometry===e.geometry?e:{...e,geometry};
  if(policy==='no-batch'||!batchable(entry)){rows.push({entry,members:null});continue;}
  const key=JSON.stringify([geometry.id,entry.material.id]);let list=groups.get(key);if(!list){list=[];groups.set(key,list);}list.push(entry);
 }
 let batches=0,instances=0;
 for(const [key,list] of groups){if(list.length<3){for(const entry of list)rows.push({entry,members:null});continue;}
  batches++;instances+=list.length;rows.push({entry:{...list[0],id:'rf-batch:'+key},members:list});
 }
 const sourceCount=new Set(entries.map(e=>e.geometry.id)).size;
 const audit=reuse?aliases.end():{sourceGeometries:sourceCount,uniqueGeometries:sourceCount,aliases:0,hashes:0,comparisons:0};
 return {rows,audit:{enabled:true,...audit,batches,instances,savedOwners:instances-batches}};
}
export function summarizeSamples(values){
 if(!values.length||!values.every(x=>Number.isFinite(x)&&x>=0))throw Error('Invalid measurement');
 const a=[...values].sort((x,y)=>x-y),p=q=>a[Math.min(a.length-1,Math.max(0,Math.ceil(a.length*q)-1))];
 return {samples:a.length,p50:p(.5),p95:p(.95),p99:p(.99),min:a[0],max:a.at(-1)};
}
