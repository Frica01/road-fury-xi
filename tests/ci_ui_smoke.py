"""Focused real WebGL mobile UI smoke; FULL retains comprehensive suite."""
import os, sys
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
base=sys.argv[1].rstrip('/')
assert urlsplit(base).hostname in ('127.0.0.1','localhost')
out=Path(os.environ['RF_UI_EVIDENCE']);out.mkdir(parents=True,exist_ok=True)

def set_pad(page,hand,size):
    page.evaluate("([hand,size])=>{for(const [id,value] of [['touchHand',hand],['touchSize',size]]){const e=document.getElementById(id);e.value=value;e.dispatchEvent(new Event('change'))}}",[hand,size])

def inspect_pad(page,hand,combat,w,h,size):
    audit=page.evaluate("""([hand,combat])=>{
        const el=id=>document.getElementById(id),pad=document.querySelector('#touch .actionPad');
        const rect=e=>e.getBoundingClientRect(),overlap=(a,b)=>Math.min(a.right,b.right)>Math.max(a.left,b.left)+1&&Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top)+1;
        const buttons=['nitroBtn','jumpBtn','attackBtn','rescueBtn'].map(el);
        const visible=buttons.filter(e=>getComputedStyle(e).display!=='none');
        const positions=Object.fromEntries(visible.map(e=>[e.id,{x:e.offsetLeft+e.offsetWidth/2,y:e.offsetTop+e.offsetHeight/2,w:e.offsetWidth,h:e.offsetHeight}]));
        const n=positions.nitroBtn,j=positions.jumpBtn,a=positions.attackBtn,r=positions.rescueBtn;
        const boxes=visible.map(rect),inside=boxes.every(b=>b.left>=-1&&b.top>=-1&&b.right<=innerWidth+1&&b.bottom<=innerHeight+1);
        const horizontal=Math.abs(n.x-r.x),vertical=n.y-j.y,style=getComputedStyle(document.body);
        const safe=side=>parseFloat(style.getPropertyValue('--safe-'+side))||0;
        const edge=hand==='right'?roadViewport.width-pad.offsetLeft-pad.offsetWidth:pad.offsetLeft;
        const native=document.documentElement.classList.contains('rf-native-edge');
        const left=el('hud'),rank=el('right'),toolbar=document.querySelector('#touch .top'),hp=getComputedStyle(left);
        return {positions,inside,separate:boxes.every((b,i)=>boxes.slice(i+1).every(c=>!overlap(b,c))),
          aligned:Math.abs(j.x-n.x)<2&&Math.abs(r.y-n.y)<2&&(!combat||(a&&Math.abs(a.x-r.x)<2&&Math.abs(a.y-j.y)<2)),
          equalPitch:Math.abs(horizontal-vertical)<2&&vertical>0,
          gap:vertical-(n.h+j.h)/2>=4&&horizontal-(n.w+r.w)/2>=4&&(!combat||horizontal-(a.w+j.w)/2>=4&&vertical-(a.h+r.h)/2>=4),
          mirror:hand==='right'?r.x<n.x:r.x>n.x,
          boost:n.w>=j.w*1.35,rescue:r.w>=44,
          attackVisible:visible.includes(el('attackBtn'))===combat,
          inward:edge>=Math.max(18,safe(hand==='right'?'r':'l'))+15,
          bottomSafe:roadViewport.height-pad.offsetTop-pad.offsetHeight>=Math.max(18,safe('b'))-1,
          joystick:!overlap(rect(pad),rect(el('joystickZone'))),
          nativeHUD:!native||(Math.abs(parseFloat(hp.paddingLeft)-parseFloat(hp.paddingRight))<1&&Math.abs(rect(rank).right-rect(toolbar).right)<1),
          pitch:[horizontal,vertical],edge,visible:visible.map(e=>e.id)};
      }""",[hand,combat])
    assert all(audit[k] for k in ('inside','separate','aligned','equalPitch','gap','mirror','boost','rescue','attackVisible','inward','bottomSafe','joystick','nativeHUD')),(w,h,hand,size,combat,audit)
    if (w,h)==(844,390) and size=='standard':
        for key,expected in (('nitroBtn',88),('jumpBtn',64),('rescueBtn',50)):
            assert abs(audit['positions'][key]['w']-expected)<=1,audit
        if combat: assert abs(audit['positions']['attackBtn']['w']-64)<=1,audit
        assert all(abs(p-86)<2 for p in audit['pitch']),audit
    print('PASS aligned action pad',w,h,hand,size,'combat' if combat else 'peaceful',audit,flush=True)
    return audit['positions']

