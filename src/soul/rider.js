// Original continuous tailored silhouettes; closed parametric sweeps, not disconnected toy-ball joints.
// Geometry generated in SI metres, Y up, -Z forward. Pose is seated; sleeves and trousers span elbows/knees.
const norm=a=>{const n=Math.hypot(...a);if(n<1e-8)throw Error('zero axis');return a.map(x=>x/n);};
const sub=(a,b)=>a.map((x,i)=>x-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const spline=(a,b,c,d,t)=>.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t);
export function sweep(rows,radial=24,steps=5){
 const rings=[];for(let i=0;i<rows.length-1;i++)for(let j=0;j<steps;j++){const t=j/steps;const a=rows[Math.max(0,i-1)],b=rows[i],c=rows[i+1],d=rows[Math.min(rows.length-1,i+2)];rings.push(b.map((_,k)=>spline(a[k],b[k],c[k],d[k],t)));}rings.push(rows.at(-1));
 const positions=[],indices=[];
 for(let i=0;i<rings.length;i++){const r=rings[i],t=norm(sub(rings[Math.min(i+1,rings.length-1)].slice(0,3),rings[Math.max(0,i-1)].slice(0,3)));const ref=Math.abs(t[0])<.9?[1,0,0]:[0,0,1],v=norm(cross(t,ref)),u=norm(cross(v,t));for(let j=0;j<radial;j++){const a=j*2*Math.PI/radial;for(let k=0;k<3;k++)positions.push(r[k]+Math.max(.006,r[3])*u[k]*Math.cos(a)+Math.max(.006,r[4])*v[k]*Math.sin(a));}
 if(i)for(let j=0;j<radial;j++){const a=(i-1)*radial+j,b=(i-1)*radial+(j+1)%radial,c=i*radial+j,d=i*radial+(j+1)%radial;indices.push(a,b,c,b,d,c);}}
 const start=positions.length/3;positions.push(...rings[0].slice(0,3),...rings.at(-1).slice(0,3));for(let j=0;j<radial;j++){const k=(rings.length-1)*radial;indices.push(start,(j+1)%radial,j,start+1,k+j,k+(j+1)%radial);}
 // Orient closed surface outward by signed volume.
 let volume=0;for(let i=0;i<indices.length;i+=3){const [a,b,c]=indices.slice(i,i+3).map(j=>positions.slice(j*3,j*3+3)),q=cross(b,c);volume+=a.reduce((s,x,k)=>s+x*q[k],0)/6;}if(volume<0)for(let i=0;i<indices.length;i+=3)[indices[i+1],indices[i+2]]=[indices[i+2],indices[i+1]];
 return {positions,indices};
}
export function riderParts(){
 const parts=[{name:'racing-suit',color:'suit',rows:[[0,1.09,.35,.08,.07],[0,1.21,.31,.27,.19],[0,1.40,.16,.27,.20],[0,1.59,-.04,.34,.22],[0,1.72,-.18,.31,.18],[0,1.78,-.24,.15,.13],[0,1.82,-.26,.09,.09]]},
 {name:'helmet-shell',color:'ivory',rows:[[0,1.72,-.28,.07,.07],[0,1.81,-.30,.24,.24],[0,1.99,-.33,.30,.31],[0,2.15,-.33,.27,.28],[0,2.26,-.31,.17,.19],[0,2.29,-.30,.015,.015]]},
 {name:'visor',color:'visor',rows:[[0,1.87,-.54,.13,.06],[0,1.95,-.57,.265,.09],[0,2.04,-.57,.265,.09],[0,2.09,-.54,.13,.05]]},
 {name:'back-panel',color:'pink',rows:[[0,1.28,.45,.06,.02],[0,1.42,.37,.17,.04],[0,1.59,.24,.24,.045],[0,1.70,.09,.13,.035],[0,1.74,.01,.035,.012]]},
 {name:'helmet-stripe',color:'pink',rows:[[0,1.85,-.07,.035,.016],[0,2.00,-.018,.065,.018],[0,2.14,-.045,.065,.018],[0,2.22,-.10,.04,.014]]}];
 for(const s of [-1,1]){const name=s<0?'L':'R';parts.push({name:'sleeve-'+name,color:'suit',arm:s,rows:[[s*.22,1.68,-.10,.12,.12],[s*.34,1.61,-.16,.13,.13],[s*.43,1.49,-.27,.115,.115],[s*.45,1.46,-.40,.096,.096],[s*.405,1.41,-.54,.078,.075]]},{name:'glove-'+name,color:'dark',arm:s,rows:[[s*.41,1.42,-.46,.07,.07],[s*.405,1.41,-.54,.092,.068],[s*.39,1.40,-.60,.055,.055]]},{name:'trouser-'+name,color:'dark',rows:[[s*.15,1.24,.33,.14,.14],[s*.28,1.10,.20,.155,.14],[s*.39,.87,-.10,.14,.13],[s*.39,.75,-.06,.115,.11],[s*.35,.58,.21,.095,.095]]},{name:'boot-'+name,color:'ivory',rows:[[s*.35,.57,.26,.075,.06],[s*.35,.54,.15,.11,.09],[s*.35,.54,-.02,.11,.09],[s*.35,.54,-.13,.04,.04]]});}return parts;
}
export function makeRider(B,scene,root,low=false){
 const palette={suit:'#12a9bb',ivory:'#fff4d2',visor:'#202340',pink:'#ff527f',dark:'#34304e'};
 const mats=Object.fromEntries(Object.entries(palette).map(([k,c])=>{const m=new B.PBRMaterial('soul:'+k,scene);m.albedoColor=B.Color3.FromHexString(c);m.roughness=k==='visor'?.23:.58;m.metallic=k==='visor'?.22:.04;return [k,m];}));
 const arms=new Map();for(const s of [-1,1]){const a=new B.TransformNode('continuous-arm-'+s,scene);a.parent=root;a.position.set(s*.22,1.68,-.10);arms.set(s,a);}
 for(const p of riderParts()){const g=sweep(p.rows,low?12:24,low?3:5),m=new B.Mesh('soul-'+p.name,scene),vd=new B.VertexData();const parent=p.arm?arms.get(p.arm):root;vd.positions=g.positions.map((x,i)=>x-(p.arm?[p.arm*.22,1.68,-.10][i%3]:0));vd.indices=g.indices;vd.normals=[];B.VertexData.ComputeNormals(vd.positions,vd.indices,vd.normals,{useRightHandedSystem:true});vd.applyToMesh(m);m.material=mats[p.color];m.overrideMaterialSideOrientation=B.Material.CounterClockWiseSideOrientation;m.parent=parent;}
 return {pose(p){for(const [s,a] of arms){const phase=p.side===s?(p.windup>0?1-p.windup/.14:p.recovery>0?p.recovery/.16:0):0;a.rotation.z=s*phase*.65;}}};
}
