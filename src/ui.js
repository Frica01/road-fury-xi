
// WORLDS: optional per-race driving objectives, using existing measured stats.
// No reward, saved progression, online ranking or physics changes.
const worldProfiles={
 road:{tag:'极速狂飙',hint:'海湾长桥与隧道；断桥提前走两侧。',goal:'最高时速 ≥ 300 km/h',check:s=>s.speed>=300},
 india:{tag:'灵活穿行',hint:'河畔积水会减速；右侧岔路，留意交通。',goal:'接触 ≤ 1 次且无紧急复位',check:s=>s.contacts<=1&&s.rescues===0},
 tibet:{tag:'山路驾驶',hint:'高原长坡与岩廊；坡顶腾空后稳住落点。',goal:'自然腾空 ≥ 2 次',check:s=>s.flights>=2},
 desert:{tag:'沙丘起伏',hint:'路外沙地减速明显；保持主路速度。',goal:'最高时速 ≥ 280 km/h 且自然腾空 ≥ 1 次',check:s=>s.speed>=280&&s.flights>=1},
 jungle:{tag:'雨林逃生',hint:'浅滩与峡谷；道具/经典赛留意霸王龙。',goal:'接触 ≤ 2 次且无紧急复位',check:s=>s.contacts<=2&&s.rescues===0},
 heaven:{tag:'云海飞跃',hint:'浮空天桥有缺口；走侧道或提前飞跃。',goal:'自然腾空 ≥ 3 次',check:s=>s.flights>=3},
 lava:{tag:'险境生存',hint:'熔岩跨桥、黑曜石峡谷；断桥提前避让。',goal:'无紧急复位且接触 ≤ 1 次',check:s=>s.rescues===0&&s.contacts<=1},
 candy:{tag:'欢乐格斗',hint:'糖果街市与巧克力河桥；道具赛留意拾取。',goal:'最高时速 ≥ 260 km/h 且无紧急复位',check:s=>s.speed>=260&&s.rescues===0,combatGoal:'击倒 ≥ 2 名对手',combatCheck:s=>s.kills>=2},
 rift:{tag:'时空穿越',hint:'1250 米裂隙切换景观；地形布局保持连续。',goal:'自然腾空 ≥ 1 次且最高时速 ≥ 280 km/h',check:s=>s.flights>=1&&s.speed>=280},
 cyber:{tag:'科技高速',hint:'霓虹高架与硬质分支；高速时注意弯道。',goal:'最高时速 ≥ 300 km/h 且接触 ≤ 1 次',check:s=>s.speed>=300&&s.contacts<=1},
 alien:{tag:'异星奇观',hint:'晶体峡谷与异星丘陵；后段断桥需避让。',goal:'自然腾空 ≥ 2 次且无紧急复位',check:s=>s.flights>=2&&s.rescues===0},
 ocean:{tag:'深海巡航',hint:'珊瑚通道与深海栈桥；平顺驾驶保持节奏。',goal:'零接触且无紧急复位',check:s=>s.contacts===0&&s.rescues===0}
};
const worldLifeBrief={road:'海岸飞鸟',rift:'漂浮裂隙晶片与星涡传送门',jungle:'雨林飞鸟',india:'彩色飘旗',tibet:'雪域飘旗',desert:'流动风沙',cyber:'悬浮无人机',heaven:'云海飞鸟与金色神龙',lava:'熔岩火星与远景火山喷发',alien:'浮空晶体与飞碟行星',candy:'彩色糖纸',ocean:'鱼群、鳐鱼与巡游巨鲸'};
const worldRideBrief={road:'自由驾驶：高速通过金色补能带',heaven:'自由驾驶：在金色云海带内腾空补能',cyber:'自由驾驶：驶入蓝色左右能量车道',candy:'自由驾驶：寻找粉色糖果能量车道',ocean:'自由驾驶：平稳巡航通过青色补能带'};
function worldObjective(id,mode,stats=null){
 const p=worldProfiles[id];if(!p||!['item','classic','pure','time'].includes(mode))return null;
 const combat=!!p.combatGoal&&['item','classic'].includes(mode);
 const goal=combat?p.combatGoal:p.goal,check=combat?p.combatCheck:p.check;
 return {goal,passed:stats?check(stats):null};
}
function worldChallengeResult(id,mode,stats){
 const el=document.getElementById('resultWorld'),r=worldObjective(id,mode,stats);
 el.hidden=!r;el.textContent=r?(r.passed?'世界挑战达成 · ':'世界挑战 · 下次再试 · ')+r.goal:'';
 el.classList.toggle('world-challenge-complete',!!r?.passed);return r?.passed===true;
}
function clearWorldChallenge(){const el=document.getElementById('resultWorld');el.hidden=true;el.textContent='';el.classList.remove('world-challenge-complete');}
// Presentation helpers only. Game state and selection remain in game.js.
function syncSceneCard(id){const card=document.querySelector('[data-scene="'+id+'"]');if(!card)return;const title=card.querySelector('.map-name').textContent;const image=document.getElementById('sceneArt');image.src=card.querySelector('img').getAttribute('src');image.alt=title+' 场景插画';document.getElementById('sceneName').textContent=title;document.getElementById('sceneCode').textContent=card.querySelector('.map-code').textContent;}
function syncPortrait(f){const url='assets/portraits/'+f.id+'.svg';for(const id of ['selectedPortrait','wardrobePortrait']){const image=document.getElementById(id);image.src=url;image.alt=f.name;}document.getElementById('wardrobeName').textContent=f.name;}

