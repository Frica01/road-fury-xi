// Explicit private cloud backup; local storage remains the immediate source of truth.
import {exportBackup,parseBackup,restoreBackup} from './quality.js';
const $=id=>document.getElementById(id),token=$('cloudKey'),status=$('cloudStatus');
const qa=new URLSearchParams(location.search).get('qa')==='1';
const enabled=!qa&&(location.protocol==='https:'||['localhost','127.0.0.1','[::1]'].includes(location.hostname));
let busy=false,revision=null,loadedKey='',snapshot=null;
const keyPattern=/^[A-Za-z0-9_-]{43}$/;
function report(text){status.textContent=text;}
function buttons(){const valid=keyPattern.test(token.value.trim()),linked=revision!==null&&loadedKey===token.value.trim();$('cloudCreate').disabled=!enabled||busy;$('cloudRead').disabled=!enabled||busy||!valid;$('cloudUpload').disabled=!enabled||busy||!linked;$('cloudRestore').disabled=!enabled||busy||!linked||!snapshot;$('cloudDelete').disabled=!enabled||busy||!linked;$('cloudCopy').disabled=busy||!valid;token.disabled=busy;}
function resetLink(){revision=null;loadedKey='';snapshot=null;buttons();}
async function api(method,key='',backup=null,version=null){const headers={};if(key)headers.Authorization='Bearer '+key;if(backup){headers['Content-Type']='application/json';}if(version!==null)headers['If-Match']=String(version);const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);try{const r=await fetch(new URL('api/saves',location.href),{method,headers,body:backup?JSON.stringify(backup):undefined,cache:'no-store',credentials:'omit',signal:controller.signal,redirect:'error'});const data=await r.json();if(!r.ok)throw Error(typeof data.detail==='string'?data.detail:'云存档服务不可用');return data;}finally{clearTimeout(timer);}}
function local(){const backup=exportBackup(localStorage);parseBackup(JSON.stringify(backup));return backup;}
function linked(result,key,backup){revision=result.revision;loadedKey=key;snapshot=backup;report('云端版本 '+revision+' · '+new Date(result.updated*1000).toLocaleString()+' · 请妥善保管恢复密钥。');}
async function run(action){if(busy||!enabled)return;busy=true;buttons();try{await action();}catch(e){if(/版本|更新/.test(e.message))resetLink();report('操作未完成：'+e.message+'。本地存档不受影响。');}finally{busy=false;buttons();}}
token.oninput=resetLink;
$('cloudCreate').onclick=()=>{if(!confirm('将当前本机游戏存档上传至服务器并创建新的恢复密钥？请妥善保存密钥。'))return;run(async()=>{const backup=local(),r=await api('POST','',backup);token.value=r.token;linked(r,r.token,backup);});};
$('cloudRead').onclick=()=>run(async()=>{const key=token.value.trim(),r=await api('GET',key);parseBackup(JSON.stringify(r.backup));linked(r,key,r.backup);const s=r.backup.data.roadfury8;report('已读取云端版本 '+revision+' · 金币 '+s.cash+' · 引擎 Lv.'+(s.level+1)+' · 未覆盖本机。请选择恢复或上传。');});
$('cloudUpload').onclick=()=>{if(!confirm('用当前本机存档覆盖刚读取的云端版本？'))return;run(async()=>{const backup=local(),r=await api('PUT',loadedKey,backup,revision);linked(r,loadedKey,backup);});};
$('cloudRestore').onclick=()=>{if(!snapshot||!confirm('恢复云存档将替换本机存档。建议先导出 JSON。是否继续？'))return;run(async()=>{restoreBackup(localStorage,parseBackup(JSON.stringify(snapshot)));report('恢复完成，重新加载游戏。');location.reload();});};
$('cloudDelete').onclick=()=>{if(!confirm('永久删除该恢复密钥对应的云存档？本机存档保留。'))return;run(async()=>{await api('DELETE',loadedKey);token.value='';resetLink();report('已删除云存档，本机存档未修改。');});};
$('cloudCopy').onclick=async()=>{try{await navigator.clipboard.writeText(token.value.trim());report('已复制恢复密钥，请存放在安全位置。');}catch{token.select();report('请手动复制选中的恢复密钥。');}};
if(!enabled)report('云存档需要正式 HTTPS 网站或本机开发环境；离线时仍可导出 JSON。');buttons();
