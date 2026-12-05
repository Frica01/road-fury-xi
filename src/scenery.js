import {COASTAL_SURFACE,JUNGLE_SURFACE,CYBER_SURFACE} from './visual-style.js';
// V11-J: CPU-built, vertex-coloured scenery batches. No new driveable obstacles.
// Coordinates are local to a road sample, so the geometry stays independent of layout.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const random=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v);};
const linear=c=>{c/=255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4;};
const rgb=(c,t=1)=>[16,8,0].map(s=>clamp(linear((c>>s)&255)*t,0,1));
export const sceneryThemes={
 road:{label:'海岸灯塔',stone:0xd2d6ce,trim:0xe7ddd0,light:0xffcc83,kind:'lighthouse'},
 rift:{label:'时空遗迹',stone:0x788b94,trim:0x384858,light:0x79e8ff,kind:'rift'},
 jungle:{label:'雨林石庙',stone:0x5f7561,trim:0x8e9471,light:0xf2b95e,kind:'temple'},
 india:{label:'河岸宫殿',stone:0xcb9974,trim:0xf0d3aa,light:0xffda91,kind:'palace'},
 tibet:{label:'雪山寺院',stone:0xd0d6d7,trim:0x9b3c32,light:0xeac16c,kind:'monastery'},
 desert:{label:'红岩天然拱门',stone:0xb77850,trim:0xe2b47d,light:0xffd38b,kind:'arch'},
 cyber:{label:'霓虹天际线',stone:0x35485f,trim:0x526b89,light:0x36d9f1,kind:'tower'},
 heaven:{label:'金顶天宫',stone:0xe3dfcb,trim:0xcf9b49,light:0xffdd91,kind:'pagoda'},
 lava:{label:'火山熔岩柱',stone:0x4e3f40,trim:0x322c35,light:0xff7227,kind:'volcano'},
 alien:{label:'异星观测站',stone:0x71648c,trim:0xa8b6cf,light:0x75f3d8,kind:'station'},
 candy:{label:'糖果城堡',stone:0xe8a4cb,trim:0xfce2cc,light:0xff78aa,kind:'castle'},
 ocean:{label:'深海穹顶',stone:0x4a8097,trim:0x8bc6c7,light:0x71e9ec,kind:'dome'},
sakura:{label:"樱花物语",stone:0xe79bb9,trim:0xb64245,light:0xffe0bf,kind:"torii"},egypt:{label:"法老遗迹",stone:0xd4a566,trim:0xe8c18a,light:0xffde8c,kind:"pyramid"},moon:{label:"星际漫游",stone:0x9ba8c3,trim:0x5e6d92,light:0x83efff,kind:"moonbase"},giant:{label:"巨物森林",stone:0xd47bc6,trim:0x7ad3ad,light:0xc2ff80,kind:"mushroom"},tropical:{label:"热带狂欢",stone:0xf5d49c,trim:0x56a47c,light:0x69d9e3,kind:"island"},carnival:{label:"疯狂游乐园",stone:0xff8b75,trim:0x5c8fd8,light:0xffd45b,kind:"ferris"}
};
function batch(){const positions=[],colors=[];
 function tri(a,b,c,color,t=1){positions.push(...a,...b,...c);const v=rgb(color,t);colors.push(...v,...v,...v);}
 function quad(a,b,c,d,color,t=1){tri(a,b,c,color,t);tri(a,c,d,color,t);}
 function box(x,y,z,w,h,d,c){const a=x-w/2,b=x+w/2,l=y-h/2,u=y+h/2,f=z-d/2,k=z+d/2;
  quad([a,l,f],[a,u,f],[b,u,f],[b,l,f],c,.86);quad([b,l,k],[b,u,k],[a,u,k],[a,l,k],c,.95);
  quad([a,l,k],[a,u,k],[a,u,f],[a,l,f],c,.76);quad([b,l,f],[b,u,f],[b,u,k],[b,l,k],c,.92);
  quad([a,u,f],[a,u,k],[b,u,k],[b,u,f],c,1.17);quad([a,l,k],[a,l,f],[b,l,f],[b,l,k],c,.62);
 }
 // Uneven ring mesh with a different outline at every level. Bottom at y.
 function rock(x,y,z,rx,h,rz,c,seed,n=10,levels=5,style=''){const rings=[];for(let j=0;j<=levels;j++){const t=j/levels,r=Math.pow(Math.max(.03,1-t),.62);const ring=[];for(let i=0;i<n;i++){const a=i*2*Math.PI/n,noise=.78+.40*random(seed+i*7.1+j*13.2);
   if(!style){ring.push([x+Math.cos(a)*rx*r*noise+rx*.18*t*Math.sin(seed),y+h*t+(j===0||j===levels?0:h*.055*(random(seed+i+j*31)-.5)),z+Math.sin(a)*rz*r*noise+rz*.16*t*Math.cos(seed)]);continue;}
   // Broad coherent flanks, rather than independent random faceting at every ring.
   const phase=random(seed+91)*Math.PI*2,crest=.5+.5*Math.cos(a*2+phase),spur=.5+.5*Math.cos(a*3-phase);
   const shoulder=style==='desert'?.90+.08*Math.sin(t*Math.PI*2):style==='tibet'?.82+.13*crest:.86+.10*spur;
   const spread=Math.min(1.03,shoulder*(.92+.12*crest))*(.96+.04*Math.cos(t*Math.PI));
   const ridgeHeight=j===0||j===levels?t:clamp(t+Math.sin(t*Math.PI)*(.055*(crest-.5)+.035*(spur-.5)),0,1);
   ring.push([x+Math.cos(a)*rx*r*spread+rx*.12*t*Math.sin(seed),y+h*ridgeHeight,z+Math.sin(a)*rz*r*spread+rz*.10*t*Math.cos(seed)]);}rings.push(ring);}
  for(let j=0;j<levels;j++)for(let i=0;i<n;i++){const k=(i+1)%n,t=.72+.36*random(seed+i*2+j*17);
   const band=j/levels,face=.88+.14*Math.cos(i*2*Math.PI/n-.6),shade=style?face*(.83+.25*band+(style==='desert'&&j%2===0?.09:0)):t;
   const color=style==='tibet'&&band>=.6?0xdce7e9:style==='jungle'&&band<.4?0x526b54:style==='lava'&&band<.4?0x3c343b:style==='alien'&&band>=.6?0xa6a0c5:style==='road'&&band<.4?0x777f73:c;
   quad(rings[j][i],rings[j+1][i],rings[j+1][k],rings[j][k],color,shade);}
  for(let i=0;i<n;i++)tri(rings[levels][i],[x+rx*(style?.12:.18)*Math.sin(seed),y+h,z+rz*(style?.10:.16)*Math.cos(seed)],rings[levels][(i+1)%n],style==='tibet'?0xe8f0f2:style==='alien'?0xa6a0c5:c,1.15);
 }
 function lathe(x,y,z,profile,c,n=16){const rings=profile.map(([h,r])=>Array.from({length:n},(_,i)=>{let a=i*2*Math.PI/n;return[x+Math.cos(a)*r,y+h,z+Math.sin(a)*r]}));for(let j=0;j<rings.length-1;j++)for(let i=0;i<n;i++){let k=(i+1)%n;quad(rings[j][i],rings[j+1][i],rings[j+1][k],rings[j][k],c,.85+.18*Math.sin(i*2*Math.PI/n));}}
 return {positions,colors,tri,quad,box,rock,lathe};
}
// Building windows are geometry, not extra objects or one draw call per window.
function facade(s,e,x,y,z,w,h,d,t,seed){s.box(x,y+h/2,z,w,h,d,t.stone);s.box(x,y+h+.25,z,w+.7,.5,d+.7,t.trim);const floors=Math.max(2,Math.floor(h/3.2));for(let j=0;j<floors;j++){const wy=y+1.7+j*3.2;if(wy>y+h-1)break;for(let k=0;k<3;k++){const zz=z+(k-1)*d*.29;for(const side of [-1,1]){s.box(x+side*(w/2+.04),wy,zz,.09,1.65,d*.21,0x253744);if(random(seed+j*11+k*3+side)>.36)e.box(x+side*(w/2+.10),wy,zz,.05,1.23,d*.16,t.light);}}for(let k=0;k<3;k++){const xx=x+(k-1)*w*.28;s.box(xx,wy,z+d/2+.045,w*.20,1.65,.09,0x263744);if(random(seed+j*17+k)>.5)e.box(xx,wy,z+d/2+.1,w*.15,1.2,.05,t.light);}}}
function landmark(s,e,t,x,y,z,seed){const B=(a,b,c,w,h,d,col=t.stone)=>s.box(x+a,y+b,z+c,w,h,d,col),L=(a,b,c,p,col=t.trim,n=16)=>s.lathe(x+a,y+b,z+c,p,col,n),R=(a,b,c,rx,h,rz,col=t.stone)=>s.rock(x+a,y+b,z+c,rx,h,rz,col,seed+a+b,12,6),E=(a,b,c,w,h,d)=>e.box(x+a,y+b,z+c,w,h,d,t.light);
 switch(t.kind){
 case 'lighthouse':B(0,.3,0,13,.6,13);L(0,0,0,[[0,4],[2,3.5],[19,2.3],[20,3.1],[21,3.1]],t.stone);L(0,0,0,[[6,3.25],[9,3.05]],0xb84d43);L(0,0,0,[[14,2.75],[17,2.55]],0xb84d43);L(0,20.8,0,[[0,2.55],[2.8,2.55]],0x354d58);for(let i=0;i<8;i++){const a=i*Math.PI/4;E(Math.cos(a)*2.5,22,Math.sin(a)*2.5,.55,1.6,.55);}L(0,23.6,0,[[0,3.1],[2,0]],0x983f39);break;
 case 'rift':for(let i=0;i<15;i++){let a=i*Math.PI*2/15;B(Math.cos(a)*9,12+Math.sin(a)*9,0,2.3,2.3,3.2,t.trim);E(Math.cos(a)*8.9,12+Math.sin(a)*8.9,1.7,1.1,1.1,.25);}B(-8,3,0,3,6,5);B(8,3,0,3,6,5);break;
 case 'temple':case 'monastery':case 'pagoda':{const n=t.kind==='pagoda'?4:3;for(let j=0;j<n;j++){const w=16-j*3.2;B(0,1.6+j*3.3,0,w,3.2,w*.8);B(0,3.3+j*3.3,0,w+2,.65,w*.8+2,t.trim);for(let k=0;k<3;k++)B((k-1)*w*.27,1.8+j*3.3,w*.4+.1,w*.15,1.9,.2,0x34464a);}if(t.kind==='pagoda')L(0,n*3.3,0,[[0,4],[.7,4.6],[2.8,.3],[4,0]],t.trim,8);else B(0,n*3.3+.8,0,3,1.6,3,t.trim);for(let side of [-1,1])B(side*10,1.1,0,3,2.2,4,t.trim);break;}
 case 'palace':B(0,4,0,19,8,12);B(0,8.3,0,20,.6,13,t.trim);L(0,8.6,0,[[0,5],[1.1,5.4],[3.6,3.7],[5.2,.4],[6,0]],t.trim);for(let side of [-1,1]){L(side*10,0,0,[[0,1.9],[10,1.4],[11,2.1],[12,2.1],[14,0]],t.stone);B(side*5,3.7,6.1,2,5,.25,0x795745);}B(0,3.3,6.1,3,5,.25,0x714e3e);break;
 case 'arch':R(-8,0,0,4.7,15,5.8);R(8,0,0,4.7,16,5.5);for(let i=0;i<=10;i++){let a=i*Math.PI/10;R(Math.cos(a)*8,8+Math.sin(a)*8,0,3.2,3.4,4.5,i%2?t.trim:t.stone);}break;
 case 'tower':facade(s,e,x,y,z,13,34,13,t,seed);facade(s,e,x+17,y,z-5,11,22,11,t,seed+1);B(0,36,0,2.5,4,2.5,t.trim);E(0,39,0,.4,3,.4);break;
 case 'volcano':R(0,0,0,17,29,15);L(0,22,0,[[0,6],[1,4.5],[2,3]],t.trim);for(let i=0;i<7;i++){let a=i*Math.PI*2/7;E(Math.cos(a)*4,23,Math.sin(a)*4,1.3,.3,1.3);}for(let i=0;i<5;i++)R(-12+i*6,0,9,2.8,7+random(seed+i)*5,3,t.trim);break;
 case 'station':L(0,0,0,[[0,3],[3,3],[4,2],[11,2],[13,4]],t.trim);L(0,13,0,[[0,4],[1.7,11],[3,8],[4,3],[5,0]],t.stone);for(let i=0;i<12;i++){let a=i*Math.PI/6;E(Math.cos(a)*9,15,Math.sin(a)*9,.8,.6,.8);}break;
 case 'castle':B(0,4,0,14,8,12);for(let side of [-1,1]){L(side*8,0,0,[[0,2.7],[10,2.7]],t.stone);L(side*8,10,0,[[0,3.3],[4,0]],t.trim);E(side*8,7,2.7,.9,1.6,.15);}B(0,3,6.1,3,5,.2,0x9a548a);L(0,8,0,[[0,4],[5,0]],t.trim);break;
 case 'torii':{
  for(const side of [-1,1]){B(side*5,5,0,1.1,10,1.1,0xc94e49);B(side*5,.55,0,1.8,1.1,1.8,0x664d50);}
  B(0,9.4,0,13,.7,1.2,0xc94e49);B(0,11,0,16,1,2.2,0x873f47);B(0,11.8,0,13,.45,2.6,0x403d54);
  for(const side of [-1,1]){L(side*11,0,0,[[0,.7],[5,.65],[6,.25]],0x76524b,8);for(let i=0;i<3;i++)R(side*11+(i-1)*2,4+i*.7,-1,3.2,3,3,i===1?0xf8c4d8:0xe88ead);}break;
 }
 case 'pyramid':{
  for(const [ox,oz,ht,r] of [[0,0,22,17],[-17,-12,13,10],[15,-14,11,8]])for(let i=0;i<8;i++){const a=i/8,b=(i+1)/8;L(ox,ht*a,oz,[[0,r*(1-a)],[ht/8,r*(1-b)]],i%2?t.stone:t.trim,4);}
  for(const side of [-1,1]){B(side*7,1,18,4,2,4);L(side*7,2,18,[[0,1.25],[7,.95],[8.5,0]],0xc29658,4);}break;
 }
 case 'moonbase':{
  L(0,0,0,[[0,9],[1.4,9],[2.6,7],[3.2,5],[8,4],[11,2],[12,0]],t.stone,16);
  L(0,3,0,[[0,6],[.7,6]],t.trim,16);for(let i=0;i<8;i++){const a=i*Math.PI/4;E(Math.cos(a)*8,1.7,Math.sin(a)*8,1,.55,1);}
  B(14,1.2,0,9,2.4,5,t.trim);B(14,3,0,8,.25,4.6,0x395c94);B(0,14,0,.4,5,.4);E(0,16.5,0,.65,.65,.65);L(-15,-1,-12,[[0,8],[1.7,7],[.3,5]],0x747b95,14);
  const px=Math.sign(x)*40;
  L(px,28,-20,[[0,0],[2,8],[6,12],[12,14],[18,12],[22,8],[24,0]],0x98a6e4,16);
  L(px,39,-20,[[0,15],[.25,22],[.65,22],[.8,15]],0xc6c2eb,24);break;
 }
 case 'mushroom':{
  for(const [ox,oz,ht,r] of [[0,0,15,10],[-13,-9,10,6],[12,8,8,5]]){
   L(ox,0,oz,[[0,2],[ht*.55,1.5],[ht*.75,1.9]],0xf5dfbd,10);L(ox,ht*.7,oz,[[0,2],[.6,r*.8],[1.8,r],[ht*.3,r*.66],[ht*.39,0]],ox===0?t.stone:t.trim,16);
   for(let j=0;j<5;j++){const a=j*2*Math.PI/5;L(ox+Math.cos(a)*r*.63,ht*.99,oz+Math.sin(a)*r*.63,[[0,.75],[.3,.45],[.45,0]],0xffeac4,7);}
  }break;
 }
 case 'island':{
  B(0,1,0,14,2,10,0xd49e65);B(0,3,0,11,3,8,0xffe8bf);L(0,4.5,0,[[0,8],[2.5,0]],0xb47143,4);
  for(const side of [-1,1]){L(side*11,0,-2,[[0,.65],[7,.38],[9,.27]],0x9a7150,8);for(let j=0;j<7;j++){let a=j*Math.PI*2/7,dx=Math.cos(a),dz=Math.sin(a);s.tri([x+side*11,y+9,z-2],[x+side*11+dx*6-dz,y+7.4,z-2+dz*6+dx],[x+side*11+dx*6+dz,y+7.4,z-2+dz*6-dx],0x3ca875);}}B(0,.35,12,9,.7,8,0xd3ac7e);break;
 }
 case 'ferris':{
  const rad=12,cy=15;B(-4,4,0,1.5,8,3,t.trim);B(4,4,0,1.5,8,3,t.trim);
  for(let j=0;j<16;j++){const a=j*Math.PI/8,b=(j+1)*Math.PI/8,ax=rad*Math.cos(a),ay=cy+rad*Math.sin(a),bx=rad*Math.cos(b),by=cy+rad*Math.sin(b);s.quad([x+ax,y+ay,z-.35],[x+bx,y+by,z-.35],[x+bx,y+by,z+.35],[x+ax,y+ay,z+.35],t.trim);s.tri([x,y+cy,z],[x+ax,y+ay,z-.12],[x+ax,y+ay,z+.12],0xffe8b0);if(j%2===0){B(ax,ay-1,0,2.7,2.1,2.4,[0xff6f78,0x62d6d1,0xf8cc57,0xae91f8][j/2%4]);E(ax,ay-.8,1.25,1.7,.7,.1);}}L(0,cy-.5,0,[[0,1],[1,1]],0xffdc82,12);
  // A connected coaster ribbon and support columns, placed away from the road.
  const side=Math.sign(x),trackY=i=>6+5*Math.sin(i*Math.PI/8);
  for(let i=0;i<16;i++){const a=side*(23+i*2.1),b=side*(23+(i+1)*2.1),ya=trackY(i),yb=trackY(i+1);
   for(const z0 of [-11,-9])s.quad([x+a,y+ya,z+z0-.12],[x+b,y+yb,z+z0-.12],[x+b,y+yb,z+z0+.12],[x+a,y+ya,z+z0+.12],0xea7586);
   s.quad([x+a,y+ya-.3,z-11],[x+b,y+yb-.3,z-11],[x+b,y+yb-.3,z-9],[x+a,y+ya-.3,z-9],0x8a6eb3);
   if(i%3===0)B(a,ya/2,-10,.45,ya,.55,t.trim);
  }break;
 }
 case 'dome':L(0,0,0,[[0,12],[1,12],[5,11],[9,8],[11,4],[12,0]],t.stone,24);for(let i=0;i<16;i++){const a=i*Math.PI/8;E(Math.cos(a)*11.7,1.8,Math.sin(a)*11.7,.9,1,.9);}B(0,1,12,4,2,3,t.trim);break;
 }
}
// Staggered layers: inland escarpments, sea stacks and small coastal structures.
// Keep large meshes well beyond every possible race-layout envelope.
function coastalScenery(s,e,d,q,landscape=false){
 const low=q==='low',hi=q==='high',seed=d+37,style=landscape?'road':'';
 const ridge=14+random(seed)*18;
 s.rock(-78,-4,0,19,ridge,21,0x758b7d,seed,low?7:12,low?3:5,style);
 s.rock(-120,-5,-7,24,ridge+17,28,0x819a9b,seed+6,low?7:12,low?3:5,style);
 if(!low)s.rock(-57,-3,5,9,6+random(seed+9)*7,12,0x9d9c85,seed+9,9,4,style);
 // Sparse offshore stacks give a clear sea horizon, not a repeated wall of rocks.
 if(d%240===0){s.rock(111,-3,-5,18,9+random(seed+5)*11,22,0x8b9e98,seed+1,low?7:11,low?3:5,style);if(hi)s.rock(154,-4,8,22,16,24,0x93a8ae,seed+3,10,4,style);}
 // Rest facilities, service buildings and navigation boards, outside all drivable paths.
 if(d%480===0){const x=-55;s.box(x,1.7,1,8,3.4,8,0xd2c7b5);s.box(x,3.6,1,9,.4,9,0x485e63);s.box(x+4.05,1.8,1,.10,1.65,4.8,0x3e5a64);e.box(x+4.13,1.8,1,.04,.11,4.4,0xd7c7a0);}
 if(d%240===0){const x=40;s.box(x,1.7,0,.18,3.4,.18,COASTAL_SURFACE.rail);s.box(x,3.1,0,2.6,1.25,.16,0x285d6a);s.box(x,3.1,.09,2.34,.07,.04,0xe2e6d9);s.box(x-.72,3.43,.09,.65,.07,.04,0xe2e6d9);}
}
// Render-only guardrail profile and road-surface markings. Each chunk has one batch,
// replacing the previous four cylindrical guardrail pieces on the benchmark road.
export function coastalRoadData(d,position,quality='high',forkSide=0){
 const s=batch(),point=(z,x,y)=>position(z,x,y),steps=quality==='low'?2:4;
 const ribbon=(a,b,x0,x1,y0,y1,c)=>{for(let i=0;i<steps;i++){const u=a+(b-a)*i/steps,v=a+(b-a)*(i+1)/steps;const A=point(u,x0,y0),B=point(u,x1,y1),C=point(v,x1,y1),D=point(v,x0,y0);s.quad(A,B,C,D,c);}};
 for(const side of [-1,1]){
  // Thin shoulder aggregate/rumble-strip edge, remains within original road surface.
  const x0=side===1?6.86:-6.98,x1=x0+.12;ribbon(d,d+10,x0,x1,.051,.051,0x8b9696);
  if(quality!=='low')for(let k=0;k<5;k++)ribbon(d+1+k*1.8,d+1.18+k*1.8,x0,x1,.056,.056,0xb8b9ae);
  if(side===forkSide)continue;
  // W-profile facing the roadway. Two-sided winding is not needed: visible faces
  // face toward the roadway; top and back cap are included explicitly.
  const x=side*8,inside=x-side*.085,outer=x+side*.055;
  for(const [a,b,c] of [[.38,.48,0x85949d],[.48,.59,0xb2bec3],[.59,.70,0x758690]]){
   const xa=a===.48?inside:outer,xb=b===.59?inside:outer;
   if(side===1)ribbon(d,d+10,xb,xa,b,a,c);else ribbon(d,d+10,xa,xb,a,b,c);
  }
  ribbon(d,d+10,Math.min(inside,outer),Math.max(inside,outer),.70,.70,0xc0c8c9);
  const post=point(d+0.3,x,.30);s.box(...post,.13,.60,.18,0x677a84);
  if(quality!=='low'){const p=point(d+5,x,.30);s.box(...p,.13,.60,.18,0x677a84);}
  const mark=point(d+0.35,x-side*.115,.62);s.box(...mark,.055,.075,.23,side===1?0xc7e1df:0xe6b45f);
 }
 return s;
}