// Static menu remains browsable during engine loading. Start stays disabled.
const menuDescriptions={road:'滨海高速 · 山体隧道 · 海湾长桥',jungle:'层叠雨林、湿润土路与霸王龙追逐',rift:'1250 米处穿越时空裂隙',india:'河畔集市、三轮车与积水',tibet:'雪山、经幡、高原盘山公路',desert:'沙丘、岩柱、沙尘与绿洲',cyber:'霓虹高楼、悬浮无人机',heaven:'云海、金顶宫殿、浮空山',lava:'岩浆河、火山、黑曜石',alien:'异星晶体、巨型行星、飞碟',candy:'棒棒糖、糖果城堡、巧克力河',ocean:'透明隧道、珊瑚、游鱼'};
let pendingScene=null,pendingOutfit=null;
for(const card of document.querySelectorAll('[data-scene]'))card.addEventListener('click',()=>{if(window.roadEngineReady)return;pendingScene=card.dataset.scene;syncSceneCard(pendingScene);document.getElementById('sceneDesc').textContent=menuDescriptions[pendingScene];for(const b of document.querySelectorAll('[data-scene]'))b.setAttribute('aria-pressed',String(b===card));});
for(const card of document.querySelectorAll('[data-outfit]'))card.addEventListener('click',()=>{if(window.roadEngineReady)return;pendingOutfit=card.dataset.outfit;const name=card.querySelector('.avatarName').textContent;syncPortrait({id:pendingOutfit,name});document.getElementById('wardrobeLabel').textContent='换装 · '+name;document.getElementById('skinDesc').textContent=name+' · 专属氮气与战斗光效 · 不影响性能';for(const b of document.querySelectorAll('[data-outfit]'))b.setAttribute('aria-pressed',String(b===card));});
document.getElementById('wardrobeOpen').addEventListener('click',()=>{if(!window.roadEngineReady&&!document.getElementById('wardrobe').open)document.getElementById('wardrobe').showModal();});
document.getElementById('wardrobeClose').addEventListener('click',()=>{if(!window.roadEngineReady)document.getElementById('wardrobe').close();});

// Mode preview remains usable before the engine loads. Do not overwrite retained settings.
const sessionDescriptions={item:'随机道具、格斗与障碍 · 21人竞速',classic:'保留格斗与随机灾难 · 仅氮气和金币道具',pure:'21人纯竞速 · 无攻击、道具及随机灾难，保留交通与固定地形',time:'单人计时 · 无交通和随机灾难，独立最佳成绩',free:'单人自由驾驶 · 不计排名及奖励，6公里后可继续沿程序化公路行驶'};
function syncModeDescription(){const mode=document.getElementById('raceType').value;const distance=document.getElementById('raceDistance');distance.disabled=mode==='free';document.getElementById('raceDistanceHero').textContent=mode==='free'?'FREE':(Number(distance.value)/1000)+' KM';document.getElementById('modeDescription').textContent=sessionDescriptions[mode]+(mode==='free'?'':' · '+Number(distance.value)/1000+'公里');document.getElementById('weaponChoice').disabled=['pure','time','free'].includes(mode);document.getElementById('ghostToggle').disabled=mode==='free';document.getElementById('difficulty').disabled=['time','free'].includes(mode);const rifts=document.getElementById('randomRifts');if(rifts)rifts.disabled=['pure','time','free'].includes(mode);}
document.getElementById('raceType').addEventListener('change',syncModeDescription);document.getElementById('raceDistance').addEventListener('change',syncModeDescription);syncModeDescription();

