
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
 ocean:{tag:'深海巡航',hint:'珊瑚通道与深海栈桥；平顺驾驶保持节奏。',goal:'零接触且无紧急复位',check:s=>s.contacts===0&&s.rescues===0},
sakura:{tag:"樱花物语",hint:"樱花、朱红鸟居与山间弯道；留意局部赛道地板。",goal:"最高时速 ≥ 280 km/h",check:s=>s.speed>=280},egypt:{tag:"法老遗迹",hint:"金字塔、方尖碑与砂岩神殿；留意局部赛道地板。",goal:"接触 ≤ 2 次且无紧急复位",check:s=>s.contacts<=2&&s.rescues===0},moon:{tag:"星际漫游",hint:"月面基地、陨石坑与远方行星；留意局部赛道地板。",goal:"自然腾空 ≥ 1 次",check:s=>s.flights>=1},giant:{tag:"巨物森林",hint:"巨型蘑菇、发光孢子与幽深森林；留意局部赛道地板。",goal:"接触 ≤ 2 次且无紧急复位",check:s=>s.contacts<=2&&s.rescues===0},tropical:{tag:"热带狂欢",hint:"椰林、碧海、沙滩与海上栈道；留意局部赛道地板。",goal:"最高时速 ≥ 280 km/h",check:s=>s.speed>=280},carnival:{tag:"疯狂游乐园",hint:"摩天轮、彩色过山车与游园街；留意局部赛道地板。",goal:"自然腾空 ≥ 1 次",check:s=>s.flights>=1}
};
const worldLifeBrief={road:'海岸飞鸟',rift:'漂浮裂隙晶片与星涡传送门',jungle:'雨林飞鸟',india:'彩色飘旗',tibet:'雪域飘旗',desert:'流动风沙',cyber:'悬浮无人机',heaven:'云海飞鸟与金色神龙',lava:'熔岩火星与远景火山喷发',alien:'浮空晶体与飞碟行星',candy:'彩色糖纸',ocean:'鱼群、鳐鱼与巡游巨鲸',sakura:"樱花飘落",egypt:"金色风沙",moon:"漂浮星尘",giant:"发光孢子",tropical:"海风飞鸟",carnival:"彩色纸屑"};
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
const menuDescriptions={road:'滨海高速 · 山体隧道 · 海湾长桥',jungle:'层叠雨林、湿润土路与霸王龙追逐',rift:'1250 米处穿越时空裂隙',india:'河畔集市、三轮车与积水',tibet:'雪山、经幡、高原盘山公路',desert:'沙丘、岩柱、沙尘与绿洲',cyber:'霓虹高楼、悬浮无人机',heaven:'云海、金顶宫殿、浮空山',lava:'岩浆河、火山、黑曜石',alien:'异星晶体、巨型行星、飞碟',candy:'棒棒糖、糖果城堡、巧克力河',ocean:'透明隧道、珊瑚、游鱼',sakura:"樱花、朱红鸟居与山间弯道",egypt:"金字塔、方尖碑与砂岩神殿",moon:"月面基地、陨石坑与远方行星",giant:"巨型蘑菇、发光孢子与幽深森林",tropical:"椰林、碧海、沙滩与海上栈道",carnival:"摩天轮、彩色过山车与游园街"};
let pendingScene=null,pendingOutfit=null;
for(const card of document.querySelectorAll('[data-scene]'))card.addEventListener('click',()=>{if(window.roadEngineReady)return;pendingScene=card.dataset.scene;syncSceneCard(pendingScene);document.getElementById('sceneDesc').textContent=menuDescriptions[pendingScene];for(const b of document.querySelectorAll('[data-scene]'))b.setAttribute('aria-pressed',String(b===card));});
for(const card of document.querySelectorAll('[data-outfit]'))card.addEventListener('click',()=>{if(window.roadEngineReady)return;pendingOutfit=card.dataset.outfit;const name=card.querySelector('.avatarName').textContent;syncPortrait({id:pendingOutfit,name});document.getElementById('wardrobeLabel').textContent='车库 · 座驾 / 强化';document.getElementById('skinDesc').textContent=name+' · 专属氮气与战斗光效 · 不影响性能';for(const b of document.querySelectorAll('[data-outfit]'))b.setAttribute('aria-pressed',String(b===card));});
document.getElementById('wardrobeOpen').addEventListener('click',()=>{if(!window.roadEngineReady&&!document.getElementById('wardrobe').open)document.getElementById('wardrobe').showModal();});
document.getElementById('wardrobeClose').addEventListener('click',()=>{if(!window.roadEngineReady)document.getElementById('wardrobe').close();});

// Mode preview remains usable before the engine loads. Do not overwrite retained settings.
const sessionDescriptions={item:'21人竞速，使用随机道具与武器攻击对手，躲避障碍和灾难。',classic:'21人公路格斗，保留随机灾难，仅拾取氮气和金币。',pure:'21人凭驾驶技术争夺第一，无攻击、道具或随机灾难，仍有交通和固定障碍。',time:'独自竞速，没有其他车手、交通或随机灾难，挑战个人最佳成绩。',free:'独自探索，无排名和奖励，可持续驾驶，欣赏沿途风景。',survival:'21人生存竞速，开局保护30秒，连续末位15秒被霸王龙淘汰，完赛才兑现金币。'};
function syncModeDescription(){const mode=document.getElementById('raceType').value;const distance=document.getElementById('raceDistance');distance.disabled=mode==='free';document.getElementById('raceDistanceHero').textContent=mode==='free'?'FREE':(Number(distance.value)/1000)+' KM';document.getElementById('modeDescription').textContent=document.getElementById('raceType').selectedOptions[0].textContent+' · '+sessionDescriptions[mode];document.getElementById('weaponChoice').disabled=['pure','time','free'].includes(mode);document.getElementById('ghostToggle').disabled=mode==='free';document.getElementById('difficulty').disabled=['time','free'].includes(mode);const rifts=document.getElementById('randomRifts');if(rifts)rifts.disabled=['pure','time','free','survival'].includes(mode);}
document.getElementById('raceType').addEventListener('change',syncModeDescription);document.getElementById('raceDistance').addEventListener('change',syncModeDescription);syncModeDescription();