export function coastalTunnelData(d,position,local=d){
 const s=batch();if(local<=1800||local>=2130)return s;
 // The existing tunnel boxes are centred at each 10m chunk anchor. Ceiling underside is y+5.7.
 const [x,y,z]=position(d,0,5.66);
 for(const side of [-1,1]){const a=x+side*5.5-.13,b=a+.26;
  s.quad([a,y,z-4.6],[b,y,z-4.6],[b,y,z+4.6],[a,y,z+4.6],0xf1e8cc);
 }
 return s;
}
// City layers: rigid, render-only blocks beyond every locked layout's shoulders.
function cyberScenery(s,e,d,q){
 const t=CYBER_SURFACE,low=q==='low',hi=q==='high';
 for(const side of [-1,1]){
  const x=side*(53+random(d+side)*7),h=22+random(d+side*11)*23,w=10+random(d+side*5)*4;
  const tint=side<0?t.cyan:t.amber;
  s.box(x,h/2,0,w,h,12,t.glass);s.box(x,h+.35,0,w+1,.7,13,t.steel);
  s.box(x,h+3,0,w*.56,5,7,t.deck);
  // Broad facade ribs and selective windows instead of saturated stripes on every floor.
  for(const z of [-4.5,4.5])s.box(x-side*(w/2+.09),h*.5,z,.18,h,.35,t.steel);
  for(let y=3;y<h-1;y+=low?8:4){for(const z of low?[0]:[-3.3,3.3])if(random(d+y*17+z+side)>.27)e.box(x-side*(w/2+.20),y,z,.07,.48,low?4.5:3.0,tint);}
  if(!low){const fx=side*(88+random(d+side*31)*12),fh=40+random(d+side*23)*35;s.box(fx,fh/2,-7,20,fh,22,0x39495f);s.box(fx,fh+2,-7,13,4,15,0x465970);e.box(fx-side*10.08,fh*.66,-7,.10,fh*.44,.38,t.violet);}
  if(hi){const fx=side*126,fh=50+random(d+side*7)*28;s.box(fx,fh/2,4,24,fh,26,0x47586b);s.box(fx,fh+3,4,12,6,12,t.steel);}
  // A side-running elevated transit deck, not an extra playable lane or overhead obstacle.
  if(d>=3210&&d<3390){const rx=side*38;s.box(rx,6,0,1.5,12,1.5,t.steel);s.box(rx,12,0,5,.65,12,t.deck);e.box(rx-side*2.55,12.2,0,.08,.15,11.5,t.cyan);}
 }
}
// Thin ground-conforming luminous inlays: no new obstruction, no physics change.
export function cyberTrackData(d,position,quality='high',local=d){const s=batch();if(local<0||local>=6000)return s;
 const corridor=local>=3210&&local<3390,spacing=quality==='low'?40:20;
 if(!corridor&&local%spacing!==0)return s;
 for(const side of [-1,1]){const a=side*6.18,b=side*6.48,l=Math.min(a,b),r=Math.max(a,b),length=corridor?8.2:3.2,start=d+.7;const steps=quality==='low'?2:4;
  for(let i=0;i<steps;i++){const u=start+length*i/steps,v=start+length*(i+1)/steps;s.quad(position(u,l,.049),position(u,r,.049),position(v,r,.049),position(v,l,.049),side<0?CYBER_SURFACE.cyan:CYBER_SURFACE.amber,.80);}
 }
 return s;
}
export const landscapeThemes=Object.freeze(['road','jungle','tibet','desert','lava','alien']);
export function sceneryData(mode,d,quality='high',nextGen=true){
 const t=sceneryThemes[mode]||sceneryThemes.road,s=batch(),e=batch();
 if(d<0||d>6000)return {solid:s,light:e,landmark:false};
 const newWorld=['sakura','egypt','moon','giant','tropical','carnival'].includes(mode);
 const interval=newWorld?(quality==='low'?80:quality==='mid'?60:40):(quality==='low'?120:quality==='mid'?80:60);
 const special=[720,2440,4340].includes(d),landscape=nextGen&&quality==='high'&&!special&&landscapeThemes.includes(mode);
 if(!special&&d%interval!==0)return {solid:s,light:e,landmark:false};
 // World-space alignment can bend by several metres over the length of a model.
 // Keep decoration outside all locked road envelopes, including portal layouts; new-world silhouettes use the closer audited offset.
 if(special){const side=d===2440?-1:1;landmark(s,e,t,side*72,0,0,d+mode.length);}
 else if(['sakura','egypt','moon','giant','tropical','carnival'].includes(mode)){
  const side=Math.floor(d/interval)%2?1:-1,x=side*46;
  if(mode==='sakura'){for(let j=0;j<2;j++){s.lathe(x+side*j*8,0,-j*5,[[0,.5],[5,.34],[6,.2]],0x79564e,6);s.rock(x+side*j*8,4,-j*5,3.6,3.7,3.8,j?0xf5b7d1:0xe996be,d+j,8,3);}}
  else if(mode==='egypt'){s.lathe(x,0,0,[[0,9],[11,0]],t.stone,4);s.lathe(x+side*9,0,-9,[[0,1.3],[8,.8],[10,0]],t.trim,4);}
  else if(mode==='moon'){s.lathe(x,-1,0,[[0,8],[1.5,8],[1.9,6],[.3,4.8]],t.trim,12);s.rock(x+side*9,0,-10,5,4,7,t.stone,d,8,3);}
  else if(mode==='giant'){s.lathe(x,0,0,[[0,1.5],[7,1],[9,1.8]],0xf0d8bc,8);s.lathe(x,8,0,[[0,1.8],[1,5],[2,6],[4,3],[5,0]],d%120===0?t.stone:t.trim,12);}
  else if(mode==='tropical'){s.lathe(x,0,0,[[0,.6],[8,.35],[10,.2]],0x996c49,7);for(let i=0;i<7;i++){const a=i*Math.PI*2/7,dx=Math.cos(a),dz=Math.sin(a);s.tri([x,10,0],[x+dx*6-dz,7.8,dz*6+dx],[x+dx*6+dz,7.8,dz*6-dx],0x3b9d70);}s.box(x+side*9,.8,-10,8,1.6,5,t.stone);}
  else {for(let i=0;i<3;i++){s.box(x+side*i*5,1.4,-i*5,3,2.8,3,[0xffa26f,0x82c7e8,0xd5a4ee][i]);s.lathe(x+side*i*5,2.8,-i*5,[[0,2.6],[2,0]],t.trim,8);}for(let i=0;i<4;i++){s.box(x+side*(10+i*4),3+i*.5,-10,.3,6+i,.3,t.trim);s.box(x+side*(10+i*4),6+i,-10,4.4,.5,2.1,t.stone);}}
 }
 else if(mode==='road'){coastalScenery(s,e,d,quality,landscape);}
 else if(mode==='cyber'){cyberScenery(s,e,d,quality);}
 else if(mode==='india'){const side=Math.floor(d/interval)%2?1:-1;facade(s,e,side*50,0,0,10,10+random(d)*12,12,t,d);}
 else {for(const side of [-1,1]){const h=8+random(d+side)*17;s.rock(side*60,-2,0,12,h,15,t.stone,d+side,quality==='low'?7:11,quality==='low'?3:5,landscape?mode:'');if(quality!=='low')s.rock(side*74,-3,-12,15,h*.76,17,t.trim,d+side*7,9,4,landscape?mode:'');}}
 return {solid:s,light:e,landmark:special,landscape};
}
// A single thin mesh of surface-conforming details, no collision or elevated geometry.
export function roadDetailData(d,position,quality='high'){
 const s=batch();if(d<0||d>=5980||d%(quality==='low'?40:20)!==0)return s;
 const point=(z,x)=>position(z,x,.043);
 const patch=(a,b,x0,x1,c,t)=>{for(let j=0;j<4;j++){let u=a+(b-a)*j/4,v=a+(b-a)*(j+1)/4;s.quad(point(u,x0),point(u,x1),point(v,x1),point(v,x0),c,t);}};
 for(const side of [-1,1]){let x0=side<0?-6.98:6.78,x1=side<0?-6.78:6.98;patch(d,d+10,x0,x1,0x8a8173,.72);for(let i=0;i<(quality==='low'?3:7);i++){let z=d+.5+i*1.2,x=side*(6.83+random(d+i)*.11);patch(z,z+.16,x-.024,x+.024,0xbbb5a5,.76);}}
 if(d%80===0){for(const [a,b] of [[-6.6,-.17],[.17,6.6]]){for(let x=a;x<b;x+=.5)patch(d+4,d+4.045,x,Math.min(b,x+.5),0x373a3c,.78);}}
 return s;
}

