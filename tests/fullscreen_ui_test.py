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
        else:
            page.locator('#outside').click()
            assert page.evaluate('calls')==0
            page.locator('#map').click()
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
    page.wait_for_function("calls===1 && !document.querySelector('#menuFull').disabled")
    page.locator('#garage').click()
    assert page.evaluate('calls')==1 and not page.evaluate('!!document.fullscreenElement')
    page.evaluate('window.fail=false')
    page.locator('#menuFull').click()
    page.wait_for_function("calls===2 && !!document.fullscreenElement")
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
    page.wait_for_function("document.fullscreenElement===document.documentElement")
    page.evaluate("roadViewport.enter();roadViewport.leave()")
    assert page.evaluate('!!document.fullscreenElement')
    page.locator('#menuFull').click()
    page.wait_for_function("!document.fullscreenElement")
    page.locator('#garage').click()
    assert not page.evaluate('!!document.fullscreenElement')
    b.close()
print('PASS menu-first fullscreen, trusted gestures, denied fallback, voluntary exit, native Chromium')
