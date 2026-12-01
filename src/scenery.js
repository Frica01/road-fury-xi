// V11-J: CPU-built, vertex-coloured scenery batches. No new driveable obstacles.
// Coordinates are local to a road sample, so the geometry stays independent of layout.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const random=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v);};
const linear=c=>{c/=255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4;};
const rgb=(c,t=1)=>[16,8,0].map(s=>clamp(linear((c>>s)&255)*t,0,1));
export const sceneryThemes={
 road:{label:'海岸灯塔',stone:0x899398,trim:0xe7ddd0,light:0xffcc83,kind:'lighthouse'},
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
 ocean:{label:'深海穹顶',stone:0x4a8097,trim:0x8bc6c7,light:0x71e9ec,kind:'dome'}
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
 function rock(x,y,z,rx,h,rz,c,seed,n=10,levels=5){const rings=[];for(let j=0;j<=levels;j++){const t=j/levels,r=Math.pow(Math.max(.03,1-t),.62);const ring=[];for(let i=0;i<n;i++){const a=i*2*Math.PI/n,noise=.78+.40*random(seed+i*7.1+j*13.2);ring.push([x+Math.cos(a)*rx*r*noise+rx*.18*t*Math.sin(seed),y+h*t+(j===0||j===levels?0:h*.055*(random(seed+i+j*31)-.5)),z+Math.sin(a)*rz*r*noise+rz*.16*t*Math.cos(seed)]);}rings.push(ring);}
  for(let j=0;j<levels;j++)for(let i=0;i<n;i++){const k=(i+1)%n,t=.72+.36*random(seed+i*2+j*17);quad(rings[j][i],rings[j+1][i],rings[j+1][k],rings[j][k],c,t);}
  for(let i=0;i<n;i++)tri(rings[levels][i],[x+rx*.18*Math.sin(seed),y+h,z+rz*.16*Math.cos(seed)],rings[levels][(i+1)%n],c,1.15);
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
 case 'dome':L(0,0,0,[[0,12],[1,12],[5,11],[9,8],[11,4],[12,0]],t.stone,24);for(let i=0;i<16;i++){const a=i*Math.PI/8;E(Math.cos(a)*11.7,1.8,Math.sin(a)*11.7,.9,1,.9);}B(0,1,12,4,2,3,t.trim);break;
 }
}
export function sceneryData(mode,d,quality='high'){
 const t=sceneryThemes[mode]||sceneryThemes.road,s=batch(),e=batch();
 if(d<0||d>6000)return {solid:s,light:e,landmark:false};
 const interval=quality==='low'?120:quality==='mid'?80:60;
 const special=[720,2440,4340].includes(d);
 if(!special&&d%interval!==0)return {solid:s,light:e,landmark:false};
 // World-space alignment can bend by several metres over the length of a model.
 // Keep every new object at least 38m from the local road centre, well outside the 20.1m envelope.
 if(special){const side=d===2440?-1:1;landmark(s,e,t,side*72,0,0,d+mode.length);}
 else if(['cyber','india'].includes(mode)){const side=Math.floor(d/interval)%2?1:-1;facade(s,e,side*50,0,0,10,10+random(d)*12,12,t,d);}
 else {for(const side of [-1,1]){const h=8+random(d+side)*17;s.rock(side*60,-2,0,12,h,15,t.stone,d+side,quality==='low'?7:11,quality==='low'?3:5);if(quality!=='low')s.rock(side*74,-3,-12,15,h*.76,17,t.trim,d+side*7,9,4);}}
 return {solid:s,light:e,landmark:special};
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