// RC2: organise the existing controls; never clone or replace their values/listeners.
(()=>{
 const $=id=>document.getElementById(id),make=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text)el.textContent=text;return el;};

 {
 const groups=[['real','现实世界',['road','india','tibet','desert']],['fantasy','奇幻世界',['jungle','heaven','lava','candy']],['future','异次元世界',['rift','cyber','alien','ocean']],['journey','远方旅程',['sakura','egypt','tropical']],['dream','梦幻乐园',['moon','giant','carnival']]];
 const picker=$('scenePicker'),cards=[...picker.querySelectorAll('[data-scene]')],byId=new Map(cards.map(c=>[c.dataset.scene,c]));
 let selectedMap=cards.find(c=>c.getAttribute('aria-pressed')==='true')?.dataset.scene||'rift',draft=selectedMap;
 const heading=$('sceneHero').closest('.world-panel').querySelector('.section-heading');
 const open=make('button','world-open','选择世界 · 18 张地图 ›');open.type='button';open.id='worldOpen';open.setAttribute('aria-haspopup','dialog');open.setAttribute('aria-controls','worldDialog');
 heading.after(open);heading.querySelector('span').textContent='5 类世界 · 18 张地图';
 picker.hidden=true;picker.setAttribute('aria-hidden','true');picker.inert=true;
 const dialog=make('dialog','world-dialog');dialog.id='worldDialog';dialog.setAttribute('aria-labelledby','worldDialogTitle');
 const header=make('header','world-dialog-head'),title=make('h2','','世界之门'),cancel=make('button','','取消');title.id='worldDialogTitle';cancel.id='worldCancel';cancel.type='button';header.append(title,cancel);
 const tabs=make('div','world-tabs');tabs.setAttribute('role','group');tabs.setAttribute('aria-label','世界分类');
 const content=make('div','world-dialog-content'),preview=make('div','world-draft-preview'),image=make('img'),name=make('h3'),code=make('small'),desc=make('p'),info=make('div','world-draft-info'),goal=make('p'),grid=make('div','world-draft-grid'),counter=make('span','world-count');
 preview.id='worldDraftPreview';image.id='worldDraftArt';image.draggable=false;name.id='worldDraftName';name.setAttribute('aria-live','polite');desc.id='worldDraftDesc';goal.id='worldDraftGoal';counter.id='worldDraftCount';
 preview.append(image);info.append(code,name,desc,goal,grid);content.append(preview,info);
 const footer=make('footer','world-dialog-foot'),prev=make('button','','‹ 上一张'),next=make('button','','下一张 ›'),confirm=make('button','','确认世界');
 for(const [b,id] of [[prev,'worldPrev'],[next,'worldNext'],[confirm,'worldConfirm']]){b.type='button';b.id=id;}
 footer.append(prev,counter,next,confirm);dialog.append(header,tabs,content,footer);document.body.append(dialog);
 const groupFor=id=>groups.find(g=>g[2].includes(id));
 function brief(id){const p=worldProfiles[id],o=worldObjective(id,$('raceType').value);$('worldIdentity').textContent=p?p.tag+' · '+p.hint+' · '+worldLifeBrief[id]:'';$('worldGoal').textContent=o?'世界挑战：'+o.goal:worldRideBrief[id]||'自由驾驶 · 无完赛挑战';}
 function render(id){
  const card=byId.get(id),group=groupFor(id);if(!card||!group)return;
  draft=id;dialog.dataset.draft=id;
  name.textContent=card.querySelector('.map-name').textContent;code.textContent=card.querySelector('.map-code').textContent;image.src=card.querySelector('img').getAttribute('src');image.alt=name.textContent+' 场景插画';desc.textContent=worldProfiles[id]?.hint||menuDescriptions[id];const o=worldObjective(id,$('raceType').value);goal.textContent=o?'世界挑战：'+o.goal:worldRideBrief[id]||'自由驾驶 · 无完赛挑战';
  counter.textContent=(group[2].indexOf(id)+1)+' / '+group[2].length;
  for(const tab of tabs.children)tab.setAttribute('aria-pressed',String(tab.dataset.category===group[0]));
  if(grid.dataset.category!==group[0]){grid.dataset.category=group[0];grid.replaceChildren();for(const map of group[2]){const b=make('button','world-draft-card',byId.get(map).querySelector('.map-name').textContent);b.type='button';b.dataset.worldDraft=map;b.onclick=()=>render(map);grid.append(b);}}
  for(const b of grid.children)b.setAttribute('aria-pressed',String(b.dataset.worldDraft===id));
  confirm.textContent=id===selectedMap?'确认当前世界':'确认 · '+name.textContent;
 }
 function browse(id){const g=groups.find(g=>g[0]===id);if(g)render(g[2].includes(draft)?draft:g[2].includes(selectedMap)?selectedMap:g[2][0]);}
 function step(delta){const maps=groupFor(draft)?.[2]||[];if(maps.length)render(maps[(maps.indexOf(draft)+delta+maps.length)%maps.length]);}
 for(const [id,label] of groups){const tab=make('button','world-tab',label);tab.type='button';tab.dataset.category=id;tab.onclick=()=>browse(id);tabs.append(tab);}
 open.onclick=()=>{render(selectedMap);if(!dialog.open)dialog.showModal();};
 cancel.onclick=()=>dialog.close();prev.onclick=()=>step(-1);next.onclick=()=>step(1);
 confirm.onclick=()=>{if(!dialog.open)return;const id=draft;dialog.close();if(id!==selectedMap)byId.get(id)?.click();};
 dialog.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();e.stopPropagation();step(e.key==='ArrowLeft'?-1:1);}});
 let swipe=null;
 preview.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button!==0)return;const p=roadViewport.point(e.clientX,e.clientY);swipe={id:e.pointerId,x:p.x,y:p.y};preview.setPointerCapture?.(e.pointerId);});
 preview.addEventListener('pointerup',e=>{if(swipe?.id!==e.pointerId)return;const p=roadViewport.point(e.clientX,e.clientY),dx=p.x-swipe.x,dy=p.y-swipe.y;swipe=null;if(Math.abs(dx)>=36&&Math.abs(dx)>Math.abs(dy)*1.25)step(dx<0?1:-1);});
 for(const type of ['pointercancel','lostpointercapture'])preview.addEventListener(type,e=>{if(swipe?.id===e.pointerId)swipe=null;});
 dialog.addEventListener('close',()=>{swipe=null;draft=selectedMap;});
 const oldScene=syncSceneCard;syncSceneCard=function(id){oldScene(id);if(byId.has(id)){selectedMap=id;brief(id);open.textContent='更换世界 ›';open.setAttribute('aria-label','更换世界 · '+byId.get(id).querySelector('.map-name').textContent+' · 18 张地图');if(dialog.open)render(id);}};
 $('raceType').addEventListener('change',()=>{brief(selectedMap);if(dialog.open)render(draft);});
 const previousModeDescription=syncModeDescription;syncModeDescription=function(){previousModeDescription();brief(selectedMap);if(dialog.open)render(draft);};
 syncSceneCard(selectedMap);
 }
 const settings=$('settings'),advanced=make('dialog','rc2-settings');advanced.id='advancedSettings';advanced.setAttribute('aria-labelledby','advancedTitle');
 const head=make('header','rc2-dialog-head'),title=make('h2','','高级设置'),close=make('button','','完成');title.id='advancedTitle';close.type='button';close.onclick=()=>advanced.close();head.append(title,close);advanced.append(head);
 const fields=make('div','rc2-fields');fields.id='advancedFields';advanced.append(fields);document.body.append(advanced);
 for(const id of ['renderEngine','quality','frameLimit','resolutionScale','renderPolicy','postAA','sharpenMode','smoothMode','climateMode','cameraMode','controlMode','gamepadEnabled','autoGas','ghostToggle','touchSize','touchOpacity','touchHand','touchSteer','touchVibration','musicVolume','engineVolume','effectsVolume'])fields.append($(id).closest('label'));
 fields.append($('controlModeInfo'));const help=settings.querySelector('.control-hint');if(help)fields.append(help);
 // Keep the original inputs mounted, with one category visible at a time.
 const settingsGroups=[['graphics','图形与性能',['renderEngine','quality','frameLimit','resolutionScale','renderPolicy','postAA','sharpenMode','smoothMode']],['driving','驾驶与镜头',['climateMode','cameraMode','autoGas','ghostToggle','randomRifts']],['controls','操作与手柄',['controlMode','gamepadEnabled','touchSize','touchOpacity','touchHand','touchSteer','touchVibration']],['audio','声音与音乐',['musicVolume','engineVolume','effectsVolume']],['cheats','金手指',[]]];
 const settingsLayout=make('div','settings-layout'),settingsNav=make('nav','settings-nav'),settingsContent=make('div','settings-content'),settingsHeading=make('h3','settings-heading');
 settingsNav.setAttribute('aria-label','设置分类');advanced.append(settingsLayout);settingsLayout.append(settingsNav,settingsContent);settingsContent.append(settingsHeading,fields);
 const secret=make('section','secret-panel'),secretTitle=make('h4','secret-title','无限氮气'),secretHint=make('p','secret-hint','输入 frica 获得无限氮气与全座驾临时试驾（仅单人）'),secretForm=make('form','secret-form'),secretInput=make('input'),secretApply=make('button','','确认'),secretStatus=make('p','secret-status','正常模式'),secretNote=make('p','secret-note','输入 normal 关闭。本局使用过金手指则不计奖励、纪录或成就。');
 secret.id='secretPanel';secretTitle.id='secretTitle';secret.setAttribute('aria-labelledby','secretTitle');secretHint.id='secretHint';secretForm.id='secretForm';secretInput.id='secretInput';secretInput.type='text';secretInput.placeholder='输入指令';secretInput.setAttribute('aria-label','金手指指令');secretInput.setAttribute('aria-describedby','secretHint secretNote');secretInput.autocomplete='off';secretInput.autocapitalize='none';secretInput.spellcheck=false;secretInput.maxLength=24;secretApply.type='submit';secretApply.id='secretApply';secretStatus.id='secretStatus';secretStatus.setAttribute('role','status');secretNote.id='secretNote';secretForm.addEventListener('submit',e=>e.preventDefault());secretForm.append(secretInput,secretApply);secret.append(secretTitle,secretHint,secretForm,secretStatus,secretNote);settingsContent.append(secret);
 let settingsCategory='graphics';
 function chooseSettings(id){const group=settingsGroups.find(g=>g[0]===id);if(!group)return;settingsCategory=id;settingsHeading.textContent=group[1];for(const label of fields.querySelectorAll(':scope > label')){const input=label.querySelector('input,select');label.hidden=!group[2].includes(input?.id);}for(const tab of settingsNav.children)tab.setAttribute('aria-pressed',String(tab.dataset.settingsCategory===id));$('controlModeInfo').hidden=id!=='controls';if(help)help.hidden=id!=='controls';secret.hidden=id!=='cheats';fields.hidden=id==='cheats';settingsContent.scrollTop=0;}
 for(const [id,name] of settingsGroups){const tab=make('button','settings-tab',name);tab.type='button';tab.dataset.settingsCategory=id;tab.onclick=()=>chooseSettings(id);settingsNav.append(tab);}
 new MutationObserver(()=>chooseSettings(settingsCategory)).observe(fields,{childList:true});chooseSettings('graphics');
 advanced.addEventListener('keydown',e=>{if(e.key==='Escape')e.stopPropagation()});
 const advancedOpen=make('button','rc2-open','⚙ 高级设置 · 画质 / 操作 / 声音 / 金手指 ›');advancedOpen.type='button';advancedOpen.id='advancedOpen';advancedOpen.onclick=()=>{if(!advanced.open)advanced.showModal();};settings.after(advancedOpen);
 const garage=make('section','rc2-garage'),garageTitle=make('h3','','车辆与装备'),garageFields=make('div','rc2-fields');garageFields.id='garageFields';garage.append(garageTitle,garageFields);
 for(const id of ['weaponChoice','paintChoice','rimChoice','flameChoice'])garageFields.append($(id).closest('label'));
 $('wardrobe').querySelector('.wardrobe-header h2').textContent='骑手车库';$('wardrobe').append(garage);
 const riderHeading=document.querySelector('.rider-heading h2');if(riderHeading)riderHeading.textContent='车库';
 const management=make('details','rc2-management'),summary=make('summary','','游戏管理 · 成就 / 存档 / 记录');management.append(summary);$('menuTools').before(management);management.append($('menuTools'));
 // Keep native selects as the single source of truth, including persisted settings.
 const chips=[];for(const [id,names] of [['raceType',['道具','经典','竞速','计时','自由','追逐']],['difficulty',['普通','困难','疯狂']]]){
  const select=$(id),label=select.closest('label'),group=make('div','rc2-choice'),caption=make('span','rc2-choice-label',id==='raceType'?'比赛模式':'难度');group.setAttribute('role','group');group.setAttribute('aria-label',caption.textContent);label.before(caption,group);label.hidden=true;if(id==='raceType'){group.after($('modeDescription'));group.setAttribute('aria-describedby','modeDescription');}
  [...select.options].forEach((option,i)=>{const btn=make('button','rc2-chip',names[i]);btn.type='button';btn.dataset.value=option.value;btn.setAttribute('aria-label',option.textContent);btn.title=option.textContent;btn.onclick=()=>{if(select.disabled)return;select.value=option.value;select.dispatchEvent(new Event('change',{bubbles:true}));syncChips();};group.append(btn);});chips.push([select,group]);select.addEventListener('change',syncChips);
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
  const eliminated=$('resultRank').textContent.trim()==='淘汰',completed=!eliminated&&/^(?:\d+(?:\.\d+)?\s*s|\d+:\d{2})$/.test(time),team=rankLabel==='团队逃生',teamWin=team&&title==='全员逃亡成功！';
  const record=completed&&!team&&$('resultBest').textContent.includes('NEW RECORD');
  const ranked=rankLabel==='最终排名'&&completed&&Number.isFinite(rank)&&rank>0;
  let mood='finish',headline='挑战结束 · 下一局再战';
  if(team){mood=teamWin?'champion':'retry';headline=teamWin?'全队凯旋':'并肩再战';}
  else if(!completed){mood='retry';headline=eliminated?'逃脱失败 · 再战追逐':'下一次，继续挑战';}
  else if(ranked&&rank===1){mood='champion';headline='冠军车手 · FIRST PLACE';}
  else if(record){mood='record';headline='突破自我 · NEW RECORD';}
  else if(ranked&&rank<=3){mood='podium';headline='登上领奖台 · TOP 3';}
  else{headline='成功完赛 · FINISHER';}
  const highlights=[];
  if(record){const best=$('resultBest').textContent;const gain=best.match(/提升 ([0-9.]+)s/);highlights.push(gain?'个人最佳提升 '+gain[1]+'s':best.includes('首次记录')?'建立个人最佳':'新个人最佳');}
  const speed=Number($('resultSpeed').textContent);
  if(Number.isFinite(speed)&&speed>=280)highlights.push('极速 '+Math.round(speed)+' km/h');
  // New honors already occupy their own live region; don't repeat a long list in the headline.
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
 $('wardrobeLabel').textContent='车库 · 座驾 / 强化';
 const riderHeading=setup.querySelector('.rider-heading');if(riderHeading)riderHeading.hidden=true;
 const management=setup.querySelector('.rc2-management');if(management){management.append($('pwaOpen'),$('guestSaveOpen'));management.querySelector('summary').textContent='游戏管理 · 存档 / 安装';}
 setup.querySelector('.section-heading').after($('start'));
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
 const engine=make('section','engine-upgrade'),engineHead=make('header','engine-head'),engineTitle=make('h3','','引擎强化'),level=make('strong','engine-level','Lv.1 / 6'),track=make('div','engine-track'),balance=make('p','engine-balance','奖金读取中…'),stats=make('p','engine-stats','单机动力强化'),note=make('p','engine-note','所有座驾共享引擎等级；联机使用统一基础引擎。'),status=make('p','engine-status','等待引擎加载');
 engine.id='engineUpgrade';level.id='engineLevel';track.id='engineTrack';track.setAttribute('role','progressbar');track.setAttribute('aria-label','引擎强化等级');track.setAttribute('aria-valuemin','1');track.setAttribute('aria-valuemax','6');track.setAttribute('aria-valuenow','1');
 for(let i=0;i<6;i++){const segment=make('span','engine-segment');segment.setAttribute('aria-hidden','true');segment.classList.toggle('filled',i===0);track.append(segment);}
 balance.id='engineBalance';stats.id='engineStats';status.id='engineStatus';status.setAttribute('role','status');$('upgrade').setAttribute('aria-describedby','engineBalance engineStatus');engineHead.append(engineTitle,level);engine.append(engineHead,track,balance,stats,$('upgrade'),status,note);
 const choices=[['vehicle','车辆装备'],['upgrade','引擎强化'],['rider','骑手衣橱']];
 function choose(id){
  wardrobe.dataset.garageView=id;side.hidden=id!=='rider';portrait.hidden=id!=='rider';garage.hidden=id!=='vehicle';engine.hidden=id!=='upgrade';
  for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.dataset.view===id));
  previewHeading.firstElementChild.textContent=id==='rider'?'骑手实战预览':'整车实战预览';
  wardrobe.scrollTop=0;wardrobe.dispatchEvent(new Event('garageviewchange'));
 }
 for(const [id,name] of choices){const b=make('button','garage-tab',name);b.type='button';b.dataset.view=id;b.onclick=()=>choose(id);tabs.append(b);}
 layout.append(garage,engine);choose('vehicle');
})();