// RC2: organise the existing controls; never clone or replace their values/listeners.
(()=>{
 const $=id=>document.getElementById(id),make=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text)el.textContent=text;return el;};
 const groups=[['real','现实世界',['road','india','tibet','desert']],['fantasy','奇幻世界',['jungle','heaven','lava','candy']],['future','异次元世界',['rift','cyber','alien','ocean']]];
 const cards=[...$('scenePicker').querySelectorAll('[data-scene]')],tabs=make('div','world-tabs');tabs.setAttribute('aria-label','世界分类');$('scenePicker').before(tabs);
 // Browsing a category must never change the selected race map.
 let category='',selectedMap='rift';
 const picker=$('scenePicker'),hero=$('sceneHero');
 picker.setAttribute('aria-label','手动选择地图');picker.after(hero);
 const hint=make('p','world-selection-hint','点击地图选择 · 切换分类不会改变已选赛道');picker.after(hint);
 function brief(id){const p=worldProfiles[id],o=worldObjective(id,$('raceType').value);$('worldIdentity').textContent=p?p.tag+' · '+p.hint+' · '+worldLifeBrief[id]:'';$('worldGoal').textContent=o?'世界挑战：'+o.goal:worldRideBrief[id]||'自由驾驶 · 无完赛挑战';}
 function showGroup(id){const group=groups.find(g=>g[0]===id);if(!group)return;category=id;for(const card of cards)card.hidden=!group[2].includes(card.dataset.scene);for(const tab of tabs.children)tab.setAttribute('aria-pressed',String(tab.dataset.category===id));hint.textContent=group[2].includes(selectedMap)?'点击地图选择 · 4 张地图':'当前分类尚未选图 · 比赛仍使用 '+$('sceneName').textContent;}
 for(const [id,name] of groups){const tab=make('button','world-tab',name);tab.type='button';tab.dataset.category=id;tab.onclick=()=>showGroup(id);tabs.append(tab);}
 const oldScene=syncSceneCard;syncSceneCard=function(id){oldScene(id);const g=groups.find(g=>g[2].includes(id));if(g){selectedMap=id;showGroup(g[0]);brief(id);}};
 $('raceType').addEventListener('change',()=>brief(selectedMap));
 const previousModeDescription=syncModeDescription;syncModeDescription=function(){previousModeDescription();brief(selectedMap);};
 const selected=cards.find(c=>c.getAttribute('aria-pressed')==='true');syncSceneCard(selected?.dataset.scene||'rift');
 const heading=$('scenePicker').parentElement.querySelector('.section-heading>span');if(heading)heading.textContent='3 个世界 · 12 张地图';
 const settings=$('settings'),advanced=make('dialog','rc2-settings');advanced.id='advancedSettings';advanced.setAttribute('aria-labelledby','advancedTitle');
 const head=make('header','rc2-dialog-head'),title=make('h2','','高级设置'),close=make('button','','完成');title.id='advancedTitle';close.type='button';close.onclick=()=>advanced.close();head.append(title,close);advanced.append(head);
 const fields=make('div','rc2-fields');fields.id='advancedFields';advanced.append(fields);document.body.append(advanced);
 for(const id of ['quality','frameLimit','resolutionScale','renderPolicy','postAA','sharpenMode','smoothMode','climateMode','cameraMode','controlMode','gamepadEnabled','autoGas','ghostToggle','touchSize','touchOpacity','touchHand','touchSteer','touchVibration'])fields.append($(id).closest('label'));
 fields.append($('controlModeInfo'));const help=settings.querySelector('.control-hint');if(help)fields.append(help);
 // Keep the original inputs mounted, with one category visible at a time.
 const settingsGroups=[['graphics','图形与性能',['quality','frameLimit','resolutionScale','renderPolicy','postAA','sharpenMode','smoothMode']],['driving','驾驶与镜头',['climateMode','cameraMode','autoGas','ghostToggle','randomRifts']],['controls','操作与手柄',['controlMode','gamepadEnabled','touchSize','touchOpacity','touchHand','touchSteer','touchVibration']]];
 const settingsLayout=make('div','settings-layout'),settingsNav=make('nav','settings-nav'),settingsContent=make('div','settings-content'),settingsHeading=make('h3','settings-heading');
 settingsNav.setAttribute('aria-label','设置分类');advanced.append(settingsLayout);settingsLayout.append(settingsNav,settingsContent);settingsContent.append(settingsHeading,fields);
 let settingsCategory='graphics';
 function chooseSettings(id){const group=settingsGroups.find(g=>g[0]===id);if(!group)return;settingsCategory=id;settingsHeading.textContent=group[1];for(const label of fields.querySelectorAll(':scope > label')){const input=label.querySelector('input,select');label.hidden=!group[2].includes(input?.id);}for(const tab of settingsNav.children)tab.setAttribute('aria-pressed',String(tab.dataset.settingsCategory===id));$('controlModeInfo').hidden=id!=='controls';if(help)help.hidden=id!=='controls';settingsContent.scrollTop=0;}
 for(const [id,name] of settingsGroups){const tab=make('button','settings-tab',name);tab.type='button';tab.dataset.settingsCategory=id;tab.onclick=()=>chooseSettings(id);settingsNav.append(tab);}
 new MutationObserver(()=>chooseSettings(settingsCategory)).observe(fields,{childList:true});chooseSettings('graphics');
 advanced.addEventListener('keydown',e=>{if(e.key==='Escape')e.stopPropagation()});
 const advancedOpen=make('button','rc2-open','⚙ 高级设置 · 画质 / 天气 / 操作 ›');advancedOpen.type='button';advancedOpen.id='advancedOpen';advancedOpen.onclick=()=>{if(!advanced.open)advanced.showModal();};settings.after(advancedOpen);
 const garage=make('section','rc2-garage'),garageTitle=make('h3','','车辆与装备'),garageFields=make('div','rc2-fields');garageFields.id='garageFields';garage.append(garageTitle,garageFields,$('upgrade'));
 for(const id of ['weaponChoice','paintChoice','rimChoice','flameChoice'])garageFields.append($(id).closest('label'));
 $('wardrobe').querySelector('.wardrobe-header h2').textContent='骑手车库';$('wardrobe').append(garage);
 const riderHeading=document.querySelector('.rider-heading h2');if(riderHeading)riderHeading.textContent='车库';
 const management=make('details','rc2-management'),summary=make('summary','','游戏管理 · 成就 / 存档 / 记录');management.append(summary);$('menuTools').before(management);management.append($('menuTools'));
 // Keep native selects as the single source of truth, including persisted settings.
 const chips=[];for(const [id,names] of [['raceType',['道具','经典','竞速','计时','自由']],['difficulty',['普通','困难','疯狂']]]){
  const select=$(id),label=select.closest('label'),group=make('div','rc2-choice'),caption=make('span','rc2-choice-label',id==='raceType'?'比赛模式':'难度');group.setAttribute('role','group');group.setAttribute('aria-label',caption.textContent);label.before(caption,group);label.hidden=true;
  [...select.options].forEach((option,i)=>{const btn=make('button','rc2-chip',names[i]);btn.type='button';btn.dataset.value=option.value;btn.onclick=()=>{if(select.disabled)return;select.value=option.value;select.dispatchEvent(new Event('change',{bubbles:true}));syncChips();};group.append(btn);});chips.push([select,group]);select.addEventListener('change',syncChips);
 }
 function syncChips(){for(const [select,group] of chips)for(const btn of group.children){btn.disabled=select.disabled;btn.setAttribute('aria-pressed',String(btn.dataset.value===select.value));}}
 const oldMode=syncModeDescription;syncModeDescription=function(){oldMode();syncChips();};$('raceType').addEventListener('change',syncChips);syncChips();
 document.querySelector('.version').innerHTML='V13.6-RC1 <span>POLISH</span>';
})();

