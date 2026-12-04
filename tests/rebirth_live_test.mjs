import * as api from '../src/drive-feel.js';
function testLive(api){
 const check=(v,m)=>{if(!v)throw Error(m)};let n=0;
 for(const style of ['steady','technical','aggressive','straight'])for(const v of [0,20,45,70,90])for(const wet of [false,true])for(const curve of [-.006,0,.006])for(const x of [-5,0,5])for(const gap of [null,{distance:30}])for(const traffic of [[],[{d:135,x:0,v:12,vx:0}]]){
 const o={style,d:100,x,v,nitro:80,curve,ahead:Math.abs(curve),wet,gap,traffic,seed:17},a=api.driftLiveCommand(o),b=api.driftLiveCommand({...o,rank:21,leaderD:9000});check(JSON.stringify(a)===JSON.stringify(b),"no ranking input");check(Math.abs(a.steer)<=1&&a.throttle>=0&&a.throttle<=1&&a.brake>=0&&a.brake<=1&&!(a.brake&&a.throttle),"bounded command");if(style!=='straight'&&(gap||traffic.length&&v>=35))check(!a.boost,"hazard boost");n++;
 }
 const base={d:100,x:0,v:50,nitro:100,curve:.003,ahead:.003,traffic:[{d:139,x:0,v:12,vx:0}]},safe=api.driftLiveCommand(base),straight=api.driftLiveCommand({...base,style:'straight'});check(safe.steer<0&&!safe.boost&&straight.steer===0&&straight.throttle===1,"encounter");check(api.driftLiveCommand({...base,down:true}).throttle===0,"down input");check(api.driftLiveCommand({...base,curve:NaN}).throttle===0,"invalid");return {cases:n,safe,straight};
}
console.log(JSON.stringify(testLive(api)));
console.log('PASS REBIRTH actual-drive controller command bounds and rank independence');