// ACCESSIBILITY I: optional quick guide, no mandatory tutorial or extra game state.
(()=>{const $=id=>document.getElementById(id),dialog=$('accessGuide');$('guideOpen').onclick=()=>{ $('guideControls').textContent=roadViewport.mobile?'方向摇杆：向上加速、左右转向、向下刹车/倒车。动作按钮：氮气、飞跃、攻击。暂停菜单可切换自动 / 手动，向下推摇杆始终优先刹车。':'W / ↑ 加速，A/D 或左右方向键转向，S / ↓ 刹车，Shift 氮气，空格飞跃，J 攻击。';dialog.showModal();};$('guideClose').onclick=()=>dialog.close();$('guidePractice').onclick=()=>{if($('start').disabled)return;dialog.close();window.roadPracticeRequested=true;window.roadPracticePrevious=$('raceType').value;$('raceType').value='free';syncModeDescription();$('start').click();};$('guideFull').onclick=()=>roadViewport.fullscreen();new MutationObserver(()=>{$('guidePractice').disabled=$('start').disabled;}).observe($('start'),{attributes:true,attributeFilter:['disabled']});$('guidePractice').disabled=$('start').disabled;})();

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


// Landscape selection: native iOS pickers are system UI and cannot be rotated by CSS.
// Keep the original select as the single authoritative value, and proxy interaction.
(()=>{
 const $=id=>document.getElementById(id),dialog=document.createElement('dialog');
 dialog.id='landscapeChoice';dialog.className='rc2-settings';dialog.setAttribute('aria-labelledby','landscapeChoiceTitle');
 dialog.innerHTML='<header class="rc2-dialog-head"><h2 id="landscapeChoiceTitle">选择设置</h2><button type="button" id="landscapeChoiceClose">取消</button></header><div id="landscapeChoiceOptions" role="group"></div>';
 document.body.append(dialog);let current=null,opener=null;
 const bindings=new Map();
 function labelOf(select){return select.getAttribute('aria-label')||select.labels?.[0]?.childNodes[0]?.textContent?.trim()||'选择设置';}
 function sync(select,button){button.disabled=select.disabled;const text=(select.selectedOptions[0]?.textContent||'请选择')+' ▾';if(button.textContent!==text)button.textContent=text;button.setAttribute('aria-label',labelOf(select)+'：'+text);}
 function refresh(){if(current&&(!current.isConnected||current.disabled||(current.closest('dialog')&&!current.closest('dialog').open)))close();for(const [select,button] of bindings){if(!select.isConnected){button.remove();bindings.delete(select);continue;}sync(select,button);}}
 function close(){if(dialog.open)dialog.close();}
 $('landscapeChoiceClose').onclick=close;
 dialog.addEventListener('close',()=>{current=null;const b=opener;opener=null;if(b?.isConnected&&!b.disabled)b.focus({preventScroll:true});refresh();});
 function open(select,button){
  if(!roadViewport.handheld||select.disabled||dialog.open)return;
  current=select;opener=button;
  $('landscapeChoiceTitle').textContent=labelOf(select);
  const list=$('landscapeChoiceOptions');list.replaceChildren();
  for(const option of select.options){const item=document.createElement('button');item.type='button';item.textContent=option.textContent;item.dataset.value=option.value;item.disabled=option.disabled||!!option.closest('optgroup[disabled]');item.setAttribute('aria-pressed',String(option.selected));item.onclick=()=>{if(current!==select||select.disabled||!option.isConnected||option.disabled||option.closest('optgroup[disabled]')||item.disabled)return;const changed=select.value!==option.value;select.value=option.value;close();if(changed){select.dispatchEvent(new Event('input',{bubbles:true}));select.dispatchEvent(new Event('change',{bubbles:true}));}refresh();};list.append(item);}
  dialog.showModal();
 }
 function scan(){for(const select of document.querySelectorAll('select')){if(select.multiple||select.size>1||bindings.has(select))continue;const button=document.createElement('button');button.type='button';button.className='landscape-choice-trigger';button.dataset.selectId=select.id;button.setAttribute('aria-haspopup','dialog');button.onclick=()=>open(select,button);select.classList.add('landscape-choice-source');select.after(button);bindings.set(select,button);sync(select,button);}refresh();}
 let queued=false;const queue=()=>{if(queued)return;queued=true;queueMicrotask(()=>{queued=false;scan();});};
 // Only react to controls inserted/replaced or selection availability changes.
 const observer=new MutationObserver(records=>{if(records.some(r=>r.type==='attributes'?r.target.matches?.('select,option,optgroup,dialog'):Array.from(r.addedNodes).concat(Array.from(r.removedNodes)).some(n=>n.nodeType===1&&(n.matches?.('select,option,optgroup')||n.querySelector?.('select')))))queue();});
 observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['disabled','selected','open']});
 document.addEventListener('change',refresh,true);window.addEventListener('gamecontrolchange',refresh);
 document.addEventListener('click',e=>{if(!roadViewport.handheld||e.target.closest?.('button,input,select,a,textarea'))return;const label=e.target.closest?.('label'),select=label?.querySelector('select.landscape-choice-source');if(select&&bindings.has(select)){e.preventDefault();open(select,bindings.get(select));}},true);
 const oldSync=syncModeDescription;syncModeDescription=function(){oldSync();refresh();};
 window.roadRefreshChoices=refresh;scan();
})();

