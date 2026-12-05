// Local-only read-only native showroom. Independent from original garage commerce.
export function installNativeGarage({profiles,host,selected,preview,canOpen}){
 const button=document.createElement('button');button.type='button';button.id='babylonGarageOpen';button.textContent='Babylon 原生预览 · 实验';host.append(button);
 const dialog=document.createElement('dialog');dialog.id='babylonGarageDialog';Object.assign(dialog.style,{width:'min(92vw,660px)',maxHeight:'88vh',overflow:'auto',padding:'12px'});
 const heading=document.createElement('h3');heading.textContent='原生座驾展厅 · 只读预览';
 const controls=document.createElement('div');Object.assign(controls.style,{display:'flex',gap:'8px',flexWrap:'wrap'});
 const makeSelect=(id,label,values)=>{const wrap=document.createElement('label');wrap.textContent=label+' ';const sel=document.createElement('select');sel.id=id;sel.setAttribute('aria-label',label);for(const [value,name] of values){const o=document.createElement('option');o.value=value;o.textContent=name;sel.append(o);}wrap.append(sel);controls.append(wrap);return sel;};
 const mount=makeSelect('babylonGarageMount','座驾',profiles.map(p=>[p.id,p.name])),tier=makeSelect('babylonGarageTier','精度',[['low','低'],['mid','中'],['high','高']]),angle=makeSelect('babylonGarageAngle','角度',[['0','背面'],['2.45','正侧面'],['1.57','侧面']]);tier.value='mid';
 const draw=document.createElement('button');draw.type='button';draw.id='babylonGarageRender';draw.textContent='生成预览';const close=document.createElement('button');close.type='button';close.textContent='返回';close.id='babylonGarageClose';controls.append(draw,close);
 const image=document.createElement('img');image.id='babylonGarageImage';image.alt='Babylon 原生座驾实际渲染';Object.assign(image.style,{display:'block',width:'100%',maxHeight:'48vh',objectFit:'contain',marginTop:'8px'});
 const status=document.createElement('div');status.id='babylonGarageStatus';status.setAttribute('role','status');dialog.append(heading,controls,image,status);document.body.append(dialog);
 let busy=false,serial=0;
 async function render(){if(busy||!dialog.open||!canOpen())return;busy=true;const token=++serial;draw.disabled=true;status.textContent='正在生成原生模型画面…';const id=mount.value;
  try{const out=await preview(id,tier.value,Number(angle.value));if(token!==serial||!dialog.open)return;image.src=out.png;status.textContent=id+' · '+out.audit.tier+' · '+out.audit.triangles+' 三角面';image.dataset.mount=id;}
  catch(e){if(token===serial&&dialog.open)status.textContent='预览失败，原车库不受影响：'+e.message;}
  finally{busy=false;draw.disabled=false;}
 }
 button.onclick=()=>{if(!canOpen()||dialog.open||busy)return;mount.value=selected();dialog.showModal();window.roadRefreshChoices?.();render();};
 draw.onclick=render;close.onclick=()=>dialog.close();dialog.addEventListener('close',()=>{serial++;image.removeAttribute('src');delete image.dataset.mount;status.textContent='';});
 return {dialog};
}
