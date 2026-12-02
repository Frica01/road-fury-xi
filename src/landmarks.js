// Race geometry stays tied to the start map, even through visual portals.
const plans={
 road:[[1600,1740,'bridge','滨海跨桥'],[1900,2120,'gallery','山体隧道'],[3420,3580,'bridge','海湾长桥']],
 rift:[[1590,1720,'ford','远古浅滩'],[3200,3380,'gallery','岩谷通道'],[5100,5260,'bridge','裂隙栈桥']],
 jungle:[[1580,1720,'ford','森林浅滩'],[3180,3340,'gallery','峡谷通道'],[5070,5230,'ford','雨林溪流']],
 india:[[1600,1700,'ford','河畔积水'],[3230,3390,'market','河岸街市'],[5140,5280,'bridge','河湾桥']],
 tibet:[[1600,1760,'gallery','雪山岩廊'],[3200,3380,'bridge','高原栈桥'],[5120,5280,'gallery','盘山岩谷']],
 desert:[[1610,1760,'dunes','连续沙丘'],[3200,3340,'gallery','红岩峡谷'],[5090,5240,'dunes','沙脊长坡']],
 cyber:[[1590,1760,'bridge','霓虹高架'],[3210,3390,'gallery','城市通道'],[5110,5300,'bridge','高架连接线']],
 heaven:[[1590,1750,'bridge','云海天桥'],[3200,3360,'market','金顶宫阙'],[5100,5290,'bridge','浮空栈道']],
 lava:[[1600,1770,'bridge','熔岩跨桥'],[3200,3360,'gallery','黑曜石峡谷'],[5100,5260,'bridge','火山栈道']],
 alien:[[1590,1750,'gallery','晶体峡谷'],[3200,3390,'bridge','星际高架'],[5110,5270,'dunes','异星丘陵']],
 candy:[[1600,1750,'market','糖果街市'],[3200,3340,'bridge','巧克力河桥'],[5100,5260,'dunes','糖霜丘陵']],
 ocean:[[1600,1770,'gallery','珊瑚通道'],[3210,3380,'bridge','深海栈桥'],[5100,5260,'gallery','海底岩谷']],
sakura:[[1600,1750,"market","樱花物语 · 前段"],[3220,3380,"gallery","花山岩廊"],[5120,5260,"bridge","樱川桥"]],egypt:[[1600,1750,"market","法老遗迹 · 前段"],[3220,3380,"gallery","砂岩神殿"],[5120,5260,"bridge","古城柱廊"]],moon:[[1600,1750,"market","星际漫游 · 前段"],[3220,3380,"bridge","月面高架"],[5120,5260,"bridge","陨石峡谷"]],giant:[[1600,1750,"ford","巨物森林 · 前段"],[3220,3380,"gallery","巨根峡谷"],[5120,5260,"bridge","林间栈桥"]],tropical:[[1600,1750,"market","热带狂欢 · 前段"],[3220,3380,"bridge","碧海长桥"],[5120,5260,"bridge","落日栈道"]],carnival:[[1600,1750,"market","疯狂游乐园 · 前段"],[3220,3380,"gallery","彩虹高架"],[5120,5260,"bridge","欢乐广场"]]
};
export const landmarks=id=>(plans[id]||plans.road).map(([start,end,kind,label])=>({start,end,kind,label}));
export function landmarkAt(id,d){const a=(plans[id]||plans.road).find(([s,e])=>d>=s&&d<e);return a?{start:a[0],end:a[1],kind:a[2],label:a[3]}:null;}
export function landmarkAhead(id,d){const a=(plans[id]||plans.road).find(([s])=>s>d);return a?{distance:a[0]-d,label:a[3],kind:a[2]}:null;}
export function landmarkSurface(id,d,surface){const f=landmarkAt(id,d);if(f?.kind!=='ford'||surface.id!=='main')return surface;
 // 20m transition at each end, no discontinuous drag at the visual edge.
 const blend=Math.max(0,Math.min(1,(d-f.start)/20,(f.end-d)/20));
 return {...surface,label:f.label,wet:blend>0,factor:surface.factor*(1-.32*blend)};
}
export function tireMix(surface,wet,speed,airborne,active=true){
 const kind=wet||surface.wet?'water':surface.id==='main'?'asphalt':surface.id==='branch'?'gravel':'dirt';
 const tones={water:[1300,.085],asphalt:[760,.037],gravel:[420,.065],dirt:[280,.075]};
 const [hz,volume]=tones[kind];const scale=Math.min(1,Math.abs(speed)/65);
 return {kind,hz:hz+scale*320,gain:active&&!airborne?volume*scale:0};
}
