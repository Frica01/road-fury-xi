import {careerRewards} from './career.js';
// Session policy is independent of the 3D renderer and shared by menus and tests.
const defaults={rivals:true,traffic:true,combat:true,loot:true,chaos:true,finish:true,randomRifts:true,reward:true,ghost:true};
export const modes=Object.freeze({item:Object.freeze({...defaults,name:'道具赛'}),classic:Object.freeze({...defaults,name:'经典赛'}),pure:Object.freeze({...defaults,name:'纯竞速',combat:false,loot:false,chaos:false,randomRifts:false}),time:Object.freeze({...defaults,name:'计时挑战',rivals:false,traffic:false,combat:false,loot:false,chaos:false,randomRifts:false,reward:false}),free:Object.freeze({...defaults,name:'自由驾驶',rivals:false,traffic:false,combat:false,loot:false,chaos:false,finish:false,randomRifts:false,reward:false,ghost:false}),survival:Object.freeze({...defaults,name:'死亡追逐',survival:true,chaos:false,randomRifts:false})});
export const modeRules=id=>modes[id]||modes.item;
export const views=['chase','near','rider'];
export const viewNames={chase:'标准跟随',near:'近距离',rider:'骑手视角'};
export function nextView(id){return views[(views.indexOf(id)+1)%views.length];}
export function cameraPreset(id,down=false,starting=false){if(starting||down||id==='chase')return {id:'chase',distance:7.4,lift:1.85,eye:0,fov:0};if(id==='near')return {id:'near',distance:4.6,lift:1.15,eye:0,fov:3};if(id==='rider')return {id:'rider',distance:0,lift:0,eye:2.12,fov:5};return cameraPreset('chase');}
export const paintColors={original:0xe93a26,ice:0x36a7ed,onyx:0x222734,pearl:0xf0f2f5,gold:0xe2b54d,green:0x36b48a,...Object.fromEntries(careerRewards.map(r=>[r.id,r.color]))};
export const rimColors={silver:0xaab8c5,dark:0x343943,gold:0xd5ad63};
export const flameColors={theme:null,blue:[0x245dff,0x29dfff,'#80d9ff'],violet:[0x8844ff,0xe39cff,'#ddaaff'],orange:[0xf08c11,0xffed85,'#ffcf60'],green:[0x19b850,0xaaff62,'#aaff75'],sunrise:[0xff7a32,0xffed9d,'#ffda85'],aurora:[0x36e9b4,0x9878ff,'#8fffe4'],nebula:[0x7346f1,0xff90de,'#d9b3ff'],prism:[0xff6b9d,0x55e8ff,'#ffe4af']};
export const flameRewards=[{id:'sunrise',name:'曜日烈焰',medals:1},{id:'aurora',name:'极光流焰',medals:3},{id:'nebula',name:'星云之息',medals:6},{id:'prism',name:'十二世界 · 虹彩',medals:12}];
export function flameAllowed(progress,id){const reward=flameRewards.find(r=>r.id===id);return Object.hasOwn(flameColors,id)&&(!reward|| (cleanProgress(progress).medals?.length||0)>=reward.medals);}
export function cosmeticOptions(raw={}){return {paint:Object.hasOwn(paintColors,raw?.paint)?raw.paint:'original',rim:Object.hasOwn(rimColors,raw?.rim)?raw.rim:'silver',flame:Object.hasOwn(flameColors,raw?.flame)?raw.flame:'theme'};}
export const achievements=[['finish','首次完赛','完成任意一场正式竞速或计时挑战'],['clean','零碰撞','完赛且未发生受击、障碍碰撞或紧急复位'],['fast','极速骑手','完赛且最高时速达到 280 km/h'],['flight','乘风而行','单场至少3次自然腾空并完赛'],['fighter','公路斗士','单场击倒至少3名对手并完赛'],['winner','冠军车手','21人竞速获得第一名'],['explorer','世界旅人','完成6张不同地图']];
const ids=new Set(achievements.map(a=>a[0]));
const maps=new Set(['road','rift','jungle','india','tibet','desert','cyber','heaven','lava','alien','candy','ocean','sakura','egypt','moon','giant','tropical','carnival']);
export function cleanProgress(raw){const p={unlocked:Array.isArray(raw?.unlocked)?[...new Set(raw.unlocked.filter(x=>ids.has(x)))]:[],maps:Array.isArray(raw?.maps)?[...new Set(raw.maps.filter(x=>maps.has(x)))]:[]};const medals=Array.isArray(raw?.medals)?[...new Set(raw.medals.filter(x=>maps.has(x)&&p.maps.includes(x)))]:[];if(medals.length)p.medals=medals;if(raw?.glory&&typeof raw.glory==='object'&&!Array.isArray(raw.glory))p.glory=cleanGlory(raw.glory);return p;}
export function completeProgress(raw,stats){const p=cleanProgress(raw),fresh=[];if(!modeRules(stats.mode).finish||!stats.completed||!maps.has(stats.map))return {progress:p,fresh};if(!p.maps.includes(stats.map))p.maps.push(stats.map);const grant=id=>{if(!p.unlocked.includes(id)){p.unlocked.push(id);fresh.push(id);}};grant('finish');if(stats.contacts===0&&stats.rescues===0)grant('clean');if(stats.speed>=280)grant('fast');if(stats.flights>=3)grant('flight');if(stats.kills>=3&&modeRules(stats.mode).combat)grant('fighter');if(stats.rank===1&&modeRules(stats.mode).rivals)grant('winner');if(p.maps.length>=6)grant('explorer');const before=p.medals?.length||0;let medal=null;if(stats.worldChallenge===true&&!p.medals?.includes(stats.map)){(p.medals??=[]).push(stats.map);medal=stats.map;}const flames=flameRewards.filter(r=>r.medals>before&&r.medals<=(p.medals?.length||0)).map(r=>r.id);const beforeGlory=glorySummary(cleanProgress(raw));const honor=completeGlory(p,stats);if([3000,6000].includes(stats.distance)&&['item','classic','pure','time'].includes(stats.mode)&&stats.online!==true){p.glory=honor.glory;honor.titles=glorySummary(p).titles.filter(t=>t.earned&&!beforeGlory.titles.find(a=>a.id===t.id).earned).map(t=>t.name);}return {progress:p,fresh,medal,flames,honor:[...honor.fresh.map(x=>'每日挑战 · '+x),...honor.titles.map(x=>'新称号 · '+x)]};}


