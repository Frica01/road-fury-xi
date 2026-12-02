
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
 const last={};let category='';
 const picker=$('scenePicker'),hero=$('sceneHero'),nav=make('div','map-carousel-nav'),prev=make('button','map-arrow','‹'),next=make('button','map-arrow','›'),counter=make('span','map-counter'),dots=make('div','map-dots'),hint=make('span','map-swipe-hint','左右滑动切换地图');
 prev.type=next.type='button';prev.setAttribute('aria-label','上一张地图');next.setAttribute('aria-label','下一张地图');counter.setAttribute('aria-live','polite');nav.append(prev,counter,next);hero.append(nav);picker.after(dots,hint);picker.setAttribute('aria-label','地图轮播');
 let userScroll=false,settle=0,previousGroup='';
 function activeGroup(){return groups.find(g=>g[0]===category);}
 function selectMap(id){cards.find(c=>c.dataset.scene===id)?.click();}
 function stepMap(delta){const group=activeGroup();if(!group)return;const maps=group[2],i=Math.max(0,maps.indexOf(last[category]));selectMap(maps[(i+delta+maps.length)%maps.length]);}
 function brief(id){const p=worldProfiles[id],o=worldObjective(id,$('raceType').value);$('worldIdentity').textContent=p?p.tag+' · '+p.hint+' · '+worldLifeBrief[id]:'';$('worldGoal').textContent=o?'世界挑战：'+o.goal:worldRideBrief[id]||'自由驾驶 · 无完赛挑战';}
 function logicalCenter(el){const r=el.getBoundingClientRect();return roadViewport.point(r.left+r.width/2,r.top+r.height/2).x;}
 function centerCard(card,smooth){if(!card||!picker.clientWidth)return;picker.scrollTo({left:picker.scrollLeft+logicalCenter(card)-logicalCenter(picker),behavior:smooth&&!roadViewport.rotated&&!matchMedia('(prefers-reduced-motion: reduce)').matches?'smooth':'instant'});}
 function updateCarousel(id){const group=groups.find(g=>g[2].includes(id));if(!group)return;clearTimeout(settle);userScroll=false;const index=group[2].indexOf(id);counter.textContent=(index+1)+' / '+group[2].length;
  for(let i=0;i<dots.children.length;i++){const d=dots.children[i];d.setAttribute('aria-pressed',String(i===index));d.setAttribute('aria-label','选择 '+cards.find(c=>c.dataset.scene===group[2][i]).querySelector('.map-name').textContent);}
  const changed=previousGroup!==group[0];previousGroup=group[0];centerCard(cards.find(c=>c.dataset.scene===id),!changed);brief(id);
 }
 for(let i=0;i<4;i++){const dot=make('button','map-dot');dot.type='button';dot.onclick=()=>{const g=activeGroup();if(g)selectMap(g[2][i]);};dots.append(dot);}
 prev.onclick=()=>stepMap(-1);next.onclick=()=>stepMap(1);
 for(const el of [nav,dots,picker])el.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();e.stopPropagation();stepMap(e.key==='ArrowLeft'?-1:1);}});
 let swipe=null;hero.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;swipe={...roadViewport.point(e.clientX,e.clientY),id:e.pointerId};hero.setPointerCapture(e.pointerId);});hero.addEventListener('pointerup',e=>{if(swipe?.id!==e.pointerId)return;const p=roadViewport.point(e.clientX,e.clientY),dx=p.x-swipe.x,dy=p.y-swipe.y;swipe=null;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.4)stepMap(dx<0?1:-1);});hero.addEventListener('pointercancel',()=>swipe=null);
 // Native touch scrolling + CSS snap. Commit the nearest card only after
 // user scrolling settles; programmatic centering must not change selection.
 for(const event of ['touchstart','pointerdown','wheel'])picker.addEventListener(event,()=>{userScroll=true;},{passive:true});
 picker.addEventListener('scroll',()=>{if(!userScroll)return;clearTimeout(settle);settle=setTimeout(()=>{if(!userScroll||drag?.moved)return;userScroll=false;const middle=logicalCenter(picker);let nearest=null,best=Infinity;for(const card of cards){if(card.hidden)continue;const d=Math.abs(logicalCenter(card)-middle);if(d<best){best=d;nearest=card;}}if(nearest&&nearest.dataset.scene!==last[category])nearest.click();},180);},{passive:true});
 // Rotated fallback: physical vertical motion is logical horizontal motion.
 let drag=null,suppressClick=false;
 picker.addEventListener('pointerdown',e=>{if(!roadViewport.rotated||e.button!==0)return;const p=roadViewport.point(e.clientX,e.clientY);drag={id:e.pointerId,x:p.x,y:p.y,left:picker.scrollLeft,moved:false};});
 picker.addEventListener('pointermove',e=>{if(drag?.id!==e.pointerId)return;const p=roadViewport.point(e.clientX,e.clientY),dx=p.x-drag.x;if(!drag.moved&&Math.abs(dx)>8&&Math.abs(dx)>Math.abs(p.y-drag.y)){drag.moved=true;picker.setPointerCapture(e.pointerId);picker.classList.add('manual-scroll');}if(drag.moved){e.preventDefault();picker.scrollLeft=drag.left-dx;}});
 function endDrag(e){if(drag?.id!==e.pointerId)return;const moved=drag.moved;drag=null;picker.classList.remove('manual-scroll');if(moved){suppressClick=true;setTimeout(()=>suppressClick=false,350);const middle=logicalCenter(picker),nearest=cards.filter(c=>!c.hidden).sort((a,b)=>Math.abs(logicalCenter(a)-middle)-Math.abs(logicalCenter(b)-middle))[0];userScroll=false;clearTimeout(settle);if(nearest)selectMap(nearest.dataset.scene);}}
 for(const name of ['pointerup','pointercancel','lostpointercapture'])picker.addEventListener(name,endDrag);
 picker.addEventListener('click',e=>{if(suppressClick&&e.isTrusted){e.preventDefault();e.stopImmediatePropagation();suppressClick=false;}},true);
 window.addEventListener('gameviewportchange',()=>{const id=last[category];if(id){userScroll=false;clearTimeout(settle);centerCard(cards.find(c=>c.dataset.scene===id),false);}});
 $('raceType').addEventListener('change',()=>brief(last[category]));
 const previousModeDescription=syncModeDescription;syncModeDescription=function(){previousModeDescription();brief(last[category]);};

 function showGroup(id){category=id;const group=groups.find(g=>g[0]===id);if(!group)return;for(const card of cards)card.hidden=!group[2].includes(card.dataset.scene);for(const tab of tabs.children)tab.setAttribute('aria-pressed',String(tab.dataset.category===id));}
 for(const [id,name,maps] of groups){const tab=make('button','world-tab',name);tab.type='button';tab.dataset.category=id;tab.onclick=()=>{if(category===id)return;showGroup(id);const selected=cards.find(c=>c.dataset.scene===(last[id]||maps[0]));selected?.click();};tabs.append(tab);}
 const oldScene=syncSceneCard;syncSceneCard=function(id){oldScene(id);const g=groups.find(g=>g[2].includes(id));if(g){last[g[0]]=id;showGroup(g[0]);updateCarousel(id);}};
 const selected=cards.find(c=>c.getAttribute('aria-pressed')==='true');syncSceneCard(selected?.dataset.scene||'rift');
 const heading=$('scenePicker').parentElement.querySelector('.section-heading>span');if(heading)heading.textContent='3 个世界 · 12 张地图';
 const settings=$('settings'),advanced=make('dialog','rc2-settings');advanced.id='advancedSettings';advanced.setAttribute('aria-labelledby','advancedTitle');
 const head=make('header','rc2-dialog-head'),title=make('h2','','高级设置'),close=make('button','','完成');title.id='advancedTitle';close.type='button';close.onclick=()=>advanced.close();head.append(title,close);advanced.append(head);
 const fields=make('div','rc2-fields');fields.id='advancedFields';advanced.append(fields);document.body.append(advanced);
 for(const id of ['quality','smoothMode','climateMode','cameraMode','controlMode','gamepadEnabled','autoGas','ghostToggle','touchSize','touchOpacity','touchHand','touchSteer','touchVibration'])fields.append($(id).closest('label'));
 fields.append($('controlModeInfo'));const help=settings.querySelector('.control-hint');if(help)fields.append(help);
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
(()=>{const picker=document.getElementById('skinPicker'),cards=[...picker.querySelectorAll('[data-outfit]')],female=new Set(['ember','silver','dune','azure','night','frost']),tabs=document.createElement('div');tabs.className='world-tabs rider-tabs';tabs.setAttribute('aria-label','骑手分类');picker.before(tabs);
 function filter(key){for(const c of cards)c.hidden=key==='female'?!female.has(c.dataset.outfit):female.has(c.dataset.outfit);for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.dataset.group===key));}
 for(const [key,name] of [['female','原创女性 · 6'],['classic','经典收藏 · 11']]){const b=document.createElement('button');b.type='button';b.className='world-tab';b.dataset.group=key;b.textContent=name;b.onclick=()=>filter(key);tabs.append(b);}
 const old=syncPortrait;syncPortrait=function(f){old(f);filter(female.has(f.id)?'female':'classic');};filter(female.has(cards.find(c=>c.getAttribute('aria-pressed')==='true')?.dataset.outfit)?'female':'classic');})();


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
 const tip=make('p','garage-preview-tip','拖动模型查看不同角度');stage.append(tip);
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
