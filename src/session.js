import {careerRewards} from './career.js';
// Session policy is independent of the 3D renderer and shared by menus and tests.
const defaults={rivals:true,traffic:true,combat:true,loot:true,chaos:true,finish:true,randomRifts:true,reward:true,ghost:true};
export const modes=Object.freeze({item:Object.freeze({...defaults,name:'道具赛'}),classic:Object.freeze({...defaults,name:'经典赛'}),pure:Object.freeze({...defaults,name:'纯竞速',combat:false,loot:false,chaos:false,randomRifts:false}),time:Object.freeze({...defaults,name:'计时挑战',rivals:false,traffic:false,combat:false,loot:false,chaos:false,randomRifts:false,reward:false}),free:Object.freeze({...defaults,name:'自由驾驶',rivals:false,traffic:false,combat:false,loot:false,chaos:false,finish:false,randomRifts:false,reward:false,ghost:false})});
export const modeRules=id=>modes[id]||modes.item;
export const views=['chase','near','rider'];
export const viewNames={chase:'标准跟随',near:'近距离',rider:'骑手视角'};
export function nextView(id){return views[(views.indexOf(id)+1)%views.length];}
export function cameraPreset(id,down=false,starting=false){if(starting||down||id==='chase')return {id:'chase',distance:7.4,lift:1.85,eye:0,fov:0};if(id==='near')return {id:'near',distance:4.6,lift:1.15,eye:0,fov:3};if(id==='rider')return {id:'rider',distance:0,lift:0,eye:2.12,fov:5};return cameraPreset('chase');}
export const paintColors={original:0xe93a26,ice:0x36a7ed,onyx:0x222734,pearl:0xf0f2f5,gold:0xe2b54d,green:0x36b48a,...Object.fromEntries(careerRewards.map(r=>[r.id,r.color]))};
export const rimColors={silver:0xaab8c5,dark:0x343943,gold:0xd5ad63};
export const flameColors={theme:null,blue:[0x245dff,0x29dfff,'#80d9ff'],violet:[0x8844ff,0xe39cff,'#ddaaff'],orange:[0xf08c11,0xffed85,'#ffcf60'],green:[0x19b850,0xaaff62,'#aaff75']};
export function cosmeticOptions(raw={}){return {paint:Object.hasOwn(paintColors,raw?.paint)?raw.paint:'original',rim:Object.hasOwn(rimColors,raw?.rim)?raw.rim:'silver',flame:Object.hasOwn(flameColors,raw?.flame)?raw.flame:'theme'};}
export const achievements=[['finish','首次完赛','完成任意一场正式竞速或计时挑战'],['clean','零碰撞','完赛且未发生受击、障碍碰撞或紧急复位'],['fast','极速骑手','完赛且最高时速达到 280 km/h'],['flight','乘风而行','单场至少3次自然腾空并完赛'],['fighter','公路斗士','单场击倒至少3名对手并完赛'],['winner','冠军车手','21人竞速获得第一名'],['explorer','世界旅人','完成6张不同地图']];
const ids=new Set(achievements.map(a=>a[0]));
const maps=new Set(['road','rift','jungle','india','tibet','desert','cyber','heaven','lava','alien','candy','ocean']);
export function cleanProgress(raw){return {unlocked:Array.isArray(raw?.unlocked)?[...new Set(raw.unlocked.filter(x=>ids.has(x)))]:[],maps:Array.isArray(raw?.maps)?[...new Set(raw.maps.filter(x=>maps.has(x)))]:[]};}
export function completeProgress(raw,stats){const p=cleanProgress(raw),fresh=[];if(!modeRules(stats.mode).finish||!stats.completed||!maps.has(stats.map))return {progress:p,fresh};if(!p.maps.includes(stats.map))p.maps.push(stats.map);const grant=id=>{if(!p.unlocked.includes(id)){p.unlocked.push(id);fresh.push(id);}};grant('finish');if(stats.contacts===0&&stats.rescues===0)grant('clean');if(stats.speed>=280)grant('fast');if(stats.flights>=3)grant('flight');if(stats.kills>=3&&modeRules(stats.mode).combat)grant('fighter');if(stats.rank===1&&modeRules(stats.mode).rivals)grant('winner');if(p.maps.length>=6)grant('explorer');return {progress:p,fresh};}