// RC4 rider categories preserve the actual selected rider and all native controls.
// Unified rider wardrobe: all 17 choices are visible together.

// GLORY: derive celebration only from finalized result fields; never grant rewards.
(()=>{
 const $=id=>document.getElementById(id),result=$('raceResult'),panel=$('resultPanel'),glory=$('resultGlory');
 function refreshGlory(){
  if(result.hidden){glory.hidden=true;panel.removeAttribute('data-glory');return;}
  const rankLabel=$('resultRankLabel').textContent,rank=Number.parseInt($('resultRank').textContent,10),time=$('resultTime').textContent.trim(),title=$('resultTitle').textContent;
  const completed=/^(?:\d+(?:\.\d+)?\s*s|\d+:\d{2})$/.test(time),team=rankLabel==='团队逃生',teamWin=team&&title==='全员逃亡成功！';
  const record=completed&&!team&&$('resultBest').textContent.includes('NEW RECORD');
  const ranked=rankLabel==='最终排名'&&completed&&Number.isFinite(rank)&&rank>0;
  let mood='finish',headline='挑战结束 · 下一局再战';
  if(team){mood=teamWin?'champion':'retry';headline=teamWin?'全队凯旋':'并肩再战';}
  else if(!completed){mood='retry';headline='下一次，继续挑战';}
  else if(ranked&&rank===1){mood='champion';headline='冠军车手 · FIRST PLACE';}
  else if(record){mood='record';headline='突破自我 · NEW RECORD';}
  else if(ranked&&rank<=3){mood='podium';headline='登上领奖台 · TOP 3';}
  else{headline='成功完赛 · FINISHER';}
  const highlights=[];
  if(record){const best=$('resultBest').textContent;const gain=best.match(/提升 ([0-9.]+)s/);highlights.push(gain?'个人最佳提升 '+gain[1]+'s':best.includes('首次记录')?'建立个人最佳':'新个人最佳');}
  const speed=Number($('resultSpeed').textContent);
  if(Number.isFinite(speed)&&speed>=280)highlights.push('极速 '+Math.round(speed)+' km/h');
  if($('resultAchievements').textContent.trim())highlights.push($('resultAchievements').textContent.trim());
  const count=Number($('resultKills').textContent);
  if(count>0)highlights.push((team?'成功救援':$('resultKills').nextElementSibling.textContent)+' '+count);
  $('gloryHeadline').textContent=headline;$('gloryHighlights').textContent=highlights.join(' · ')||'每一场比赛，都是下一次突破的起点。';
  panel.dataset.glory=mood;glory.hidden=false;
 }
 new MutationObserver(refreshGlory).observe(result,{attributes:true,attributeFilter:['hidden']});
 refreshGlory();
})();


