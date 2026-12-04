"""Trusted browser gestures with stubbed fullscreen API, plus real Chromium fullscreen."""
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
SOURCE=(ROOT/'src/viewport.js').read_text()
HTML="""<select id=controlMode><option value=auto>auto</option><option value=keyboard>keyboard</option></select><span id=controlModeInfo></span><div id=touch><div class=actionPad></div></div><button id=rescueBtn>Rescue</button><div id=overlay><button id=menuFull hidden>全屏</button><button id=map>选图</button><button id=garage>车库</button><input id=entry></div><button id=outside>游戏内其他入口</button>"""
STUB="""()=>{let full=null;window.calls=0;window.fail=false;Object.defineProperty(document,'fullscreenEnabled',{value:true,configurable:true});Object.defineProperty(document,'fullscreenElement',{get:()=>full,configurable:true});document.documentElement.requestFullscreen=()=>{window.calls++;if(window.fail)return Promise.reject(Error('denied'));full=document.documentElement;document.dispatchEvent(new Event('fullscreenchange'));return Promise.resolve();};document.exitFullscreen=()=>{full=null;document.dispatchEvent(new Event('fullscreenchange'));return Promise.resolve();};}"""
with sync_playwright() as p:
    b=p.chromium.launch(headless=True,args=['--no-sandbox'])
    for mobile in (False,True):
        page=b.new_page(viewport={'width':844,'height':390},has_touch=mobile,is_mobile=mobile,user_agent='Android Mobile' if mobile else 'Desktop')
        page.set_content(HTML)
        page.evaluate(STUB)
        page.add_script_tag(content=SOURCE)
        assert page.evaluate('calls')==0
        page.locator('#entry').click()
        assert page.evaluate('calls')==0
        page.evaluate("document.querySelector('#map').click()")
        assert page.evaluate('calls')==0
        if mobile:
            page.locator('#outside').tap()
            page.locator('#map').tap()
        else:
            page.locator('#outside').click()
            page.locator('#map').click()
        page.locator('#garage').focus()
        page.keyboard.press('Enter')
        page.evaluate("roadViewport.enter();roadViewport.leave()")
        assert page.evaluate('calls===0 && !document.fullscreenElement')
        page.locator('#menuFull').click()
        page.wait_for_function("calls===1 && document.querySelector('#menuFull').getAttribute('aria-pressed')==='true'")
        page.evaluate("roadViewport.enter();roadViewport.leave();document.querySelector('#controlMode').value='keyboard';document.querySelector('#controlMode').dispatchEvent(new Event('change'))")
        assert page.evaluate('!!document.fullscreenElement && calls===1')
        page.locator('#menuFull').click()
        page.wait_for_function("!document.fullscreenElement")
        page.locator('#garage').click()
        assert page.evaluate('calls')==1
        page.locator('#menuFull').click()
        page.wait_for_function("calls===2 && !!document.fullscreenElement")
        page.close()
    page=b.new_page()
    page.set_content(HTML);page.evaluate(STUB);page.evaluate('window.fail=true');page.add_script_tag(content=SOURCE)
    page.locator('#map').click()
    assert page.evaluate('calls')==0
    page.locator('#menuFull').click()
    page.wait_for_function("calls===1 && !document.querySelector('#menuFull').disabled")
    page.locator('#garage').click()
    assert page.evaluate('calls')==1 and not page.evaluate('!!document.fullscreenElement')
    page.evaluate('window.fail=false')
    page.locator('#menuFull').click()
    page.wait_for_function("calls===2 && !!document.fullscreenElement")
    page.close()
    # Native shell owns fullscreen: even explicit web requests do not compete.
    page=b.new_page(user_agent='Android Mobile RoadFuryXIAndroid/3')
    page.set_content(HTML);page.evaluate(STUB);page.add_script_tag(content=SOURCE)
    page.locator('#map').click()
    page.evaluate('roadViewport.fullscreen()')
    assert page.evaluate('calls')==0 and not page.locator('#menuFull').is_visible()
    page.close()
    # Unsupported browser and installed PWA stay usable without a request.
    for installed in (False,True):
        page=b.new_page();page.set_content(HTML);page.evaluate(STUB)
        if installed: page.evaluate("Object.defineProperty(navigator,'standalone',{value:true})")
        else: page.evaluate("Object.defineProperty(document,'fullscreenEnabled',{value:false});Object.defineProperty(document,'webkitFullscreenEnabled',{value:false})")
        page.add_script_tag(content=SOURCE);page.locator('#map').click()
        assert page.evaluate('calls')==0 and not page.locator('#menuFull').is_visible()
        page.close()
    # Native Chromium fullscreen under an actual trusted click, no API mock.
    page=b.new_page()
    page.set_content(HTML);page.add_script_tag(content=SOURCE)
    assert not page.evaluate('!!document.fullscreenElement')
    page.locator('#map').click()
    assert not page.evaluate('!!document.fullscreenElement')
    page.locator('#menuFull').click()
    page.wait_for_function("document.fullscreenElement===document.documentElement")
    page.evaluate("roadViewport.enter();roadViewport.leave()")
    assert page.evaluate('!!document.fullscreenElement')
    page.locator('#menuFull').click()
    page.wait_for_function("!document.fullscreenElement")
    page.locator('#garage').click()
    assert not page.evaluate('!!document.fullscreenElement')
    # Real DOM, simulated Safari visualViewport values and cancelable gestures.
    page=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,user_agent='iPhone Mobile Safari')
    page.set_content('<meta name="viewport" content="width=device-width,initial-scale=1">'+HTML+'<button id="attackBtn" data-key="j">attack</button><dialog id="settings"><input id="text"></dialog>')
    page.evaluate("""()=>{document.querySelector('#touch .actionPad').append(document.querySelector('#attackBtn'));document.body.style.position='fixed';document.body.style.transformOrigin='0 0';document.body.style.margin='0';let v=new EventTarget();Object.assign(v,{width:390,height:844,scale:1,offsetLeft:0,offsetTop:0});Object.defineProperty(window,'visualViewport',{value:v,configurable:true});window.vv=v;}""")
    page.add_script_tag(content=SOURCE)
    page.evaluate("document.body.classList.add('playing');roadViewport.enter()")
    assert page.evaluate('[roadViewport.width,roadViewport.height,roadViewport.rotated]')==[844,390,True]
    assert page.evaluate("""()=>{const e=new Event('gesturestart',{bubbles:true,cancelable:true});return !document.querySelector('#attackBtn').dispatchEvent(e)}""")
    assert page.evaluate("""()=>{const e=new Event('touchend',{bubbles:true,cancelable:true});return !document.querySelector('#attackBtn').dispatchEvent(e)}""")
    assert page.evaluate("""()=>{const e=new Event('touchstart',{bubbles:true,cancelable:true});Object.defineProperty(e,'touches',{value:[{},{}]});return !document.querySelector('#attackBtn').dispatchEvent(e)}""")
    page.evaluate("Object.assign(vv,{width:195,height:422,scale:2,offsetLeft:35,offsetTop:50});vv.dispatchEvent(new Event('resize'))")
    page.wait_for_function('roadViewport.width===422 && roadViewport.height===195')
    assert page.evaluate('roadViewport.point(230,50)')=={'x':0,'y':0}
    bounds=page.locator('body').bounding_box()
    assert abs(bounds['width']-195)<1 and abs(bounds['height']-422)<1,bounds
    page.evaluate("Object.assign(vv,{width:390,height:844,scale:1,offsetLeft:0,offsetTop:0});vv.dispatchEvent(new Event('resize'))")
    page.wait_for_function('roadViewport.width===844 && roadViewport.height===390')
    page.evaluate("document.querySelector('#settings').showModal()")
    assert page.evaluate("""()=>{const e=new Event('gesturestart',{bubbles:true,cancelable:true});return document.querySelector('#text').dispatchEvent(e)}""")
    page.evaluate("document.querySelector('#settings').close();roadViewport.leave()")
    assert page.evaluate("""()=>{const e=new Event('touchend',{bubbles:true,cancelable:true});return document.querySelector('#attackBtn').dispatchEvent(e)}""")
    # Extract the actual control binding, exercise multi-pointer ownership and window fallback.
    game=(ROOT/'src/game.js').read_text()
    controls=game[game.index('const touchPointers=new Map();'):game.index("const joystick=$('joystick')")]
    page.evaluate("window.keyEvents=[];for(const t of ['keydown','keyup'])window.addEventListener(t,e=>keyEvents.push([e.type,e.key]))")
    page.add_script_tag(content=controls)
    page.evaluate("""()=>{const b=document.querySelector('#attackBtn');b.setPointerCapture=()=>{throw Error('capture unavailable')};const send=(target,type,id)=>target.dispatchEvent(new PointerEvent(type,{pointerId:id,pointerType:'touch',bubbles:true,cancelable:true}));send(b,'pointerdown',1);send(b,'pointerdown',2);send(b,'pointercancel',1);send(window,'pointerup',2);}""")
    assert page.evaluate('keyEvents')==[['keydown','j'],['keyup','j']]
    assert not page.locator('#attackBtn').evaluate("e=>e.classList.contains('active')")
    page.evaluate("""()=>{const b=document.querySelector('#attackBtn');b.dispatchEvent(new PointerEvent('pointerdown',{pointerId:3,pointerType:'touch',bubbles:true,cancelable:true}));b.dispatchEvent(new PointerEvent('lostpointercapture',{pointerId:3,pointerType:'touch',bubbles:true}));}""")
    assert page.evaluate('keyEvents')==[['keydown','j'],['keyup','j'],['keydown','j'],['keyup','j']]
    page.close()
    print('PASS scoped race gesture cancellation and zoomed portrait fit / recovery; simulated visualViewport, not iPhone',flush=True)
    b.close()
print('PASS opt-in fullscreen, ordinary trusted gestures stay windowed, denied fallback, voluntary exit, native Chromium')