// V13.2-B: deterministic forest batches in actual world coordinates. Each batch
// owns only its geometry; the caller shares a single two-sided foliage material.
export function jungleForestData(d,position,quality='high',boundsAt=()=>({min:-20.1,max:20.1}),local=d){
 const s=batch(),low=quality==='low',hi=quality==='high';
 // Anchor each plant to its terrain sample; keep its geometry rigid in world space.
 // Leave the whole branch and its shoulders clear, including when entering via a portal.
 const edge=(side,at,r)=>{let n=8;for(let j=-Math.ceil(r);j<=Math.ceil(r);j++){const b=boundsAt(d-at+j);n=Math.max(n,side<0?-b.min:b.max);}return side*n;};
 const anchored=(x,z,fn)=>{const start=s.positions.length;fn();const [px,py,pz]=position(d-z,x,0);for(let i=start;i<s.positions.length;i+=3){s.positions[i]+=px-x;s.positions[i+1]+=py;s.positions[i+2]+=pz-z;}};
 function frond(x,z,size,seed){const n=low?4:hi?7:5;for(let i=0;i<n;i++){const a=i*2*Math.PI/n+random(seed)*2,dx=Math.cos(a),dz=Math.sin(a),base=[x,.10,z];let prev=base,pl=base,pr=base;const c=JUNGLE_SURFACE.fern,shade=.80+random(seed+i)*.30;for(let j=1;j<=4;j++){const t=j/4,tip=[x+dx*size*t,.12+size*(.47*Math.sin(t*Math.PI*.76)+.12*t),z+dz*size*t],w=size*.17*Math.sin(Math.PI*t);const l=[tip[0]-dz*w,tip[1]-.055*Math.sin(Math.PI*t),tip[2]+dx*w],r=[tip[0]+dz*w,tip[1]-.055*Math.sin(Math.PI*t),tip[2]-dx*w];if(j===1){s.tri(prev,l,tip,c,shade);s.tri(prev,tip,r,0x527f54,shade);}else if(j===4){s.tri(prev,pl,tip,c,shade);s.tri(prev,tip,pr,0x527f54,shade);}else{s.quad(prev,pl,l,tip,c,shade);s.quad(prev,tip,r,pr,0x527f54,shade);}prev=tip;pl=l;pr=r;}}}

 function tree(x,z,h,seed,far=false){const r=h*.044,n=low||far?6:8;const c=JUNGLE_SURFACE.bark;
  s.lathe(x,0,z,[[0,r*1.85],[h*.07,r],[h*.52,r*.72],[h*.88,r*.45]],c,n);
  if(!low&&!far){for(let i=0;i<4;i++){const a=i*Math.PI/2+random(seed)*3;const a0=[x,0,z],a1=[x,h*.12,z],a2=[x+Math.cos(a)*r*2.9,0,z+Math.sin(a)*r*2.9];s.tri(a0,a1,a2,c,.74);s.tri(a2,a1,[x+Math.cos(a+.35)*r,0,z+Math.sin(a+.35)*r],c,1.1);}}
  const radius=h*(far?.31:.27),leaf=[0x42634e,0x4d7050,0x31563f][Math.floor(random(seed+5)*3)];
  // Broad irregular crown with overlapping lower and upper lobes, not a palm sphere.
  s.lathe(x,h*.59,z,[[0,r],[h*.09,radius*.70],[h*.18,radius],[h*.30,radius*.80],[h*.39,radius*.29],[h*.43,.03]],leaf,n);
  if(!low){const offset=radius*.61;s.lathe(x+offset*Math.cos(seed),h*.68,z+offset*Math.sin(seed),[[0,.12],[h*.10,radius*.62],[h*.20,radius*.62],[h*.29,.03]],0x547654,n);}
 }
 if(local%20===0){for(const side of [-1,1]){const z=3+random(local+side*9)*4,h=9+random(local+side*13)*6;const x=edge(side,z,10)+side*(12+random(local+side)*3);anchored(x,z,()=>tree(x,z,h,local+side));if(!low){const fx=side*(44+random(local+side*23)*8);anchored(fx,7,()=>tree(fx,7,15+random(local+side*3)*8,local+side*21,true));}}}
 if(local%(low?40:20)===0){for(const side of [-1,1]){const z=6,x=edge(side,z,5)+side*6;anchored(x,z,()=>frond(x,z,2.2+random(local+side)*.85,local+side*17));if(hi)anchored(x+side*5,1,()=>frond(x+side*5,1,2.6,local+side*13));}}
 // Sparse deeper ridge groups are intentionally behind the mid-layer trees.
 if(local%80===0){for(const side of [-1,1]){anchored(side*72,5,()=>s.rock(side*72,-1,5,12,16+random(local+side)*10,14,JUNGLE_SURFACE.rock,local+side,low?6:8,low?2:3));if(hi)anchored(side*65,1,()=>tree(side*65,1,20,local+side*31,true));}}
 return s;
}

