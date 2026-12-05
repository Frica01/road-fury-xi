// Pure deterministic prototype rules. No old economy, saves, physics, network or renderer.
export const LENGTH=2100, LIMIT=90, WIDTH=7.5, STEP=1/60;
export const RIDES=Object.freeze({
 duck:Object.freeze({name:'鸭力山大',skill:'水上冲刺',lane:-5.25,color:'#ffcf32',cruise:25.5,power:39,duration:2.6,cooldown:6.2}),
 carpet:Object.freeze({name:'波斯魔毯',skill:'御风飞跃',lane:5.25,color:'#b878ff',cruise:26,power:38,duration:2.8,cooldown:6.2}),
 cart:Object.freeze({name:'超市逃亡号',skill:'疯狂下坡',lane:0,color:'#ff657f',cruise:25.8,power:42,duration:2.5,cooldown:6.2})
});
export const GATES=Object.freeze(Array.from({length:7},(_,i)=>210+i*265));
export const HAMMERS=Object.freeze(GATES.map((d,i)=>({d:d+49,phase:i*1.79})));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const center=d=>10*Math.sin(d/90)+5*Math.sin(d/43);
export const height=d=>.8*Math.sin(d/58)+.35*Math.sin(d/24);
export const hammerX=(h,t)=>5.8*Math.sin(t*1.45+h.phase);
export const routeAt=x=>x<-3?'duck':x>3?'carpet':'cart';
export function routeWindow(d){return GATES.some(g=>Math.abs(d-g)<34);}
function runner(id,serial,x){return {id,serial,x,d:0,v:0,steer:0,active:0,cooldown:0,stun:0,hitFlash:0,hitCount:0,gates:0,gateFlash:0,finish:null,gateSeen:0,hammerSeen:0,token:false,burst:0,launchHeight:0,launches:0};}
export function createRace(id,variant='classic'){if(!RIDES[id])throw Error('Unknown ride');if(!['classic','possibility'].includes(variant))throw Error('Unknown variant');return {id,variant,time:0,done:false,player:runner(id,0,0),rivals:Object.keys(RIDES).map((k,i)=>runner(k,i+1,[-4,2,5][i])),events:[]};}
export function activate(p){if(p.finish!==null||p.cooldown>0||p.stun>0)return false;const a=RIDES[p.id];p.active=a.duration;p.cooldown=a.cooldown;return true;}
export function canLaunch(p){return p.token&&p.active>.18&&p.stun<=0&&p.finish===null;}
function launch(p){if(!canLaunch(p))return false;p.launchHeight=flight(p);p.token=false;p.active=0;p.burst=.95;p.launches++;p.v=Math.min(RIDES[p.id].power+16,p.v+5);return true;}
export function flight(p){if(p.id!=='carpet')return 0;if(p.active<=0)return p.burst>0?p.launchHeight*clamp((p.burst-.60)/.35,0,1):0;const a=RIDES.carpet;return 1.1+2.1*Math.sin(Math.PI*clamp(p.active/a.duration,0,1));}
function aiInput(p,t){let target=RIDES[p.id].lane;if(!routeWindow(p.d+25))target=clamp(target*.65+1.2*Math.sin(p.d/35+p.serial),-6,6);const h=HAMMERS[p.hammerSeen];if(h&&h.d-p.d>0&&h.d-p.d<31&&p.id!=='carpet'){const hx=hammerX(h,t+(h.d-p.d)/Math.max(12,p.v));if(Math.abs(target-hx)<2.3)target=hx>0?-4.6:4.6;}const gap=h?h.d-p.d:Infinity,eta=gap/Math.max(12,p.v+8),safe=!h||Math.abs(p.x-hammerX(h,t+eta))>3.0;const spend=canLaunch(p)&&safe&&(p.id!=='duck'||!routeWindow(p.d))&&(p.id!=='carpet'||eta>p.active);return {steer:clamp((target-p.x)*.55,-1,1),skill:spend||(routeWindow(p.d+20)&&p.cooldown<=0)};}
function move(s,p,input,dt){
 if(p.finish!==null)return;const a=RIDES[p.id];p.cooldown=Math.max(0,p.cooldown-dt);p.active=Math.max(0,p.active-dt);p.stun=Math.max(0,p.stun-dt);p.hitFlash=Math.max(0,p.hitFlash-dt);p.gateFlash=Math.max(0,p.gateFlash-dt);
 p.burst=Math.max(0,p.burst-dt);if(!p.burst)p.launchHeight=0;if(p.active<=.18||p.stun>0)p.token=false;
 if(input.skill){if(s.variant==='possibility'&&launch(p)){if(!p.serial)s.events.push({kind:'launch',id:p.id});}else if(activate(p)&&!p.serial)s.events.push({kind:'skill',id:p.id});}
 const steer=clamp(Number.isFinite(input.steer)?input.steer:0,-1,1),slip=p.id==='cart'&&p.active>0?.75:1;
 p.steer+=(steer-p.steer)*Math.min(1,dt*(slip<1?3.8:8));p.x=clamp(p.x+p.steer*dt*(p.active>0?7.8:6.5),-WIDTH,WIDTH);
 const route=routeAt(p.x),inside=routeWindow(p.d);
 let target=(p.burst>0?a.power+16:p.active>0?a.power:a.cruise)*(p.serial?(.965+p.serial*.009):1);
 if(inside&&route==='duck'&&!(p.id==='duck'&&p.active>0))target*=.78;
 if(inside&&route==='carpet'&&!(p.id==='carpet'&&p.active>0))target*=.85;
 if(p.stun>0)target*=.44;
 p.v+=(target-p.v)*Math.min(1,dt*(target>p.v?2.0:5.0));const prev=p.d;p.d=Math.min(LENGTH,p.d+p.v*dt);
 while(p.gateSeen<GATES.length&&p.d>=GATES[p.gateSeen]){
  const g=GATES[p.gateSeen++];if(prev<g&&p.active>0&&route===p.id){p.gates++;p.gateFlash=1.1;if(s.variant==='possibility'&&p.active>.18)p.token=true;p.v=Math.min(a.power+5,p.v+6);if(!p.serial)s.events.push({kind:'gate',id:p.id,count:p.gates});}
 }
 while(p.hammerSeen<HAMMERS.length&&p.d>=HAMMERS[p.hammerSeen].d){
  const h=HAMMERS[p.hammerSeen++];if(prev<h.d&&Math.abs(p.x-hammerX(h,s.time))<1.75&&flight(p)<1){p.stun=1.15;p.token=false;p.burst=0;p.launchHeight=0;p.hitFlash=.7;p.hitCount++;p.v*=.52;if(!p.serial)s.events.push({kind:'hit'});}
 }
 if(p.d>=LENGTH)p.finish=s.time;
}
export function rank(s){return [s.player,...s.rivals].sort((a,b)=>a.finish!==null&&b.finish!==null?a.finish-b.finish||a.serial-b.serial:a.finish!==null?-1:b.finish!==null?1:b.d-a.d||a.serial-b.serial).findIndex(p=>p.serial===0)+1;}
export function stepRace(s,input={},dt=STEP){if(s.done)return s;if(!(dt>0&&dt<=STEP+.000001))throw Error('fixed step required');s.events.length=0;s.time=Math.min(LIMIT,s.time+dt);move(s,s.player,input,dt);for(const p of s.rivals)move(s,p,aiInput(p,s.time),dt);if(s.player.finish!==null||s.time>=LIMIT-.000001){s.done=true;s.place=rank(s);}return s;}