def dual_touch(page,w,h,hand):
    z=page.locator('#joystickZone').bounding_box();n=page.locator('#nitroBtn').bounding_box()
    x,y=z['x']+z['width']/2,z['y']+z['height']/2
    p1={'x':x,'y':y,'id':1};p2={'x':n['x']+n['width']/2,'y':n['y']+n['height']/2,'id':2}
    cdp=page.context.new_cdp_session(page)
    try:
        cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[p1]})
        cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[p1,p2]})
        p1={**p1,**({'x':x+30} if w>=h else {'y':y+30})}
        cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[p1,p2]})
        assert page.evaluate("roadQA.touchAudit().joyX>0 && document.querySelector('#nitroBtn').classList.contains('active')")
        page.screenshot(path=str(out/f'aligned-dual-touch-{hand}-{w}x{h}.png'),timeout=90000)
    finally:
        cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        cdp.detach()
    assert page.evaluate("roadQA.touchAudit().joyPointer===null && roadQA.touchAudit().joyX===0 && !document.querySelector('#nitroBtn').classList.contains('active')")
    print('PASS aligned dual touch',w,h,hand,flush=True)

def inspect_home(page,w,h):
    state=page.evaluate("""()=>{const q=s=>document.querySelector(s),box=e=>e.getBoundingClientRect(),root=q('#overlay'),layout=q('.menu-layout'),nav=q('.play-nav'),header=q('.menu-header'),setup=q('.setup-panel'),world=q('.world-panel'),visible=e=>!!e&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden',inside=e=>{const r=box(e);return r.left>=-2&&r.top>=-2&&r.right<=innerWidth+2&&r.bottom<=innerHeight+2},controls=['#start','#worldOpen','#homeMoreOpen','#onlineOpen','#careerOpen','#wardrobeOpen','#achievementOpen','#modeDescription','.home-difficulty','#settings .home-distance',roadViewport.handheld?'[data-select-id=raceType]':'#raceType',roadViewport.handheld?'[data-select-id=raceDistance]':'#raceDistance'].map(q),nodes=[root,layout,nav,header,setup,world];return {fit:controls.every(e=>visible(e)&&inside(e)),noScroll:nodes.every(e=>e.scrollHeight<=e.clientHeight+2&&e.scrollWidth<=e.clientWidth+2),scroll:nodes.map(e=>[e.className,e.clientHeight,e.scrollHeight,e.clientWidth,e.scrollWidth]),single:visible(q('#start'))&&!visible(q('#quickStart')),navBelow:nav.offsetTop>=layout.offsetTop+layout.offsetHeight-1,worldCard:q('#worldOpen').parentElement===q('#sceneHero'),buttons:controls.filter(e=>e.matches('button')).every(e=>e.offsetHeight>=44),description:q('#modeDescription').scrollWidth<=q('#modeDescription').clientWidth+2}}""")
    assert all(state[k] for k in ('fit','noScroll','single','navBelow','worldCard','buttons','description')),(w,h,state)
    print('PASS compact home one-screen',w,h,state,flush=True)

def start_mode(page,mode):
    page.evaluate("""mode=>{roadQA.menu();document.querySelector('#raceType').value=mode;syncModeDescription();roadQA.start('road');roadQA.scenario({d:250,x:0,v:30,clearTraffic:true});roadQA.step(3);roadQA.renderEvidence()}""",mode)

