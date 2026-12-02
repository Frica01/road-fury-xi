from pathlib import Path
from playwright.sync_api import sync_playwright
import re,base64,json
root=Path(__file__).resolve().parents[1];s=(root/'index.html').read_text()
s=re.sub(r'<script type="(?:module|importmap)"[^>]*>.*?</script>','',s,flags=re.S)
s=re.sub(r'<script src="src/(?:boot|pwa)\.js(?:\?[^\"]*)?"></script>','',s)
for name in ('styles/base.css','styles/refined.css'):
 s=re.sub(r'<link rel="stylesheet" href="'+re.escape(name)+r'(?:\?[^\"]*)?">',lambda _: '<style>'+(root/name).read_text()+'</style>',s)
for name in ('src/viewport.js','src/ui.js'):
 s=re.sub(r'<script src="'+re.escape(name)+r'(?:\?[^\"]*)?"></script>',lambda _:'<script>'+(root/name).read_text()+'</script>',s)
assets={str(f.relative_to(root)):'data:image/svg+xml;base64,'+base64.b64encode(f.read_bytes()).decode() for f in (root/'assets').rglob('*.svg')}
s=s.replace('</head>','<script>const testAssets='+json.dumps(assets)+''';const original=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src');Object.defineProperty(HTMLImageElement.prototype,'src',{get:original.get,set(v){original.set.call(this,testAssets[v]||v)}});</script></head>''')
for path,uri in assets.items():s=s.replace('src="'+path+'"','src="'+uri+'"')
# Static test replaces the card src path with data URI, which syncPortrait still resolves via shim.
results=[]
with sync_playwright() as p:
 b=p.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for w,h in [(1440,900),(390,844),(844,390),(568,320),(320,568)]:
  page=b.new_page(viewport={'width':w,'height':h},is_mobile=w<1000,has_touch=w<1000,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile Safari/604.1' if w<1000 else 'Mozilla/5.0');errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_default_timeout(4000);page.set_content(s,wait_until='load');page.locator('#wardrobeOpen').click();assert page.locator('[data-outfit]').count()==17
  for group,expected in [('female',6),('classic',11)]:
   page.locator('[data-group='+group+']').click();cards=page.locator('[data-outfit]:visible');assert cards.count()==expected
   for card in cards.all():
    card.click();assert card.get_attribute('aria-pressed')=='true';assert page.locator('#wardrobeName').inner_text()==card.locator('.avatarName').inner_text();assert page.locator('#wardrobePortrait').evaluate('(i)=>i.complete&&i.naturalWidth>0')
  page.locator('[data-group=female]').click();page.locator('[data-outfit=azure]').click();assert page.locator('#wardrobe').evaluate('(e)=>e.scrollWidth<=e.clientWidth+1');page.locator('#wardrobeClose').click();assert '青鸾' in page.locator('#wardrobeLabel').inner_text();assert not errors,errors
  results.append({'viewport':[w,h],'all_17_portraits':True,'category_counts':[6,11],'no_horizontal_overflow':True,'no_ui_errors':True});print('PASS',w,h,flush=True);page.close()
 b.close()
(root/'tests/rc4_ui_results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2));print('5/5 viewports passed (isolated actual Chromium, no Three.js)')