// One-tap opt-in thermal preset. No device temperature API or forced preference changes.
(()=>{
 const $=id=>document.getElementById(id),button=document.createElement('button');button.type='button';button.id='mobileEcoPreset';button.textContent='手机节能 · 30 FPS';
 const note=document.createElement('small');note.id='mobileEcoNote';note.textContent='减少绘制负载，适合发热或电量不足时使用；可随时恢复自选画质。';
 const panel=document.createElement('div');panel.id='mobileEcoPanel';panel.append(button,note);$('advancedFields').before(panel);
 const update=()=>{panel.hidden=!roadViewport.handheld||document.querySelector('[data-settings-category="graphics"]')?.getAttribute('aria-pressed')!=='true';};
 document.querySelector('.settings-nav').addEventListener('click',update);window.addEventListener('gamecontrolchange',update);update();
 button.onclick=()=>{for(const [id,value] of Object.entries({quality:'mid',frameLimit:'30',resolutionScale:'1',renderPolicy:'smooth',postAA:'off',sharpenMode:'off',smoothMode:true})){const e=$(id);if(e.type==='checkbox')e.checked=value;else e.value=value;e.dispatchEvent(new Event('change',{bubbles:true}));}window.roadRefreshChoices?.();note.textContent='已应用节能配置：中画质 / 30 FPS / 100% / 流畅优先。';};
})();