// COLLECTION II: reorganize existing controls, never duplicate their state.
(()=>{
 const $=id=>document.getElementById(id),make=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text)el.textContent=text;return el;};
 const shell=document.querySelector('.menu-shell'),header=shell.querySelector('.menu-header'),setup=shell.querySelector('.setup-panel');
 const action=make('div','drive-action'),copy=make('div','drive-action-copy'),label=make('strong','','准备出发'),summary=make('span','drive-summary');summary.id='driveSummary';copy.append(label,summary);action.append(copy,$('quickStart'));header.after(action);
 $('quickStart').textContent='开始比赛 →';
 const nav=make('nav','play-nav');nav.setAttribute('aria-label','游戏玩法');action.after(nav);nav.append($('onlineOpen'),$('careerOpen'),$('wardrobeOpen'),$('achievementOpen'));
 $('wardrobeLabel').textContent=$('wardrobeLabel').textContent.replace('换装 · ','车库 · ');
 const riderHeading=setup.querySelector('.rider-heading');if(riderHeading)riderHeading.hidden=true;
 const management=setup.querySelector('.rc2-management');if(management){management.append($('pwaOpen'),$('guestSaveOpen'));management.querySelector('summary').textContent='游戏管理 · 存档 / 安装';}
 $('settings').after($('start'));
 function refreshAction(){
  const mode=$('raceType'),distance=$('raceDistance'),diff=$('difficulty');
  summary.textContent=$('sceneName').textContent+' · '+mode.options[mode.selectedIndex].textContent+(mode.value==='free'?'':' · '+Number(distance.value)/1000+' km')+(!diff.disabled?' · '+diff.options[diff.selectedIndex].textContent:'');
 }
 const oldScene=syncSceneCard;syncSceneCard=function(id){oldScene(id);refreshAction();};
 const oldMode=syncModeDescription;syncModeDescription=function(){oldMode();refreshAction();};
 for(const id of ['raceType','raceDistance','difficulty'])$(id).addEventListener('change',refreshAction);
 refreshAction();
 const wardrobe=$('wardrobe'),layout=wardrobe.querySelector('.wardrobe-layout'),portrait=layout.querySelector('.portrait-showcase'),side=layout.querySelector('.wardrobe-side'),garage=wardrobe.querySelector('.rc2-garage');
 const stage=make('section','garage-stage'),previewHeading=side.querySelector('.preview-heading');
 layout.prepend(stage);stage.append(previewHeading,$('skinPreview'),portrait);
 const tabs=make('div','garage-tabs');tabs.setAttribute('role','group');tabs.setAttribute('aria-label','车库分类');wardrobe.querySelector('.wardrobe-header').after(tabs);
 const tip=make('p','garage-preview-tip','拖动模型查看不同角度');tip.id='garagePreviewTip';tip.setAttribute('aria-live','polite');stage.append(tip);
 const choices=[['vehicle','车辆装备'],['rider','骑手衣橱']];
 function choose(id){
  wardrobe.dataset.garageView=id;side.hidden=id!=='rider';portrait.hidden=id!=='rider';garage.hidden=id!=='vehicle';
  for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.dataset.view===id));
  previewHeading.firstElementChild.textContent=id==='vehicle'?'整车实战预览':'骑手实战预览';
  wardrobe.dispatchEvent(new Event('garageviewchange'));
 }
 for(const [id,name] of choices){const b=make('button','garage-tab',name);b.type='button';b.dataset.view=id;b.onclick=()=>choose(id);tabs.append(b);}
 layout.append(garage);choose('vehicle');
})();

