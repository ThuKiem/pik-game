# Tạo site/san/world-tour-world.svg từ Natural Earth (gói world-atlas, countries-50m), phép chiếu Miller.
# Chạy: python3 scripts/ban-do-the-gioi.py <world-atlas>/countries-110m.json site/san/world-tour-world.svg (world-atlas 2.0.2 từ npm)
import json, math, sys
src, out = sys.argv[1], sys.argv[2]
W,H=1000,690
L0,L1=-168,192          # kinh độ trái/phải (Thái Bình Dương ở mép)
LAT_T,LAT_B=82,-58
def my(lat):
    r=math.radians(max(min(lat,85),-85)); return 1.25*math.log(math.tan(math.pi/4+0.4*r))
YT,YB=my(LAT_T),my(LAT_B)
def P(lon,lat):
    if lon<L0: lon+=360
    return ((lon-L0)/(L1-L0)*W, (YT-my(lat))/(YT-YB)*H)
t=json.load(open(src))
sc,tr=t['transform']['scale'],t['transform']['translate']
arcs=[]
for a in t['arcs']:
    x=y=0; pts=[]
    for dx,dy in a:
        x+=dx;y+=dy; pts.append((x*sc[0]+tr[0], y*sc[1]+tr[1]))
    arcs.append(pts)
def arc(i):
    return arcs[i] if i>=0 else arcs[~i][::-1]
def ring(r):
    pts=[]
    for i in r:
        a=arc(i); pts.extend(a if not pts else a[1:])
    return pts
def path(pts):
    # tách khi vượt mép kinh tuyến 192/-168 (chỉ đất liền nhỏ bị cắt, chấp nhận)
    lon=[p[0]+360 if p[0]<L0 else p[0] for p in pts]
    if max(lon)-min(lon)>300: return ''
    xy=[P(*p) for p in pts]
    out=[]; last=None
    for x,y in xy:
        q=(round(x),round(y))
        if q!=last: out.append(q); last=q
    if len(out)<3: return ''
    if max(abs(a[0]-b[0]) for a,b in zip(out,out[1:]+out[:1]))>3 and (max(p[0] for p in out)-min(p[0] for p in out))<0.8 and (max(p[1] for p in out)-min(p[1] for p in out))<0.8: return ''
    return 'M'+' '.join(f'{x:g},{y:g}' for x,y in out)+'Z'
land=[]
geo=t['objects']['countries']['geometries']
for g in geo:
    if g.get('properties',{}).get('name')=='Antarctica': polys=g['arcs'] if g['type']=='MultiPolygon' else [g['arcs']]
    polys=g['arcs'] if g['type']=='MultiPolygon' else ([g['arcs']] if g['type']=='Polygon' else [])
    d=''.join(path(ring(r)) for poly in polys for r in poly)
    if d: land.append(d)
cities={'singapore':(103.82,1.35),'tokyo':(139.69,35.69),'paris':(2.35,48.86),'newyork':(-74.0,40.71)}
pins={k:(round(P(*v)[0]/W*100,1),round(P(*v)[1]/H*100,1)) for k,v in cities.items()}
print(json.dumps(pins))
grid=''.join(f'M{P(l,LAT_T)[0]:.1f} 0V{H}' for l in range(-150,191,30))+''.join(f'M0 {P(0,la)[1]:.1f}H{W}' for la in range(-45,80,15))
svg=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" >
<title>Bản đồ thế giới</title>
<!-- Natural Earth 1:110m (gói world-atlas 2.0.2), phạm vi công cộng. Phép chiếu Miller. Tạo bằng scripts/ban-do-the-gioi.py. -->
<defs>
<linearGradient id="sea" x2=".3" y2="1"><stop stop-color="#a9d0cf"/><stop offset=".55" stop-color="#8dbfc2"/><stop offset="1" stop-color="#78aeb6"/></linearGradient>
<linearGradient id="land" x2=".4" y2="1"><stop stop-color="#e9e4bd"/><stop offset=".5" stop-color="#dfe0b0"/><stop offset="1" stop-color="#d4d6a0"/></linearGradient>
<radialGradient id="age" cx=".5" cy=".5" r=".72"><stop offset=".62" stop-color="#f6ead0" stop-opacity="0"/><stop offset="1" stop-color="#c9b48a" stop-opacity=".55"/></radialGradient>
<pattern id="wave" width="230" height="170" patternUnits="userSpaceOnUse"><path d="M20 30q5-4 10 0t10 0t10 0M140 110q5-4 10 0t10 0t10 0M95 150q4-3 8 0t8 0" fill="none" stroke="#f4fbf7" stroke-opacity=".55" stroke-width="1.6" stroke-linecap="round"/></pattern>
</defs>
<rect width="{W}" height="{H}" fill="url(#sea)"/>
<rect width="{W}" height="{H}" fill="url(#wave)"/>
<path d="{grid}" fill="none" stroke="#e8f4ee" stroke-opacity=".6" stroke-width="1.2"/>
<path fill="url(#land)" stroke="#8d8a5e" stroke-width=".9" stroke-linejoin="round" d="{''.join(land)}"/>
<rect width="{W}" height="{H}" fill="url(#age)"/>
<g opacity=".5" fill="none" stroke="#4d6b6b" stroke-width="2"><circle cx="905" cy="78" r="40"/><circle cx="905" cy="78" r="31"/></g>
<text x="905" y="83" font-family="Georgia,serif" font-size="13" font-weight="700" text-anchor="middle" fill="#4d6b6b" opacity=".55">PIK! TOUR</text>
<path d="M820 60q10-6 20 0t20 0t20 0M820 74q10-6 20 0t20 0t20 0M820 88q10-6 20 0t20 0t20 0M820 102q10-6 20 0t20 0t20 0" fill="none" stroke="#4d6b6b" stroke-opacity=".45" stroke-width="2"/>
<g fill="none" stroke="#2e4a56" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" opacity=".75"><path d="M150 520q8-8 16 0q8-8 16 0"/><path d="M180 545q6-6 12 0q6-6 12 0"/><path d="M640 520q8-8 16 0q8-8 16 0"/><path d="M455 120q6-6 12 0q6-6 12 0"/></g>
<g transform="translate(92 600)"><circle r="46" fill="#f2e8cc" fill-opacity=".55" stroke="#4d5a52" stroke-width="1.5"/><circle r="36" fill="none" stroke="#4d5a52" stroke-width="1" stroke-dasharray="2 3"/><path d="M0-42L7 0 0 42-7 0z" fill="#304b5a"/><path d="M0-42L7 0H-7z" fill="#b8452a"/><path d="M-42 0L0-7 42 0 0 7z" fill="#5b6b63"/><path d="M-24-24L3-3 24 24-3 3z" fill="#7d8b82" opacity=".8"/><path d="M24-24L3 3-24 24-3-3z" fill="#7d8b82" opacity=".8"/><circle r="4" fill="#f2e8cc" stroke="#304b5a"/>
<g font-family="Georgia,serif" font-size="13" fill="#304b5a" text-anchor="middle"><text y="-51">N</text><text y="62">S</text><text x="56" y="5">E</text><text x="-56" y="5">W</text></g></g>
<rect x="9" y="9" width="982" height="672" fill="none" stroke="#f4ead2" stroke-width="2.5" stroke-dasharray="10 7" opacity=".85"/>
</svg>'''
open(out,'w').write(svg)
print(len(svg))
