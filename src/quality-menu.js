import {exportBackup,parseBackup,restoreBackup} from './quality.js';
const $=id=>document.getElementById(id),dialog=$('saveDialog'),status=$('saveStatus');
$('saveOpen').onclick=()=>{status.textContent='导入会替换当前进度和设置，请先导出备份。';dialog.showModal();};
$('saveClose').onclick=()=>dialog.close();
$('saveExport').onclick=()=>{try{const backup=exportBackup(localStorage),url=URL.createObjectURL(new Blob([JSON.stringify(backup,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='road-fury-save-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);status.textContent='已生成备份下载。';}catch(e){status.textContent='导出失败：'+e.message;}};
$('saveImport').onchange=async()=>{const f=$('saveImport').files[0];$('saveImport').value='';if(!f)return;try{if(new URLSearchParams(location.search).get('qa')==='1')throw Error('QA 测试模式禁止导入正式存档');if(f.size>3_000_000)throw Error('备份文件过大');const data=parseBackup(await f.text());if(!confirm('确认替换当前存档？导入后将重新加载游戏。'))return;restoreBackup(localStorage,data);location.reload();}catch(e){status.textContent='导入失败：'+e.message;}};

// Visible guest status; existing local save keys are unchanged.
$('guestSaveOpen').onclick=()=>$('saveOpen').click();
globalThis.roadSaveStatus=(ok)=>{const b=$('guestSaveOpen');if(b)b.textContent=ok?'游客模式 · 本机进度已保存 ›':'游客模式 · 本机保存失败，请备份 ›';};
