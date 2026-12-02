"""Actual Chromium DOM; extracted race-menu functions with engine state doubles."""
from pathlib import Path
import re, shutil
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
s=(root/'index.html').read_text()
s=re.sub(r'<script\b[^>]*>.*?</script>','',s,flags=re.S)
s=re.sub(r'<link\b[^>]*>','',s)
css='\n'.join((root/f'styles/{name}.css').read_text() for name in ('base','refined'))
s=s.replace('</head>','<style>'+css+'</style></head>')
ui=(root/'src/ui.js').read_text()
game=(root/'src/game.js').read_text()
menu=game[game.index('function closeRaceMenu()'):game.index('function returnToMenu()')]
with sync_playwright() as w:
    b=w.chromium.launch(headless=True,executable_path=shutil.which('chromium') or w.chromium.executable_path,args=['--no-sandbox'])
    for width,height in [(390,844),(844,390),(1440,900)]:
        p=b.new_page(viewport={'width':width,'height':height},is_mobile=width<1000,has_touch=width<1000,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile Safari/604.1' if width<1000 else 'Mozilla/5.0')
        p.set_default_timeout(3000)
        p.set_content(s)
        p.add_script_tag(content=(root/'src/viewport.js').read_text())
        p.add_script_tag(content=ui)
        p.locator('.world-tab[data-category="real"]').click()
        assert p.locator('#sceneName').inner_text()==p.locator('[data-scene="road"] .map-name').inner_text()
        p.locator('.map-carousel-nav button').nth(1).click()
        assert p.locator('.map-counter').inner_text()=='2 / 4'
        assert p.locator('[data-scene="india"]').get_attribute('aria-pressed')=='true'
        p.locator('.map-carousel-nav button').nth(0).click()
        assert p.locator('.map-counter').inner_text()=='1 / 4'
        p.locator('.map-carousel-nav button').nth(0).click()
        assert p.locator('.map-counter').inner_text()=='4 / 4'
        p.add_script_tag(content='''const $=id=>document.getElementById(id);let running=true,finished=false,contextUnavailable=false,onlineRace=null,paused=false,clears=0,resets=0,exits=0;function clearControls(){clears++}function resetCountdownClock(){}function reset(){resets++}function returnToMenu(){exits++;running=false;closeRaceMenu()}'''+menu)
        p.evaluate('openRaceMenu()')
        assert p.locator('#racePause').is_visible() and p.evaluate('paused')
        p.locator('#raceResume').click()
        p.wait_for_function('!paused')
        assert p.evaluate('running')
        p.evaluate('onlineRace={};openRaceMenu()')
        assert not p.evaluate('paused') and not p.locator('#raceRestart').is_visible()
        p.locator('#raceResume').click()
        assert p.evaluate('running')
        p.evaluate('onlineRace=null;openRaceMenu()')
        p.once('dialog',lambda d:d.dismiss())
        p.locator('#raceExit').click()
        assert p.locator('#racePause').is_visible() and p.evaluate('running')
        p.once('dialog',lambda d:d.accept())
        p.locator('#raceExit').click()
        assert p.evaluate('exits')==1 and not p.locator('#racePause').is_visible()
        print('PASS',width,height,flush=True)
        p.close()
    b.close()