// PLAYER'S CHOICE III: delegated, trusted home-menu feedback. No game actions here.
(()=>{
 const overlay=document.getElementById('overlay'),motion=matchMedia('(prefers-reduced-motion: reduce)');
 let active=null,lastHaptic=-Infinity;
 const clamp01=n=>Math.max(0,Math.min(1,n));
 function point(e,button){
  if(e.detail===0)return [.5,.5]; // Keyboard and assistive activation.
  const r=button.getBoundingClientRect();
  if(!r.width||!r.height)return [.5,.5];
  const x=clamp01((e.clientX-r.left)/r.width),y=clamp01((e.clientY-r.top)/r.height);
  return window.roadViewport?.rotated?[y,1-x]:[x,y];
 }
 function clear(){
  if(!active)return;
  const {button,ink,animations,timer,anchor}=active;active=null;
  clearTimeout(timer);for(const animation of animations)animation.cancel();
  ink?.remove();button.classList.remove('rf-menu-still');if(anchor)button.classList.remove('rf-menu-anchor');
 }
 overlay.addEventListener('click',e=>{
  const button=e.target.closest?.('button');
  if(!e.isTrusted||!button||button.disabled||button.getAttribute('aria-disabled')==='true'||button.closest('dialog')||document.body.classList.contains('playing')||document.hidden)return;
  clear();
  const kind=button.matches('#start,#quickStart')?'start':button.matches('.rc2-chip,.world-tab,[data-scene],.map-dot')?'select':'open';
  try{window.roadMenuSound?.(kind);}catch{/* Never block the original action. */}
  const [x,y]=point(e,button);
  const state={button,ink:null,animations:[],timer:null,anchor:false};active=state;
  if(motion.matches||typeof button.animate!=='function'){
   button.classList.add('rf-menu-still');
  }else try{
   state.anchor=getComputedStyle(button).position==='static';
   if(state.anchor)button.classList.add('rf-menu-anchor');
   const ink=document.createElement('span');ink.className='rf-menu-ink';ink.setAttribute('aria-hidden','true');ink.dataset.kind=kind;
   ink.style.setProperty('--rf-x',x*100+'%');ink.style.setProperty('--rf-y',y*100+'%');
   button.append(ink);state.ink=ink;
   state.animations.push(ink.animate([{opacity:.9,transform:'scale(.18)'},{opacity:.65,transform:'scale(.78)',offset:.4},{opacity:0,transform:'scale(1)'}],{duration:340,easing:'cubic-bezier(.2,.65,.3,1)',fill:'both'}));
   state.animations.push(button.animate([{scale:'.975'},{scale:'1.025',offset:.42},{scale:'1'}],{duration:220,easing:'ease-out'}));
  }catch{
   for(const animation of state.animations)animation.cancel();state.animations=[];
   state.ink?.remove();state.ink=null;button.classList.add('rf-menu-still');
  }
  state.timer=setTimeout(()=>{if(active===state)clear();},motion.matches?150:360);
  const now=performance.now();
  if(e.pointerType==='touch'&&now-lastHaptic>90&&document.getElementById('touchVibration')?.checked&&typeof navigator.vibrate==='function'&&new URLSearchParams(location.search).get('qa')!=='1'){
   lastHaptic=now;try{navigator.vibrate(8);}catch{}
  }
 },true);
 motion.addEventListener?.('change',clear);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});
 window.addEventListener('pagehide',clear);
})();


