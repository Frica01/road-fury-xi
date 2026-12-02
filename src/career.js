// Career is a local, optional progression layer, never a network ranking.
// The first star is awarded for completing the configured race; higher stars
// require cumulative objectives. Configuration and unlocks are derived, not saved.
const rankAtMost=n=>s=>Number.isInteger(s.rank)&&s.rank>=1&&s.rank<=n;
const killsAtLeast=n=>s=>Number.isInteger(s.kills)&&s.kills>=n;
const cleanAtMost=n=>s=>Number.isInteger(s.contacts)&&s.contacts>=0&&s.contacts<=n&&s.rescues===0;
const timeAtMost=n=>s=>Number.isFinite(s.time)&&s.time>0&&s.time<=n;
export const careerEvents=Object.freeze([
 {id:'coast',chapter:'01 · 初出茅庐',title:'海岸起航',map:'road',mapName:'现代公路',mode:'pure',distance:3000,difficulty:0,brief:'在滨海高速熟悉超车与路线选择。',silver:'进入前10名',gold:'进入前三名',target:'前10 / 前3',silverOK:rankAtMost(10),goldOK:rankAtMost(3)},
 {id:'fighter',chapter:'02 · 公路斗士',title:'街市交锋',map:'india',mapName:'恒河街市',mode:'classic',distance:3000,difficulty:0,brief:'在繁忙街市练习近身攻击和反击。',silver:'击倒至少1名对手',gold:'击倒至少2名且进入前8名',target:'击倒1 / 击倒2+前8',silverOK:killsAtLeast(1),goldOK:s=>killsAtLeast(2)(s)&&rankAtMost(8)(s)},
 {id:'summit',chapter:'03 · 极限车手',title:'雪域试炼',map:'tibet',mapName:'雪域天路',mode:'time',distance:3000,difficulty:1,brief:'不受对手干扰，磨练弯道与精确驾驶。',silver:'110秒内完赛',gold:'90秒内完赛且零碰撞、零复位',target:'110秒 / 90秒+无碰撞',silverOK:timeAtMost(110),goldOK:s=>timeAtMost(90)(s)&&cleanAtMost(0)(s)},
 {id:'primal',chapter:'04 · 荒野传奇',title:'巨兽逃亡',map:'jungle',mapName:'侏罗纪世界',mode:'classic',distance:6000,difficulty:1,brief:'穿过雨林与巨兽追逐，保住比赛节奏。',silver:'进入前10名',gold:'进入前5名且碰撞≤2、零复位',target:'前10 / 前5+稳健驾驶',silverOK:rankAtMost(10),goldOK:s=>rankAtMost(5)(s)&&cleanAtMost(2)(s)},
 {id:'neon',chapter:'05 · 极速王者',title:'霓虹极速',map:'cyber',mapName:'赛博都市',mode:'pure',distance:6000,difficulty:1,brief:'在未来都市挑战高速与路线控制。',silver:'进入前6名',gold:'进入前三名',target:'前6 / 前3',silverOK:rankAtMost(6),goldOK:rankAtMost(3)},
 {id:'rift',chapter:'06 · 时空霸主',title:'时空大奖赛',map:'rift',mapName:'时空穿越',mode:'item',distance:6000,difficulty:2,brief:'综合驾驶、道具和格斗，冲击公路传奇。',silver:'进入前5名',gold:'夺冠且击倒至少2名对手',target:'前5 / 冠军+击倒2',silverOK:rankAtMost(5),goldOK:s=>rankAtMost(1)(s)&&killsAtLeast(2)(s)}
].map(Object.freeze));
export const careerRewards=Object.freeze([
 Object.freeze({id:'careerCopper',stars:6,name:'赤铜勋章',color:0xa96940}),
 Object.freeze({id:'careerAurora',stars:12,name:'极光紫',color:0x775ab7}),
 Object.freeze({id:'careerPlatinum',stars:18,name:'传奇铂金',color:0xb7c8d0})
]);
export const careerTitles=Object.freeze([[0,'初见公路'],[3,'新锐骑手'],[6,'公路斗士'],[10,'极限车手'],[15,'时空霸主'],[18,'公路传奇']].map(Object.freeze));
export function cleanCareer(raw){
 const stars={};
 for(const event of careerEvents){
  const value=raw?.stars?.[event.id];
  if(!Number.isInteger(value)||value<1||value>3)break; // no gaps or impossible stars
  stars[event.id]=value;
 }
 return {stars};
}
export function careerSummary(raw){
 const {stars}=cleanCareer(raw),total=Object.values(stars).reduce((a,b)=>a+b,0),completed=Object.keys(stars).length;
 return {stars,total,completed,title:careerTitles.filter(([n])=>total>=n).at(-1)[1],rewards:careerRewards.filter(r=>total>=r.stars).map(r=>r.id),next:careerEvents[completed]?.id??null};
}
export function careerUnlocked(raw,id){
 const i=careerEvents.findIndex(e=>e.id===id);
 return i>=0&&i<=careerSummary(raw).completed;
}
export function careerPaintAllowed(raw,id){
 return !careerRewards.some(r=>r.id===id)||careerSummary(raw).rewards.includes(id);
}
export function completeCareer(raw,id,stats){
 const career=cleanCareer(raw),before=careerSummary(career),event=careerEvents.find(e=>e.id===id),previous=career.stars[id]||0;
 const result={career,earned:0,previous,best:previous,gain:0,newRewards:[],newTitle:null,newChapter:null};
 // Match the actual session, including distance and difficulty. No passive rewards.
 if(!event||!careerUnlocked(career,id)||stats?.completed!==true||stats.online!==false||stats.map!==event.map||stats.mode!==event.mode||stats.distance!==event.distance||stats.difficulty!==event.difficulty||!Number.isFinite(stats.time)||stats.time<=0)return result;
 const earned=event.silverOK(stats)?(event.goldOK(stats)?3:2):1;
 career.stars[id]=Math.max(previous,earned);
 const after=careerSummary(career);
 return {...result,earned,best:career.stars[id],gain:career.stars[id]-previous,newRewards:after.rewards.filter(x=>!before.rewards.includes(x)),newTitle:after.title!==before.title?after.title:null,newChapter:after.next!==before.next?after.next:null};
}
