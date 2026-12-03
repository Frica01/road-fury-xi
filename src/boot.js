(()=>{
  const $=id=>document.getElementById(id);
  let failed=false;
  window.roadEngineFailure=(message,force=false)=>{
    if(window.roadEngineReady&&!force)return;
    failed=true;
    $('loading').textContent=message;
    $('start').disabled=true;
    if($('quickStart'))$('quickStart').disabled=true;
    if($('careerOpen'))$('careerOpen').disabled=true;
    $('engineRecovery').hidden=false;
    if(force){
      const overlay=$('overlay');
      overlay.style.display='grid';
      document.body.classList.remove('playing');
      try{window.roadViewport?.leave();}catch{}
    }
  };
  $('engineRetry').onclick=()=>location.reload();
  $('engineScript')?.addEventListener('error',()=>{
    if(!failed)window.roadEngineFailure('3D 模块加载失败：请检查游戏资源路径、网络或浏览器兼容性。');
  });
  window.addEventListener('error',event=>{
    if(window.roadEngineReady||failed||!event.message)return;
    const source=String(event.filename||'');
    if(!/\/(?:src\/game\.js|vendor\/three\/|src\/[^/]+\.js)/.test(source)&&!/three|module|webgl/i.test(event.message))return;
    window.roadEngineFailure('3D 启动异常：'+String(event.message).slice(0,160));
  });
  setTimeout(()=>{
    if(!window.roadEngineReady&&!failed)$('loading').textContent='3D 引擎仍在加载，请保持页面开启…';
  },15000);
  setTimeout(()=>{
    if(!window.roadEngineReady&&!failed)window.roadEngineFailure('3D 引擎等待超过 60 秒，请重新加载；若仍失败，请记录此提示。');
  },60000);
})();