// PLAYABILITY VI: optional private progression, no currency or competitive advantage.
// UTC day at completion keeps the daily rotation consistent across time zones.
const gloryLimit=10000000;
const count=(v,max=gloryLimit)=>Number.isSafeInteger(v)?Math.min(max,Math.max(0,v)):0;
const dayValid=day=>typeof day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(day)&&Number.isFinite(Date.parse(day+'T00:00:00Z'))&&new Date(day+'T00:00:00Z').toISOString().slice(0,10)===day;
export const gloryDay=(date=new Date())=>date.toISOString().slice(0,10);
const dailyPool=Object.freeze([
 {id:'finish',title:'公路热身',desc:'完成2场单机正式比赛',goal:2},
 {id:'distance',title:'逐风而行',desc:'累计完赛里程6公里',goal:6},
 {id:'clean',title:'稳如磐石',desc:'零碰撞、零复位完赛1场',goal:1},
 {id:'fast',title:'风驰电掣',desc:'完赛且最高时速达到240 km/h',goal:1},
 {id:'podium',title:'荣耀领奖台',desc:'竞速进入前3名1次',goal:1},
 {id:'explore',title:'世界巡游',desc:'完成2张不同地图',goal:2}
].map(Object.freeze));
export function dailyChallenges(day){
 if(!dayValid(day))return [];
 const n=Math.floor(Date.parse(day+'T00:00:00Z')/86400000),offset=((n%3)+3)%3;
 return [dailyPool[0],dailyPool[1+offset],dailyPool[4+(n%2+2)%2]];
}
export const gloryTitles=Object.freeze([
 {id:'rookie',name:'公路新星',metric:'races',goal:1,unit:'场完赛'},
 {id:'wanderer',name:'百里逐风',metric:'km',goal:50,unit:'公里完赛'},
 {id:'precision',name:'零痕骑士',metric:'clean',goal:10,unit:'场干净完赛'},
 {id:'podium',name:'领奖台常客',metric:'podiums',goal:10,unit:'次前三'},
 {id:'explorer',name:'十二界旅人',metric:'worlds',goal:12,unit:'张地图'},
 {id:'daily',name:'逐日行者',metric:'tasks',goal:20,unit:'项每日挑战'},
 {id:'legend',name:'公路不朽',metric:'km',goal:300,unit:'公里完赛'}
].map(Object.freeze));
export function cleanGlory(raw){
 const races=count(raw?.races),km=count(raw?.km,Math.min(gloryLimit,races*6)),clean=count(raw?.clean,races),podiums=count(raw?.podiums,races),tasks=count(raw?.tasks,Math.min(gloryLimit,races*3));
 const day=dayValid(raw?.daily?.day)?raw.daily.day:'';
 const eligible=dailyChallenges(day),values={};
 for(const task of eligible)values[task.id]=count(raw?.daily?.values?.[task.id],task.goal);
 const dailyMaps=Array.isArray(raw?.daily?.maps)?[...new Set(raw.daily.maps.filter(x=>maps.has(x)))].slice(0,2):[];
 if(Object.hasOwn(values,'explore'))values.explore=Math.min(2,dailyMaps.length);
 return {races,km,clean,podiums,tasks,daily:{day,values,maps:day?dailyMaps:[]}};
}
export function glorySummary(progress,day=gloryDay()){
 const glory=cleanGlory(progress?.glory),worlds=Array.isArray(progress?.maps)?new Set(progress.maps.filter(x=>maps.has(x))).size:0;
 const metrics={...glory,worlds};
 const titles=gloryTitles.map(t=>({...t,value:Math.min(t.goal,metrics[t.metric]),earned:metrics[t.metric]>=t.goal}));
 const daily=dailyChallenges(day).map(t=>({...t,value:day===glory.daily.day?glory.daily.values[t.id]||0:0}));
 return {glory,titles,daily,clockLocked:!!glory.daily.day&&day<glory.daily.day};
}
export function completeGlory(progress,stats,day=gloryDay()){
 const g=cleanGlory(progress?.glory),fresh=[],before=glorySummary(progress,day);
 if(stats?.completed!==true||!['item','classic','pure','time'].includes(stats.mode)||!maps.has(stats.map)||![3000,6000].includes(stats.distance)||!dayValid(day)||stats.online===true)return {glory:g,fresh,titles:[]};
 const clean=stats.contacts===0&&stats.rescues===0,podium=modeRules(stats.mode).rivals&&Number.isInteger(stats.rank)&&stats.rank>=1&&stats.rank<=3;
 g.races=count(g.races+1);g.km=count(g.km+stats.distance/1000);if(clean)g.clean=count(g.clean+1);if(podium)g.podiums=count(g.podiums+1);
 if(day>=g.daily.day){
  if(day!==g.daily.day)g.daily={day,values:{},maps:[]};
  const selected=dailyChallenges(day);
  if(selected.some(t=>t.id==='explore')&&!g.daily.maps.includes(stats.map)&&g.daily.maps.length<2)g.daily.maps.push(stats.map);
  const increments={finish:1,distance:stats.distance/1000,clean:clean?1:0,fast:stats.speed>=240?1:0,podium:podium?1:0};
  for(const task of selected){
   const old=g.daily.values[task.id]||0,next=task.id==='explore'?g.daily.maps.length:Math.min(task.goal,old+(increments[task.id]||0));
   g.daily.values[task.id]=next;
   if(old<task.goal&&next>=task.goal){g.tasks=count(g.tasks+1);fresh.push(task.title);}
  }
 }
 const result=cleanGlory(g),after=glorySummary({...progress,glory:result},day);
 return {glory:result,fresh,titles:after.titles.filter(t=>t.earned&&!before.titles.find(a=>a.id===t.id).earned).map(t=>t.name)};
}

// Last place is evaluated against every actual opponent, never a rubber-band speed boost.
export function survivalStep(previous,elapsed,dt,last){
 const t=Math.max(0,Number.isFinite(elapsed)?elapsed:0),step=Math.max(0,Math.min(.1,Number.isFinite(dt)?dt:0));
 if(!last||t<=30)return 0;
 return Math.min(15,Math.max(0,Number.isFinite(previous)?previous:0)+Math.min(step,t-30));
}
