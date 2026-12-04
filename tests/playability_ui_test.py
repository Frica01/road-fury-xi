"""Actual Chromium DOM; extracted race-menu functions with engine state doubles."""
from pathlib import Path
import re, shutil, os
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
s=(root/'index.html').read_text()
s=re.sub(r'<script\b[^>]*>.*?</script>','',s,flags=re.S)
s=re.sub(r'<link\b[^>]*>','',s)
css='\n'.join((root/f'styles/{name}.css').read_text() for name in ('base','refined'))
s=s.replace('</head>','<style>'+css+'</style></head>')
ui=(root/'src/ui.js').read_text()
game=(root/'src/game.js').read_text()
menu=game[game.index('function raceMenuConfirm('):game.index('function returnToMenu()')]
with sync_playwright() as w:
    b=w.chromium.launch(headless=True,executable_path=shutil.which('chromium') or w.chromium.executable_path,args=['--no-sandbox'])
    for width,height in [(390,844),(844,390),(1440,900)]:
        p=b.new_page(viewport={'width':width,'height':height},is_mobile=width<1000,has_touch=width<1000,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile Safari/604.1' if width<1000 else 'Mozilla/5.0')
        p.set_default_timeout(3000)
        page_errors=[]
        p.on('pageerror',lambda e:page_errors.append(str(e)))
        p.route('http://rf-ui.test/**',lambda route:route.fulfill(status=200,content_type='text/html',body=s) if route.request.url=='http://rf-ui.test/' else route.abort())
        p.goto('http://rf-ui.test/',wait_until='domcontentloaded')
        p.bring_to_front()
        p.wait_for_function("document.visibilityState==='visible'")
        # Layout regression holds the physical viewport fixed; fullscreen has a separate test.
        p.evaluate("Object.defineProperty(document,'fullscreenEnabled',{value:false,configurable:true});Object.defineProperty(document,'webkitFullscreenEnabled',{value:false,configurable:true})")
        p.add_script_tag(content=(root/'src/viewport.js').read_text())
        p.add_script_tag(content=ui)
        assert not p.locator('#quickStart').is_visible() and p.locator('#start:visible').count()==1
        assert p.locator('#start').evaluate("e=>getComputedStyle(e,'::before').maskImage!=='none' && e.offsetHeight>=44")
        for key in ('onlineOpen','careerOpen','wardrobeOpen','achievementOpen'):
            assert p.locator('#'+key).evaluate("e=>getComputedStyle(e,'::before').maskImage!=='none'")
        assert p.locator('#start').is_visible()
        home_evidence=Path(os.environ.get('RF_UI_EVIDENCE','artifacts/home-polish'));home_evidence.mkdir(parents=True,exist_ok=True)
        p.screenshot(path=str(home_evidence/f'home-dom-{width}x{height}.png'))
        rows=p.evaluate("""()=>{const n=document.querySelector('.home-polish .play-nav'),l=document.querySelector('.home-polish .menu-layout');return {navTop:n.offsetTop,layoutTop:l.offsetTop,layoutHeight:l.offsetHeight,navRow:getComputedStyle(n).gridRow,layoutRow:getComputedStyle(l).gridRow}}""")
        assert rows['navTop']>=rows['layoutTop']+rows['layoutHeight']-1 and rows['navRow']=='3' and rows['layoutRow']=='2',rows
        assert p.locator('#worldOpen').evaluate("e=>e.parentElement.id==='sceneHero'")
        assert p.locator('#homeMoreOpen').is_visible()
        # HEAD is advisory; keep the original direct GET accessible on failure.
        p.locator('#homeMoreOpen').click()
        assert p.locator('#homeMoreDialog').is_visible()
        entry=p.locator('#androidDownload')
        assert entry.is_visible() and entry.evaluate('e=>e.offsetHeight>=44')
        entry.scroll_into_view_if_needed()
        bounds=entry.bounding_box()
        assert bounds['x']>=-2 and bounds['y']>=-2 and bounds['x']+bounds['width']<=width+2 and bounds['y']+bounds['height']<=height+2,bounds
        apk='http://rf-ui.test/downloads/ROAD-FURY-XI.apk'
        binary=(root/'downloads/ROAD-FURY-XI.apk').read_bytes()
        import hashlib
        for code,head_type,head_length,marker in [(200,'text/html','20','无法确认'),(404,'text/plain','0','HTTP 404'),(200,'application/vnd.android.package-archive',None,'无法确认'),(0,None,None,'检查未完成'),(200,'application/vnd.android.package-archive',str(len(binary)),'安装包已就绪')]:
            def probe(route):
                if route.request.method=='HEAD':
                    if not code: return route.abort()
                    headers={'Content-Type':head_type}
                    if head_length is not None: headers['Content-Length']=head_length
                    return route.fulfill(status=code,headers=headers,body='')
                return route.fulfill(status=200,headers={'Content-Type':'application/vnd.android.package-archive','Content-Disposition':'attachment; filename="ROAD-FURY-XI.apk"'},body=binary)
            p.route(apk,probe)
            entry.click()
            p.wait_for_function("(marker)=>document.querySelector('#androidDownloadStatus').textContent.includes(marker)",arg=marker)
            link=p.locator('#androidDownloadLink')
            assert link.is_visible() and link.get_attribute('href')=='downloads/ROAD-FURY-XI.apk'
            if code==0:
                with p.expect_download(timeout=10000) as event:
                    link.click()
                download=event.value
                assert download.suggested_filename=='ROAD-FURY-XI.apk'
                assert hashlib.sha256(download.path().read_bytes()).digest()==hashlib.sha256(binary).digest()
            p.locator('#androidDownloadClose').click()
            p.wait_for_function("document.querySelector('#homeMoreDialog').open")
            p.unroute(apk)
        p.locator('#homeMoreClose').click()
        print('PASS Android advisory HEAD failure and actual browser download of signed bytes; header layout',width,height,flush=True)
        # Trusted clicks only; native actions still fire, no persistent effect nodes.
        p.evaluate("window.menuCues=[];window.roadMenuSound=k=>window.menuCues.push(k);window.menuEvents=[];document.addEventListener('click',e=>{const b=e.target.closest('button');if(b?.closest('#overlay'))window.menuEvents.push({trusted:e.isTrusted,hidden:document.hidden,button:b.outerHTML.slice(0,400),ink:!!b.querySelector('.rf-menu-ink'),still:b.classList.contains('rf-menu-still'),reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,animations:b.getAnimations().length})})")
        chip=p.locator('[role=group][aria-label="难度"] [data-value="2"]')
        chip.click()
        assert p.locator('#difficulty').input_value()=='2'
        assert p.evaluate("window.menuCues.join(',')")=='select',(width,height,p.evaluate('window.menuEvents'),page_errors)
        assert p.evaluate('window.menuEvents.at(-1).ink'),(width,height,p.evaluate('window.menuEvents'),page_errors)
        assert chip.locator('.rf-menu-ink').get_attribute('aria-hidden')=='true'
        assert chip.locator('.rf-menu-ink').evaluate("e=>getComputedStyle(e).pointerEvents")=='none'
        p.locator('[role=group][aria-label="难度"] [data-value="0"]').click()
        assert p.locator('.rf-menu-ink').count()==1
        p.wait_for_function("!document.querySelector('.rf-menu-ink')")
        p.evaluate("document.querySelector('[role=group][aria-label=难度] [data-value=\"1\"]').click()")
        assert p.evaluate('menuCues.length')==2 and p.locator('.rf-menu-ink').count()==0
        p.emulate_media(reduced_motion='reduce')
        p.wait_for_function("matchMedia('(prefers-reduced-motion: reduce)').matches")
        p.evaluate("new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))")
        chip.focus();chip.press('Enter')
        assert p.locator('#difficulty').input_value()=='2' and p.locator('.rf-menu-ink').count()==0
        # Snapshot during the real click, before the 150 ms automatic cleanup.
        event=p.evaluate('window.menuEvents.at(-1)')
        assert event['trusted'] and event['reduced'] and event['still'] and not event['ink'] and event['animations']==0,(width,height,event,page_errors)
        p.wait_for_function("!document.querySelector('.rf-menu-still')")
        p.emulate_media(reduced_motion='no-preference')
        p.evaluate("document.querySelector('#difficulty').value='1';syncModeDescription()")
        p.evaluate("delete window.roadMenuSound")
        print('PASS trusted home feedback, cleanup, keyboard and reduced motion',width,height,flush=True)
        assert p.evaluate('roadViewport.rotated') == (width<height)
        if width<1000:
            assert p.evaluate('roadViewport.width>roadViewport.height')
            assert p.locator('.menu-layout').evaluate("d=>getComputedStyle(d).gridTemplateColumns.split(' ').length")==2
            assert p.locator('#overlay').evaluate('d=>d.scrollHeight<=d.clientHeight+2')
            assert not p.locator('.drive-action').is_visible()
            p.evaluate("document.body.classList.add('playing')")
            assert p.evaluate("""()=>{const n=document.querySelector('#nitroBtn'),a=document.querySelector('#attackBtn'),j=document.querySelector('#jumpBtn');return n.offsetWidth>=a.offsetWidth*1.35&&n.offsetWidth>=j.offsetWidth*1.35&&j.offsetTop+j.offsetHeight<n.offsetTop&&a.offsetLeft+a.offsetWidth<n.offsetLeft&&a.offsetTop<n.offsetTop&&Math.abs((j.offsetLeft+j.offsetWidth/2)-(n.offsetLeft+n.offsetWidth/2))<2}""")
            assert p.locator('#touch .top button:visible').count()==2
            assert p.locator('#touch [data-key=v]').is_visible()
            p.evaluate("document.body.classList.remove('playing')")
        p.locator('#homeMoreOpen').click()
        p.locator('#guideOpen').click()
        assert p.locator('#accessGuide').is_visible() and p.locator('#guidePractice').is_disabled()
        assert not p.locator('#homeMoreDialog').is_visible()
        assert p.locator('#resultEquip').get_attribute('hidden') is not None
        p.locator('#guideClose').click()
        p.wait_for_function("document.querySelector('#homeMoreDialog').open")
        # Practice switches only the live form, without a persisted change event.
        p.evaluate("""()=>{const s=document.querySelector('#start'),m=document.querySelector('#raceType');s.disabled=false;window.practiceChanges=0;window.practiceStarts=0;m.addEventListener('change',()=>window.practiceChanges++);s.addEventListener('click',()=>window.practiceStarts++,{once:true});m.value='classic';syncModeDescription();}""")
        p.locator('#guideOpen').click()
        p.locator('#guidePractice').click()
        p.evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))')
        p.screenshot(path=str(home_evidence/f'more-practice-return-{width}x{height}.png'))
        assert not p.locator('#homeMoreDialog').is_visible()
        assert p.evaluate("window.roadPracticePrevious==='classic' && window.roadPracticeRequested && document.querySelector('#raceType').value==='free' && window.practiceChanges===0 && window.practiceStarts===1")
        p.evaluate("window.roadPracticeRequested=false;window.roadPracticePrevious=null;document.querySelector('#raceType').value='item';syncModeDescription();document.querySelector('#start').disabled=true")
        p.evaluate("document.querySelector('#touchHand').value='left';document.querySelector('#touchHand').dispatchEvent(new Event('change'))")
        assert p.evaluate("document.body.dataset.touchHand==='left'")
        p.evaluate("document.querySelector('#touchHand').value='right';document.querySelector('#touchHand').dispatchEvent(new Event('change'))")
        assert p.locator('#advancedSettings #touchSteer').count()==1 and p.locator('#advancedSettings #touchVibration').count()==1
        p.evaluate("document.querySelector('#autoGasQuick').click()")
        assert p.evaluate("document.querySelector('#autoGas').checked && document.querySelector('#autoGasQuick').getAttribute('aria-pressed')==='true'")
        p.evaluate("document.querySelector('#autoGasQuick').click()")
        assert p.evaluate("!document.querySelector('#autoGas').checked && document.querySelector('#autoGasQuick').getAttribute('aria-pressed')==='false'")
        assert p.locator('.play-nav button').count()==4
        assert p.locator('#settings #raceType').count()==1
        def choose_mode(code):
            if width<1000:
                p.locator('[data-select-id="raceType"]').click()
                p.locator('#landscapeChoiceOptions button[data-value="'+code+'"]').click()
            else:
                p.locator('#raceType').select_option(code)
        for code,expected in [('item','随机道具'),('classic','仅拾取氮气和金币'),('pure','无攻击'),('time','个人最佳成绩'),('free','无排名和奖励'),('survival','连续末位15秒')]:
            choose_mode(code)
            assert p.locator('#raceType').input_value()==code and expected in p.locator('#modeDescription').inner_text()
            assert p.locator('#raceType').get_attribute('aria-describedby')=='modeDescription'
            assert p.locator('#modeDescription').evaluate("e=>e.scrollWidth<=e.clientWidth+2")
            assert p.locator('#difficulty').is_disabled()==(code in ('free','time'))
            assert p.locator('#raceDistance').is_disabled()==(code=='free')
        choose_mode('item')
        p.locator('#start').scroll_into_view_if_needed()
        p.locator('#wardrobeOpen').click()
        assert p.locator('#wardrobe').is_visible()
        assert p.locator('#garageFields').is_visible() and not p.locator('#skinPicker').is_visible()
        if width<1000:
            assert p.locator('#wardrobe .wardrobe-layout').evaluate("d=>getComputedStyle(d).gridTemplateColumns.split(' ').length")==2
            p.locator('[data-select-id="paintChoice"]').click()
            assert p.locator('#landscapeChoice').is_visible() and p.locator('#landscapeChoice').evaluate('d=>d.offsetWidth>d.offsetHeight')
            p.locator('#landscapeChoiceOptions button:not([disabled])').first.click()
            assert not p.locator('#landscapeChoice').is_visible()
        # Engine upgrade is independent of the long mount list, even before loading.
        assert p.locator('.garage-tab').count()==3
        p.locator('.garage-tab[data-view="upgrade"]').click()
        assert p.locator('#engineUpgrade').is_visible() and not p.locator('#garageFields').is_visible()
        assert p.locator('#upgrade').is_disabled() and p.locator('#upgrade').count()==1
        assert p.locator('#engineTrack [aria-hidden=true]').count()==6
        assert p.locator('#engineTrack').get_attribute('aria-valuenow')=='1'
        p.locator('.garage-tab[data-view="rider"]').click()
        assert p.locator('#skinPicker').is_visible() and not p.locator('#garageFields').is_visible()
        assert p.locator('#skinPicker [data-outfit]:visible').count()==17
        assert p.locator('.rider-tabs').count()==0
        assert '筑基不及格' in p.locator('#skinPicker').inner_text() and '牛马机甲' in p.locator('#skinPicker').inner_text()
        p.locator('#wardrobeClose').click()
        # Category browsing never commits a new map; explicit card click does.
        selected=p.locator('#sceneName').inner_text()
        assert p.locator('#scenePicker [data-scene]').count()==18 and not p.locator('#scenePicker').is_visible()
        p.locator('#worldOpen').click()
        d=p.locator('#worldDialog')
        assert d.is_visible() and d.evaluate("e=>e.offsetWidth>e.offsetHeight && e.scrollHeight<=e.clientHeight+2")
        assert d.locator('.world-tab').count()==5
        for category,count in [('real',4),('fantasy',4),('future',4),('journey',3),('dream',3)]:
            d.locator('.world-tab[data-category="'+category+'"]').click()
            assert d.locator('[data-world-draft]').count()==count
            assert p.locator('#sceneName').inner_text()==selected
        d.locator('.world-tab[data-category="real"]').click()
        d.locator('[data-world-draft="india"]').click()
        assert d.locator('#worldDraftName').inner_text()=='恒河街市'
        d.locator('#worldNext').click()
        assert d.get_attribute('data-draft')=='tibet'
        d.locator('#worldPrev').click()
        assert d.get_attribute('data-draft')=='india'
        d.locator('#worldCancel').click()
        assert p.locator('#sceneName').inner_text()==selected
        p.locator('#worldOpen').click()
        d.locator('.world-tab[data-category="real"]').click()
        d.locator('[data-world-draft="road"]').click()
        d.locator('#worldConfirm').click()
        assert not d.is_visible() and p.locator('[data-scene="road"]').get_attribute('aria-pressed')=='true'
        assert '现代公路' in p.locator('#driveSummary').inner_text()
        assert p.locator('#sceneName').inner_text()=='现代公路'
        p.locator('#worldOpen').click()
        assert d.get_attribute('data-draft')=='road'
        d.locator('#worldNext').focus();d.locator('#worldNext').press('ArrowRight')
        assert d.get_attribute('data-draft')=='india'
        # Logical horizontal swipe, including the rotated physical portrait viewport.
        box=d.locator('#worldDraftPreview').bounding_box()
        x,y=box['x']+box['width']/2,box['y']+box['height']/2
        p.mouse.move(x,y);p.mouse.down()
        p.mouse.move(x,y-50,steps=4) if width<height else p.mouse.move(x-50,y,steps=4)
        p.mouse.up()
        assert d.get_attribute('data-draft')=='tibet'
        d.locator('#worldCancel').click()
        assert p.locator('#sceneName').inner_text()=='现代公路'
        print('PASS independent world selector: 18 maps, five categories, confirm/cancel, keyboard and swipe',width,height,flush=True)
        # All static top-layer dialogs fit the logical viewport; settings retain one input per ID.
        for id in ('saveDialog','wardrobe','careerDialog','achievementDialog','accessGuide','pwaDialog','onlineDialog','gpuLabDialog','advancedSettings'):
            p.evaluate("id=>document.getElementById(id).showModal()",id)
            d=p.locator('#'+id)
            bounds=d.bounding_box()
            assert bounds['x']>=-2 and bounds['y']>=-2 and bounds['x']+bounds['width']<=width+2 and bounds['y']+bounds['height']<=height+2,(id,bounds)
            assert d.evaluate('d=>d.offsetWidth>d.offsetHeight'),id
            if id=='advancedSettings':
                def control(name): return d.locator('[data-select-id="'+name+'"]' if width<1000 else '#'+name)
                assert control('quality').is_visible() and control('frameLimit').is_visible() and not control('touchSteer').is_visible()
                assert d.locator('#frameLimit option').count()==5
                assert d.locator('#resolutionScale option').count()==6
                assert d.locator('#renderPolicy option').count()==3
                assert control('postAA').is_visible() and control('sharpenMode').is_visible()
                if width<1000:
                    control('frameLimit').click()
                    p.locator('#landscapeChoiceOptions [data-value="30"]').click()
                    assert d.locator('#frameLimit').input_value()=='30'
                else: d.locator('#frameLimit').select_option('30')
                assert d.locator('#quality').input_value()=='high'
                if width<1000:
                    control('frameLimit').click()
                    p.locator('#landscapeChoiceOptions [data-value="auto"]').click()
                    d.locator('#mobileEcoPreset').click()
                    assert d.locator('#quality').input_value()=='mid' and d.locator('#frameLimit').input_value()=='30'
                else: d.locator('#frameLimit').select_option('auto')
                d.locator('[data-settings-category="controls"]').click()
                assert control('touchSteer').is_visible() and not control('quality').is_visible()
                d.locator('[data-settings-category="driving"]').click()
                assert control('cameraMode').is_visible()
                d.locator('[data-settings-category="audio"]').click()
                for key,default in [('musicVolume','65'),('engineVolume','65'),('effectsVolume','80')]:
                    assert d.locator('#'+key).is_visible() and d.locator('#'+key).input_value()==default
                assert not control('cameraMode').is_visible()
                assert not d.locator('#secretPanel').is_visible()
                d.locator('[data-settings-category="cheats"]').click()
                assert d.locator('#secretPanel').is_visible() and not d.locator('#advancedFields').is_visible()
                assert d.locator('#secretHint').inner_text()=='输入 frica 获得无限氮气与全座驾临时试驾（仅单人）'
                assert d.locator('#secretInput').is_visible() and d.locator('#secretApply').is_visible()
                assert d.locator('#secretHintButton').count()==0
                assert d.locator('#secretPanel').evaluate('e=>e.scrollWidth<=e.clientWidth+2')
                d.locator('[data-settings-category="graphics"]').click()
                assert not d.locator('#secretPanel').is_visible()
            p.evaluate("id=>document.getElementById(id).close()",id)
        p.evaluate("document.querySelector('#raceType').value='free';document.querySelector('#raceType').dispatchEvent(new Event('change'))")
        assert '高速通过金色补能带' in p.locator('#worldGoal').inner_text()
        p.evaluate("document.querySelector('#raceType').value='item';document.querySelector('#raceType').dispatchEvent(new Event('change'))")
        assert p.locator('#worldGoal').inner_text().startswith('世界挑战：')
        assert p.evaluate("Object.keys(worldProfiles).length")==18
        assert p.locator('#worldMedalList').count()==1 and p.locator('#flameRewardList').count()==1
        assert p.evaluate("Object.keys(worldLifeBrief).length")==18
        assert p.evaluate("worldLifeBrief.ocean.includes('巨鲸') && worldLifeBrief.heaven.includes('神龙')")
        assert '海岸飞鸟' in p.locator('#worldIdentity').inner_text()
        assert p.evaluate("worldObjective('candy','item',{kills:2}).passed")
        assert p.evaluate("worldObjective('candy','pure',{speed:270,rescues:0}).passed")
        assert p.evaluate("worldObjective('road','free')===null")
        assert p.evaluate("!worldObjective('road','time',{speed:280}).passed")
        p.evaluate("worldChallengeResult('road','time',{speed:305})")
        assert '达成' in p.locator('#resultWorld').text_content()
        p.evaluate("clearWorldChallenge()")
        assert p.locator('#resultWorld').get_attribute('hidden') is not None
        p.add_script_tag(content='''const $=id=>document.getElementById(id);let running=true,finished=false,contextUnavailable=false,onlineRace=null,paused=false,clears=0,resets=0,exits=0;function clearControls(){clears++}function resetCountdownClock(){}function reset(){resets++}function returnToMenu(){exits++;running=false;closeRaceMenu()}'''+menu)
        p.evaluate('openRaceMenu()')
        assert p.locator('#racePause').is_visible() and p.evaluate('paused')
        # Verify the requested mobile single-column stack in native and rotated
        # landscape. Preserve the original desktop two-column layout.
        def check_layout(rotated=False):
            layout=p.locator('#racePause').evaluate("""d=>{const r=d.getBoundingClientRect(),g=d.querySelector('.race-pause-body'),a=d.querySelector('.race-pause-actions');return {x:r.x,y:r.y,w:r.width,h:r.height,logicalWidth:d.offsetWidth,logicalHeight:d.offsetHeight,columns:getComputedStyle(g).gridTemplateColumns.split(' ').length,actionColumns:getComputedStyle(a).gridTemplateColumns.split(' ').length,overflow:d.scrollHeight>d.clientHeight+2}}""")
            assert layout['x']>=-2 and layout['y']>=-2,layout
            assert layout['x']+layout['w']<=width+2 and layout['y']+layout['h']<=height+2,layout
            assert not layout['overflow'],layout
            if p.evaluate('roadViewport.handheld'):
                assert layout['columns']==1 and layout['actionColumns']==1,layout
                stack=p.locator('#racePause').evaluate("""d=>{const c=d.querySelector('.race-pause-copy'),a=d.querySelector('#racePauseActions'),buttons=[...a.querySelectorAll('button:not([hidden])')];return {stacked:a.offsetTop>=c.offsetTop+c.offsetHeight,buttons:buttons.map(b=>b.offsetHeight),wide:d.scrollWidth-d.clientWidth}}""")
                assert stack['stacked'] and min(stack['buttons'])>=44 and stack['wide']<=2,stack
            else:
                assert layout['actionColumns']==2,layout
                if width>height or rotated:
                    assert layout['columns']==2 and layout['logicalWidth']>layout['logicalHeight']*1.6,layout
                else:
                    assert layout['columns']==1,layout
        check_layout(width<height)
        if p.evaluate("document.body.classList.contains('mobile')"):
            assert p.locator('#racePause #autoGasQuick').is_visible()
            before=p.locator('#autoGas').is_checked()
            p.locator('#autoGasQuick').click()
            assert p.locator('#autoGas').is_checked()!=before
            p.locator('#autoGasQuick').click()
            assert p.locator('#autoGas').is_checked()==before
        if width<height:
            assert p.evaluate('roadViewport.rotated')
            p.locator('#raceSettings').click()
            assert p.locator('#advancedSettings').is_visible()
            assert p.locator('#advancedSettings .rc2-fields').evaluate("d=>getComputedStyle(d).gridTemplateColumns.split(' ').length")==2
            settings_box=p.locator('#advancedSettings').bounding_box()
            assert settings_box['x']>=-2 and settings_box['y']>=-2
            assert settings_box['x']+settings_box['width']<=width+2 and settings_box['y']+settings_box['height']<=height+2
            p.locator('#advancedSettings .rc2-dialog-head button').click()
            assert p.locator('#racePause').is_visible() and p.evaluate('paused')
        if width>height:
            p.locator('#raceSettings').click()
            assert p.locator('#advancedSettings .rc2-fields').evaluate("d=>getComputedStyle(d).gridTemplateColumns.split(' ').length")==2
            assert p.locator('#advancedSettings').evaluate('d=>d.offsetWidth>d.offsetHeight&&d.scrollWidth<=d.clientWidth+2')
            p.locator('#advancedSettings .rc2-dialog-head button').click()
            assert p.evaluate('paused')
        p.locator('#raceResume').click()
        p.wait_for_function('!paused')
        assert p.evaluate('running')
        p.evaluate('onlineRace={};openRaceMenu()')
        assert not p.evaluate('paused') and not p.locator('#raceRestart').is_visible()
        p.locator('#raceResume').click()
        assert p.evaluate('running')
        p.wait_for_function("!document.querySelector('#racePause').open")
        p.evaluate('onlineRace=null;openRaceMenu()')
        native=[]
        p.on('dialog',lambda d:(native.append(d.type),d.dismiss()))
        p.locator('#raceExit').click()
        assert p.locator('#raceConfirm').is_visible() and not p.locator('#racePauseActions').is_visible()
        assert p.evaluate('paused && running && exits===0')
        def check_confirmation():
            layout=p.locator('#racePause').evaluate("""d=>{const copy=d.querySelector('.race-pause-copy'),actions=d.querySelector('#raceConfirm'),buttons=[...actions.children];return {w:d.offsetWidth,h:d.offsetHeight,rect:d.getBoundingClientRect().toJSON(),columns:getComputedStyle(d.querySelector('.race-pause-body')).gridTemplateColumns.split(' ').length,actionColumns:getComputedStyle(actions).gridTemplateColumns.split(' ').length,stacked:actions.offsetTop>=copy.offsetTop+copy.offsetHeight,buttons:buttons.map(b=>b.offsetHeight),overflow:d.scrollHeight>d.clientHeight+2||d.scrollWidth>d.clientWidth+2}}""")
            assert layout['columns']==1 and layout['actionColumns']==2 and layout['stacked'],layout
            assert layout['w']<=422 and min(layout['buttons'])>=44 and not layout['overflow'],layout
            assert layout['rect']['x']>=-2 and layout['rect']['y']>=-2,layout
            assert layout['rect']['right']<=width+2 and layout['rect']['bottom']<=height+2,layout
        check_confirmation()
        p.locator('#raceConfirmCancel').click()
        assert p.locator('#racePauseActions').is_visible() and p.evaluate('paused && running')
        p.locator('#raceRestart').click()
        assert '重新开始' in p.locator('#racePauseTitle').inner_text()
        check_confirmation()
        p.keyboard.press('Escape')
        assert p.locator('#racePauseActions').is_visible() and p.evaluate('paused && resets===0')
        p.locator('#raceRestart').click()
        p.locator('#raceConfirmAccept').click()
        assert p.evaluate('resets===1') and not p.locator('#racePause').is_visible()
        p.evaluate('openRaceMenu()')
        p.locator('#raceExit').click()
        p.locator('#raceConfirmAccept').click()
        assert p.evaluate('exits')==1 and not p.locator('#racePause').is_visible() and not native
        p.wait_for_function("!document.querySelector('#racePause').open")
        p.evaluate('running=true;onlineRace={};paused=false;openRaceMenu()')
        p.locator('#raceExit').click()
        check_confirmation()
        assert '彻底退出联机' in p.locator('#racePauseTitle').inner_text()
        assert '无法恢复当前席位' in p.locator('#racePauseNotice').inner_text()
        assert p.evaluate('!paused && running && exits===1')
        p.locator('#raceConfirmCancel').click()
        assert p.locator('#racePauseActions').is_visible() and not p.locator('#raceRestart').is_visible()
        p.locator('#raceExit').click()
        p.locator('#raceConfirmAccept').click()
        assert p.evaluate('exits===2') and not p.locator('#racePause').is_visible() and not native
        p.evaluate('onlineRace=null')
        print('PASS compact stacked exit/restart confirmation, cancel, online semantics',width,height,flush=True)

        # Actual comic HUD markup and CSS, no pointer interception or viewport overflow.
        p.add_script_tag(content=game[game.index("const dangerHUD=document.createElement"):game.index("let dangerState=")])
        p.evaluate("""()=>{document.body.classList.add('playing');document.querySelector('#dangerHUD').style.display='block';document.querySelector('#dangerHUD').dataset.level='urgent';document.querySelector('#dangerTitle').textContent='危险！立即避让';document.querySelector('#dangerDetail').textContent='前方断桥 · 120m';document.querySelector('#dangerAction').textContent='右侧绕行 →';}""")
        danger=p.locator('#dangerHUD')
        assert danger.is_visible() and danger.evaluate("d=>getComputedStyle(d).pointerEvents==='none' && d.offsetWidth>d.offsetHeight")
        rect=danger.bounding_box()
        assert rect['x']>=-2 and rect['y']>=-2 and rect['x']+rect['width']<=width+2 and rect['y']+rect['height']<=height+2,rect
        assert danger.evaluate("d=>getComputedStyle(d).backgroundColor===(document.body.classList.contains('mobile')?'rgba(255, 99, 84, 0.86)':'rgb(255, 99, 84)')")
        # Verify logical landscape position, including the physically rotated portrait viewport.
        centers={}
        for lane in ('left','center','right'):
            danger.evaluate('(d,lane)=>d.dataset.lane=lane',lane)
            rect=danger.bounding_box()
            assert rect['x']>=-2 and rect['y']>=-2 and rect['x']+rect['width']<=width+2 and rect['y']+rect['height']<=height+2,(lane,rect,width,height)
            logical=danger.evaluate('d=>{const r=d.getBoundingClientRect(),p=roadViewport.point(r.x+r.width/2,r.y+r.height/2);return {x:p.x,w:roadViewport.width,pointer:getComputedStyle(d).pointerEvents}}')
            centers[lane]=logical['x']/logical['w']
            assert logical['pointer']=='none',(lane,logical)
        if width<1000:
            assert all(.42<x<.58 for x in centers.values()),centers
        else:
            assert centers['left']<.35 and .42<centers['center']<.58 and centers['right']>.65,centers
        print('PASS left/center/right comic warning actual Chromium layout',width,height,centers,flush=True)
        p.evaluate("document.querySelector('#dangerHUD').style.display='none'")
        # HUD quiet-state styling must not hide a danger or network warning.
        p.evaluate("""()=>{document.body.classList.add('playing');document.querySelector('#overlay').style.display='none';document.querySelector('#onlineNetHUD').hidden=false;document.querySelector('#onlineNetHUD').textContent='网络不稳';document.querySelector('#strikeWarning').hidden=false;document.querySelector('#strikeWarning').textContent='来袭';}""")
        for key in ['wanted','kills','routeHUD','gradeHUD','weatherHUD','outfitHUD']:
            assert not p.locator('#'+key).is_visible(), key
        for key in ['speed','nitro','rank','dist','map','onlineNetHUD','strikeWarning']:
            assert p.locator('#'+key).is_visible(), key
        p.evaluate("document.querySelector('#routeHUD').classList.remove('hud-quiet');document.querySelector('#routeHUD').textContent='断桥 80m'")
        assert p.locator('#routeHUD').is_visible()
        p.evaluate("""()=>{document.querySelector('#resultRankLabel').textContent='最终排名';document.querySelector('#resultRank').textContent='1 / 21';document.querySelector('#resultTime').textContent='1:30';document.querySelector('#resultSpeed').textContent='301';document.querySelector('#raceResult').hidden=false}""")
        p.wait_for_function("document.querySelector('#resultPanel').dataset.glory==='champion'")
        assert '冠军' in p.locator('#gloryHeadline').inner_text()
        assert '301' in p.locator('#gloryHighlights').inner_text()
        assert p.locator('#resultPanel').evaluate('d=>d.scrollWidth<=d.clientWidth+2')
        for key in ['resultRetry','resultReplay','resultMenu']:
            assert p.locator('#'+key).is_visible(), key
        if width>height or p.evaluate('roadViewport.rotated'):
            assert p.locator('#resultPanel').evaluate("d=>getComputedStyle(d).gridTemplateColumns.split(' ').length") == 2
        p.evaluate("document.querySelector('#raceResult').hidden=true")
        p.wait_for_function("document.querySelector('#resultGlory').hidden")
        p.evaluate("""()=>{document.querySelector('#resultTime').textContent='未完赛';document.querySelector('#raceResult').hidden=false}""")
        p.wait_for_function("document.querySelector('#resultPanel').dataset.glory==='retry'")
        assert '冠军' not in p.locator('#gloryHeadline').inner_text()
        p.evaluate("document.querySelector('#raceResult').hidden=true")
        p.wait_for_function("document.querySelector('#resultGlory').hidden")
        p.evaluate("""()=>{document.querySelector('#resultRankLabel').textContent='比赛结果';document.querySelector('#resultRank').textContent='淘汰';document.querySelector('#resultTitle').textContent='你被抓住啦！';document.querySelector('#resultTime').textContent='45.0 s';document.querySelector('#raceResult').hidden=false}""")
        p.wait_for_function("document.querySelector('#resultPanel').dataset.glory==='retry'")
        assert '逃脱失败' in p.locator('#gloryHeadline').inner_text() and '成功完赛' not in p.locator('#gloryHeadline').inner_text()
        print('PASS survival elimination result never celebrates completion',width,height,flush=True)
        p.evaluate("document.querySelector('#raceResult').hidden=true")
        p.wait_for_function("document.querySelector('#resultGlory').hidden")
        p.evaluate("""()=>{document.querySelector('#resultRankLabel').textContent='最终排名';document.querySelector('#resultTitle').textContent='成功完赛！';document.querySelector('#resultRank').textContent='8 / 21';document.querySelector('#resultTime').textContent='1:28';document.querySelector('#resultBest').textContent='NEW RECORD · 新个人最佳 88.00s · 提升 2.30s';document.querySelector('#raceResult').hidden=false}""")
        p.wait_for_function("document.querySelector('#resultPanel').dataset.glory==='record'")
        assert '2.30s' in p.locator('#gloryHighlights').inner_text()
        assert p.locator('#resultRetry').is_visible()
        p.evaluate("document.querySelector('#raceResult').hidden=true;document.querySelector('#advancedSettings').showModal()")
        assert p.locator('#advancedSettings').is_visible()
        assert p.locator('#advancedSettings').evaluate('d=>d.scrollWidth<=d.clientWidth+2')
        p.evaluate("document.querySelector('#advancedSettings').close()")
        # Actual online DOM, server messages simulated. Android UA shares Chromium layout.
        if width<1000:
            p.evaluate("document.body.classList.add('playing','peaceful','online-combat')")
            for size in ['compact','normal','large']:
                p.evaluate("(size)=>document.body.dataset.touchSize=size",size)
                assert p.locator('#attackBtn').evaluate("""e=>{const icon=e.querySelector('svg'),label=e.querySelector('small'),a=e.getBoundingClientRect(),b=icon.getBoundingClientRect(),c=label.getBoundingClientRect();return Math.abs(a.width-a.height)<2&&getComputedStyle(e).flexDirection==='column'&&[b,c].every(r=>r.left>=a.left-1&&r.right<=a.right+1&&r.top>=a.top-1&&r.bottom<=a.bottom+1)}"""),size
            p.evaluate("document.body.classList.remove('online-combat','peaceful','playing');delete document.body.dataset.touchSize")
        p.evaluate("""()=>{document.body.classList.remove('playing','peaceful','online-combat');window.roadEngineReady=true;window.onlineEvents=[];window.onlineSent=[];window.roadOnlineGame={start(m){onlineEvents.push('start:'+m.race)},result(){onlineEvents.push('result')},returnToLobby(){onlineEvents.push('return');return true},abort(){onlineEvents.push('abort')}};class Socket{static OPEN=1;constructor(){this.readyState=1;window.testSocket=this;setTimeout(()=>this.receive({type:'hello',protocol:6,id:'a',serverTime:performance.now()}),0)}send(x){onlineSent.push(JSON.parse(x))}receive(m){this.onmessage?.({data:JSON.stringify(m)})}close(){this.readyState=3;this.onclose?.({})}}window.WebSocket=Socket;}""")
        online=(root/'src/online.js').read_text().replace('(()=>{', "(()=>{const location={href:'https://game.example/',protocol:'https:',search:'',pathname:'/',origin:'https://game.example'};",1)
        p.add_script_tag(content=online)
        p.evaluate("roadOnline.show();document.querySelector('#onlineCreate').click()")
        p.wait_for_function("onlineSent.some(m=>m.type==='create')")
        players=[{'id':'a','name':'房主','ready':True,'finishMs':60000,'state':{'d':12000}},{'id':'b','name':'好友','ready':True,'finishMs':61000,'state':{'d':12000}}]
        bots=[{'id':'bot'+str(i),'name':'AI 车手 '+str(i),'ready':True,'finishMs':62000+i*1000,'state':{'d':12000}} for i in range(19)]
        room={'type':'room','code':'123456','host':'a','phase':'lobby','map':'road','laps':2,'target':21,'mode':'combat','race':'','players':players,'bots':[],'reason':''}
        p.evaluate('(m)=>testSocket.receive(m)',room)
        room.update(phase='race',race='race-one',bots=bots)
        p.evaluate('(m)=>testSocket.receive(m)',room)
        room.update(phase='results')
        p.evaluate('(m)=>testSocket.receive(m)',room)
        p.evaluate('roadOnline.backToLobby()')
        assert p.locator('#onlinePlayers li').count()==21
        assert p.locator('#onlineRematch').is_visible()
        assert p.locator('#onlineBody').evaluate('e=>e.scrollHeight>e.clientHeight')
        # Logical portrait-to-landscape drag: physical rightwards equals logical upwards.
        if p.evaluate('roadViewport.rotated'):
            p.evaluate("""()=>{const b=document.querySelector('#onlineBody');b.scrollTop=0;const target=b.querySelector('#onlinePlayers li');for(const [type,x] of [['pointerdown',40],['pointermove',180],['pointerup',180]])target.dispatchEvent(new PointerEvent(type,{pointerType:'touch',pointerId:1,isPrimary:true,bubbles:true,cancelable:true,clientX:x,clientY:300}));}""")
            assert p.locator('#onlineBody').evaluate('e=>e.scrollTop')>=100
        p.locator('#onlineBody').evaluate('e=>e.scrollTop=e.scrollHeight')
        assert p.locator('#onlineBody').evaluate('e=>e.scrollTop>0 && e.scrollTop+e.clientHeight>=e.scrollHeight-2')
        assert p.locator('#onlineRematch').evaluate("""e=>{const a=e.getBoundingClientRect(),b=document.querySelector('#onlineDialog').getBoundingClientRect();return a.left>=b.left-1&&a.right<=b.right+1&&a.top>=b.top-1&&a.bottom<=b.bottom+1}""")
        p.locator('#onlineRematch').click()
        assert p.evaluate("onlineSent.some(m=>m.type==='rematch') && !onlineSent.some(m=>m.type==='leave')")
        room.update(phase='lobby',race='',bots=[])
        p.evaluate('(m)=>testSocket.receive(m)',room)
        assert p.locator('#onlineReady').is_visible() and p.evaluate("roadOnline.room.code==='123456' && onlineEvents.includes('return')")
        room.update(phase='countdown',race='race-two',bots=bots)
        p.evaluate('(m)=>testSocket.receive(m)',room)
        assert p.evaluate("onlineEvents.filter(x=>x.startsWith('start:')).join(',')==='start:race-one,start:race-two' && !onlineSent.some(m=>m.type==='leave')")
        print('PASS mobile attack bounds and 21-racer room scrolling / rematch',width,height,flush=True)
        print('PASS',width,height,flush=True)
        p.close()
    b.close()