// Restrained leaf litter along the dirt shoulder, no change to friction or collisions.
export function jungleTrackData(d,position,quality='high',local=d){const s=batch();if(local%(quality==='low'?40:20)!==0)return s;
 for(const side of [-1,1])for(let i=0;i<(quality==='low'?3:7);i++){const z=d+.4+random(local+i*11+side)*9,x=side*(6.22+random(local+i*7)*.48),w=.10+random(local+i)*.09,len=.16+random(local+i*13)*.22;const p=(a,b)=>position(a,b,.038);s.quad(p(z,x-w),p(z,x+w),p(z+len,x+w*.42),p(z+len,x-w*.42),i%2?0x8e8052:0x5a7149);}
 return s;
}


// GRAPHICS III: independent, seeded high-tier detail. Existing horizon,
// road strips, obstacles and landmarks are not replaced or made collidable.
export function fineSceneryWanted(quality,level,delta,local){
 if(quality!=='high'||level>=2||local<0||local>=5980||delta< -20)return false;
 const near=level===0?100:60,mid=level===0?180:100;
 return delta<=near?local%20===0:delta<=mid&&local%40===0;
}
const fineFamilies={
 road:'coast',rift:'ruin',jungle:'forest',india:'market',tibet:'alpine',desert:'stone',
 cyber:'tech',heaven:'ruin',lava:'stone',alien:'crystal',candy:'toy',ocean:'reef',
 sakura:'flower',egypt:'ruin',moon:'tech',giant:'forest',tropical:'coast',carnival:'toy'
};
export function fineSceneryData(theme,d,local,position,surface,boundsAt){
 const s=batch(),family=fineFamilies[theme]||'coast',t=sceneryThemes[theme]||sceneryThemes.road;
 if(local<0||local>=5980||local%20!==0)return {positions:s.positions,colors:s.colors,roadVertices:0,family};
 // Small irregular aggregates inside the shoulder line, never a warning stripe.
 for(const side of [-1,1])for(let k=0;k<5;k++){
  const z=d+1+k*1.7+random(local+k*31+side)*.35,x=side*(6.36+random(local+k*7+side)*.12);
  const a=.055+random(local+k*9)*.055,b=.15+random(local+k*11)*.13;
  const color=family==='forest'?0x777766:family==='tech'?0x666f7d:0x797b79;
  s.tri(surface(z,x-a),surface(z,x+a),surface(z+b,x),color,.68+random(local+k*13+side)*.32);
  s.tri(surface(z+b*.4,x-a*.65),surface(z+b*.55,x+a*.7),surface(z+b*1.5,x+.03),color,.84);
 }
 const roadVertices=s.positions.length/3;
 // Anchor rigid geometry beyond the entire locked route envelope, even on
 // portal layouts. Use actual world-X bounds over the object's full length.
 const side=['coast','stone'].includes(family)?-1:(Math.floor(local/20)%2?-1:1);
 const at=d+5;let edge=-Infinity;
 for(let j=0;j<=10;j++){const z=d+j,b=boundsAt(z);edge=Math.max(edge,side*position(z,side<0?b.min:b.max,0)[0]);}
 const anchorX=side*(edge+6.5),anchor=position(at,anchorX-position(at,0,0)[0],0),[x,y,z]=anchor,seed=local+theme.length*53;
 const rock=(dx,dz,r,h,c)=>s.rock(x+dx,y,z+dz,r,h,r*.85,c,seed+dx+dz,7,2);
 const plant=(dx,dz,h,c)=>{const a=x+dx,b=z+dz;for(let j=0;j<5;j++){const v=j*Math.PI*2/5+random(seed+dx),u=Math.cos(v),w=Math.sin(v),r=.42+h*.25;
  const foot=[a,y+.03,b],mid=[a+u*r*.55,y+h*.58,b+w*r*.55],tip=[a+u*r,y+h,b+w*r];
  s.tri(foot,[mid[0]-w*.14,mid[1],mid[2]+u*.14],tip,c,.78);s.tri(foot,tip,[mid[0]+w*.14,mid[1],mid[2]-u*.14],c,1.13);
 }};
 if(family==='forest'||family==='flower'||family==='coast'||family==='alpine'){
  rock(-.9,1,.65,.64,family==='alpine'?0xc5cdd0:0x7b8879);
  rock(1.1,-.8,.52,.44,0x889080);
  for(let k=0;k<4;k++)plant((k-1.5)*.82,1.9-k*.9,.62+random(seed+k)*.66,family==='flower'?0xb879a0:family==='alpine'?0x748a86:0x5f8963);
  if(family==='flower')for(let k=0;k<3;k++)s.lathe(x+(k-1)*.82,y+.65,z-.8,[[0,.13],[.12,.24],[.25,.02]],0xf1b3cb,5);
 }else if(family==='stone'||family==='crystal'||family==='reef'){
  for(let k=0;k<3;k++)rock((k-1)*1.35,(k%2)*1.1-1,.64+random(seed+k)*.35,.8+random(seed+k*11)*1.25,t.stone);
  if(family!=='stone')for(let k=0;k<3;k++)s.lathe(x+(k-1)*.72,y,z+1.25,[[0,.29],[.8+.2*k,.22],[1.5+.3*k,0]],t.light,5);
 }else{
  // Tiny original service kiosk / ruin fragment, with trim and recessed-looking
  // facade panels; no emissive rectangles or readable road sign graphics.
  const w=2.9,h=1.45+random(seed)*.65;
  s.box(x,y+h*.5,z,w,h,2.4,t.stone);s.box(x,y+h+.12,z,w+.28,.24,2.68,t.trim);
  s.box(x-side*(w/2+.025),y+h*.55,z,.045,h*.44,1.62,0x52606a);
  for(let k=0;k<3;k++)s.box(x-side*(w/2+.06),y+h*.55,z+(k-1)*.56,.04,h*.31,.39,t.light);
  s.box(x,y+.16,z,w+.18,.32,2.56,t.trim);
  if(family==='toy')s.lathe(x,y+h+.24,z,[[0,1.1],[.45,.72],[.9,0]],t.light,8);
  else if(family==='ruin'){rock(-1.85,1.15,.44,.8,t.trim);rock(1.65,-1.1,.38,.48,t.stone);}
  else if(family==='market')plant(1.7,1.2,.9,0x829367);
 }
 return {positions:s.positions,colors:s.colors,roadVertices,family};
}