// MOBILE UX PATCH: local keyboard bypasses native IME in embedded browsers.
(()=>{
 const $=id=>document.getElementById(id),input=$('secretInput'),form=$('secretForm'),dialog=document.createElement('dialog');
 dialog.id='secretKeyboard';dialog.className='rc2-settings';dialog.setAttribute('aria-labelledby','secretKeyboardTitle');
 dialog.innerHTML='<header class="rc2-dialog-head"><h2 id="secretKeyboardTitle">金手指 · 英文键盘</h2><button type="button" id="secretKeyboardClose">收起</button></header><output id="secretKeyboardValue" aria-live="polite"></output><div id="secretKeyboardKeys"></div><div class="secret-key-actions"><button type="button" id="secretKeyClear">清空</button><button type="button" id="secretKeyDelete">退格</button><button type="button" id="secretKeyConfirm">确认指令</button></div>';
 document.body.append(dialog);const keys=$('secretKeyboardKeys');
 function render(){$('secretKeyboardValue').textContent=input.value||'请输入英文指令';}
 for(const letters of ['QWERTYUIOP','ASDFGHJKL','ZXCVBNM']){const row=document.createElement('div');row.className='secret-key-row';for(const key of letters){const b=document.createElement('button');b.type='button';b.textContent=key;b.dataset.secretKey=key.toLowerCase();b.onclick=()=>{input.value=(input.value+key.toLowerCase()).slice(0,input.maxLength);render();};row.append(b);}keys.append(row);}
 function open(){if(!roadViewport.handheld||dialog.open)return;input.blur();render();dialog.showModal();}
 function sync(){input.readOnly=roadViewport.handheld;input.inputMode=roadViewport.handheld?'none':'text';if(!roadViewport.handheld&&dialog.open)dialog.close();}
 input.addEventListener('click',open);input.addEventListener('keydown',e=>{if(roadViewport.handheld&&['Enter',' '].includes(e.key)){e.preventDefault();open();}});
 $('secretKeyboardClose').onclick=()=>dialog.close();$('secretKeyClear').onclick=()=>{input.value='';render();};$('secretKeyDelete').onclick=()=>{input.value=input.value.slice(0,-1);render();};
 $('secretKeyConfirm').onclick=()=>{dialog.close();form.requestSubmit();};window.addEventListener('gamecontrolchange',sync);sync();
})();