with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for w,h in ((844,390),(640,360),(390,844)):
        page=browser.new_page(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=True,has_touch=True,service_workers='block',user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile Safari/604.1')
        page.add_init_script("if(location.protocol==='http:')localStorage.setItem('roadfury8',JSON.stringify({cash:1200,level:0,stage:0,vehicle:'sport',mounts:[]}))")
        page.goto(base+'/?qa=1',wait_until='domcontentloaded',timeout=120000)
        page.wait_for_function('window.roadEngineReady===true && !!window.roadQA',timeout=120000)
        page.evaluate("document.querySelector('#quality').value='low';document.querySelector('#quality').dispatchEvent(new Event('change'))")
        inspect_home(page,w,h)
        page.screenshot(path=str(out/f'home-polish-{w}x{h}.png'))
        page.screenshot(path=str(out/f'smart-menu-{w}x{h}.png'))
        # Actual landscape selector, existing mode disable rules and one-screen longest copy.
        for mode in ('survival','free','item'):
            page.locator('[data-select-id="raceType"]').click()
            page.locator('#landscapeChoiceOptions button[data-value="'+mode+'"]').click()
            assert page.locator('#raceType').input_value()==mode
            assert page.locator('#difficulty').is_disabled()==(mode=='free')
            assert page.locator('#raceDistance').is_disabled()==(mode=='free')
            inspect_home(page,w,h)
        # Tap the real art (not the button) to open the existing world selector.
        art=page.locator('#sceneArt').bounding_box()
        page.mouse.click(art['x']+art['width']*.25,art['y']+art['height']*.25)
        assert page.locator('#worldDialog').is_visible()
        page.locator('#worldDialog [data-category=real]').click()
        page.locator('#worldDialog [data-world-draft=road]').click()
        page.locator('#worldConfirm').click()
        assert page.locator('#sceneName').inner_text()=='现代公路'
        for entry,dialog,close in (('onlineOpen','onlineDialog','onlineClose'),('careerOpen','careerDialog','careerClose'),('achievementOpen','achievementDialog','achievementClose')):
            page.locator('#'+entry).click(timeout=90000)
            assert page.locator('#'+dialog).is_visible()
            page.locator('#'+close).click()
        page.locator('#homeMoreOpen').click()
        page.screenshot(path=str(out/f'home-more-{w}x{h}.png'))
        page.locator('#saveOpen').click()
        assert page.locator('#saveDialog').is_visible() and not page.locator('#homeMoreDialog').is_visible()
        page.locator('#saveClose').click()
        page.locator('#homeMoreOpen').click()
        page.locator('#guideOpen').click()
        assert page.locator('#accessGuide').is_visible()
        page.locator('#guideClose').click()
        page.locator('#homeMoreOpen').click()
        page.locator('#advancedOpen').click()
        assert page.locator('#advancedSettings').is_visible()
        page.locator('[data-settings-category=cheats]').click()
        assert page.locator('#secretPanel').is_visible()
        page.evaluate("document.querySelector('#advancedSettings').close()")
        # Enter by the single visible action; retain all prior HUD tests.
        page.locator('#start').click(timeout=90000)
        page.wait_for_function("document.body.classList.contains('playing')",timeout=90000)
        page.evaluate("roadQA.menu()")
        inspect_home(page,w,h)
        page.locator('#wardrobeOpen').click(timeout=90000)
        page.locator('[data-view=vehicle]').click()
        page.locator('[data-mount-id=horse]').click()
        assert page.evaluate("roadQA.garageAudit().previewMount==='horse' && roadQA.collectionAudit().selected==='sport'")
        assert page.locator('#mountPurchase').is_disabled()
        page.screenshot(path=str(out/f'smart-garage-{w}x{h}.png'))
        page.locator('#wardrobeClose').click()
        page.evaluate("document.querySelector('#advancedSettings').showModal();document.querySelector('[data-settings-category=cheats]').click()")
        page.locator('#secretInput').click()
        for char in 'frica': page.locator(f'[data-secret-key={char}]').click()
        page.screenshot(path=str(out/f'smart-keyboard-{w}x{h}.png'))
        assert page.locator('#secretKeyboard').evaluate("""d=>{const r=d.getBoundingClientRect();return d.scrollHeight<=d.clientHeight+2&&[...d.querySelectorAll('button')].every(b=>{const q=b.getBoundingClientRect();return b.offsetHeight>=44&&q.top>=r.top-2&&q.bottom<=r.bottom+2&&q.left>=r.left-2&&q.right<=r.right+2})}"""),(w,h)
        page.locator('#secretKeyConfirm').click()
        assert '无限氮气已启用' in page.locator('#secretStatus').inner_text()

        page.evaluate("document.querySelector('#advancedSettings').close()")
        start_mode(page,'classic')
        page.wait_for_function("roadViewport.mobile && roadViewport.width>roadViewport.height")
        if w>=h:
            edge=(Path(__file__).resolve().parents[1]/'android/app/src/main/assets/edge-insets.js').read_text()
            page.evaluate(edge+f'({w},{h},36,0,0,0,36,42,14,12)')
            assert page.locator('#touch .top').evaluate('e=>e.offsetTop<=5')
            assert page.evaluate("document.documentElement.classList.contains('rf-native-edge')")
        # Real WebGL in all three modes of sizing, both handedness settings and both combat states.
        reference={}
        for combat in (True,False):
            if not combat: start_mode(page,'free')
            for hand in ('right','left'):
                for size in ('compact','standard','large'):
                    set_pad(page,hand,size)
                    pos=inspect_pad(page,hand,combat,w,h,size)
                    key=(hand,size)
                    if combat: reference[key]=pos
                    else:
                        for btn in ('nitroBtn','jumpBtn','rescueBtn'):
                            assert pos[btn]==reference[key][btn],(w,h,hand,size,btn,pos,reference[key])
                    page.screenshot(path=str(out/f'aligned-{"combat" if combat else "peaceful"}-{hand}-{size}-{w}x{h}.png'),timeout=90000)
                    if combat and size=='standard': dual_touch(page,w,h,hand)
        start_mode(page,'classic')
        set_pad(page,'right','standard')
        assert page.locator('#touch .top button:visible').count()==2
        assert page.locator('#touch [data-key=v]').is_visible()
        page.locator('#touch [data-key=escape]').click(timeout=90000)
        assert page.evaluate('roadQA.state().paused')
        assert page.locator('#racePause #autoGasQuick').is_visible()
        before_gas=page.locator('#autoGas').is_checked()
        page.locator('#autoGasQuick').click()
        assert page.locator('#autoGas').is_checked()!=before_gas
        page.locator('#autoGasQuick').click()
        assert page.locator('#autoGas').is_checked()==before_gas
        page.screenshot(path=str(out/f'smart-race-menu-{w}x{h}.png'))
        assert page.locator('#racePause').evaluate("d=>d.scrollHeight<=d.clientHeight+2 && getComputedStyle(d.querySelector('#racePauseActions')).gridTemplateColumns.split(' ').length===1")
        page.close()
        print('PASS focused real mobile UI',w,h,flush=True)
    browser.close()
