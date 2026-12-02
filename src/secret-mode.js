// Ephemeral single-player assist. Never serialized or sent to a server.
export function secretState(){return {active:false,tainted:false};}
export function secretBegin(s,online=false){if(online)s.active=false;s.tainted=!online&&s.active;}
export function secretLeave(s){s.tainted=false;}
export function secretOnline(s){s.active=false;}
export function secretCommand(s,raw,{online=false,racing=false,earned=0}={}){
 const code=String(raw??'').trim().toUpperCase();
 if(code==='NORMAL'){s.active=false;return 'normal';}
 if(code!=='NITRO999')return 'unknown';
 if(online){s.active=false;return 'online';}
 // Normal races award coins immediately. Never erase already saved legitimate progress.
 if(racing&&!s.tainted&&earned>0)return 'earned';
 s.active=true;if(racing)s.tainted=true;return 'active';
}