// Same-document guard, only after genuine handheld interaction. Never navigate
// during race back; native webview dismissal may bypass browser history.
(()=>{
 const $=id=>document.getElementById(id),key='rfMobileBack',dialog=document.createElement('dialog');dialog.id='mobileExitConfirm';dialog.className='rc2-settings';dialog.setAttribute('aria-labelledby','mobileExitTitle');dialog.innerHTML='<header class="rc2-dialog-head"><h2 id="mobileExitTitle">退出游戏？</h2></header><p>游戏进度会保留在本机。</p><div class="secret-key-actions"><button type="button" id="mobileExitCancel">继续游戏</button><button type="button" id="mobileExitAccept">确认退出</button></div>';document.body.append(dialog);
 let armed=history.state?.[key]===true,leaving=false;
 function arm(){if(!roadViewport.handheld||armed||leaving)return;try{history.pushState({...history.state,[key]:true},'',location.href);armed=true;}catch{}}
 document.addEventListener('click',e=>{if(e.isTrusted)arm();},true);
 function back(){
  for(const id of ['secretKeyboard','landscapeChoice','advancedSettings']){const d=$(id);if(d?.open){d.close();return;}}
  const race=$('racePause');if(race?.open){if(race.dataset.confirm){$('raceConfirmCancel').click();return;}race.close();return;}
  if(dialog.open){dialog.close();return;}
  const others=[...document.querySelectorAll('dialog[open]')];if(others.length){others.at(-1).close();return;}
  if(window.roadRaceBack?.())return;
  dialog.showModal();
 }
 window.addEventListener('popstate',()=>{if(leaving){leaving=false;armed=false;if(history.state?.[key]!==true)history.back();return;}if(!armed||!roadViewport.handheld)return;armed=false;if(history.state?.[key]===true){armed=true;return;}arm();back();});
 $('mobileExitCancel').onclick=()=>dialog.close();$('mobileExitAccept').onclick=()=>{dialog.close();if(armed){leaving=true;history.back();}else history.back();};
})();