// ACCESSIBILITY I: optional quick guide, no mandatory tutorial or extra game state.
(()=>{const $=id=>document.getElementById(id),dialog=$('accessGuide');$('guideOpen').onclick=()=>{ $('guideControls').textContent=roadViewport.mobile?'方向摇杆：向上加速、左右转向、向下刹车/倒车。动作按钮：氮气、飞跃、攻击。顶部油门可切换自动 / 手动，向下推摇杆始终优先刹车。':'W / ↑ 加速，A/D 或左右方向键转向，S / ↓ 刹车，Shift 氮气，空格飞跃，J 攻击。';dialog.showModal();};$('guideClose').onclick=()=>dialog.close();$('guidePractice').onclick=()=>{if($('start').disabled)return;dialog.close();window.roadPracticeRequested=true;window.roadPracticePrevious=$('raceType').value;$('raceType').value='free';syncModeDescription();$('start').click();};$('guideFull').onclick=()=>roadViewport.fullscreen();new MutationObserver(()=>{$('guidePractice').disabled=$('start').disabled;}).observe($('start'),{attributes:true,attributeFilter:['disabled']});$('guidePractice').disabled=$('start').disabled;})();

function applyTouchPreferences(){
 const $=id=>document.getElementById(id),body=document.body;
 body.dataset.touchSize=$('touchSize').value;
 body.dataset.touchOpacity=$('touchOpacity').value;
 body.dataset.touchHand=$('touchHand').value;
 const auto=$('autoGasQuick'),enabled=$('autoGas').checked;auto.setAttribute('aria-pressed',String(enabled));auto.textContent=enabled?'油门: 自动':'油门: 手动';
}
for(const id of ['touchSize','touchOpacity','touchHand','autoGas'])document.getElementById(id).addEventListener('change',applyTouchPreferences);
document.getElementById('autoGasQuick').onclick=()=>{const auto=document.getElementById('autoGas');auto.checked=!auto.checked;auto.dispatchEvent(new Event('change',{bubbles:true}));};
applyTouchPreferences();

// A first-visit affordance, never a forced modal. The existing game configuration remains authoritative.
(()=>{const b=document.getElementById('guideOpen'),key='rfGuideSeen';try{if(!localStorage.getItem(key))b.classList.add('guide-new');}catch{}b.addEventListener('click',()=>{b.classList.remove('guide-new');try{if(new URLSearchParams(location.search).get('qa')!=='1')localStorage.setItem(key,'1');}catch{}});})();
