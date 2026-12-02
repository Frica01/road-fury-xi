"""Original vector illustration for the Jurassic map selector; not a game screenshot."""
from pathlib import Path
import random, math
r=random.Random(13202)
parts=['''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450" role="img" aria-label="侏罗纪世界雨林道路插画"><defs>
<linearGradient id="sky" x2="0" y2="1"><stop stop-color="#92aca6"/><stop offset=".72" stop-color="#d6d8ae"/><stop offset="1" stop-color="#9cac95"/></linearGradient>
<linearGradient id="road" x2="0" y2="1"><stop stop-color="#c8b9a0"/><stop offset="1" stop-color="#645344"/></linearGradient>
<linearGradient id="ground" x2="0" y2="1"><stop stop-color="#657c60"/><stop offset="1" stop-color="#1e392d"/></linearGradient>
<linearGradient id="fade" x2="0" y2="1"><stop stop-color="#10241d" stop-opacity="0"/><stop offset="1" stop-color="#101f1b" stop-opacity=".42"/></linearGradient>
</defs><rect width="800" height="450" fill="url(#sky)"/><circle cx="584" cy="94" r="47" fill="#f3e6b6" opacity=".66"/>
<path d="M0 220 88 145 173 180 250 97 324 160 394 114 476 189 569 91 655 149 727 115 800 180V310H0Z" fill="#8ba39a"/>
<path d="M0 232 91 168 186 230 270 164 360 219 444 148 528 210 627 156 716 223 800 163V320H0Z" fill="#708b77"/>
<path d="M0 270Q150 204 300 244T560 237T800 225V450H0Z" fill="url(#ground)"/>
<path d="M450 246C386 258 389 283 469 309S574 383 290 450H800V414C654 362 528 292 475 272S460 253 462 246Z" fill="url(#road)"/>
<path d="M452 247C394 259 400 280 471 309S565 382 298 450M462 247C459 255 468 267 481 273S656 362 800 414" stroke="#c6bc9b" stroke-width="3" fill="none" opacity=".65"/>
<path d="M455 249C426 266 448 287 483 306S571 363 464 450" fill="none" stroke="#4e493c" stroke-width="8" opacity=".18"/>
<path d="M635 156 691 142 712 246 643 272Z" fill="#627c70"/><path d="M679 150 688 147 699 248 681 256Z" fill="#e0e8da" opacity=".78"/><ellipse cx="690" cy="257" rx="31" ry="9" fill="#97b9b3" opacity=".65"/>
''']
# silhouettes in three depth layers. Leave an open visual corridor around the road.
def tree(x,y,h,w,color,trunk,seed):
    q=random.Random(seed);lean=q.uniform(-.13,.13)*h
    out=f'<path d="M{x-w*.045:.1f} {y:.1f} L{x+lean-w*.025:.1f} {y-h*.79:.1f} L{x+lean+w*.04:.1f} {y-h*.82:.1f} L{x+w*.065:.1f} {y:.1f}Z" fill="{trunk}"/>'
    for i in range(5):
        cx=x+lean+q.uniform(-.37,.37)*w;cy=y-h*(.76+q.uniform(0,.21));rx=w*q.uniform(.29,.46);ry=h*q.uniform(.09,.18)
        out+=f'<ellipse cx="{cx:.1f}" cy="{cy:.1f}" rx="{rx:.1f}" ry="{ry:.1f}" fill="{color}"/>'
    return out
for layer,(h,y,col,trunk) in enumerate([(82,268,'#607e69','#63776b'),(132,300,'#3b614b','#49564a'),(222,398,'#294a3a','#3e4033')]):
    for i in range(13 if layer==0 else 8):
        side=-1 if i%2==0 else 1
        x=r.uniform(-25,360) if side==-1 else r.uniform(625,830)
        parts.append(tree(x,y+r.uniform(-10,12),h*r.uniform(.78,1.22),h*.76,col,trunk,13202+layer*19+i))
# Fern silhouettes in foreground.
for x,y,sz in [(55,430,55),(150,408,36),(252,442,50),(745,376,40),(802,435,64),(10,375,42)]:
    for i in range(6):
        a=(i/5-.5)*math.pi*1.2;dx=math.sin(a)*sz;dy=-math.cos(a)*sz
        parts.append(f'<path d="M{x} {y} Q{x+dx*.25-sz*.16:.1f} {y+dy*.45:.1f} {x+dx:.1f} {y+dy:.1f} Q{x+dx*.72+sz*.15:.1f} {y+dy*.42:.1f} {x} {y}Z" fill="{["#537d50","#6d8c59","#456c4d"][i%3]}"/>')
# Stylised distant theropod; readable silhouette rather than photo-real creature.
parts.append('''<g transform="translate(224 258) scale(.85)" fill="#384f40" stroke="#34483c" stroke-linejoin="round"><path d="M-105 -19Q-50 -29 -6 -43Q18 -57 52 -49L76 -65 115 -63 130 -48 112 -36 88 -37 69 -25Q46 0 15 -2L-25 -16Z"/><path d="M20 -9 29 20 12 49 0 49 13 19 3 -4M44 -13 58 17 44 42 33 42 43 15 27 -9Z"/><path d="M76 -25 86 -9 104 -5 105 2 82 -1 68 -17Z"/><circle cx="106" cy="-54" r="3" fill="#e0bb69" stroke="none"/></g><rect width="800" height="450" fill="url(#fade)"/></svg>''')
Path(__file__).resolve().parents[1].joinpath('assets/maps/jungle.svg').write_text(''.join(parts))