// Personal Android installer is an optional same-origin file, not part of the PWA cache.
(()=>{
 const button=document.getElementById('androidDownload'),dialog=document.getElementById('androidDownloadDialog'),link=document.getElementById('androidDownloadLink'),status=document.getElementById('androidDownloadStatus');
 if(!button||!dialog||!link||!status)return;
 if(/RoadFuryXIAndroid\//.test(navigator.userAgent)){button.hidden=true;return;}
 let generation=0;
 button.addEventListener('click',async()=>{
  if(dialog.open)return;
  const ticket=++generation;
  // HEAD is advisory: a proxy/browser may reject it even when the GET works.
  // Keep the fixed same-origin download link available from the trusted click.
  const url=new URL(link.getAttribute('href'),location.href);
  if(url.origin!==location.origin)return;
  link.hidden=false;status.textContent='可直接下载 · 正在检查安装包信息…';dialog.showModal();
  try{
   const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
   let response;try{response=await fetch(url,{method:'HEAD',cache:'no-store',redirect:'error',credentials:'omit',signal:controller.signal});}finally{clearTimeout(timer);}
   if(ticket!==generation||!dialog.open)return;
   const type=(response.headers.get('content-type')||'').split(';')[0].trim().toLowerCase(),size=Number(response.headers.get('content-length'));
   if(!response.ok){status.textContent='安装包检查返回 HTTP '+response.status+'，仍可尝试直接下载。';return;}
   if(type!=='application/vnd.android.package-archive'||!Number.isSafeInteger(size)||size<=0){status.textContent='无法确认安装包信息，仍可尝试直接下载。';return;}
   status.textContent='安装包已就绪 · '+(size/1048576).toFixed(2)+' MB';
  }catch(e){if(ticket===generation&&dialog.open){status.textContent='安装包检查未完成，仍可直接下载；微信内请使用系统浏览器。';}}
 });
 document.getElementById('androidDownloadClose').addEventListener('click',()=>dialog.close());
 dialog.addEventListener('close',()=>{if(!dialog.open){++generation;link.hidden=true;}});
})();


// HOME POLISH: reorganise the existing lobby, preserving every live control and handler.
(()=>{
 const $=id=>document.getElementById(id),make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;};
 const overlay=$('overlay'),shell=overlay.querySelector('.menu-shell'),header=shell.querySelector('.menu-header'),layout=shell.querySelector('.menu-layout'),world=layout.querySelector('.world-panel'),setup=layout.querySelector('.setup-panel'),settings=$('settings');
 overlay.classList.add('home-polish-overlay');shell.classList.add('home-polish');
 const nav=shell.querySelector('.play-nav'),oldAction=shell.querySelector('.drive-action');
 // Legacy quickStart remains mounted because the engine enables and binds it.
 oldAction.hidden=true;$('quickStart').hidden=true;
 $('start').setAttribute('aria-describedby','driveSummary');
 const summary=$('driveSummary');summary.classList.add('home-sr-only');setup.append(summary);
 layout.after(nav);
 $('wardrobeLabel').textContent='车库 · 强化';
 const version=header.querySelector('.version'),brand=header.querySelector('.brand>div:last-child');
 if(brand)brand.append(version);
 header.insertBefore($('garage'),$('menuFull'));$('garage').classList.add('home-balance');
 const garagePanel=setup.querySelector('.garage-panel');if(garagePanel)garagePanel.hidden=true;
 const hero=$('sceneHero'),worldHeading=world.querySelector('.section-heading');
 const count=worldHeading.querySelector('span');count.classList.add('home-world-count');hero.append(count,$('worldOpen'));
 worldHeading.hidden=true;
 hero.addEventListener('click',e=>{if(!e.target.closest('button')&&!document.querySelector('#worldDialog').open)$('worldOpen').click();});
 hero.classList.add('home-world-card');
 const mode=$('raceType'),modeLabel=mode.closest('label'),modeChips=settings.querySelector('[role=group][aria-label="比赛模式"]');
 const diffChips=settings.querySelector('[role=group][aria-label="难度"]'),diffCaption=diffChips.previousElementSibling,distanceLabel=$('raceDistance').closest('label');
 modeChips.hidden=true;const modeCaption=settings.querySelector('.rc2-choice-label');if(modeCaption)modeCaption.hidden=true;
 modeLabel.hidden=false;modeLabel.classList.add('home-mode-label');
 mode.setAttribute('aria-describedby','modeDescription');
 settings.querySelector('[data-select-id="raceType"]')?.setAttribute('aria-describedby','modeDescription');
 const raceRow=make('div','home-race-row'),difficulty=make('div','home-difficulty');
 difficulty.append(diffCaption,diffChips);distanceLabel.classList.add('home-distance');
 raceRow.append(difficulty,distanceLabel);
 settings.append(modeLabel,$('modeDescription'),raceRow);
 // Preserve the two original distance values and use shorter display text on small screens.
 for(const opt of $('raceDistance').options)opt.textContent=Number(opt.value)/1000+' km';
 window.roadRefreshChoices?.();
 const heading=setup.querySelector('.section-heading');heading.querySelector('h2').textContent='准备出发';
 setup.append($('start'),$('loading'),$('engineRecovery'));
 $('rotateTip').hidden=true;
 const more=make('dialog','rc2-settings home-more-dialog');more.id='homeMoreDialog';more.setAttribute('aria-labelledby','homeMoreTitle');
 const head=make('header','rc2-dialog-head'),title=make('h2','','更多功能'),close=make('button','','返回主页');
 title.id='homeMoreTitle';close.id='homeMoreClose';close.type='button';close.onclick=()=>more.close();head.append(title,close);
 const grid=make('div','home-more-grid');grid.setAttribute('aria-label','功能列表');more.append(head,grid);document.body.append(more);
 const open=make('button','home-more-open','更多');open.id='homeMoreOpen';open.type='button';open.setAttribute('aria-haspopup','dialog');open.setAttribute('aria-controls',more.id);open.onclick=()=>{if(!more.open){more.showModal();grid.scrollTop=0;}};header.append(open);
 const management=setup.querySelector('.rc2-management');
 // Move nodes (not copies) to the new top-layer dialog. Hidden native download stays hidden.
 $('advancedOpen').textContent='游戏设置 ›';$('saveOpen').textContent='存档与云备份 ›';
 grid.append($('advancedOpen'),$('saveOpen'),$('guestSaveOpen'),$('guideOpen'),$('androidDownload'),$('pwaOpen'),$('menuTools'));
 if(management)management.hidden=true;
 // Close the parent before opening a child. The installed Android shell's
 // Back callback closes the current dialog directly, so restore the parent
 // on the child's native close event, not only on its visible close button.
 const routes={advancedOpen:'advancedSettings',saveOpen:'saveDialog',guestSaveOpen:'saveDialog',guideOpen:'accessGuide',androidDownload:'androidDownloadDialog',pwaOpen:'pwaDialog',gpuLabOpen:'gpuLabDialog',recordsOpen:'recordsDialog'};
 let pending=null;
 function restore(route){
  if(pending!==route)return;pending=null;
  if(document.body.classList.contains('playing')||document.querySelector('dialog[open]'))return;
  more.showModal();grid.scrollTop=route.scroll;
  if(route.trigger.isConnected&&!route.trigger.hidden)route.trigger.focus({preventScroll:true});
 }
 more.addEventListener('click',e=>{
  // Only an actual open parent owns a return route; hidden/programmatic entries do not.
  if(!more.open)return;
  const trigger=e.target.closest('button'),id=routes[trigger?.id];if(!id||trigger.disabled)return;
  const route={id,trigger,scroll:grid.scrollTop};pending=route;more.close();
  // Existing entry handlers synchronously open their dialog. If an action is
  // currently unavailable, keep the user in More rather than losing context.
  // Trusted dispatch may perform a microtask checkpoint between capture and
  // target listeners. Wait until the click task ends before testing fallback.
  setTimeout(()=>{if(pending===route&&!$(id)?.open)restore(route);},0);
 },true);
 document.addEventListener('close',e=>{if(pending&&e.target.id===pending.id&&!e.target.open)restore(pending);},true);
 // Practice is a deliberate transition to the race, not a return to tools.
 document.addEventListener('click',e=>{if(e.target.closest('#guidePractice,#start')&&!e.target.closest('button')?.disabled)pending=null;},true);
 // Every real race entry (including career/online/QA) cancels a stale tools return.
 window.addEventListener('gameraceenter',()=>{pending=null;if(more.open)more.close();});
})();
