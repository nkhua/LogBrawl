"""Paints the Burlington maps: python3 art/maps.py [id...]
Each map is a backdrop, public/map-<id>.webp, plus a cut-out set, public/set-<id>.webp, holding every platform in
world units (x -13.5..13.5, y -8.6..8.4, 100 px each) so the art always lines up with the floors in src/stages.ts, and a
little ride, public/lift-<id>.webp, that lowers whoever is respawning."""
import sys, os, math
sys.path.insert(0, os.path.dirname(__file__))
from ink import Ink, INK, tone, rgb
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', 'public')
W, H = 1600, 900
CX = 1350                                   # where x 0 sits. The map without edges gets a wider sheet
X = lambda x: CX+100*x
Y = lambda y: 840-100*y
def scene(seed): return Ink(W, H, seed)
def cutout(seed): return Ink(2*CX, 1700, seed)
def sky(s, colours, y=0, h=H): s.box(0, y, W, h, colours, 0, 0)
def wash(s, colour, a): s.box(0, 0, W, H, rgb(colour)[:3]+(a,), 0, 0)
def floorfade(s, y, colour, a=.55):
    f = rgb(colour)[:3]; s.box(0, y, W, H-y, [f+(0,), f+(a,)], 0, 0)

def slab(s, r, top, face, earth, edge=None, depth=2.25, kerb=None):
    """A torn-out chunk of ground. Its walking surface sits on y 0."""
    x0, x1, R = X(-r)-8, X(r)+8, s.r; n = int(r*3.4)
    low = [(x1-14, Y(-.62))]
    for i in range(1, n):
        k = i/n; x = x1-14-(x1-x0-28)*k; bulge = math.sin(k*math.pi)**.6
        low.append((x, Y(-.6-depth*bulge*(.55+.45*R.random()) - (.12 if i % 2 else 0))))
    low.append((x0+14, Y(-.62)))
    s.poly([(x0+6, Y(-.3)), (x1-6, Y(-.3))]+low, [tone(earth, .08), tone(earth, -.45)], 9)
    s.c.save(); s.c.new_path(); s.c.move_to(x0+6, Y(-.3)); [s.c.line_to(*p) for p in [(x1-6, Y(-.3))]+low]; s.c.close_path(); s.c.clip()
    for _ in range(int(r*9)):
        a, b, q = R.uniform(x0, x1), Y(R.uniform(-2, -.6)), R.uniform(8, 26)
        s.blob([(a-q, b), (a-q*.4, b-q*.6), (a+q*.7, b-q*.45), (a+q, b+q*.2), (a, b+q*.5)], tone(earth, R.choice((.18, .1, -.18))), 3, colour=tone(earth, -.6))
    s.box(x0, Y(-.42), x1-x0, 34, INK[:3]+(.32,), 0, 0); s.c.restore()
    s.box(x0, Y(.02), x1-x0, 46, [face, tone(face, -.3)], 9, 9)
    if kerb:
        for i in range(int((x1-x0-20)/90)): 
            if i % 2 == 0: s.box(x0+18+i*90, Y(-.08), 88, 28, kerb, 0, 0)
    s.poly([(x0+26, Y(.17)), (x1-26, Y(.17)), (x1, Y(-.04)), (x0, Y(-.04))], [tone(top, .1), top], 8)
    if edge: s.line([(x0+18, Y(-.0)), (x1-18, Y(-.0))], 4, edge)
def cracks(s, r, colour, n=9):
    for _ in range(n):
        x, y = X(s.r.uniform(-r+.4, r-.4)), Y(s.r.uniform(0, .12)); s.line([(x, y), (x+14, y+5), (x+22, y+1), (x+40, y+7)], 2.5, colour)

def car(s, x, ground, roof, L, body, kind='sedan', flip=1, plate='BURL 905', lights=False):
    """Side-on car. Its roof is dead level at y=roof between x-L*.24 and x+L*.24."""
    g = Y(ground); t = Y(roof+.06); u = L*100/10; h = g-t; P = lambda a, b: (X(x)+flip*a*u, g-b*h)
    wheel = h*.225; belt = .6
    s.oval(X(x), g-3, L*52, 11, INK[:3]+(.4,), 0)
    if kind == 'pickup':
        cab = [(-.2, belt), (.25, 1), (2.55, 1), (3.0, belt)]; hull = [(-5, .2), (-5, .58), (-.2, .6), (3.1, .6), (4.75, .52), (5.05, .42), (5.05, .17), (-4.9, .15)]
    elif kind == 'van':
        cab = [(-4.75, .5), (-4.8, 1), (3.0, 1), (4.1, .55)]; hull = [(-5, .18), (-4.9, .56), (4.1, .56), (4.95, .45), (5.05, .17), (-4.9, .15)]
    else:
        cab = [(-3.5, belt), (-2.35, 1), (1.7, 1), (3.0, belt)]; hull = [(-4.95, .22), (-4.9, .52), (-3.6, .62), (3.0, .6), (4.6, .5), (5.02, .4), (5.02, .19), (-4.8, .16)]
    s.poly([P(*p) for p in cab], [tone(body, .22), body], 9)
    glass = ['#d6f2ff', '#5f9fc4'] if not lights else ['#5a6f9c', '#232c52']
    if kind == 'van': wins = [[(2.15, .6), (2.15, .92), (2.85, .92), (3.72, .6)]]
    elif kind == 'pickup': wins = [[(.12, .63), (.45, .93), (1.35, .93), (1.35, .63)], [(1.52, .63), (1.52, .93), (2.4, .93), (2.76, .63)]]
    else: wins = [[(-3.05, .65), (-2.2, .93), (-.45, .93), (-.45, .65)], [(-.25, .65), (-.25, .93), (1.55, .93), (2.55, .65)]]
    for q in wins:
        s.poly([P(*p) for p in q], glass, 5); a, b = q[0][0], q[2][0]; m = a+(b-a)*.45
        s.poly([P(m, .65), P(m+.35, .9), P(m+.6, .9), P(m+.25, .65)], (1, 1, 1, .4), 0)
    s.poly([P(*p) for p in hull], [tone(body, .14), body, tone(body, -.28)], 9)
    s.line([P(-4.7, .47), P(4.6, .44)], 4, tone(body, .45)[:3]+(.75,)); s.line([P(-4.7, .27), P(4.8, .26)], 4, tone(body, -.5))
    if kind == 'sedan': [s.line([P(a, .6), P(a, .24)], 4, tone(body, -.5)) for a in (-.35, 2.1)]; [s.box(*P(a if flip > 0 else a+.5, .53), .5*u, 6, '#f3efe6', 3, 3) for a in (-1.05, 1.3)]
    if kind == 'pickup': s.line([P(1.42, .6), P(1.42, .22)], 4, tone(body, -.5)); s.line([P(-.25, .58), P(-.25, .2)], 4, tone(body, -.5)); s.box(min(P(-5, .6)[0], P(-.3, .6)[0]), g-.63*h, 4.7*u, 9, tone(body, -.35), 3, 4)
    if kind == 'van': s.line([P(1.9, .95), P(1.9, .2)], 4, tone(body, -.5))
    fx, fy = P(4.72, .43); s.oval(fx, fy, 13, 10, '#fff6c4', 5); bx, by = P(-4.82, .46); s.box(bx-8, by-9, 16, 20, '#e8322f', 4, 5)
    if lights: s.glow(fx, fy, 120, '#ffe9a0', .75, .6); s.glow(bx, by, 70, '#ff3b30', .7)
    s.box(min(P(4.55, .2)[0], P(5.12, .2)[0]), g-.24*h, .57*u, .1*h, '#cfd3da', 5, 5); s.box(min(P(-5.1, .2)[0], P(-4.5, .2)[0]), g-.24*h, .6*u, .1*h, '#cfd3da', 5, 5)
    for a in (-3.05, 3.05):
        wx, wy = P(a, 0); wy = g-wheel; s.c.new_path(); s.c.arc(wx, wy, wheel*1.22, math.pi, 2*math.pi); s.c.close_path(); s.paint('#1d1424', 0)
        s.oval(wx, wy, wheel, wheel, ['#4a4356', '#1f1a28'], 7); s.oval(wx, wy, wheel*.56, wheel*.56, ['#eef1f5', '#8f97a8'], 5)
        for i in range(5): d = i*1.257+.3; s.line([(wx, wy), (wx+math.cos(d)*wheel*.5, wy+math.sin(d)*wheel*.5)], 4, '#5c6377')
        s.oval(wx, wy, wheel*.15, wheel*.15, '#3c3a4d', 3)
    # the flat roof you stand on
    a, b = P(cab[1][0]+.12, 1)[0], P(cab[2][0]-.12, 1)[0]; s.line([(a, t+3), (b, t+3)], 7, tone(body, .5))

# ------------------------------------------------------------------ HQ
def hq():
    s = scene(3)
    s.box(0, 0, W, 210, ['#8f8880', '#bdb4a8'], 0, 0)                                   # ceiling
    s.box(0, 200, W, 440, ['#a7abab', '#c3c4bf', '#b4b2aa'], 0, 0)                      # grey walls
    s.poly([(0, 96), (560, 150), (1080, 150), (1600, 88), (1600, 214), (1080, 226), (560, 226), (0, 226)], ['#cdc8bf', '#a39f98'], 4, colour='#5b5560')
    s.poly([(0, 214), (560, 222), (1080, 222), (1600, 204), (1600, 226), (1080, 240), (560, 240), (0, 238)], '#eeeae0', 3, colour='#5b5560')
    # left: the lounge, seen past the bulkhead
    s.box(20, 240, 330, 352, ['#a59d92', '#c8bba6'], 0, 4, colour='#5b5560'); s.box(212, 266, 116, 152, ['#2a2532', '#4a3f4e'], 2, 4); s.box(222, 276, 96, 60, ['#0d1020', '#28304f'], 2, 4); s.shade([(232, 336), (262, 276), (280, 276), (250, 336)], '#ffffff', .12)
    s.box(52, 286, 76, 108, '#3b2430', 2, 5); s.box(61, 296, 58, 88, ['#d4572f', '#5d1f3b'], 0, 3); s.oval(90, 330, 17, 17, '#ffd27a', 0); s.poly([(66, 380), (90, 338), (114, 380)], '#2a1430', 0)
    for x, w in ((26, 150), (170, 150)): s.box(x, 452, w, 96, ['#a3a5ad', '#7e808b'], 20, 5)
    s.box(8, 512, 348, 66, ['#b7b9c0', '#85878f'], 16, 5); s.box(0, 478, 40, 112, ['#aeb0b8', '#7c7e88'], 14, 5); s.box(336, 478, 42, 112, ['#aeb0b8', '#7c7e88'], 14, 5); s.line([(182, 516), (182, 574)], 4, '#5b5d68')
    s.box(66, 470, 66, 50, ['#3c5f8f', '#284067'], 10, 4); s.box(226, 474, 62, 48, ['#c04a3c', '#8c2c2c'], 10, 4)
    # centre: bar pass-through with the terracotta wine rack
    s.box(566, 240, 480, 400, ['#dcdcd6', '#c4c2ba'], 0, 5, colour='#5b5560'); s.box(626, 268, 360, 244, '#f6f3ec', 3, 5, colour='#5b5560'); s.box(646, 288, 320, 208, ['#6c5a50', '#8f7c6b'], 0, 4)
    s.box(656, 288, 92, 208, '#efeae0', 0, 4, colour='#6d6358'); [s.box(666+a*38, 300+b*66, 32, 54, '#dfd8ca', 2, 3, colour='#9b9184') for a in range(2) for b in range(3)]; s.oval(738, 402, 5, 5, '#c9a24a', 3)
    s.box(764, 292, 202, 150, '#4b2219', 0, 4)
    for j in range(5):
        for i in range(8):
            x, y = 780+i*26+(j % 2)*13, 308+j*29
            if x < 962: s.oval(x, y, 13.5, 14.5, '#c0603a', 3, colour='#5a2517'); s.oval(x, y, 8.5, 9.5, '#2c1218', 0); (i*3+j*5) % 4 == 0 and s.oval(x, y+1, 5.5, 6, ('#7b2038', '#2f6b46', '#caa24a')[(i+j) % 3], 0)
    s.box(646, 446, 320, 50, ['#8d9196', '#6e7278'], 0, 3)
    for x, h, c in ((800, 52, '#2f7d46'), (826, 40, '#d9a13a'), (850, 56, '#7b2038'), (886, 34, '#cfd6da')): s.box(x, 468-h, 16, h, c, 5, 3); s.box(x+4, 468-h-14, 8, 16, tone(c, -.2), 2, 3)
    [s.oval(772, 462-k*9, 15, 5, '#f4f1ea', 2) for k in range(7)]
    s.box(604, 500, 404, 22, ['#ffffff', '#d9d5cb'], 4, 5, colour='#5b5560')
    s.glow(806, 296, 150, '#ffe2ad', .55)
    # right: small high window and dark panel
    s.box(1386, 262, 190, 116, '#f3efe6', 3, 5, colour='#5b5560'); s.box(1404, 278, 154, 84, ['#141a38', '#2c2f55'], 0, 4); s.oval(1520, 302, 9, 9, '#f6eebf', 0); s.line([(1481, 278), (1481, 362)], 6, '#f3efe6')
    for x in range(1410, 1556, 14): s.poly([(x, 362), (x+5, 345-s.r.random()*10), (x+10, 362)], '#23452f', 0)
    s.box(1110, 290, 92, 130, ['#4c2f29', '#2c1a1c'], 2, 5); s.shade([(1120, 420), (1160, 290), (1178, 290), (1138, 420)], '#ffffff', .1); s.box(1104, 420, 104, 44, ['#4d5362', '#363b48'], 2, 4)
    s.box(1262, 470, 18, 26, '#f4f1ea', 3, 3); s.box(520, 420, 18, 26, '#f4f1ea', 3, 3)
    # baseboard and cork floor
    s.box(-10, 588, W+20, 34, ['#ffffff', '#d8d3c7'], 0, 4, colour='#5b5560'); s.line([(0, 600), (W, 600)], 2.5, '#b9b3a7')
    s.box(0, 620, W, 280, ['#b9743a', '#d8914d', '#a7602c'], 0, 0); s.line([(0, 621), (W, 621)], 4, '#5a3222')
    s.speckle(0, 626, W, 274, ['#8d4f24', '#eab06b', '#c27a3b', '#7a421f', '#f0c083'], 1500, 2, 8, .42)
    for k in range(-8, 9): s.line([(800+k*105, 622), (800+k*230, 900)], 2, (.4, .2, .1, .35))
    for y in (656, 716, 800): s.line([(0, y), (W, y)], 2, (.4, .2, .1, .35))
    # teal bar stools
    for x in (640, 960):
        s.line([(x-26, 560), (x-40, 706)], 8); s.line([(x+26, 560), (x+40, 706)], 8); s.line([(x-34, 650), (x+34, 650)], 6)
        s.box(x-40, 452, 80, 66, ['#3b3947', '#262431'], 14, 5); [s.oval(x-24+a*16, 470+b*14, 3, 3, '#8d8a99', 0) for a in range(4) for b in range(3)]
        s.line([(x-32, 510), (x-30, 560)], 7); s.line([(x+32, 510), (x+30, 560)], 7); s.box(x-44, 540, 88, 28, ['#39b0c4', '#1c6d86'], 12, 5)
    for x, y in ((180, 60), (520, 88), (820, 78), (1130, 88), (1440, 56)):
        s.oval(x, y, 38, 13, '#f7f2e6', 4, colour='#5b5560'); s.oval(x, y+1, 25, 8, '#fffbe6', 0); s.glow(x, y, 180, '#ffe7b0', .8, .7)
    for x in (180, 820, 1440): s.glow(x, 640, 420, '#ffd79a', .28, .35)
    wash(s, '#4a3b66', .13); s.save(f'{OUT}/map-hq.webp', True)

    s = cutout(4)
    # folded ping-pong table on its stand: its top edge is the left perch
    x, y, r = X(-7), Y(2.9), 196
    s.line([(x-150, y+60), (x-168, Y(-7.6))], 16); s.line([(x+150, y+60), (x+168, Y(-7.6))], 16); s.line([(x-206, Y(-7.5)), (x-128, Y(-7.5))], 16); s.line([(x+128, Y(-7.5)), (x+206, Y(-7.5))], 16); s.line([(x-160, Y(-5.4)), (x+160, Y(-5.4))], 12)
    for a in (-200, -134, 134, 200): s.oval(x+a, Y(-7.72), 15, 15, '#55505f', 6)
    s.box(x-r, y-4, 2*r, 700, ['#6a50d8', '#4b35ad', '#3a2890'], 6, 10); s.box(x-r+14, y+12, 2*r-28, 668, None, 3, 5, colour='#f3f0ff')
    s.line([(x, y+14), (x, y+680)], 4, '#b8a9f4'); s.box(x-150, y+214, 300, 16, '#1d1826', 4, 5)
    for a in (-128, 128): s.box(x+a-11, y+100, 22, 210, ['#f1efea', '#b9b5c0'], 8, 6); s.box(x+a-15, y+176, 30, 20, '#c23a3a', 4, 5)
    s.shade([(x-170, y+680), (x+40, y+14), (x+110, y+14), (x-90, y+680)], '#ffffff', .09)
    s.box(x-r-4, y-14, 2*r+8, 26, ['#fbfaff', '#a9a3c4'], 8, 8)
    s.blob([(x-140, y-16), (x-96, y-28), (x-52, y-14), (x-50, y+38), (x-74, y+62), (x-100, y+34), (x-136, y+44)], ['#ffffff', '#d9d3df'], 6); s.line([(x-100, y-4), (x-96, y+28)], 3, '#a49caf')
    # the TV on its white console, running the only game that matters
    x, y = X(7), Y(3.7)
    for a in (-150, 150): s.poly([(x+a-9, Y(1.2)), (x+a+9, Y(1.2)), (x+a*1.12+5, Y(-7.6)), (x+a*1.12-5, Y(-7.6))], ['#c98d4f', '#8f5a2f'], 6)
    s.box(x-186, Y(1.52), 372, 62, ['#ffffff', '#cfcbd6'], 6, 8); s.line([(x, Y(1.44)), (x, Y(1.0))], 4, '#8d889b'); s.box(x-60, Y(1.3), 34, 7, '#8d889b', 3, 0); s.box(x+26, Y(1.3), 34, 7, '#8d889b', 3, 0)
    s.box(x-120, Y(1.7), 96, 20, '#26222f', 4, 5); s.oval(x-40, Y(1.6), 4, 4, '#57e08a', 0); s.box(x+70, Y(1.78), 40, 27, '#ececf2', 5, 5); s.oval(x+90, Y(1.65), 6, 6, '#7b7890', 0)
    s.poly([(x-60, Y(1.52)), (x-24, Y(1.8)), (x+24, Y(1.8)), (x+60, Y(1.52))], '#2a2633', 6)
    s.box(x-176, y-6, 352, 206, '#1a1622', 10, 9); s.box(x-164, y+12, 328, 174, ['#26b7f2', '#0f6fd0'], 2, 4)
    s.clip(x-164, y+12, 328, 174); s.oval(x-90, y+98, 90, 46, '#5fd0a0', 0); s.oval(x+80, y+104, 110, 52, '#3fae86', 0); s.box(x-164, y+126, 328, 62, '#1784c9', 0, 0); s.box(x-112, y+122, 224, 20, ['#d08a45', '#8a4e2b'], 9, 4)
    for a, hair, coat, d in ((-44, '#e8b04a', '#f5e9cf', 1), (42, '#2b2230', '#ff7c56', -1)):
        s.line([(x+a-8, y+122), (x+a-3, y+102)], 7, '#4c5a86'); s.line([(x+a+8, y+122), (x+a+3, y+102)], 7, '#4c5a86'); s.box(x+a-11, y+78, 22, 28, coat, 6, 3); s.line([(x+a+d*8, y+86), (x+a+d*28, y+80)], 7, '#f0b98f'); s.oval(x+a, y+66, 12, 12, '#f0b98f', 3); s.oval(x+a-2*d, y+58, 13, 8, hair, 3)
    s.poly([(x, y+72), (x+6, y+80), (x+16, y+78), (x+9, y+86), (x+14, y+96), (x, y+90), (x-14, y+96), (x-8, y+86), (x-16, y+78), (x-6, y+80)], '#ffe45c', 3)
    s.box(x-156, y+20, 92, 11, '#4be07b', 4, 3); s.box(x+64, y+20, 92, 11, '#ff5b4a', 4, 3); s.text('LOG BRAWL', x, y+50, 25, '#ffd23c', w=.34, family='Liberation Sans', slant=True); s.shade([(x-120, y+186), (x-30, y+12), (x+20, y+12), (x-70, y+186)], '#ffffff', .13); s.done()
    s.box(x-172, y-12, 344, 18, ['#8a859c', '#3b3648'], 7, 8)
    # a shelf hung from the joists: the high ground
    x, y = X(.6), Y(5.3)
    for d in (-1, 1):
        for k in range(15): q = min(1, (14.5-k)/6); s.oval(x+d*206, y-12-k*21, 6 if k % 2 else 9, 13, None, 6, colour=rgb('#6f6a80', q)); s.oval(x+d*206, y-12-k*21, 6 if k % 2 else 9, 13, None, 2, colour=rgb('#d9d5e6', q))      # fades into the ceiling
    s.box(x-250, y-12, 500, 34, ['#d99a57', '#9a6232'], 7, 9); s.line([(x-236, y-3), (x+236, y-3)], 4, '#f0c08a')
    for i in range(7): s.line([(x-216+i*30, y+8), (x-206+i*30, y+13), (x-190+i*30, y+9)], 2.5, '#7a4a24')
    s.curve((x-240, y+26), (x-120, y+92), (x+120, y+92), (x+240, y+26), 4)
    for i in range(9):
        k = (i+.5)/9; bx, by = x-240+480*k, y+26+198*k*(1-k); s.glow(bx, by+13, 46, ('#ff5d5d', '#ffd23c', '#4be07b', '#5ab8ff')[i % 4], .55); s.oval(bx, by+13, 8, 11, ('#ff5d5d', '#ffd23c', '#4be07b', '#5ab8ff')[i % 4], 3)
    # the tall bar stools, tucked in behind the desk
    for x in (X(-4.1), X(0), X(4.1)):
        for d in (-1, 1): s.line([(x+d*46, Y(-2.1)), (x+d*74, Y(-7.75))], 12); s.line([(x+d*30, Y(-2.1)), (x+d*40, Y(-7.6))], 9)
        for q, w in ((-4.2, 56), (-6, 66)): s.line([(x-w, Y(q)), (x+w, Y(q))], 9)
        s.box(x-60, Y(-.45), 120, 92, ['#3b3947', '#262431'], 18, 7); [s.oval(x-38+a*19, Y(-.72)+b*19, 4.5, 4.5, '#8d8a99', 0) for a in range(5) for b in range(3)]
        s.line([(x-50, Y(-1.3)), (x-48, Y(-1.95))], 10); s.line([(x+50, Y(-1.3)), (x+48, Y(-1.95))], 10); s.box(x-70, Y(-1.88), 140, 42, ['#39b0c4', '#1c6d86'], 16, 7)
    # the desk: folding tables pushed end to end
    for a, b in ((-10.02, -6.04), (-6, -2.02), (-1.98, 1.98), (2.02, 6), (6.04, 10.02)):
        for d in (a+.5, b-.5): s.line([(X(d)-14, Y(-.4)), (X(d)-40, Y(-7.75))], 13, '#2a2633'); s.line([(X(d)+14, Y(-.4)), (X(d)+40, Y(-7.75))], 13, '#2a2633'); [s.line([(X(d)-14+q*3.5, Y(q)), (X(d)+14-q*3.5, Y(q))], 9, '#2a2633') for q in (-2.6, -5.4)]
        s.poly([(X(a)+20, Y(.17)), (X(b)-20, Y(.17)), (X(b), Y(-.06)), (X(a), Y(-.06))], ['#d5cdc0', '#bdb3a5'], 8)
        s.box(X(a), Y(-.05), (b-a)*100, 34, ['#a2988b', '#6f675f'], 8, 9); s.line([(X(a)+16, Y(-.13)), (X(b)-16, Y(-.13))], 4, '#cfc6b8')
    # what's on it: the laptop this was written on, a can, a bottle
    x = X(.15); s.poly([(x-66, Y(.86)), (x+66, Y(.86)), (x+60, Y(.12)), (x-60, Y(.12))], ['#d4d6df', '#8f93a3'], 6); s.poly([(x-58, Y(.8)), (x+58, Y(.8)), (x+53, Y(.18)), (x-53, Y(.18))], ['#171433', '#241d4a'], 0)
    s.box(x-30, Y(.72), 60, 44, ['#28b9f0', '#1a7bd6'], 2, 2); s.text('LOG BRAWL', x, Y(.5), 9.5, '#ffd23c', w=.3); [s.line([(x+a, Y(.74-.07*i)), (x+a+w, Y(.74-.07*i))], 2.4, c) for a, c in ((-54, '#6fe39b'), (35, '#9c8cff')) for i, w in enumerate((14, 9, 16, 11, 7, 15, 10))]
    s.poly([(x-74, Y(.13)), (x+74, Y(.13)), (x+80, Y(.03)), (x-80, Y(.03))], ['#e7e9ef', '#a9adbb'], 5)
    s.box(X(-1.35), Y(.44), 25, 40, ['#2f9a57', '#176136'], 5, 5); s.oval(X(-1.35)+12, Y(.44), 12, 4, '#dfe5ea', 4); s.box(X(-1.35)+3, Y(.31), 19, 11, '#f0ead2', 2, 0)
    # the mini fridge, level enough to stand on
    x, y = X(-3.1), Y(1.7); s.box(x-90, y+6, 180, 158, ['#8ee6d4', '#46b8a6', '#2c8c80'], 14, 9); s.line([(x-80, y+58), (x+80, y+58)], 6, '#1d6a62'); s.box(x+52, y+24, 12, 26, ['#fff', '#c3c0cc'], 5, 4); s.box(x+52, y+70, 12, 54, ['#fff', '#c3c0cc'], 5, 4)
    s.box(x-66, y+76, 84, 34, ['#ffd23c', '#f0a32a'], 5, 5); s.text('SNACKS', x-24, y+99, 18, '#5a1f16', w=0); s.poly([(x-60, y+22), (x-38, y+18), (x-34, y+42), (x-57, y+46)], '#fff', 4); s.oval(x-6, y+34, 10, 10, '#ff5d7a', 4); s.line([(x-76, y+20), (x-76, y+140)], 5, '#c9fff3')
    s.box(x-96, y-10, 192, 24, ['#d6fff6', '#6fcfbf'], 9, 8)
    # ice cream sandwiches, left out on top. Nobody has noticed.
    for q, (dx, up, tilt) in enumerate(((-34, 0, 0), (22, 0, .05), (-8, 24, -.07))):
        s.c.save(); s.c.translate(x+dx, y-10-up); s.c.rotate(tilt); s.box(-27, -23, 54, 23, '#fff6e2', 4, 5)
        for t in (-25, -6): s.box(-28, t, 56, 7.5, ['#6b3a20', '#4a2413'], 3, 3); [s.oval(-20+h*10, t+3.6, 1.5, 1.2, '#2a120a', 0) for h in range(5)]
        s.c.restore()
    for dx, l in ((-46, 13), (-20, 7), (33, 16)): s.line([(x+dx, y-14), (x+dx, y-14+l)], 8); s.line([(x+dx, y-14), (x+dx, y-14+l)], 4.5, '#fff6e2')   # melting a little
    # poker night: stacks of chips, a hand nobody folded, and a box of werewolf
    for px, n, c in ((1.5, 7, '#d8323a'), (1.86, 5, '#2f7fd6'), (2.2, 8, '#2f9a57'), (2.5, 3, '#2a2633')):
        x = X(px)
        for k in range(n): yy = Y(.1)-k*8.5; dx = s.r.uniform(-2, 2); s.box(x-16+dx, yy-8, 32, 9, c, 3.5, 3.5); [s.box(x-12+q*10+dx, yy-6.5, 4, 6, '#ffffff', 1, 0) for q in range(3)]
    for a, b, c, w in ((2.02, .05, '#d8323a', 0), (2.75, .06, '#2f7fd6', 0)): s.oval(X(a), Y(b), 17, 5.5, c, 3.5); s.oval(X(a), Y(b), 8, 2.6, '#ffffff', 0)
    for q, (t, c) in enumerate((('A', '#d8323a'), ('A', '#2a2633'))): s.c.save(); s.c.translate(X(3.02)+q*21, Y(.1)); s.c.rotate(-.2+q*.34); s.box(-14, -44, 28, 42, '#ffffff', 4, 4); s.text(t, 0, -14, 25, c, w=0); s.c.restore()
    x, y = X(4.25), Y(1.12); s.box(x-62, y, 124, 102, ['#3a2a6e', '#241a4a', '#171030'], 5, 8); s.oval(x+24, y+36, 24, 24, '#ffe9a8', 0); s.glow(x+24, y+36, 60, '#ffe9a8', .4)
    s.blob([(x-34, y+92), (x-30, y+60), (x-14, y+44), (x-8, y+22), (x, y+36), (x+12, y+34), (x+16, y+20), (x+22, y+42), (x+40, y+54), (x+24, y+62), (x+20, y+76), (x+26, y+92)], ['#5a4a7c', '#2c2148'], 4); s.oval(x+13, y+46, 3.4, 3.4, '#ffd23c', 0)
    s.box(x-62, y+72, 124, 30, ['#c22c33', '#8c1b26'], 0, 4); s.text('WEREWOLF', x, y+93, 17, '#ffffff', w=0); s.box(x-62, y, 124, 102, None, 5, 8)
    # on the cork: balls, backpack, green box
    x, y = X(-9.3), Y(-7.45); s.oval(x, y, 34, 34, '#ffffff', 6); s.poly([(x-10, y-10), (x+10, y-10), (x+14, y+7), (x, y+16), (x-14, y+7)], '#221d2b', 0); [s.line([(x+a, y+b), (x+a*2.3, y+b*2.2)], 4) for a, b in ((-10, -10), (10, -10), (14, 7), (0, 14), (-14, 7))]
    x, y = X(5.2), Y(-7.4); s.oval(x, y, 38, 38, ['#ffffff', '#ddd6e2'], 6); s.curve((x-34, y-14), (x-8, y-24), (x+4, y+18), (x+30, y+22), 14, '#d63a3e'); s.curve((x-12, y-35), (x+12, y-14), (x+22, y-6), (x+37, y-6), 7, '#d63a3e')
    x, y = X(9.2), Y(-7.78); s.blob([(x-52, y), (x-58, y-70), (x-34, y-122), (x+10, y-132), (x+44, y-108), (x+56, y-50), (x+50, y)], ['#4a4656', '#24212e'], 8); s.box(x-34, y-56, 72, 44, ['#5a5568', '#35313f'], 10, 5); s.line([(x-30, y-86), (x+32, y-86)], 5, '#e58a3c')
    x, y = X(-2.1), Y(-7.78); s.box(x-90, y-96, 176, 96, ['#2b2f36', '#15171c'], 4, 8); s.poly([(x-90, y-40), (x+86, y-74), (x+86, y-50), (x-90, y-14)], '#7ed348', 0); s.box(x-98, y-112, 192, 22, ['#ffffff', '#d8d4dd'], 4, 7)
    s.save(f'{OUT}/set-hq.webp')
    s = Ink(540, 290, 1)                                                                # lift: a couch cushion
    s.box(24, 92, 492, 150, ['#c0c2ca', '#8b8d98', '#666874'], 44, 11); s.line([(44, 172), (496, 172)], 5, '#5b5d68'); s.curve((70, 122), (190, 104), (340, 104), (470, 122), 7, '#dfe1e7'); [s.oval(a, 172, 9, 9, '#5b5d68', 4) for a in (150, 270, 390)]; s.save(f'{OUT}/lift-hq.webp')

# ------------------------------------------------------------------ Aldershot High, from the field
def school():
    s = scene(11); sky(s, ['#2f9be8', '#7cc9f5', '#d6f0fb'], 0, 560); s.box(0, 500, W, 80, '#5f9f55', 0, 0)
    for x, y, k in ((240, 120, 74), (760, 74, 50), (1330, 150, 84), (1010, 210, 38)): s.cloud(x, y, k)
    for i in range(15): s.tree(i*118-20, 470+(i % 3)*8, 74+(i*37 % 30), ('#4f9a45', '#c9862f', '#5fa84a', '#b9552e')[i*7 % 4], ink=3, n=8)
    # the long brick school, two storeys and flat-roofed, with the gym on the right
    s.box(170, 300, 860, 232, ['#c98e62', '#b0714b'], 0, 5, colour='#4f3040'); s.brick(173, 303, 854, 226, '#bd7d55', 40, 13)
    s.box(1010, 246, 420, 286, ['#b77a53', '#9d6242'], 0, 5, colour='#4f3040'); s.brick(1013, 249, 414, 280, '#a96a47', 40, 13)
    s.box(158, 284, 866, 24, ['#f3efe4', '#cbc4b8'], 2, 5, colour='#4f3040'); s.box(998, 230, 444, 24, ['#f3efe4', '#cbc4b8'], 2, 5, colour='#4f3040')
    for j in (330, 432):
        for i in range(9):
            if 3 < i < 6 and j == 432: continue
            s.pane(200+i*92, j, 68, 56, cols=2, ink=3); s.box(194+i*92, j+62, 80, 12, '#1f7a4a', 0, 3)
    for i in range(4): s.pane(1040+i*96, 268, 76, 34, cols=3, ink=3)
    s.box(548, 410, 214, 124, ['#efe9dc', '#cfc7b8'], 2, 5, colour='#4f3040'); [s.pane(566+i*47, 432, 36, 100, ('#8fd0e6', '#3d7898'), '#1f5f3d', ink=3) for i in range(4)]
    s.box(526, 392, 258, 28, ['#239056', '#166038'], 3, 5, colour='#4f3040')
    s.box(1036, 330, 368, 56, '#176a3f', 4, 5, colour='#4f3040'); s.text('ALDERSHOT', 1220, 371, 41, '#ffd34d', '#0c3a22', .14, spread=4)
    s.box(1160, 420, 124, 112, ['#c9c4bd', '#99938c'], 0, 5, colour='#4f3040'); s.line([(1222, 424), (1222, 532)], 4, '#4f3040')
    s.line([(880, 532), (880, 196)], 8, '#4f3040'); s.line([(880, 532), (880, 196)], 4, '#e9e9ef'); s.blob([(884, 200), (916, 194), (950, 202), (982, 196), (982, 246), (950, 252), (916, 244), (884, 250)], '#ffffff', 4); s.poly([(884, 200), (907, 196), (907, 246), (884, 250)], '#e03131', 0); s.poly([(960, 200), (982, 196), (982, 246), (960, 250)], '#e03131', 0)
    s.poly([(933, 204), (938, 214), (946, 212), (942, 224), (950, 228), (936, 236), (933, 244), (930, 236), (917, 228), (925, 224), (921, 212), (929, 214)], '#e03131', 0)
    s.box(0, 528, W, 20, ['#8d8a96', '#6f6c79'], 0, 0)
    for i in range(9):                                                                  # chain-link fence and a hedge line
        s.line([(i*200, 500), (i*200, 574)], 5, '#5d6474')
    s.line([(0, 502), (W, 502)], 4, '#7b8296'); [s.line([(i*16, 504), (i*16+36, 572)], 1.3, (.9, .93, 1, .5)) or s.line([(i*16+36, 504), (i*16, 572)], 1.3, (.9, .93, 1, .5)) for i in range(-2, 102)]
    # track, then field
    s.box(0, 566, W, 74, ['#d2573d', '#b8432f'], 0, 0); [s.line([(0, y), (W, y)], 3, (1, 1, 1, .85)) for y in (578, 594, 614, 638)]
    s.box(0, 638, W, 262, ['#57b04a', '#3a9440', '#2b7a38'], 0, 0)
    for i in range(-6, 7):
        a = (800+i*150, 800+(i+.5)*150); b = (800+i*330, 800+(i+.5)*330); s.poly([(a[0], 640), (a[1], 640), (b[1], 900), (b[0], 900)], (.55, .85, .4, .28), 0); s.line([(a[0], 640), (b[0], 900)], 5, (1, 1, 1, .8))
    s.grass(0, W, 660, '#4fa544', 260, .6); wash(s, '#8fc7ff', .13); s.save(f'{OUT}/map-school.webp', True)

    s = cutout(12)
    # the scoreboard at the back: top of the world
    x, y = X(1.4), Y(5.8)
    for d in (-1, 1): s.box(x+d*150-13, y+150, 26, Y(.1)-y-150, ['#8d94aa', '#59607a'], 3, 8)
    s.box(x-196, y+6, 392, 196, ['#1f8d54', '#0f4f2e'], 10, 10); s.box(x-182, y+18, 364, 40, '#0c3a22', 5, 0); s.text('ALDERSHOT LIONS', x, y+48, 30, '#ffd34d', w=0, spread=3)
    for a, w, q in ((-116, 'HOME', '3'), (116, 'AWAY', '0')): s.text(w, x+a, y+84, 21, '#fff', w=0, spread=3); s.box(x+a-44, y+94, 88, 88, '#0b1512', 5, 6); s.text(q, x+a, y+165, 78, '#ffb52e', w=0); s.glow(x+a, y+138, 80, '#ff9a2e', .3)
    s.text('4TH', x, y+90, 22, '#fff', w=0); s.box(x-48, y+100, 96, 46, '#0b1512', 5, 5); s.text('0:07', x, y+136, 36, '#ff5a4a', w=0); [s.oval(x-24+i*24, y+168, 6, 6, '#ffb52e' if i < 2 else '#3a3320', 3) for i in range(3)]
    s.box(x-204, y-12, 408, 26, ['#f7f9fd', '#b9c2d6'], 8, 9)
    # bleachers climb on the left
    for i, (x, y) in enumerate(((-8.4, 1.5), (-6.1, 2.9), (-3.8, 4.3))):
        r = 140; a, b = X(x)-r, Y(y); s.line([(a+30, b), (a+30, Y(.1))], 13, '#59607a'); s.line([(a+2*r-30, b), (a+2*r-30, Y(.1))], 13, '#59607a'); s.line([(a+34, b+34), (a+2*r-34, Y(.12))], 8, '#7d86a4'); s.line([(a+2*r-34, b+34), (a+34, Y(.12))], 8, '#7d86a4')
        if i: s.box(a-18, b+62, 2*r-90, 20, ['#dfe4ef', '#9aa3ba'], 4, 7)
        s.poly([(a+16, b-15), (a+2*r-16, b-15), (a+2*r, b+6), (a, b+6)], ['#f7f9fd', '#cdd4e4'], 8); s.box(a, b+4, 2*r, 24, ['#2aa463', '#14693b'], 5, 8); s.text(('GO', 'LIONS', 'GO')[i], X(x), b+24, 17, '#ffd34d', '#0c3a22', .1, spread=5)
    # goalpost: the crossbar is the high perch
    x, y = X(6.1), Y(3.6)
    s.line([(x, y+8), (x, Y(.1))], 30); s.line([(x, y+8), (x, Y(.1))], 17, '#ffce2e'); s.line([(x-4, y+8), (x-4, Y(.1))], 5, '#fff0a3'); s.box(x-24, Y(1.62), 48, 150, ['#1f8d54', '#125c35'], 14, 8); s.text('A', x, Y(.7), 40, '#ffd34d', '#0c3a22', .12)
    for d in (-1, 1): s.line([(x+d*196, y), (x+d*196, Y(6.7))], 23); s.line([(x+d*196, y), (x+d*196, Y(6.7))], 12, '#ffce2e'); s.line([(x+d*196-3, y), (x+d*196-3, Y(6.7))], 3.5, '#fff0a3'); s.blob([(x+d*196, Y(6.6)), (x+d*196+30, Y(6.66)), (x+d*196+58, Y(6.5)), (x+d*196+30, Y(6.45)), (x+d*196, Y(6.4))], '#ff6a3d', 4)
    s.box(x-212, y-10, 424, 28, ['#fff0a3', '#ffce2e', '#d99a14'], 12, 9)
    slab(s, 10.6, '#4cae48', '#7a4b2c', '#8a5a36')
    for i in range(-9, 10):
        s.line([(X(i*1.08)-3, Y(.15)), (X(i*1.08)-5, Y(-.03))], 7, '#ffffff')
        if i % 2 == 0: s.text(str(50-abs(i)*5), X(i*1.08+.55), Y(-.0)-1, 14, '#ffffff', w=0)
    s.grass(X(-10.6), X(10.6), Y(-.04), '#4cae48', 340, .9); s.grass(X(-10.6), X(10.6), Y(.14), '#5fc054', 180, .6)
    for _ in range(68): x = s.r.uniform(X(-10.5), X(10.5)); s.poly([(x-7, Y(-.04)), (x, Y(-.18)-s.r.uniform(0, 18)), (x+7, Y(-.04))], '#3d9140', 0)
    x, y = X(8.9), Y(.2); s.oval(x, y, 27, 17, ['#b4632f', '#7d3f1d'], 6); s.line([(x-9, y-4), (x+9, y-4)], 3.5, '#fff'); [s.line([(x+a, y-8), (x+a, y)], 3, '#fff') for a in (-6, 0, 6)]
    s.save(f'{OUT}/set-school.webp')
    s = Ink(540, 290, 1)                                                                # lift: a textbook
    s.box(34, 124, 470, 104, ['#fdfaf0', '#d8d0bd'], 10, 9); [s.line([(60, y), (490, y)], 3, '#b9b09c') for y in (160, 178, 196)]; s.poly([(20, 120), (506, 120), (524, 96), (56, 96)], ['#2bb06a', '#1a7f49'], 11); s.box(18, 118, 60, 122, ['#1f9457', '#125c35'], 20, 10); s.box(60, 220, 462, 22, ['#1a7f49', '#125c35'], 6, 9); s.text('MATH', 285, 116, 17, '#ffd34d', w=0); s.save(f'{OUT}/lift-school.webp')

# ------------------------------------------------------------------ the wings place, after dark
def wingers():
    s = scene(21); sky(s, ['#0b1030', '#1d2456', '#51376f'], 0, 420)
    for _ in range(120): x, y = s.r.uniform(0, W), s.r.uniform(0, 170); s.oval(x, y, *(2*[s.r.uniform(.8, 2.4)]), (1, .97, .85, s.r.uniform(.3, .95)), 0)
    s.oval(1410, 74, 34, 34, '#fff3cf', 0); s.oval(1398, 66, 30, 30, '#1a2150', 0); s.glow(1412, 74, 160, '#aab6ff', .35)
    for i in range(14): s.tree(i*128-10, 250, 58+(i*31 % 26), '#1f3a4a', '#241c33', ink=2, n=7)
    # plaza: green metal roof, brown brick, one long red sign band
    s.poly([(-20, 206), (60, 116), (1540, 116), (1620, 206)], ['#3f8f77', '#23594f'], 6); [s.line([(60+i*41, 118), (-20+i*45.5, 204)], 4, '#1d4a43') for i in range(37)]
    s.box(-20, 200, 1640, 116, ['#b81f2c', '#8c1220'], 0, 6); s.box(-20, 204, 1640, 9, '#ff6a5e', 0, 0); s.box(-20, 303, 1640, 9, '#5d0a17', 0, 0)
    s.brick(-20, 316, 1640, 306, '#7a4632', 48, 17)
    for t, x in (('LEFT', 236), ('WINGERS', 1190)):
        s.glow(x, 258, 250, '#5a7bff', .6, .42); s.text(t, x, 285, 74, '#ffffff', '#2f55ff', .2, spread=7); s.text(t, x, 285, 74, '#ffffff', w=0, spread=7)
    # an invented mascot, not the restaurant's own: a chicken who really does play left wing
    s.c.save(); s.c.translate(566, 212); s.c.scale(.98, .98)
    s.glow(0, 0, 250, '#8fd8ff', .5); s.oval(0, 6, 168, 112, ['#e9f8ff', '#a9dcf5'], 9); s.oval(0, 6, 150, 96, None, 5, colour='#e8542f')
    for a, b, l in ((-104, 52, 60), (-66, 76, 90), (30, 82, 66), (84, 54, 40)): s.line([(a, b), (a+l, b-5)], 3, '#ffffff')                   # skate marks
    s.poly([(92, -96), (106, -88), (-52, 74), (-62, 62)], ['#d99a57', '#a8703c'], 6); s.poly([(-50, 60), (-60, 78), (-128, 82), (-132, 64), (-66, 60)], ['#d99a57', '#a8703c'], 6); s.poly([(-128, 80), (-130, 66), (-100, 64), (-98, 81)], '#26304f', 0)
    s.blob([(62, -8), (104, -36), (122, -18), (112, 0), (124, 14), (102, 22), (106, 38), (66, 40)], ['#ffd45e', '#e89a2c'], 7)                       # tail
    for a in (-16, 32): s.line([(a, 66), (a-4, 92)], 13); s.line([(a, 66), (a-4, 92)], 6, '#ff9d3c'); s.poly([(a-26, 88), (a+18, 88), (a+18, 102), (a-30, 102)], ['#3a4a86', '#222c58'], 5); s.line([(a-34, 109), (a+20, 109)], 5, '#eef3fb')
    s.blob([(-48, -20), (-10, -44), (44, -34), (76, 6), (68, 54), (22, 74), (-34, 66), (-62, 26)], ['#ffe07a', '#ffc33d', '#e8952a'], 8)
    s.blob([(-52, 0), (-20, -20), (40, -18), (73, 14), (66, 52), (22, 70), (-32, 62), (-58, 30)], ['#2fa9e0', '#1565ab'], 7); s.poly([(-58, 34), (72, 30), (68, 46), (-50, 50)], '#ff7a3d', 0); s.text('11', 22, 27, 38, '#ffffff', '#0d3a68', .16)
    s.blob([(-26, 2), (8, -4), (24, 16), (6, 40), (-34, 46), (-58, 36), (-44, 18)], ['#ffe07a', '#f0a636'], 7); [s.curve((-50+i*16, 40-i*4), (-44+i*16, 30-i*4), (-36+i*16, 28-i*4), (-30+i*16, 30-i*4), 4, '#b56a1c') for i in range(3)]     # the wing in question
    s.blob([(-66, -44), (-62, -84), (-28, -104), (8, -92), (18, -58), (6, -24), (-26, -12), (-56, -20)], ['#ffe68c', '#ffcb4a', '#efa334'], 8)
    s.c.new_path(); s.c.arc(-22, -62, 46, math.pi*.98, math.pi*2.06); s.c.line_to(20, -46); s.c.line_to(-66, -60); s.c.close_path(); s.paint(['#2fa9e0', '#1565ab'], 7); [s.oval(a, -88+abs(a+22)*.3, 4, 3, '#0d3a68', 0) for a in (-46, -22, 2)]; s.curve((16, -50), (14, -22), (-10, -10), (-26, -14), 5, '#1b2340')
    s.poly([(-60, -50), (-98, -36), (-62, -22)], ['#ffa63c', '#e8741f'], 6); s.poly([(-86, -41), (-78, -44), (-80, -34)], '#a9dcf5', 3); s.blob([(-66, -20), (-58, -22), (-54, -4), (-64, 0)], '#e8403a', 5)
    s.oval(-44, -52, 13, 14, '#ffffff', 5); s.oval(-48, -50, 5, 6.5, INK, 0); s.line([(-62, -68), (-30, -62)], 7); s.box(-22, -40, 24, 10, '#f7ead0', 4, 4, colour='#8a5a2c')
    s.c.restore()
    # the big window: counter, ovens, glowing menu boards
    s.box(396, 344, 830, 262, '#2a1b22', 3, 6); s.box(408, 356, 806, 238, ['#fff0cf', '#f7d79a', '#e0a860'], 0, 0); s.box(408, 356, 806, 20, ['#fffdf2', '#ffeec2'], 0, 0)
    for i in range(6): s.box(500+i*104, 388, 92, 48, ['#1d56c9', '#123a94'], 3, 4); s.line([(510+i*104, 400), (556+i*104, 400)], 5, '#ffe45c'); [s.line([(510+i*104, 410+k*9), (510+i*104+(52, 66, 44)[k], 410+k*9)], 3, '#e8f1ff') for k in range(3)]
    s.box(430, 448, 120, 74, ['#b9bec9', '#7f8696'], 4, 4); s.box(442, 462, 96, 28, ['#ff9a3c', '#c84a17'], 3, 3); s.glow(490, 476, 70, '#ffb14a', .6)
    s.box(430, 520, 706, 76, ['#e6e9ef', '#a6adbc'], 3, 5); s.box(560, 494, 380, 36, (.8, .93, 1, .55), 4, 4)
    for i in range(6): s.poly([(580+i*60, 528), (606+i*60, 506), (630+i*60, 528)], ['#ffce54', '#e8922e'], 3); s.oval(604+i*60, 521, 4, 4, '#c93024', 0)
    s.poly([(1078, 588), (1118, 420), (1158, 588)], ['#2f8c4d', '#195c33'], 4); [s.oval(1118+a, b, 5, 5, c, 0) for a, b, c in ((-8, 480, '#ffd23c'), (10, 508, '#ff4d4d'), (-18, 540, '#5ac8ff'), (16, 560, '#ffd23c'), (0, 576, '#ff4d4d'))]; s.poly([(1118, 402), (1123, 415), (1136, 416), (1126, 424), (1130, 437), (1118, 429), (1106, 437), (1110, 424), (1100, 416), (1113, 415)], '#ffe45c', 3)
    for x in (560, 770, 980): s.line([(x, 350), (x, 600)], 9, '#2a1b22')
    s.shade([(420, 594), (540, 356), (600, 356), (480, 594)], '#ffffff', .16); s.shade([(990, 594), (1110, 356), (1140, 356), (1020, 594)], '#ffffff', .14)
    s.box(276, 352, 104, 262, '#2a1b22', 3, 6); s.box(288, 364, 80, 238, ['#ffe9bd', '#d99c55'], 0, 0); s.line([(354, 476), (354, 520)], 7, '#c9ced9'); s.box(300, 392, 50, 34, '#e1343a', 5, 3); s.text('OPEN', 325, 415, 15, '#fff', w=0); s.glow(325, 408, 60, '#ff5a4a', .6)
    # neighbours, dark for the night
    s.pane(36, 368, 180, 222, ('#33406e', '#1a2145'), '#2a1b22', cols=2, lit=True); s.pane(1390, 368, 176, 222, ('#33406e', '#1a2145'), '#2a1b22', cols=2, lit=True)
    for i in range(4): s.box(1250+i*24, 596-i*16, 130-i*24, 18, ['#c9c2b6', '#938b80'], 0, 4)
    s.line([(1246, 598), (1246, 536), (1352, 470), (1380, 470)], 7, '#1b1624')
    for x in (250, 386, 1238, 1580): s.box(x-9, 332, 18, 26, '#2a2230', 3, 4); s.glow(x, 366, 170, '#ffbe62', .6, 1.2)
    s.box(-20, 604, 1640, 26, ['#d8cfc0', '#9d9488'], 0, 5); s.box(-20, 628, 1640, 272, ['#3d3a55', '#2b2844', '#1c1a33'], 0, 0); s.speckle(0, 632, W, 268, ['#4b4866', '#232039', '#5a5676'], 420, 1.5, 4)
    for i in range(-7, 8): s.poly([(800+i*128-3, 640), (800+i*128+3, 640), (800+i*215+7, 800), (800+i*215-7, 800)], (.95, .93, .85, .75), 0)
    s.box(0, 634, W, 6, (.95, .93, .85, .5), 0, 0)
    for x, c in ((800, '#ffc873'), (330, '#6f8bff'), (1270, '#6f8bff')): s.glow(x, 652, 420, c, .5, .3)
    wash(s, '#1a1540', .12); s.save(f'{OUT}/map-wingers.webp', True)

    global CX; CX = 2000; s = cutout(22)
    # parking lot lamp: its long arm is the high perch
    x, y = X(0), Y(4.7); s.line([(x, y), (x, Y(.1))], 26); s.line([(x, y), (x, Y(.1))], 13, '#6f7690'); s.line([(x-4, y), (x-4, Y(.1))], 4, '#a9b1c8'); s.box(x-34, Y(.75), 68, 72, ['#ffd23c', '#e0a019'], 8, 9)
    for d in (-1, 1): s.poly([(x+d*112, y+22), (x+d*192, y+22), (x+d*178, y+48), (x+d*126, y+48)], '#fff3c0', 7); s.glow(x+d*152, y+52, 210, '#ffe3a0', .6)
    s.box(x-210, y-8, 420, 30, ['#8d95ad', '#4c526a'], 10, 9)
    s.box(x-52, Y(3.3), 104, 124, ['#ffffff', '#dcd8e4'], 8, 8); s.text('P', x, Y(2.58), 62, '#2f55ff', w=0); s.text('2 HR FIGHTS', x, Y(2.22), 14, '#c22c33', w=0)
    # the roadside sign, bulbs and all
    x, y = X(-3.75), Y(3.5); s.box(x-13, y+110, 26, Y(.1)-y-110, ['#8d95ad', '#4c526a'], 3, 8); s.box(x-128, y+4, 256, 128, ['#ffd23c', '#ff9a2a'], 12, 10); s.box(x-112, y+20, 224, 96, ['#c9202d', '#8c1220'], 7, 6)
    s.text('2 FOR 1', x, y+62, 40, '#ffffff', '#5d0a17', .16); s.text('KNOCKOUTS', x, y+98, 27, '#ffe45c', w=0, spread=1)
    for i in range(12): s.oval(x-120+i*21.8, y+13, 5, 5, '#fff8d8', 2.5, colour='#a8501a'); s.oval(x-120+i*21.8, y+124, 5, 5, '#fff8d8', 2.5, colour='#a8501a')
    s.glow(x, y+70, 230, '#ffb35a', .35); s.box(x-140, y-11, 280, 24, ['#fff0c4', '#e9a45a'], 9, 9)
    # the dumpster
    x, y = X(2.75), Y(1.5); s.poly([(x-104, y+14), (x+104, y+14), (x+90, Y(.12)), (x-90, Y(.12))], ['#4a9a6a', '#246843', '#184a30'], 9); [s.line([(x+a, y+26), (x+a*.88, Y(.22))], 7, '#1b5236') for a in (-62, -20, 20, 62)]; s.box(x-116, y+44, 18, 34, ['#5fb585', '#246843'], 4, 6); s.box(x+98, y+44, 18, 34, ['#5fb585', '#246843'], 4, 6)
    s.box(x-46, y+42, 92, 44, '#f3ead6', 4, 5); s.text('NO BONES', x, y+70, 17, '#c22c33', w=0); s.box(x-114, y-10, 228, 26, ['#6a6580', '#38344a'], 9, 9)
    # no edges here: the lot runs off both sides and fills everything below
    s.box(-20, Y(-.3), 4040, 860, ['#4d4967', '#383552', '#232142', '#191733'], 0, 0); s.speckle(0, Y(-.6), 4000, 800, ['#5f5b7c', '#2b2947', '#6c6889'], 900, 2, 7)
    for i in range(-15, 16): s.poly([(X(i*1.55)-6, Y(-1.15)), (X(i*1.55)+6, Y(-1.15)), (X(i*2.75)+17, Y(-5.2)), (X(i*2.75)-17, Y(-5.2))], (.95, .93, .85, .62), 0)
    s.box(-20, Y(-1.1), 4040, 9, (.95, .93, .85, .55), 0, 0); s.box(-20, Y(-5.2), 4040, 14, (1, .82, .24, .5), 0, 0)
    for x, c in ((-9.5, '#ff5a5a'), (-2, '#5a7bff'), (6.5, '#ffb35a'), (13, '#5a7bff')): s.oval(X(x), Y(-2.6), 210, 34, (.08, .08, .2, .55), 0); s.glow(X(x), Y(-2.6), 210, c, .5, .16); s.glow(X(x)+60, Y(-2.55), 90, '#ffffff', .22, .2)
    x, y = X(2.6), Y(-3.7); s.oval(x, y, 92, 30, ['#6d6886', '#3b3856'], 8); s.oval(x, y-2, 70, 21, None, 4); [s.line([(x-50+i*20, y-13), (x-58+i*23, y+11)], 5) for i in range(6)]
    s.c.save(); s.c.translate(X(-4.6), Y(-3.7)); s.c.scale(1, .42); s.text('FIGHT ZONE', 0, 0, 150, (.95, .93, .85, .6), w=0, spread=10); s.c.restore()
    s.box(-20, Y(.02), 4040, 46, ['#8b8798', '#625e75'], 0, 9)
    for i in range(45): i % 2 == 0 and s.box(20+i*90, Y(-.08), 88, 28, '#ffd23c', 0, 0)
    s.poly([(-20, Y(.17)), (4020, Y(.17)), (4020, Y(-.04)), (-20, Y(-.04))], [tone('#5a5675', .1), '#5a5675'], 8)
    # things at the sides, out of the way
    car(s, -16.6, .06, 2.1, 4.6, '#3f6fd0', 'pickup', 1, lights=True); car(s, 16.4, .06, 1.8, 4.2, '#e0a02c', 'sedan', -1, lights=True)
    x = X(-11.9); s.box(x-96, Y(1.15), 192, 14, ['#8d95ad', '#4c526a'], 5, 6); [s.line([(x+a, Y(1.1)), (x+a, Y(.08))], 9) or s.line([(x+a, Y(1.1)), (x+a, Y(.08))], 4, '#a9b1c8') for a in (-88, 88)]; s.line([(x-88, Y(.5)), (x+88, Y(.5))], 5, '#6f7690'); s.box(x-50, Y(1.72), 100, 46, ['#2f6be0', '#1c46a8'], 5, 6); s.text('CARTS', x, Y(1.38), 25, '#fff', w=0)
    for i in range(2): a = x-46+i*52; s.poly([(a-24, Y(.86)), (a+30, Y(.92)), (a+20, Y(.42)), (a-16, Y(.42))], ['#dfe4ef', '#9aa3ba'], 5); [s.oval(a+d, Y(.17), 7, 7, '#2a2633', 3) for d in (-12, 16)]
    x = X(11.6); s.box(x-20, Y(.86), 40, 74, ['#ff5a4a', '#b8242c'], 8, 7); s.oval(x, Y(.88), 23, 15, ['#ff8070', '#d8323a'], 6); s.box(x-32, Y(.62), 64, 18, ['#ff5a4a', '#b8242c'], 6, 6); s.box(x-28, Y(.2), 56, 14, '#8c1b26', 4, 6)
    x = X(12.75); s.line([(x, Y(.95)), (x, Y(.05))], 13); s.box(x-42, Y(1.75), 84, 82, ['#4f8bff', '#1f49c8'], 30, 8); s.box(x-24, Y(1.45), 48, 9, '#102a78', 3, 0); s.text('FAN MAIL', x, Y(1.12), 13, '#fff', w=0)
    car(s, -6.8, .06, 1.85, 4.3, '#d8433b', 'sedan', 1, lights=True)
    car(s, 6.3, .06, 2.75, 4.5, '#f3ead6', 'van', -1, lights=True)
    x = X(6.3)+62; s.box(x-118, Y(1.98), 226, 66, ['#d8323a', '#a81c29'], 10, 6); s.text('LEFT WINGERS', x-5, Y(1.53), 26, '#ffffff', '#5d0a17', .16)
    for i in range(-8, 9):
        if abs(i) != 6: s.poly([(X(i*1.12)-4, Y(.15)), (X(i*1.12)+4, Y(.15)), (X(i*1.12)+6, Y(-.02)), (X(i*1.12)-6, Y(-.02))], '#f6f1dc', 0)
    cracks(s, 13, '#3c3956', 22); s.box(X(1.0), Y(.27), 54, 17, ['#f4ecdc', '#cfc3ad'], 2, 5); s.oval(X(1.0)+27, Y(.27)+8, 6, 5, '#d8323a', 0)
    s.save(f'{OUT}/set-wingers.webp'); CX = 1350
    s = Ink(540, 290, 1)                                                                # lift: a pizza box
    s.box(26, 112, 488, 96, ['#f8efdd', '#d8c6a4'], 8, 11); s.poly([(26, 112), (514, 112), (480, 84), (60, 84)], ['#fffaf0', '#f0e2c6'], 11); s.box(40, 134, 460, 52, ['#d8323a', '#b2202c'], 6, 0); s.text('PIZZA + WINGS', 270, 172, 34, '#fff', w=0, spread=3); s.save(f'{OUT}/lift-wingers.webp')

# ------------------------------------------------------------------ Burlington Beach
def beach():
    s = scene(31); sky(s, ['#1f8fe6', '#63c0f5', '#c9eefb', '#fff3d6'], 0, 500)
    s.oval(300, 128, 58, 58, '#fff6c9', 0); s.glow(300, 128, 330, '#fff0a8', .75)
    for x, y, k in ((640, 96, 62), (1190, 82, 80), (1500, 180, 52), (60, 230, 50), (880, 190, 34)): s.cloud(x, y, k, under='#d3e6f7')
    for a, b in ((980, 250), (1030, 230), (1066, 262), (520, 190), (480, 214)): s.curve((a-17, b-7), (a-9, b-13), (a-3, b-8), (a, b), 4, '#3c4a68'); s.curve((a, b), (a+3, b-8), (a+9, b-13), (a+17, b-7), 4, '#3c4a68')
    # far shore, the high bridge and the lift bridge
    s.poly([(0, 470), (0, 420), (150, 404), (330, 414), (520, 432), (700, 446), (700, 470)], ['#8fb8cf', '#7aa6bf'], 0); [s.box(20+i*34, 384-(i*17 % 34), 22, 50+(i*17 % 34), '#9fc2d6', 0, 0) for i in range(9)]
    c = '#6f8fb0'; s.line([(560, 392), (1600, 392)], 13, c)
    for x in range(590, 1600, 74): s.line([(x, 392), (x, 468)], 8, c)
    s.curve((860, 394), (960, 262), (1100, 262), (1200, 394), 11, c); [s.line([(x, 392), (x, 394-116*(1-((x-1030)/170)**2))], 3, c) for x in range(886, 1190, 24)]
    for x in (690, 812): s.poly([(x-15, 468), (x-10, 268), (x+10, 268), (x+15, 468)], ['#5cb27d', '#3c8a62'], 4, colour='#2d5b54'); [s.line([(x-11, y), (x+11, y+22)], 3, '#2d5b54') for y in range(280, 460, 24)]; s.box(x-17, 254, 34, 18, '#3c8a62', 2, 4, colour='#2d5b54')
    s.box(690, 330, 122, 20, ['#5cb27d', '#3c8a62'], 0, 4, colour='#2d5b54'); [s.line([(698+i*18, 350), (707+i*18, 330), (716+i*18, 350)], 2.5, '#2d5b54') for i in range(6)]
    # lake with a bright band and little sails
    s.box(0, 466, W, 210, ['#2f9fd6', '#29b3dd', '#4fd0e0'], 0, 0); s.line([(0, 467), (W, 467)], 4, '#dff6ff')
    for _ in range(150): x, y = s.r.uniform(0, W), s.r.uniform(478, 664); k = (y-460)/200; s.line([(x, y), (x+20+60*k, y)], 1.5+3*k, (1, 1, 1, .2+.3*s.r.random()))
    for x, y, k, col in ((330, 508, 1, '#ff6a4d'), (470, 492, .7, '#ffffff'), (1330, 512, 1.15, '#ffd23c')): s.poly([(x, y-74*k), (x, y-10*k), (x+44*k, y-10*k)], col, 4); s.poly([(x-5*k, y-62*k), (x-5*k, y-10*k), (x-28*k, y-10*k)], '#fff', 4); s.poly([(x-36*k, y-6*k), (x+48*k, y-6*k), (x+32*k, y+9*k), (x-24*k, y+9*k)], '#7a3e2a', 4)
    # pier and lighthouse on the right
    s.poly([(1120, 556), (1600, 536), (1600, 584), (1120, 580)], ['#d9d4cb', '#a39c96'], 5); [s.line([(1150+i*62, 562-i*2.4), (1150+i*62, 580)], 3, '#7d7680') for i in range(8)]
    s.poly([(1196, 556), (1206, 402), (1250, 402), (1260, 556)], ['#ffffff', '#e2dde4'], 6); s.poly([(1200, 500), (1202, 462), (1254, 462), (1256, 500)], '#e23b3b', 0); s.box(1196, 390, 64, 15, '#e23b3b', 3, 5); s.box(1209, 360, 38, 31, ['#fff3b0', '#ffd768'], 2, 5); s.poly([(1203, 362), (1228, 336), (1253, 362)], '#c92d33', 5); s.box(1220, 424, 16, 24, '#4c6f92', 6, 4)
    # open water all the way down
    s.box(0, 664, W, 240, ['#4fd0e0', '#2fb4d8', '#1f86bd', '#17659c'], 0, 0)
    for i in range(120): x, y = s.r.uniform(-60, W), 668+232*(i/120)**1.1; k = (y-640)/260; s.curve((x, y), (x+22*k+12, y-7*k-3), (x+60*k+20, y-7*k-3), (x+90*k+30, y), 2+4*k, (1, 1, 1, .16+.22*s.r.random()))
    for x, y, c in ((300, 716, '#ff5d5d'), (1350, 742, '#ffd23c')): s.oval(x, y+13, 34, 7, (1, 1, 1, .5), 0); s.blob([(x-20, y+10), (x-12, y-18), (x, y-42), (x+12, y-18), (x+20, y+10)], [c, tone(c, -.25)], 5); s.line([(x, y-42), (x, y-58)], 4); s.oval(x, y-60, 5, 5, '#fff', 3)
    wash(s, '#bfe6ff', .12); s.save(f'{OUT}/map-beach.webp', True)

    s = cutout(32)
    # the snack bar: a driftwood hut with a flat thatched roof
    x, y = X(0), Y(4.2)
    for d in (-1, 1): s.box(x+d*182-13, y+40, 26, Y(.05)-y-40, ['#c08a55', '#7f5230'], 5, 8); [s.line([(x+d*182-12, y+96+k*74), (x+d*182+12, y+88+k*74)], 5, '#f3dfae') for k in range(4)]
    s.box(x-170, y+50, 340, 216, ['#7a4a30', '#5a3323'], 0, 7); s.box(x-150, y+118, 300, 8, '#c08a55', 2, 4); s.box(x-150, y+196, 300, 8, '#c08a55', 2, 4)
    for i, c in enumerate(('#ff5d7a', '#3fc1c9', '#ffd23c', '#7ed348', '#ff8a3d', '#5a7bff', '#fff2c9')): s.box(x-140+i*42, y+82, 22, 36, c, 6, 4); s.box(x-136+i*42, y+72, 14, 12, tone(c, -.25), 3, 3)
    for i in range(5): a = x-124+i*60; s.poly([(a-13, y+166), (a+13, y+166), (a, y+196)], '#e9b56a', 4); s.oval(a, y+158, 15, 14, ('#ff9cc4', '#fff6dd', '#8a5a3c', '#8fe0c0', '#ffd98a')[i], 4)
    s.box(x-204, Y(1.5), 408, 28, ['#e3ae72', '#a8703c'], 7, 8); s.box(x-188, Y(1.23), 376, 118, ['#3fc1c9', '#23838f'], 4, 8); [s.line([(x-188+i*47, Y(1.2)), (x-188+i*47, Y(.08))], 5, '#1b6b76') for i in range(1, 8)]
    s.box(x-112, Y(1.02), 224, 62, ['#fff6dd', '#ecd9ac'], 7, 6); s.text('SNACK BAR', x, Y(.6), 31, '#e2483d', w=0, spread=1)
    s.poly([(x-214, y+14), (x+214, y+14), (x+236, y+62), (x-236, y+62)], ['#f0cf7f', '#c9974a'], 9)
    for i in range(33): a = x-226+i*14.1; s.poly([(a-9, y+48), (a+9, y+48), (a+s.r.uniform(-4, 4), y+78+s.r.uniform(0, 14))], ('#e6bf6c', '#c9974a', '#f3d991')[i % 3], 3)
    for i in range(26): a = x-206+i*16.4; s.line([(a, y+18), (a-6+s.r.uniform(-3, 3), y+50)], 3, '#b27f38')
    s.box(x-230, y-11, 460, 28, ['#f9e3a4', '#d9ab58'], 10, 9)
    # lifeguard chair, left
    x, y = X(-5.6), Y(3.05)
    for d in (-1, 1): s.poly([(x+d*66-11, y+120), (x+d*66+11, y+120), (x+d*104+11, Y(.05)), (x+d*104-11, Y(.05))], ['#ffffff', '#d5cfda'], 8)
    for k in (.38, .66, .92): s.box(x-66-38*k, y+120+k*170, 132+76*k, 18, ['#ffffff', '#d5cfda'], 4, 7)
    s.box(x-92, y+20, 184, 104, ['#ff5a4a', '#d13236'], 8, 9); s.text('LIFEGUARD', x, y+66, 26, '#fff', w=0); s.box(x-14, y+76, 28, 38, None, 0, 0); s.box(x-5, y+78, 10, 34, '#fff', 0, 0); s.box(x-17, y+90, 34, 10, '#fff', 0, 0)
    s.box(x-124, y-12, 248, 34, ['#fff', '#dcd6e2'], 7, 9); s.line([(x-112, y+2), (x+112, y+2)], 3, '#b5aebf'); s.oval(x+122, y+92, 33, 33, ['#ff7a3d', '#e04a2a'], 8); s.oval(x+122, y+92, 15, 15, (0, 0, 0, 0), 7); [s.line([(x+122+math.cos(a)*17, y+92+math.sin(a)*17), (x+122+math.cos(a)*30, y+92+math.sin(a)*30)], 9, '#fff') for a in (.8, 2.37, 3.94, 5.5)]
    # big umbrella, right: flat enough to stand on
    x, y = X(5), Y(2.35); s.line([(x, y+10), (x, Y(.05))], 24); s.line([(x, y+10), (x, Y(.05))], 12, '#fff6e6')
    s.c.new_path(); s.c.move_to(x-172, y+66); s.c.curve_to(x-160, y+8, x-110, y-10, x-60, y-10); s.c.line_to(x+60, y-10); s.c.curve_to(x+110, y-10, x+160, y+8, x+172, y+66)
    for a, b in ((172, 103), (103, 34), (34, -34), (-34, -103), (-103, -172)): s.c.curve_to(x+a-14, y+82, x+b+14, y+82, x+b, y+66)
    s.c.close_path(); keep = s.c.copy_path(); s.paint(['#ffd84a', '#f6a52b'], 0)
    for a, b, c, d in ((-103, -34, -42, -14), (34, 103, 14, 42)): s.poly([(x+a, y+74), (x+b, y+74), (x+d, y-10), (x+c, y-10)], '#ff5d7a', 0)
    s.c.new_path(); s.c.append_path(keep); s.paint(None, 9); [s.line([(x+a, y-9), (x+b, y+68)], 5) for a, b in ((-42, -103), (-14, -34), (14, 34), (42, 103))]; s.line([(x-118, y+2), (x-60, y-3), (x-10, y-3)], 5, '#fff3b8')
    # one enormous sandcastle, standing on the bottom of the lake
    a, b = X(-8.6)-8, X(8.6)+8; dry, mid, wet = '#f6d490', '#e0b066', '#a97a42'
    def tower(x, w, top, base, k=0):
        s.poly([(x-w, top), (x+w, top), (x+w*1.12, base), (x-w*1.12, base)], [tone(dry, .05), mid, wet, tone(wet, -.25)], 9); s.shade([(x+w*.45, top+4), (x+w-4, top+4), (x+w*1.12-4, base), (x+w*.55, base)], '#8a5a2c', .22)
        n = 5; q = 2*(w+16)/(2*n-1); s.box(x-w-16, top-6, 2*w+32, 34, [dry, mid], 4, 8)
        for i in range(n): s.box(x-w-16+i*2*q, top-32, q, 32, [tone(dry, .15), dry], 3, 7)
        s.box(x-w-13, top-8, 2*w+26, 14, dry, 0, 0)
    s.poly([(X(-6.9), Y(-.6)), (X(6.9), Y(-.6)), (X(7.3), Y(-8.6)), (X(-7.3), Y(-8.6))], [dry, mid, wet, tone(wet, -.3)], 9)
    for px, w, t in ((-4.05, 74, -1.75), (4.05, 74, -1.75), (0, 104, -1.35)): tower(X(px), w, Y(t), Y(-8.6))
    for px in (-7, 7): tower(X(px), 92, Y(-1.05), Y(-8.6))
    for px, top, w, h in ((0, -2.35, 62, 190), (-2.05, -3.0, 40, 120), (2.05, -3.0, 40, 120)):                                                 # gates
        x = X(px); s.c.new_path(); s.c.arc(x, Y(top)+w, w, math.pi, 2*math.pi); s.c.line_to(x+w, Y(top)+h); s.c.line_to(x-w, Y(top)+h); s.c.close_path(); s.paint(['#7a4e28', '#4c2f1c'], 8)
    [s.line([(X(0)+q, Y(-2.0)), (X(0)+q, Y(-4.25))], 6, '#d9a65c') for q in (-36, -12, 12, 36)]; [s.line([(X(0)-58, Y(q)), (X(0)+58, Y(q))], 6, '#d9a65c') for q in (-2.9, -3.6)]
    for px, py in ((-7, -2.1), (7, -2.1), (-7, -3.4), (7, -3.4), (-4.05, -2.75), (4.05, -2.75)): s.box(X(px)-15, Y(py), 30, 56, ['#7a4e28', '#4c2f1c'], 15, 7)
    for px, py, c in ((-5.6, -1.5, '#ff8f7a'), (5.6, -1.5, '#ff8f7a'), (-2.4, -1.75, '#8fd8e8'), (2.4, -1.75, '#ffd23c')):                      # shells and starfish pressed into the walls
        x, y = X(px), Y(py); s.poly([(x+math.cos(q*math.pi/5-1.57)*(30 if q % 2 == 0 else 13), y+math.sin(q*math.pi/5-1.57)*(30 if q % 2 == 0 else 13)) for q in range(10)], [c, tone(c, -.2)], 6)
    for px in (-1.3, 1.3, -5.0, 5.0): x, y = X(px), Y(-1.5); s.c.new_path(); s.c.arc(x, y, 19, math.pi, 2*math.pi); s.c.line_to(x+6, y+13); s.c.line_to(x-6, y+13); s.c.close_path(); s.paint(['#ffffff', '#f0c9c0'], 5); [s.line([(x+q*.3, y+9), (x+q, y-12)], 3, '#c98d8a') for q in (-10, 0, 10)]
    for _ in range(26): x, y = X(s.r.uniform(-6.4, 6.4)), Y(s.r.uniform(-4.3, -1.2)); s.curve((x-16, y), (x-6, y-5), (x+6, y+4), (x+16, y), 3, (.62, .42, .2, .45))
    s.speckle(X(-6.8), Y(-1), 1360, 420, ['#fff0c4', '#b98a4c', '#d9a65c'], 330, 1.5, 4, 1)
    # the top: a thick lip of packed sand that sticks out past the towers
    s.blob([(a+6, Y(-.02)), (X(-4), Y(.02)), (X(4), Y(.02)), (b-6, Y(-.02)), (b-4, Y(-.4)), (X(7.6), Y(-.78)), (X(6.4), Y(-.6)), (X(4.4), Y(-.86)), (X(2), Y(-.62)), (X(-.6), Y(-.84)), (X(-3), Y(-.6)), (X(-5), Y(-.84)), (X(-6.6), Y(-.62)), (X(-7.8), Y(-.8)), (a+4, Y(-.4))], [dry, mid, tone(mid, -.18)], 9)
    [s.line([(X(q), Y(-.62)-s.r.uniform(0, 8)), (X(q), Y(-.62)+s.r.uniform(6, 34))], 9, mid) for q in (-7.2, -5.3, -3.8, -1.4, .7, 2.9, 5.1, 6.9)]
    s.poly([(a+26, Y(.17)), (b-26, Y(.17)), (b, Y(-.04)), (a, Y(-.04))], ['#fff0c0', '#f6d898'], 8)
    for d in (-1, 1): x = X(d*7.75); s.line([(x, Y(-.3)), (x, Y(-1.55))], 0.01)
    s.speckle(X(-8.5), Y(.13), 1700, 34, ['#fff0c4', '#c99a57', '#e0b673'], 390, 1.5, 4); s.grass(X(-8.5), X(-7.2), Y(.1), '#7fb24a', 34, 1.9); s.grass(X(7.4), X(8.5), Y(.1), '#7fb24a', 30, 1.9)
    s.line([(X(-3.9), Y(.12)), (X(-2.8), Y(.2))], 24); s.line([(X(-3.9), Y(.12)), (X(-2.8), Y(.2))], 14, '#b58a63'); s.line([(X(-3.3), Y(.18)), (X(-3.15), Y(.42))], 14); s.line([(X(-3.3), Y(.18)), (X(-3.15), Y(.42))], 7, '#b58a63')
    x, y = X(3.1), Y(.08); s.poly([(x-28, y-34), (x+28, y-34), (x+20, y+6), (x-20, y+6)], ['#4ab7ff', '#2a7fd0'], 6); s.curve((x-26, y-34), (x-20, y-66), (x+20, y-66), (x+26, y-34), 5); s.poly([(x+44, y+6), (x+52, y-20), (x+62, y-20), (x+64, y-34), (x+76, y-34), (x+78, y-20), (x+88, y-20), (x+96, y+6)], ['#f3cf86', '#d9a65c'], 5)
    x, y = X(7.1), Y(.3); s.oval(x, y, 32, 32, '#fff', 7); [s.poly([(x, y), (x+30*math.cos(a), y+30*math.sin(a)), (x+31*math.cos(a+.5), y+31*math.sin(a+.5)), (x+30*math.cos(a+1), y+30*math.sin(a+1))], c, 3) for a, c in ((.2, '#ff5d5d'), (2.3, '#3aa8ff'), (4.4, '#ffd23c'))]
    s.save(f'{OUT}/set-beach.webp')
    s = Ink(540, 290, 1)                                                                # lift: a pool float
    s.box(22, 102, 496, 104, ['#ff8fb0', '#ef4f7c'], 52, 11); [s.poly([(90+i*92, 104), (136+i*92, 104), (128+i*92, 204), (82+i*92, 204)], '#fff2c9', 0) for i in range(4)]; s.box(22, 102, 496, 104, None, 52, 11); s.line([(70, 122), (440, 122)], 9, (1, 1, 1, .65)); s.save(f'{OUT}/lift-beach.webp')

# ------------------------------------------------------------------ the burger place on Plains
def plains():
    s = scene(41); sky(s, ['#3a2f7a', '#c0508a', '#ff8d63', '#ffd68a'], 0, 520); s.box(0, 505, W, 100, '#3f6f45', 0, 0); s.glow(1180, 430, 460, '#ffe59a', .7)
    for x, y, k in ((260, 120, 66), (930, 90, 54), (1420, 190, 70), (600, 210, 40)): s.cloud(x, y, k, '#ffc3a0', '#c9628f')
    for i in range(14): s.tree(i*130-30, 440+(i % 2)*10, 82+(i*29 % 34), ('#3f7d4b', '#4d8a45', '#37704f')[i % 3], ink=3, n=8)
    for x in (40, 1560): s.line([(x, 60), (x, 560)], 15, '#4b3350'); s.line([(x-60, 104), (x+60, 104)], 10, '#4b3350')
    for d in (0, 22, 44): s.curve((40, 104+d*.4), (500, 170+d), (1100, 170+d), (1560, 104+d*.4), 3, '#4b3350')
    # low brick building under a red seamed mansard
    s.brick(230, 380, 1130, 180, '#6e3a35', 44, 15); s.box(230, 380, 1130, 180, None, 0, 6)
    s.poly([(182, 392), (236, 268), (1354, 268), (1408, 392)], ['#c84a45', '#8f2430'], 7); [s.line([(236+i*32.9, 270), (182+i*36, 390)], 4.5, '#701a28') for i in range(35)]; s.box(222, 254, 1146, 20, ['#e9d9c4', '#b79e8b'], 3, 6); s.box(174, 386, 1242, 18, ['#f0e2cd', '#c3aa95'], 3, 6)
    s.box(262, 294, 296, 72, ['#ffffff', '#ffe9c8'], 12, 6); s.text('BURGERS', 410, 347, 48, '#d8262e', w=0, spread=3); s.glow(410, 330, 240, '#ffd9a0', .4, .5)
    # our own mascot, not a real chain's: a square burger who wrestles on weekends
    s.c.save(); s.c.translate(1140, 196); s.c.scale(1.02, 1.02)
    s.glow(0, 0, 250, '#ffd27a', .5); s.poly([(math.cos(i*math.pi/14)*(196 if i % 2 else 150), math.sin(i*math.pi/14)*(142 if i % 2 else 112)) for i in range(28)], ['#ffd75e', '#ff8f3a'], 7)
    for d in (-1, 1):
        s.poly([(d*22, 66), (d*48, 66), (d*46, 108), (d*24, 108)], '#e9b083', 6); s.box(d*36-21, 88, 42, 36, ['#2fc4b2', '#157a72'], 6, 6); s.line([(d*36-12, 98), (d*36+12, 98)], 4, '#fff')
        s.curve((d*66, 14), (d*104, 34), (d*122, 14), (d*114, -22), 38); s.curve((d*66, 14), (d*104, 34), (d*122, 14), (d*114, -22), 26, '#e9b083'); s.oval(d*108, 4, 22, 19, '#e9b083', 5); s.oval(d*106, 2, 15, 12, '#f3c49c', 0); s.oval(d*112, -36, 20, 19, ['#f3c49c', '#dc9d6c'], 6); s.box(d*113-17, -24, 34, 13, '#2fc4b2', 4, 5)
    s.box(-70, 44, 140, 32, ['#e9a04a', '#b5682a'], 14, 8); s.box(-84, 24, 168, 26, ['#8a4a2a', '#5a2817'], 4, 8); s.poly([(-86, 16), (86, 16), (78, 34), (52, 34), (40, 48), (24, 32), (-30, 32), (-44, 46), (-60, 32), (-80, 32)], '#ffcb3d', 6)
    s.blob([(-90, 12), (-62, 4), (-30, 12), (0, 4), (30, 12), (62, 4), (90, 12), (60, 22), (30, 16), (0, 24), (-30, 16), (-60, 22)], '#6cc24a', 6)
    s.box(-74, -78, 148, 90, ['#ffcf7a', '#eda04a', '#d9863a'], 26, 8); [s.oval(a, b, 6, 3.6, '#fff3d0', 0) for a, b in ((-50, -64), (-22, -69), (10, -66), (40, -68), (58, -56), (-62, -50))]
    s.poly([(-62, -46), (-10, -40), (0, -46), (10, -40), (62, -46), (56, -14), (18, -10), (0, -20), (-18, -10), (-56, -14)], ['#2fc4b2', '#157a72'], 6)
    for d in (-1, 1): s.oval(d*30, -28, 15, 11, '#fff', 4); s.oval(d*27, -26, 5.5, 6, INK, 0); s.line([(d*50, -48), (d*14, -36)], 8)
    s.c.new_path(); s.c.move_to(-26, -6); s.c.curve_to(-14, 4, 14, 4, 26, -6); s.c.curve_to(18, 12, -18, 12, -26, -6); s.c.close_path(); s.paint('#fff', 4)
    s.box(-62, 50, 124, 18, ['#5a2817', '#38170d'], 4, 5); s.oval(0, 59, 24, 16, ['#fff0a3', '#e9a72a'], 6); s.text('#1', 0, 66, 18, '#7a3d10', w=0)
    s.c.restore()
    for i in range(6): s.pane(280+i*122, 424, 100, 92, ('#ffe7a6', '#f2a64f'), '#40242e', cols=2, lit=True)
    for i in range(6): s.oval(330+i*122, 424+18, 13, 9, '#fff6d8', 3); s.glow(330+i*122, 446, 70, '#ffe9a8', .5); s.poly([(300+i*122, 516), (306+i*122, 494), (354+i*122, 494), (360+i*122, 516)], '#8f2430', 3)
    s.box(1032, 418, 110, 144, '#40242e', 3, 5); s.box(1044, 430, 86, 132, ['#ffe7a6', '#e89343'], 0, 0); s.line([(1087, 430), (1087, 562)], 6, '#40242e'); s.box(1190, 440, 128, 70, ['#ffe7a6', '#e89343'], 3, 6); s.box(1180, 506, 148, 16, '#e9d9c4', 3, 5); s.text('PICK UP', 1254, 434, 19, '#ffe9b8', w=.24)
    # lawn, spruce shrubs and the orange lilies out front
    s.blob([(-60, 580), (300, 548), (800, 556), (1300, 546), (1680, 572), (1700, 660), (-80, 660)], ['#6da544', '#4a8440'], 0); s.grass(0, W, 600, '#5f9a42', 240, .8)
    for x, k in ((520, 1), (980, .85), (1480, 1.05)):
        s.blob([(x-86*k, 590), (x-70*k, 540), (x-20*k, 512), (x+38*k, 520), (x+84*k, 556), (x+88*k, 592)], ['#3f7d5a', '#285743'], 5); [s.line([(x+a*k, 582-b*k), (x+a*k+10, 572-b*k)], 3, '#6cae80') for a in range(-64, 70, 17) for b in (0, 22, 42) if abs(a)+b < 74]
    for x in list(range(20, 420, 21))+list(range(1130, 1400, 23)):
        y = 606-s.r.uniform(12, 52); s.line([(x, 612), (x+3, y)], 4, '#3f7a3a'); s.poly([(x+3, y+5), (x-10, y-11), (x-1, y-6), (x+3, y-16), (x+8, y-6), (x+16, y-11)], s.r.choice(('#ff8a2b', '#ffa93d', '#ff6d2e')), 2.5)
    s.box(-20, 624, 1640, 22, ['#efe0cf', '#b8a398'], 0, 5); s.box(-20, 645, 1640, 255, ['#6b5673', '#4a3b60', '#30284a'], 0, 0); s.speckle(0, 650, W, 250, ['#7d6883', '#3b3052', '#8f7a92'], 420, 1.5, 4)
    for i in range(-6, 7): s.poly([(800+i*150-4, 656), (800+i*150+4, 656), (800+i*250+8, 830), (800+i*250-8, 830)], (1, .87, .42, .8), 0)
    s.poly([(250, 720), (330, 690), (330, 708), (430, 708), (430, 732), (330, 732), (330, 750)], (1, .95, .85, .65), 0); s.text('DRIVE THRU', 560, 734, 34, (1, .95, .85, .65), w=0)
    s.glow(700, 640, 620, '#ffca7a', .35, .25); wash(s, '#ff9a7a', .1); s.save(f'{OUT}/map-plains.webp', True)

    s = cutout(42)
    # the tall road sign: one wide perch over the middle
    y = Y(3.45)
    for d in (-1, 1): s.box(X(d*2.4)-19, y+60, 38, Y(.05)-y-60, ['#d8414a', '#8f2430'], 4, 9); s.line([(X(d*2.4)-8, y+260), (X(d*2.4)-8, Y(.1))], 6, '#ff8f86')
    s.box(X(-3.55), y+4, 710, 128, ['#ffd23c', '#ff9d2e'], 14, 10); s.box(X(-3.43), y+18, 686, 100, None, 8, 5, colour='#d8262e')
    for i in range(34): s.oval(X(-3.37)+i*20.4, y+18, 5, 5, '#fff8d8', 2.5, colour='#a8501a'); s.oval(X(-3.37)+i*20.4, y+118, 5, 5, '#fff8d8', 2.5, colour='#a8501a')
    s.text('PLAINS ROAD', X(0), y+93, 72, '#d8262e', '#fff8e0', .16, spread=2)
    s.box(X(-2.75), y+138, 550, 104, ['#fffdf4', '#efe4d0'], 6, 9)
    for k, t in enumerate(('SQUARE BURGERS', 'ROUND TWO FREE')): s.line([(X(-2.65), y+186+k*45), (X(2.65), y+186+k*45)], 2.5, '#b8ab98'); s.text(t, X(0), y+180+k*45, 38, '#2a1c36' if not k else '#c22c33', w=0, spread=5)
    s.box(X(-3.6), y-13, 720, 24, ['#fff0c4', '#e9b45a'], 9, 9)
    # drive-thru menu board on the left, clearance bar on the right
    x, y = X(-7.6), Y(2.3)
    for d in (-1, 1): s.box(x+d*104-11, y+150, 22, Y(.05)-y-150, ['#6d6380', '#3f3752'], 3, 8)
    s.box(x-146, y+6, 292, 164, ['#3f3752', '#241f33'], 12, 9)
    for i, (w, q) in enumerate((('SMASH', '4.99'), ('RAGE', '6.49'), ('ULT', '???'))):
        a = x-132+i*90; s.box(a, y+20, 84, 134, ['#fff6d8', '#ffd58a'], 6, 5); s.text(w, a+42, y+42, 18, '#c22c33', w=0); s.box(a+18, y+58, 48, 12, ['#ffc56b', '#e08f3a'], 6, 3); s.box(a+16, y+71, 52, 7, '#6cc24a', 3, 2); s.box(a+18, y+79, 48, 11, '#7a3d22', 4, 3); s.box(a+18, y+91, 48, 10, '#e9a04a', 5, 3); s.text(q, a+42, y+138, 24, '#2a1c36', w=0)
    s.glow(x, y+90, 220, '#ffdf9a', .35); s.box(x-154, y-12, 308, 26, ['#ff8a6a', '#c2303a'], 9, 9)
    x, y = X(7.5), Y(3)
    for d in (-1, 1): s.box(x+d*150-14, y+16, 28, Y(.05)-y-16, ['#ffd23c', '#e39a20'], 4, 9); s.box(x+d*150-24, Y(.42), 48, 44, ['#8a7f98', '#5c5170'], 5, 8)
    for d in (-1, 1): s.line([(x+d*70, y+18), (x+d*70, y+62)], 6, '#8a7f98')
    s.box(x-104, y+58, 208, 62, ['#ffffff', '#e2dce8'], 8, 8); s.text('CLEARANCE', x, y+84, 23, '#c22c33', w=0, spread=1); s.text('ONE TANK', x, y+110, 23, '#2a1c36', w=0, spread=1)
    s.box(x-192, y-10, 384, 30, ['#ffd23c', '#f0a32a'], 9, 9); s.clip(x-186, y-4, 372, 18); [s.poly([(x-190+i*46, y+16), (x-168+i*46, y+16), (x-150+i*46, y-6), (x-172+i*46, y-6)], '#2a1c36', 0) for i in range(9)]; s.done()
    # drive-thru speaker post and a cone
    x = X(-5.1); s.box(x-10, Y(1.2), 20, 130, '#59506b', 3, 7); s.box(x-46, Y(2.1), 92, 104, ['#4c4460', '#2c2640'], 12, 9); s.box(x-32, Y(1.96), 64, 36, ['#7df0b2', '#2fae78'], 4, 5); [s.line([(x-24, Y(1.46)+k*9), (x+24, Y(1.46)+k*9)], 4, '#8d84a6') for k in range(3)]
    for x in (X(9.95), X(10.6)): s.poly([(x-9, Y(.95)), (x+9, Y(.95)), (x+27, Y(.12)), (x-27, Y(.12))], ['#ff8a3d', '#e2541f'], 7); s.poly([(x-15, Y(.67)), (x+15, Y(.67)), (x+20, Y(.44)), (x-20, Y(.44))], '#fff', 0); s.box(x-36, Y(.16), 72, 13, '#e2541f', 4, 6)
    slab(s, 11.2, '#75607f', '#d9cbbd', '#7a5a52', kerb='#d8262e')
    for i in range(-5, 6): s.poly([(X(i*1.95)-4, Y(.15)), (X(i*1.9)+4, Y(.15)), (X(i*1.9)+7, Y(-.02)), (X(i*1.9)-7, Y(-.02))], '#ffd968', 0)
    cracks(s, 11.2, '#4e3d5c', 18); s.save(f'{OUT}/set-plains.webp')
    s = Ink(540, 290, 1)                                                                # lift: a burger
    s.box(70, 178, 400, 62, ['#e9a04a', '#b5682a'], 28, 11); s.box(50, 142, 440, 44, ['#7a3d22', '#542414'], 18, 10); s.poly([(60, 128), (480, 128), (470, 150), (400, 150), (370, 172), (330, 150), (190, 150), (160, 168), (130, 150), (70, 150)], '#ffcb3d', 8); s.blob([(44, 126), (110, 114), (270, 118), (430, 114), (496, 126), (430, 138), (350, 128), (270, 140), (180, 128), (110, 140)], '#6cc24a', 7)
    s.box(60, 82, 420, 44, ['#ffc56b', '#e08f3a'], 20, 11); [s.oval(a, 98, 7, 4, '#fff3d0', 0) for a in range(110, 450, 44)]; s.save(f'{OUT}/lift-plains.webp')

# ------------------------------------------------------------------ the gas station by the school, before dawn
def gas():
    s = scene(51); sky(s, ['#14224f', '#3a4d92', '#8d7bb8', '#f0a58f'], 0, 520); s.box(0, 515, W, 100, '#24464f', 0, 0)
    for _ in range(70): x, y = s.r.uniform(0, W), s.r.uniform(0, 150); s.oval(x, y, *(2*[s.r.uniform(.8, 2)]), (1, 1, .92, s.r.uniform(.3, .9)), 0)
    for x, y, k in ((300, 210, 60), (1240, 170, 72), (820, 250, 40)): s.cloud(x, y, k, '#b99bc9', '#7a6fae')
    b = '#7c4450'; st = '#b9a3a4'                                                       # the brick building over the road, kept dim so it stays behind the action
    s.box(560, 96, 470, 300, [tone(b, .06), tone(b, -.2)], 0, 5, colour='#3a2a44'); s.box(552, 84, 486, 18, [st, tone(st, -.2)], 0, 4, colour='#3a2a44'); s.box(560, 206, 470, 12, st, 0, 3, colour='#3a2a44')
    s.box(688, 96, 92, 300, ['#6f86ae', '#4a5c88'], 0, 4, colour='#3a2a44'); [s.line([(688, 122+q*26), (780, 122+q*26)], 3, '#3a2a44') for q in range(6)]; [s.line([(711+q*23, 98), (711+q*23, 260)], 3, '#3a2a44') for q in range(3)]
    s.box(1010, 22, 96, 380, [tone(b, .1), tone(b, -.2)], 0, 5, colour='#3a2a44'); [s.box(q, 22, 16, 380, st, 0, 3, colour='#3a2a44') for q in (1006, 1094)]; s.poly([(1000, 26), (1058, 4), (1116, 26)], [st, tone(st, -.2)], 4, colour='#3a2a44'); s.oval(1058, 66, 27, 27, '#f3ead6', 5, colour='#3a2a44'); s.line([(1058, 66), (1058, 48)], 4, '#3a2a44'); s.line([(1058, 66), (1070, 72)], 4, '#3a2a44')
    for q in range(4):
        for k, wx in enumerate((580, 616, 652, 800, 838, 876, 914, 952, 1036, 1066)):
            wy = 118+q*36+(6 if wx > 1000 else 0)
            if wy > 100 and not (wx > 1000 and q == 0): s.box(wx, wy, 20, 24, '#ffd58a' if (k*3+q*5) % 7 == 0 else '#3a3f66', 1, 3, colour='#3a2a44'); s.box(wx+7, wy-5, 6, 5, st, 0, 0)
    for i in range(14): s.tree(i*126-10, 470+(i % 3)*6, 92+(i*41 % 36), ('#2c5a5e', '#33665a', '#28505c')[i % 3], '#2a2440', ink=3, n=8)
    # shop: tan brick, shingled roof, white fascia with stripes
    s.poly([(250, 360), (340, 246), (1210, 246), (1300, 360)], ['#6b5563', '#4a3a4c'], 6); [s.line([(330-j*14, 262+j*18), (1220+j*14, 262+j*18)], 3, '#392c40') for j in range(6)]
    s.brick(290, 350, 970, 236, '#a57a5e', 44, 15); s.box(290, 350, 970, 236, None, 0, 6); s.box(280, 346, 990, 62, ['#ffffff', '#dfe2ec'], 3, 6); s.box(283, 384, 984, 11, '#2f6fd6', 0, 0); s.box(283, 396, 984, 8, '#d8323a', 0, 0)
    for x, w in ((560, 'TRIANGLE'), (1126, 'MART')):                                     # a made-up corner shop with three corners
        s.box(x-122, 336, 244, 62, ['#ff8a2e', '#d8581a'], 10, 6); s.poly([(x-108, 388), (x-84, 346), (x-60, 388)], ['#fff3c4', '#ffd23c'], 5); s.oval(x-84, 374, 5, 5, '#d8581a', 0); s.text(w, x+26, 380, 31 if len(w) > 5 else 40, '#ffffff', w=0, spread=1); s.glow(x, 366, 190, '#ffb070', .4, .5)
    s.box(330, 426, 890, 160, ['#fff6d6', '#ffe0a0', '#e6b06a'], 0, 6)
    for i in range(3): s.box(350+i*92, 446, 80, 124, ['#d8f3ff', '#8cc8ea'], 3, 4); [s.box(357+i*92+k*17, 460+j*36, 12, 26, ('#ff5d5d', '#ffd23c', '#4bbf73', '#5a7bff')[(i+j*2+k) % 4], 3, 2) for j in range(3) for k in range(4)]
    s.box(958, 470, 250, 100, ['#c98d4f', '#8f5a2f'], 2, 4); [s.box(970+k*29, 482+j*44, 22, 32, ('#ffd23c', '#ff8a3d', '#e8323a', '#4bbf73', '#fff')[(k*2+j) % 5], 3, 2) for j in range(2) for k in range(8)]
    s.box(650, 436, 250, 150, '#4a3a4c', 0, 5); s.box(662, 446, 110, 140, ['#fff9e2', '#ffd58a'], 0, 0); s.box(780, 446, 110, 140, ['#fff9e2', '#ffd58a'], 0, 0); s.line([(764, 500), (764, 540)], 6, '#8d95ad'); s.line([(788, 500), (788, 540)], 6, '#8d95ad'); s.box(684, 460, 66, 26, '#d8323a', 4, 3); s.text('24 HRS', 717, 479, 16, '#fff', w=0)
    for x in (320, 510, 930, 1236): s.glow(x, 430, 200, '#ffe9b0', .5)
    # joined onto the shop: a made-up coffee and donut drive-through
    s.c.save(); s.c.translate(78, 0)
    s.poly([(-20, 330), (4, 268), (272, 268), (298, 330)], ['#8c1f2a', '#5a0f18'], 6); s.box(-20, 326, 318, 260, ['#fff3dc', '#efd9b4'], 0, 6); [s.line([(-20, 344+i*20), (296, 344+i*20)], 2, '#d8bd92') for i in range(12)]
    s.box(8, 296, 270, 64, ['#a3222e', '#6a0f1a'], 14, 8); s.text("DOUBLE DOUBLE'S", 143, 324, 25, '#ffffff', '#4a0810', .18); s.text('COFFEE + DONUTS', 143, 349, 17, '#fff3c4', w=0, spread=2); s.glow(143, 328, 210, '#ffb3c9', .4, .5)
    s.c.save(); s.c.translate(143, 238); s.oval(0, 0, 56, 52, ['#e9a75c', '#b87233'], 8)                                                      # the donut on the roof is pleased to see you
    s.blob([(-50, 4), (-44, -30), (-12, -46), (24, -42), (48, -14), (46, 12), (32, 6), (22, 24), (4, 16), (-12, 30), (-28, 14), (-40, 20)], ['#ffb3c9', '#ff7fa6'], 6); s.oval(0, -4, 14, 12, '#3a4d92', 6)
    for a, b, c in ((-34, -14, '#fff'), (-18, -32, '#59d0c0'), (10, -34, '#ffe45c'), (32, -18, '#fff'), (36, 0, '#59d0c0'), (-36, 6, '#ffe45c')): s.line([(a, b), (a+7, b+4)], 5, c)
    for d in (-1, 1): s.oval(d*21, 2, 8, 9, '#fff', 4); s.oval(d*21+1, 4, 3.4, 4.6, INK, 0)
    s.curve((-14, 24), (-6, 34), (6, 34), (14, 24), 5); s.c.restore()
    s.box(120, 384, 150, 104, ['#fff9e2', '#ffd58a'], 3, 7); s.line([(196, 386), (196, 486)], 5, '#8a5a3c'); s.box(108, 484, 176, 16, ['#ffffff', '#d9cbb4'], 4, 6); s.glow(196, 430, 150, '#ffe9b0', .6)
    s.poly([(104, 384), (288, 384), (304, 410), (88, 410)], ['#8c1f2a', '#5a0f18'], 6); [s.poly([(104+i*46, 384), (127+i*46, 384), (115+i*54, 410), (88+i*54, 410)], '#fff3dc', 0) for i in range(4)]
    s.oval(158, 440, 17, 17, '#f0b98f', 5); s.box(138, 454, 40, 34, '#8c1f2a', 8, 5); s.box(140, 420, 36, 12, '#5a0f18', 5, 4); s.line([(172, 466), (212, 474)], 14); s.line([(172, 466), (212, 474)], 7, '#f0b98f'); s.poly([(204, 446), (230, 446), (226, 482), (208, 482)], ['#ffffff', '#e6d8c4'], 5); s.box(202, 440, 30, 9, '#8a5a3c', 3, 4); s.box(207, 458, 20, 11, '#ff7fa6', 0, 0)
    s.box(20, 392, 72, 116, ['#4a3a4c', '#2c2234'], 5, 6); s.text('MENU', 56, 412, 17, '#ffb3c9', w=0)
    for i in range(3): s.oval(36, 430+i*24, 8, 8, ('#ff8fb0', '#8a5a3c', '#ffe08a')[i], 3); s.oval(36, 430+i*24, 2.6, 2.6, '#2c2234', 0); s.line([(52, 430+i*24), (82, 430+i*24)], 4, '#efd9b4')
    s.poly([(20, 540), (92, 540), (92, 530), (122, 548), (92, 566), (92, 556), (20, 556)], '#8c1f2a', 5); s.text('DRIVE-THRU', 206, 556, 22, '#4a0810', w=0)
    s.c.restore()
    # our own mascot, not a real oil company's: a goose who has never once yielded
    s.box(1333, 250, 24, 350, ['#b9bfd2', '#7d859e'], 0, 6)
    s.c.save(); s.c.translate(1345, 160); s.c.scale(.98, .98); s.glow(0, 0, 230, '#8fd0ff', .5); s.oval(0, 0, 122, 122, ['#ffffff', '#d5dbea'], 9)
    for i in range(24): i % 2 == 0 and s.poly([(math.cos(i*math.pi/12)*118, math.sin(i*math.pi/12)*118), (math.cos((i+1)*math.pi/12)*118, math.sin((i+1)*math.pi/12)*118), (math.cos((i+1)*math.pi/12)*102, math.sin((i+1)*math.pi/12)*102), (math.cos(i*math.pi/12)*102, math.sin(i*math.pi/12)*102)], '#1d1830', 0)
    s.oval(0, 0, 101, 101, ['#2fb6a8', '#0f6f78'], 6)
    s.c.save(); s.c.new_path(); s.c.arc(0, 0, 98, 0, 7); s.c.clip()
    s.blob([(-104, 112), (-96, 58), (-54, 40), (-22, 44), (2, 60), (16, 112)], ['#a07a58', '#6d4f39'], 7); [s.curve((-88+i*22, 70), (-80+i*22, 82), (-70+i*22, 82), (-66+i*22, 70), 4, '#4f3828') for i in range(4)]
    s.blob([(-34, 104), (-30, 44), (-34, 2), (-28, -30), (6, -44), (34, -22), (34, 4), (18, 18), (14, 52), (22, 104)], ['#3a3548', '#1d1928'], 7); s.blob([(-22, -4), (0, -8), (18, 6), (12, 24), (-6, 24), (-20, 12)], '#ffffff', 5)
    s.poly([(30, -20), (84, -30), (90, -20), (42, -2)], ['#ffb13d', '#e8821f'], 6); s.poly([(28, 4), (78, 18), (72, 30), (26, 16)], ['#ffb13d', '#e8821f'], 6); s.poly([(34, -2), (70, 12), (34, 10)], '#c0344a', 0)
    s.c.new_path(); s.c.arc(-2, -26, 43, math.pi*.93, math.pi*2.02); s.c.line_to(40, -14); s.c.line_to(-46, -6); s.c.close_path(); s.paint(['#ff6a4d', '#d8262e'], 7); s.poly([(-14, -68), (2, -69), (6, -26), (-12, -22)], '#fff', 0); s.oval(-22, -34, 13, 13, '#fff', 4); s.text('7', -22, -27, 20, '#1d1830', w=0)
    s.box(6, -34, 36, 24, ['#ffe36a', '#f0a32a'], 9, 6); s.oval(26, -21, 5, 6, INK, 0); s.line([(4, -39), (40, -27)], 7)
    s.c.restore(); s.oval(0, 0, 101, 101, None, 6)
    s.box(-92, 84, 184, 48, ['#ffd23c', '#f09a2a'], 10, 8); s.text('HONK GAS', 0, 119, 29, '#1d1830', w=0); s.c.restore()
    s.box(1262, 566, 84, 22, ['#b9b4c6', '#827d98'], 3, 5)                             # a steel fan on a plinth by the corner
    for q in range(11): k = q/10; a = math.radians(158-136*k); s.line([(1304, 568), (1304+math.cos(a)*78, 568-math.sin(a)*(84+20*math.sin(k*math.pi)))], 9, '#2f2a44'); s.line([(1304, 568), (1304+math.cos(a)*78, 568-math.sin(a)*(84+20*math.sin(k*math.pi)))], 4.5, ('#e8ecf6', '#aeb8d2')[q % 2])
    s.line([(1560, 600), (1560, 150)], 13, '#2f2a44'); s.line([(1560, 160), (1480, 160)], 9, '#2f2a44'); s.box(1466, 164, 34, 86, '#e3b02c', 6, 5); [s.oval(1483, 182+k*25, 9, 9, c, 3) for k, c in enumerate(('#ff4b3a', '#5c4a20', '#3c5a30'))]; s.glow(1483, 182, 80, '#ff5a4a', .7)
    s.box(-20, 586, 1640, 22, ['#d8d6e2', '#9793ac'], 0, 5); s.box(-20, 606, 1640, 294, ['#7a7696', '#555277', '#353457'], 0, 0); s.speckle(0, 612, W, 288, ['#8d89a8', '#45426a', '#9b97b3'], 420, 1.5, 4)
    for i in range(-5, 6): s.line([(800+i*170, 608), (800+i*330, 900)], 3, (.2, .18, .35, .5))
    for y in (660, 750): s.line([(0, y), (W, y)], 3, (.2, .18, .35, .5))
    s.glow(790, 630, 620, '#ffe2a2', .5, .26); wash(s, '#2a2f6a', .1); s.save(f'{OUT}/map-gas.webp', True)

    s = cutout(52)
    y = Y(4.6)                                                                          # the canopy: a huge high floor
    for d in (-1, 1): s.box(X(d*2.1)-28, y+80, 56, Y(.05)-y-80, ['#ffffff', '#c9cede'], 4, 9); s.box(X(d*2.1)-28, y+250, 56, 26, '#2f6fd6', 0, 0); s.box(X(d*2.1)-28, y+282, 56, 14, '#d8323a', 0, 0); s.line([(X(d*2.1)-28, y+84), (X(d*2.1)-28, Y(.05))], 9); s.line([(X(d*2.1)+28, y+84), (X(d*2.1)+28, Y(.05))], 9)
    s.poly([(X(-5.8), y+84), (X(5.8), y+84), (X(5.5), y+112), (X(-5.5), y+112)], ['#6f7392', '#9ea3bf'], 8)
    for a in (-4.2, -1.05, 1.05, 4.2): s.box(X(a)-46, y+90, 92, 14, '#fffbe0', 5, 4); s.poly([(X(a)-46, y+112), (X(a)+46, y+112), (X(a)+140, y+390), (X(a)-140, y+390)], [(1, .95, .7, .26), (1, .95, .7, 0)], 0)
    s.box(X(-5.95), y+2, 1190, 84, ['#ffffff', '#dfe3ee'], 10, 10); s.box(X(-5.95)+5, y+46, 1180, 18, '#2f6fd6', 0, 0); s.box(X(-5.95)+5, y+68, 1180, 10, '#d8323a', 0, 0); s.text('GAS  ·  SNACKS  ·  SMASH', X(0), y+37, 25, '#2f6fd6', w=0, spread=5); s.box(X(-6.02), y-13, 1204, 22, ['#eef1f8', '#a3a9bf'], 9, 9)
    # ice freezer on the left, price sign on the right
    x, y = X(-8.4), Y(1.7); s.box(x-108, y+6, 216, 156, ['#ffffff', '#cfe2f2', '#9dbfd8'], 8, 9); [s.box(x+a, y+62, 92, 88, ['#dff3ff', '#8cc4e6'], 5, 6) for a in (-98, 6)]; [s.line([(x+a, y+92), (x+a, y+122)], 7, '#4a6f94') for a in (-14, 16)]
    s.box(x-98, y+16, 196, 40, ['#2f6be0', '#1c46a8'], 5, 5); s.text('ICE', x, y+48, 34, '#fff', w=0, spread=8); [s.poly([(x-104+i*30, y+10), (x-80+i*30, y+10), (x-92+i*30, y+17+i % 3*4)], '#fff', 3) for i in range(8)]; s.box(x-118, y-11, 236, 24, ['#ffffff', '#c3dcee'], 10, 9)
    x, y = X(8.6), Y(3.3); s.box(x-15, y+190, 30, Y(.05)-y-190, ['#b9bfd2', '#7d859e'], 3, 8); s.box(x-112, y+6, 224, 208, ['#f7f8fc', '#cfd4e2'], 10, 9); s.box(x-104, y+12, 208, 52, ['#2f6fd6', '#1f4fa0'], 6, 0); s.text('GAS', x, y+53, 42, '#fff', w=0, spread=6)
    for i, (a, b) in enumerate((('REG', '139.9'), ('PLUS', '154.9'), ('KO', '100%'))): s.text(a, x-98, y+94+i*45, 21, '#3a3350', w=0, align='l'); s.box(x-20, y+72+i*45, 118, 36, '#1a1526', 4, 4); s.text(b, x+39, y+101+i*45, 30, '#ff4b3a' if i < 2 else '#ffd23c', w=0)
    s.glow(x, y+110, 220, '#ffb0a0', .25); s.box(x-124, y-11, 248, 24, ['#ffffff', '#b9bfd2'], 9, 9)
    # the pumps
    for x in (X(-4.2), X(0), X(4.2)):
        t = Y(1.85); s.box(x-86, Y(.24), 172, 22, ['#f3d24a', '#caa01f'], 6, 7); s.box(x-68, t+20, 136, 150, ['#f7f8fc', '#c3c8d8'], 8, 9); s.box(x-52, t+34, 104, 48, '#1a1c30', 5, 5); s.text('42.0', x, t+56, 20, '#ffb03a', w=0); s.text('$ OUCH', x, t+76, 15, '#7df0b2', w=0)
        for i, c in enumerate(('#4bbf73', '#d8323a', '#2f6fd6')): s.box(x-46+i*33, t+92, 26, 22, c, 4, 4)
        s.box(x-52, t+124, 104, 36, ['#2f6fd6', '#1f4fa0'], 4, 4); d = -1 if x < X(0) else 1; s.box(x+d*74-9, t+54, 18, 46, '#2b2740', 5, 6); s.curve((x+d*78, t+96), (x+d*128, t+170), (x+d*100, t+176), (x+d*70, t+150), 9); s.box(x-84, t-11, 168, 34, ['#5a93f0', '#1f4fa0'], 9, 9); s.line([(x-70, t-2), (x+70, t-2)], 4, '#cfe0ff')
    slab(s, 10.2, '#8f8bab', '#c9c6d6', '#6a5a6c', kerb='#2f6fd6')
    for x in range(-9, 10): s.line([(X(x*1.06)+4, Y(.15)), (X(x*1.06)-2, Y(-.03))], 3, '#6a6689')
    s.oval(X(2.4), Y(.05), 86, 8, (.25, .2, .45, .5), 0); s.oval(X(2.4)-14, Y(.06), 40, 4, (.55, .9, 1, .4), 0); s.oval(X(2.4)+22, Y(.045), 26, 3, (1, .6, .9, .4), 0); cracks(s, 10.2, '#625e82', 13)
    x = X(6.6); s.box(x-24, Y(.95), 48, 86, ['#3fae6a', '#1f7443'], 6, 8); s.box(x-30, Y(1.02), 60, 14, '#2c8d53', 5, 6); s.text('TRASH', x, Y(.5), 12, '#fff', w=0); x = X(-6.4); s.box(x-24, Y(.6), 48, 50, ['#5a7bff', '#2f49c4'], 5, 7); s.line([(x+6, Y(.55)), (x+24, Y(1.2))], 7, '#d9a45c'); s.box(x+8, Y(1.3), 40, 12, '#1d1826', 3, 4)
    s.save(f'{OUT}/set-gas.webp')
    s = Ink(540, 290, 1)                                                                # lift: a tire on its side
    s.box(36, 104, 468, 116, ['#4a4560', '#211d30'], 40, 12); [s.line([(70+i*36, 118), (58+i*36, 206)], 7, '#17131f') for i in range(12)]; s.oval(270, 108, 226, 24, ['#5d5876', '#37324a'], 10); s.oval(270, 106, 120, 11, '#c9cede', 7); s.save(f'{OUT}/lift-gas.webp')

# ------------------------------------------------------------------ the mall on Fairview: two floors around a skylit court
def maple(s, x, y, k, fill, ink=5):
    """A maple leaf, k across."""
    half = [(0, -50), (9, -32), (22, -38), (18, -10), (34, -26), (38, -16), (52, -18), (46, -4), (54, 4), (26, 22), (30, 32), (4, 28)]
    s.poly([(x+a*k/100, y+b*k/100) for a, b in half]+[(x-a*k/100, y+b*k/100) for a, b in half[:0:-1]], [tone(fill, .12), tone(fill, -.15)], ink); s.line([(x, y+27*k/100), (x, y+50*k/100)], max(4, ink))
def mall():
    s = scene(71); s.box(0, 0, W, 640, ['#f4efe8', '#e9e0d4', '#ded2c4'], 0, 0)
    # the long glass roof
    s.poly([(380, -10), (1220, -10), (1040, 150), (560, 150)], ['#5fb4f0', '#a8dcfa', '#e4f6ff'], 0); s.cloud(700, 50, 46); s.cloud(960, 84, 34)
    for i in range(9): k = i/8; s.line([(380+840*k, -10), (560+480*k, 150)], 7, '#ffffff'); s.line([(380+840*k, -10), (560+480*k, 150)], 2, '#a9b6c8')
    for q in (0, .34, .62, .84, 1): s.line([(380+180*q, -10+160*q), (1220-180*q, -10+160*q)], 9-3*q, '#ffffff')
    s.poly([(-10, -10), (380, -10), (560, 150), (560, 196), (-10, 126)], ['#efe6da', '#d9cbb9'], 5, colour='#8a7a6c'); s.poly([(1610, -10), (1220, -10), (1040, 150), (1040, 196), (1610, 126)], ['#efe6da', '#d9cbb9'], 5, colour='#8a7a6c')
    for x, y in ((90, 58), (260, 82), (430, 112), (1170, 112), (1340, 82), (1510, 58)): s.oval(x, y, 24, 8, '#fffbe6', 3, colour='#8a7a6c'); s.glow(x, y+20, 130, '#ffe9b8', .6)
    # far end: a department store with its lights on
    s.box(560, 150, 480, 440, ['#f8f3ec', '#e6dbcd'], 0, 5, colour='#8a7a6c'); s.box(590, 176, 420, 66, ['#2c3e66', '#1c2949'], 6, 5); s.text('EVERYTHING ELSE', 800, 222, 38, '#ffffff', w=0, spread=3)
    s.box(610, 262, 380, 80, ['#fff4cf', '#ffdc96'], 0, 5, colour='#8a7a6c'); [s.box(626+i*61, 274, 44, 60, ('#ff8fa6', '#8fd0c4', '#ffd23c', '#a9b8ff', '#ffb38a', '#9be0a6')[i], 20, 3) for i in range(6)]
    # both sides, upstairs then downstairs: made-up shops
    def shop(x0, x1, y0, y1, sign, word, wares, w=30, ink='#fff'):
        s.box(x0, y0, x1-x0, y1-y0, ['#fff6de', '#ffe2a8', '#eab873'], 0, 6); s.box(x0, y0, x1-x0, 46, [tone(sign, .08), tone(sign, -.18)], 0, 6); s.text(word, (x0+x1)/2, y0+35, w, ink, w=0, spread=1)
        n = max(2, int((x1-x0)/62))
        for i in range(n):
            a = x0+(x1-x0)*(i+.5)/n; b = y1-10
            if wares == 'shirt': s.line([(a, b-6), (a, b-34)], 5); s.poly([(a-20, b-72), (a-8, b-80), (a+8, b-80), (a+20, b-72), (a+13, b-58), (a+13, b-28), (a-13, b-28), (a-13, b-58)], ('#ff6a6a', '#4bb3c9', '#ffd23c', '#8b6fe0')[i % 4], 4)
            if wares == 'shoe': [s.box(a-24, b-24-j*30, 48, 5, '#8a5a3c', 0, 3) or s.blob([(a-18, b-26-j*30), (a-18, b-42-j*30), (a-4, b-40-j*30), (a+18, b-30-j*30), (a+18, b-26-j*30)], ('#ff7a3d', '#4bb3c9', '#8bd450')[(i+j) % 3], 3) for j in range(2)]
            if wares == 'phone': s.box(a-13, b-64, 26, 48, '#26233a', 5, 4); s.box(a-9, b-58, 18, 34, ('#7df0ff', '#ff9cc4', '#b6ff8f')[i % 3], 2, 0); [s.line([(a-22+q*11, b-76), (a-22+q*11, b-6)], 4, '#8d95ad') for q in range(5)]
            if wares == 'bear': [s.oval(a+q, b-52, 8, 8, '#c98d5a', 4) for q in (-13, 13)]; s.oval(a, b-18, 19, 18, '#c98d5a', 5); s.oval(a, b-42, 17, 15, '#dba46f', 5); [s.oval(a+q, b-44, 2.4, 2.4, INK, 0) for q in (-6, 6)]
        s.poly([(x0+14, y1-4), (x0+70, y0+50), (x0+96, y0+50), (x0+40, y1-4)], (1, 1, 1, .2), 0)
    shop(-20, 250, 176, 326, '#e8557f', 'SOCK DRAWER', 'shoe', 29); shop(272, 540, 196, 326, '#2f8f86', 'PLAIN TEES', 'shirt', 31)
    shop(1060, 1328, 196, 326, '#5a4fc4', 'PHONE JAIL', 'phone', 31); shop(1350, 1620, 176, 326, '#e8842e', 'BEAR WITH US', 'bear', 27)
    # upper walkway with glass rails
    for x0, x1 in ((-20, 560), (1040, 1620)):
        s.box(x0, 326, x1-x0, 34, ['#ffffff', '#cfc6ba'], 0, 6); s.box(x0, 262, x1-x0, 64, (.75, .92, .98, .38), 0, 0); s.line([(x0, 262), (x1, 262)], 11); s.line([(x0, 262), (x1, 262)], 5, '#d9dfe8'); [s.line([(x, 262), (x, 326)], 5, '#aeb8c6') for x in range(int(x0)+20, int(x1), 90)]
        s.shade([(x0+120, 322), (x0+170, 268), (x0+210, 268), (x0+160, 322)], '#ffffff', .4); s.shade([(x0, 360), (x1, 360), (x1, 384), (x0, 384)], a=.18)
    shop(-20, 210, 372, 584, '#3f7ad0', 'GAME OVER', 'phone', 31); shop(232, 500, 372, 584, '#c0392f', 'PRETZEL LOGIC', 'shirt', 28)
    s.box(240, 420, 252, 158, ['#fff6de', '#eab873'], 0, 0); s.box(240, 512, 252, 68, ['#a86a3a', '#744322'], 0, 6)
    for i in range(4): a = 274+i*61; s.oval(a, 476, 25, 21, None, 13); s.oval(a, 476, 25, 21, None, 8, colour='#c9803a'); s.curve((a-20, 490), (a+4, 480), (a+8, 464), (a+16, 458), 7, '#e09a4e'); s.curve((a+20, 490), (a-4, 480), (a-8, 464), (a-16, 458), 7, '#c9803a')
    shop(1100, 1370, 372, 584, '#4a9a4f', 'JUICE LOOSE', 'shoe', 30); s.box(1108, 420, 254, 158, ['#fff6de', '#eab873'], 0, 0); s.box(1108, 512, 254, 68, ['#ffffff', '#cfd8d0'], 0, 6)
    for i, c in enumerate(('#ff8a2b', '#8bd450', '#ff5d7a', '#ffd23c', '#8b6fe0')): a = 1138+i*49; s.poly([(a-14, 456), (a+14, 456), (a+10, 510), (a-10, 510)], [tone(c, .2), c], 5); s.line([(a+2, 456), (a+9, 434)], 4, '#e8323a')
    shop(1392, 1620, 372, 584, '#26233a', 'KICKS', 'shoe', 31, '#ffd23c')
    # a glass lift in the middle distance and the escalators behind it
    for d in (-1, 1): s.poly([(800+d*58, 584), (800+d*110, 584), (800+d*212, 342), (800+d*160, 342)], ['#c9d0dc', '#8b93a6'], 6); [s.line([(800+d*(62+k*13.5), 574-k*30), (800+d*(108+k*13.5), 574-k*30)], 4, '#6a7186') for k in range(8)]; s.line([(800+d*110, 560), (800+d*214, 314)], 10); s.line([(800+d*110, 560), (800+d*214, 314)], 4, '#e8323a')
    s.box(752, 250, 96, 340, (.72, .9, .98, .55), 6, 7); [s.line([(x, 256), (x, 586)], 4, '#ffffff') for x in (776, 824)]; s.box(748, 396, 104, 108, ['#e8f7ff', '#a9d8ee'], 5, 7); s.box(744, 494, 112, 14, '#c9a24a', 3, 5); s.box(744, 388, 112, 14, '#c9a24a', 3, 5); s.oval(788, 452, 11, 12, '#f0b98f', 4); s.box(776, 464, 24, 32, '#8b6fe0', 6, 4); s.oval(816, 456, 10, 11, '#a9734a', 4); s.box(805, 467, 22, 29, '#ffd23c', 6, 4)
    # floor: big polished tiles that mirror the skylight
    s.box(-10, 584, W+20, 20, ['#ffffff', '#c9beb0'], 0, 5, colour='#8a7a6c'); s.box(0, 602, W, 298, ['#efe5d6', '#dccbb4', '#c4ae94'], 0, 0)
    for i in range(-9, 10): s.line([(800+i*96, 602), (800+i*240, 900)], 3, (.5, .4, .32, .35))
    for y in (632, 674, 732, 812): s.line([(0, y), (W, y)], 3, (.5, .4, .32, .35))
    for i in range(-4, 5): s.poly([(800+i*192-40, 632), (800+i*192+40, 632), (800+i*250+52, 674), (800+i*250-52, 674)], (.75, .36, .3, .22), 0)
    s.glow(800, 640, 480, '#bfe6ff', .55, .3); s.glow(800, 120, 520, '#e4f6ff', .3); wash(s, '#8a7ac0', .07); s.save(f'{OUT}/map-mall.webp', True)

    s = cutout(72)
    # escalator on the left: three steps you can stand on
    a = [(X(-9.4), Y(0)), (X(-9.2), Y(1.1)), (X(-3.2), Y(4.0)), (X(-2.7), Y(3.6)), (X(-7.6), Y(0))]; s.poly(a, ['#a9b1c4', '#6f778e'], 9)
    for q in range(13): x, y = -8.75+q*.44, .3+q*.225; s.line([(X(x), Y(y)), (X(x+.4), Y(y-.35))], 5, '#565e76')
    s.line([(X(-9.35), Y(1.62)), (X(-3.1), Y(4.62))], 22); s.line([(X(-9.35), Y(1.62)), (X(-3.1), Y(4.62))], 12, '#d8433b')
    for px, py in ((-8.1, 1.45), (-5.9, 2.65), (-3.7, 3.85)):
        x, y = X(px), Y(py); s.box(x-126, y+8, 252, 74, ['#dfe4ee', '#9aa2b8'], 7, 9); [s.line([(x-112+i*16, y+24), (x-112+i*16, y+72)], 5, '#7b839a') for i in range(15)]; s.box(x-134, y-10, 268, 26, ['#ffffff', '#c3cad8'], 7, 9); s.line([(x-122, y+9), (x+122, y+9)], 5, '#ffd23c')
    # information kiosk
    x, y = X(.8), Y(2.35); s.box(x-128, Y(1.0), 256, 98, ['#2f8f86', '#1c5f5e'], 10, 9); s.box(x-140, Y(1.12), 280, 24, ['#ffffff', '#d2cabd'], 6, 8); [s.box(x+d*110-9, y+18, 18, Y(1.1)-y-18, ['#c9a24a', '#8f6d28'], 3, 7) for d in (-1, 1)]
    s.oval(x, Y(.48), 32, 32, '#ffffff', 7); s.text('?', x, Y(.33), 42, '#c0392f', w=0); s.box(x-86, Y(1.74), 74, 58, ['#26233a', '#1a1830'], 5, 6); s.text('YOU ARE', x-49, Y(1.52), 13, '#7df0ff', w=0); s.text('HERE. SORRY.', x-49, Y(1.34), 9.5, '#ffd23c', w=0); s.box(x+20, Y(1.5), 30, 36, '#ff9cc4', 3, 5); s.box(x+56, Y(1.42), 26, 28, '#ffd23c', 3, 5)
    s.poly([(x-160, y+44), (x+160, y+44), (x+144, y+4), (x-144, y+4)], ['#d8433b', '#a1282b'], 8); s.text('LOST? SAME.', x, y+36, 27, '#ffffff', w=0, spread=1); s.box(x-152, y-11, 304, 22, ['#ff8a7a', '#c0392f'], 8, 9)
    # upstairs landing on the right, glass rail and all
    x, y = X(6.5), Y(3.7)
    for d in (-1, 1): s.box(x+d*188-17, y+40, 34, Y(.05)-y-40, ['#fffaf2', '#d2c5b4'], 4, 9); s.box(x+d*188-25, y+44, 50, 22, '#c9a24a', 4, 7); s.box(x+d*188-25, Y(.3), 50, 24, '#c9a24a', 4, 7)
    s.box(x-262, y+4, 524, 48, ['#fffaf2', '#cfc3b3'], 6, 9); s.line([(x-250, y+30), (x+250, y+30)], 5, '#c9a24a'); s.box(x-136, y+66, 272, 74, ['#5a4fc4', '#3b338f'], 8, 8); [s.line([(x+d*96, y+52), (x+d*96, y+68)], 7) for d in (-1, 1)]; s.text('FOOD COURT', x, y+103, 33, '#ffffff', w=0, spread=1); s.text('OF APPEALS', x, y+128, 19, '#ffd23c', w=0, spread=3); s.box(x-268, y-11, 536, 24, ['#ffffff', '#d9d0c4'], 8, 9)
    # hanging sign: the high perch
    x, y = X(.8), Y(6)
    for d in (-1, 1): [s.line([(x+d*160, y-8-k*24), (x+d*160, y-26-k*24)], 7, rgb('#8a7a6c', max(0, 1-k/11))) for k in range(11)]
    s.box(x-216, y+6, 432, 96, ['#7c2233', '#56142a'], 12, 10); maple(s, x-162, y+52, 74, '#ff7a3d'); maple(s, x+162, y+52, 74, '#ffb52e'); s.text('MAPLEVIEW', x, y+56, 41, '#fff3dc', w=0, spread=1); s.text('CENTRE COURT', x, y+86, 22, '#ffb98a', w=0, spread=3); s.box(x-226, y-12, 452, 26, ['#ffd9a0', '#d99a57'], 9, 9)
    # planter bench and a mall cop's ride
    x = X(3.55); s.blob([(x-60, Y(.62)), (x-72, Y(1.12)), (x-34, Y(1.46)), (x+4, Y(1.62)), (x+42, Y(1.4)), (x+72, Y(1.08)), (x+58, Y(.62))], ['#5fae5a', '#35763f'], 8); [s.curve((x+a, Y(.7)), (x+a*1.2, Y(1)), (x+a*1.4, Y(1.1)), (x+a*1.5, Y(1.28)), 4, '#a4dc84') for a in (-30, -8, 16, 34)]; s.box(x-84, Y(.64), 168, 58, ['#fffaf2', '#cdbfae'], 8, 9); s.line([(x-70, Y(.36)), (x+70, Y(.36))], 5, '#c9a24a')
    x = X(9.35); s.line([(x+8, Y(.3)), (x+30, Y(1.7))], 13); s.line([(x+8, Y(.3)), (x+30, Y(1.7))], 6, '#c9d0dc'); s.line([(x+8, Y(1.74)), (x+46, Y(1.68))], 14); s.box(x-46, Y(.36), 92, 20, ['#3f7ad0', '#23509a'], 6, 7); s.oval(x, Y(.2), 27, 27, ['#4a4560', '#211d30'], 7); s.oval(x, Y(.2), 11, 11, '#c9d0dc', 5); s.box(x-4, Y(1.2), 44, 26, '#ffffff', 4, 5); s.text('MALL COP', x+18, Y(1.02), 8, '#c0392f', w=0)
    slab(s, 10.4, '#eadcc8', '#ffffff', '#a99a8c', edge='#fff8ea', kerb='#c0392f')
    for i in range(-10, 11): s.line([(X(i*.99), Y(.16)), (X(i*1.03), Y(-.03))], 4, '#b7a48c')
    for i in range(-5, 5): s.poly([(X(i*1.98), Y(.155)), (X((i+.5)*1.98), Y(.155)), (X((i+.5)*2.06), Y(-.02)), (X(i*2.06), Y(-.02))], (.78, .3, .26, .4), 0)
    s.save(f'{OUT}/set-mall.webp')
    s = Ink(540, 290, 1)                                                                # lift: a shopping bag on its side
    s.box(60, 92, 400, 150, ['#ff9cc4', '#e8557f'], 10, 11); s.box(60, 92, 46, 150, ['#ffd0e0', '#ff8fb0'], 6, 8); [s.curve((62, 126+q), (6, 120+q), (6, 210+q), (62, 204+q), 8, '#7c2233') for q in (0,)]; s.text('NO REFUNDS', 288, 184, 42, '#ffffff', w=0); s.save(f'{OUT}/lift-mall.webp')

# ------------------------------------------------------------------ the shawarma place across from the mall
def shawarma():
    s = scene(81); sky(s, ['#1b1a4a', '#5a2f78', '#c8506e', '#ff9d62'], 0, 500)
    for _ in range(60): x, y = s.r.uniform(0, W), s.r.uniform(0, 130); s.oval(x, y, *(2*[s.r.uniform(.8, 2.2)]), (1, .97, .9, s.r.uniform(.3, .9)), 0)
    for x, y, k in ((220, 150, 58), (1380, 120, 70)): s.cloud(x, y, k, '#f08f8f', '#8a4a86')
    for i in range(14): s.tree(i*126-10, 400+(i % 3)*6, 78+(i*37 % 30), ('#2e4a5a', '#36566a', '#2a4456')[i % 3], '#241c3a', ink=3, n=7)
    # an ordinary little plaza: flat roof, beige stucco, sign band
    s.box(-20, 176, 1640, 440, ['#d9bd9a', '#c2a07c'], 0, 6); s.box(-30, 160, 1660, 26, ['#8a6a58', '#5f4640'], 0, 6); s.speckle(0, 190, W, 180, ['#e6cdac', '#b8966f'], 260, 1, 3)
    for x in (300, 1300): s.box(x-14, 186, 28, 430, ['#b08a68', '#8a6650'], 0, 5)
    s.box(0, 236, 272, 88, ['#4a6f8a', '#2f4a62'], 6, 6); s.text('LAUNDROMAT', 136, 292, 34, '#dff1ff', w=0); s.box(1318, 226, 310, 104, ['#ffd23c', '#f0a32a'], 8, 7); s.oval(1366, 278, 33, 33, ['#3fa04a', '#1f6b33'], 6); s.text('$1', 1366, 292, 37, '#ffffff', w=0); s.text('BUCK STOPS', 1512, 272, 32, '#1f6b33', w=0); s.text('HERE', 1512, 308, 32, '#1f6b33', w=0, spread=4)
    for x0 in (26, 1350):
        s.box(x0, 356, 226, 232, ['#3a3f66', '#22243f'], 2, 6); s.line([(x0+113, 356), (x0+113, 588)], 6)
    for i in range(3): s.oval(66+i*74, 520, 29, 29, ['#eef1f5', '#a9b1c4'], 5); s.oval(66+i*74, 520, 18, 18, ['#7fb4d8', '#3f6f9a'], 4)
    s.box(1350, 356, 226, 232, ['#fff6de', '#ffe2a8', '#eab873'], 2, 6)                    # everything a dollar could want
    for j in range(3):
        s.box(1358, 424+j*56, 210, 8, '#a8703c', 1, 4)
        for i in range(6):
            x, c = 1374+i*34, ('#ff5d7a', '#4bb3c9', '#8bd450', '#ffd23c', '#8b6fe0', '#ff8a3d')[(i*2+j) % 6]; y = 424+j*56
            if (i+j) % 3 == 0: s.oval(x, y-15, 12, 14, c, 4); s.line([(x, y-29), (x, y-38)], 3)
            elif (i+j) % 3 == 1: s.box(x-11, y-30, 22, 30, c, 3, 4); s.box(x-7, y-22, 14, 9, '#ffffff', 1, 0)
            else: s.poly([(x-11, y-24), (x+11, y-24), (x+7, y), (x-7, y)], c, 4); s.box(x-3, y-36, 6, 13, '#ffffff', 2, 3)
    for i, (t, a) in enumerate((('$1', -.12), ('ALSO $1', .06), ('$4', -.05))): s.c.save(); s.c.translate(1392+i*72, 384); s.c.rotate(a); s.box(-31, -17, 62, 32, '#ffffff', 4, 4); s.text(t, 0, 8, 23 if len(t) < 4 else 14, '#d8323a', w=0); s.c.restore()
    s.line([(1463, 400), (1463, 588)], 6)
    # the star of the block
    s.box(326, 206, 948, 130, ['#2a2126', '#120c10'], 14, 9); s.box(338, 218, 924, 106, None, 10, 5, colour='#d8262e')
    for i in range(38): s.oval(350+i*24.4, 218, 5, 5, '#fff8d8', 2.5, colour='#a8501a'); s.oval(350+i*24.4, 324, 5, 5, '#fff8d8', 2.5, colour='#a8501a')
    s.text('SHAWARMA', 650, 280, 74, '#ffffff', '#8c1820', .16, spread=3); s.text('BIG BOSS', 650, 314, 28, '#ff4a40', w=0, spread=9); s.glow(640, 270, 420, '#ff9a7a', .3, .4)
    # an invented mascot: a spit of shawarma who runs the whole operation
    s.c.save(); s.c.translate(1096, 214); s.c.scale(1.02, 1.02); s.glow(0, 0, 230, '#ffd98a', .6)
    s.poly([(math.cos(i*math.pi/14)*(150 if i % 2 else 118), 6+math.sin(i*math.pi/14)*(136 if i % 2 else 108)) for i in range(28)], ['#ffe38a', '#ff9d2e'], 7); s.line([(0, -124), (0, 104)], 15); s.line([(0, -124), (0, 104)], 7, '#d9dfe8')
    s.poly([(-22, -104), (22, -104), (26, -84), (-26, -84)], ['#ffe9a8', '#f0b53c'], 6); s.oval(0, -112, 15, 13, '#d8433b', 6)                       # onion and tomato up top
    s.blob([(-66, -74), (0, -88), (66, -74), (62, -40), (54, 0), (44, 44), (30, 74), (0, 82), (-30, 74), (-44, 44), (-54, 0), (-62, -40)], ['#d98a4a', '#b5602c', '#8a4020'], 8)
    for y, w in ((-58, 60), (-22, 52), (52, 34), (68, 26)): s.curve((-w, y), (-w*.4, y+10), (w*.4, y-6), (w, y+4), 5, '#6e2f18')
    for a, b in ((-40, -66), (22, -70), (46, -50), (-48, 6), (42, 18)): s.curve((a-9, b), (a-3, b-5), (a+4, b-3), (a+9, b+2), 5, '#f3b77a')
    s.poly([(-50, 14), (50, 14), (38, 58), (0, 70), (-38, 58)], ['#26304f', '#141a30'], 7); s.poly([(-16, 14), (16, 14), (0, 56)], '#ffffff', 5); s.poly([(-6, 16), (6, 16), (9, 44), (0, 54), (-9, 44)], '#d8262e', 4)      # the suit
    for d in (-1, 1): s.line([(d*48, 26), (d*86, 44), (d*(104 if d > 0 else 82), 12)], 19); s.line([(d*48, 26), (d*86, 44), (d*(104 if d > 0 else 82), 12)], 9, '#26304f'); s.oval(d*(105 if d > 0 else 82), 4, 14, 13, '#d98a4a', 6)
    s.line([(108, 4), (120, -62)], 8); s.poly([(112, -20), (134, -18), (130, -96), (120, -88)], ['#f3f6fb', '#aeb8c8'], 6)                                 # carving knife
    for d in (-1, 1): s.oval(d*20, -30, 14, 13, '#fff', 5); s.oval(d*20-3, -27, 5.5, 6, INK, 0); s.line([(d*38, -52), (d*8, -42)], 9)
    s.blob([(-24, -8), (-8, -16), (0, -11), (8, -16), (24, -8), (34, -14), (24, 2), (6, -2), (0, -5), (-6, -2), (-24, 2), (-34, -14)], '#3a1c10', 4); s.curve((-12, 6), (-4, 11), (6, 10), (14, 3), 5); s.c.restore()
    # window: two spits turning, a counter, and the sign that makes this place
    s.box(336, 352, 930, 248, '#3a2a30', 3, 7); s.box(350, 366, 902, 226, ['#fff3cf', '#ffd98f', '#eea759'], 0, 0); s.box(350, 366, 902, 34, ['#ffffff', '#dfeee4'], 0, 4); [s.box(350+i*41, 366, 20, 34, '#c4232b', 0, 0) for i in range(22)]
    for x in (450, 566):
        s.box(x-46, 408, 92, 116, ['#c9d0dc', '#8b93a6'], 4, 6); s.box(x-38, 416, 76, 98, ['#ff8a3d', '#d8431f'], 2, 0); s.glow(x, 466, 90, '#ffb14a', .8); s.line([(x, 410), (x, 522)], 6, '#d9dfe8'); s.poly([(x-27, 422), (x+27, 422), (x+15, 506), (x-15, 506)], ['#d98a4a', '#8a4020'], 5); [s.line([(x-24+k*3, 436+k*17), (x+24-k*3, 440+k*17)], 3.5, '#6e2f18') for k in range(4)]
    s.box(350, 524, 560, 70, ['#ffffff', '#c9d6cd'], 0, 6); [s.box(366+i*60, 534, 46, 22, c, 4, 4) for i, c in enumerate(('#8bd450', '#d8433b', '#fff6dd', '#b48bd8', '#ffd23c', '#5fae5a', '#ff9cc4', '#fff6dd', '#8a5a3c'))]
    s.box(664, 412, 236, 98, ['#1e1a1e', '#0f0c10'], 4, 6)
    for i, (w, q) in enumerate((('WRAP', '9'), ('PLATE', '15'), ('GARLIC', 'FREE'), ('EXTRA GARLIC', 'YES'))): s.text(w, 676, 434+i*21, 16, '#e9f5ee', w=0, align='l'); s.text(q, 868, 434+i*21, 16, '#ffd23c', w=0)
    s.box(930, 416, 176, 128, ['#fffdf4', '#f1e4c6'], 4, 6); s.text("CAN'T PAY?", 1018, 452, 25, '#c0392f', w=0); s.text('EAT ANYWAY.', 1018, 484, 23, '#8c1820', w=0); s.blob([(1018, 530), (996, 512), (998, 498), (1010, 496), (1018, 504), (1026, 496), (1038, 498), (1040, 512)], '#d8433b', 4)
    s.box(1126, 408, 118, 192, '#3a2a30', 2, 6); s.box(1138, 420, 94, 180, ['#fff3cf', '#eea759'], 0, 0); s.line([(1150, 500), (1150, 540)], 7, '#c9d0dc'); s.box(1152, 436, 66, 32, '#d8433b', 5, 4); s.text('OPEN', 1185, 459, 19, '#fff', w=0); s.glow(1185, 452, 70, '#ff6a5a', .6)
    s.shade([(370, 590), (480, 400), (540, 400), (430, 590)], '#ffffff', .15); s.shade([(900, 590), (1010, 400), (1040, 400), (930, 590)], '#ffffff', .15)
    for x in (300, 1300): s.box(x-9, 330, 18, 24, '#2a2230', 3, 4); s.glow(x, 360, 160, '#ffbe62', .6, 1.2)
    s.box(-20, 600, 1640, 26, ['#e4d6c4', '#a8968a'], 0, 5); s.box(-20, 624, 1640, 276, ['#5a4a66', '#3d3150', '#2a2140'], 0, 0); s.speckle(0, 632, W, 260, ['#6a5a76', '#33284a', '#7c6a86'], 420, 1.5, 4)
    for i in range(-7, 8): s.poly([(800+i*128-3, 636), (800+i*128+3, 636), (800+i*215+7, 800), (800+i*215-7, 800)], (.98, .93, .8, .7), 0)
    s.glow(800, 650, 560, '#ffd08a', .5, .28); wash(s, '#5a1f5a', .1); s.save(f'{OUT}/map-shawarma.webp', True)

    s = cutout(82)
    # a man-high spit, off duty: its top plate is the high ground
    x, y = X(0), Y(5.1)
    s.box(x-20, y+16, 40, Y(.1)-y-16, ['#e6ebf3', '#9aa2b8'], 4, 9)
    s.blob([(x-150, y+84), (x, y+62), (x+150, y+84), (x+146, y+150), (x+122, y+230), (x+96, y+300), (x+58, y+356), (x, y+370), (x-58, y+356), (x-96, y+300), (x-122, y+230), (x-146, y+150)], ['#e09a55', '#bd6930', '#8a4020'], 10)
    for k in range(8): w = 140-k*13; q = y+112+k*31; s.curve((x-w, q), (x-w*.4, q+18), (x+w*.35, q-8), (x+w, q+8), 6, '#6e2f18')
    for _ in range(24): k = s.r.random(); w = 120-k*78; a, b = x+s.r.uniform(-w, w), y+100+k*230; s.curve((a-14, b), (a-5, b-7), (a+6, b-4), (a+14, b+3), 6, s.r.choice(('#f3b77a', '#d98a4a', '#5a2512')))
    s.poly([(x-96, y+66), (x+96, y+66), (x+84, y+40), (x-84, y+40)], ['#ffe9b8', '#efc05a'], 8); s.box(x-120, y+350+12, 240, 26, ['#e6ebf3', '#8b93a6'], 10, 9); s.box(x-86, Y(.62), 172, 60, ['#c9d0dc', '#7b839a'], 8, 9); s.oval(x-40, Y(.32), 10, 10, '#ff5a3a', 5); s.oval(x, Y(.32), 10, 10, '#ffd23c', 5); s.oval(x+40, Y(.32), 10, 10, '#4bbf73', 5)
    for d in (-1, 1): s.glow(x+d*150, y+220, 130, '#ff8a3d', .35)
    s.box(x-206, y+8, 412, 34, ['#d9dfe8', '#8b93a6'], 10, 8); s.box(x-216, y-12, 432, 26, ['#ffffff', '#b9c1d0'], 9, 9)
    # stack of pickle buckets and a pita tower
    x, y = X(-6.9), Y(2.2)
    for k, (w, t, c, word) in enumerate(((124, .06, '#3f9a55', 'PICKLES'), (112, 1.12, '#e0559a', 'TURNIPS'))): b0 = Y(t); s.poly([(x-w, b0-104), (x+w, b0-104), (x+w-14, b0), (x-w+14, b0)], [tone(c, .12), tone(c, -.22)], 9); s.box(x-w-8, b0-110, 2*w+16, 22, ['#ffffff', '#cfd6e0'], 6, 8); s.box(x-70, b0-74, 140, 42, '#fff6dd', 5, 5); s.text(word, x, b0-44, 27, tone(c, -.35), w=0)
    s.box(x-128, y-11, 256, 24, ['#ffffff', '#cfd6e0'], 9, 9)
    x, y = X(-3.55), Y(3.55); s.line([(x, y+20), (x, Y(.08))], 26); s.line([(x, y+20), (x, Y(.08))], 13, '#8c1820'); s.box(x-54, Y(.24), 108, 20, ['#b02a32', '#8c1820'], 8, 8)                    # patio umbrella
    s.poly([(x-120, y-4), (x+120, y-4), (x+158, y+66), (x-158, y+66)], ['#d8323a', '#9a1c26'], 9); [s.poly([(x+a*.76, y-2), (x+(a+52)*.76, y-2), (x+a+52, y+64), (x+a, y+64)], '#fff6dd', 0) for a in (-130, -26, 78)]; [s.poly([(x-156+i*39, y+66), (x-117+i*39, y+66), (x-136+i*39, y+84)], '#ffd23c', 5) for i in range(8)]; s.poly([(x-120, y-4), (x+120, y-4), (x+158, y+66), (x-158, y+66)], None, 9); s.box(x-128, y-11, 256, 22, ['#ff9a8a', '#d8323a'], 8, 9)
    s.box(x-104, Y(1.12), 208, 20, ['#ffffff', '#cfd6d0'], 6, 7); s.poly([(x+34, Y(1.12)), (x+44, Y(1.62)), (x+82, Y(1.7)), (x+88, Y(1.12))], ['#f0d3a0', '#c99a5a'], 6); s.blob([(x+42, Y(1.6)), (x+50, Y(1.82)), (x+66, Y(1.76)), (x+80, Y(1.86)), (x+86, Y(1.66))], '#8bd450', 5); s.oval(x-52, Y(1.18), 34, 9, '#fff', 5); s.blob([(x-78, Y(1.2)), (x-66, Y(1.42)), (x-46, Y(1.46)), (x-28, Y(1.2))], '#fff6dd', 5)
    # delivery scooter's box and menu sandwich board
    x, y = X(3.7), Y(2.0); s.oval(x-84, Y(.34), 36, 36, ['#4a4560', '#211d30'], 8); s.oval(x+92, Y(.34), 36, 36, ['#4a4560', '#211d30'], 8); [s.oval(x+a, Y(.34), 14, 14, '#c9d0dc', 5) for a in (-84, 92)]
    s.blob([(x-112, Y(.5)), (x-106, Y(.98)), (x-10, Y(1.0)), (x+14, Y(.5)), (x+62, Y(.46)), (x+84, Y(1.6)), (x+110, Y(1.66)), (x+112, Y(.72)), (x+70, Y(.26)), (x-60, Y(.26))], ['#ff6a4d', '#c0302a'], 9); s.line([(x+92, Y(1.6)), (x+80, Y(1.98)), (x+52, Y(1.9))], 12); s.oval(x+114, Y(1.42), 13, 12, '#fff6c4', 6)
    s.box(x-124, y+4, 176, 100, ['#c4232b', '#8c1820'], 8, 9); s.text('HOT + LATE', x-36, y+48, 24, '#ffffff', w=0); s.text('SHAWARMA BIG BOSS', x-36, y+76, 14, '#ffd23c', w=0); s.box(x-132, y-11, 194, 22, ['#ffd23c', '#e09a20'], 8, 9)
    x, y = X(7.4), Y(3.5)                                                               # the plaza sign
    for d in (-1, 1): s.box(x+d*150-13, y+20, 26, Y(.05)-y-20, ['#a98a72', '#6e5344'], 4, 9)
    s.box(x-186, y+6, 372, 214, ['#fff6e4', '#e4d2b4'], 8, 10)
    for i, (w, c, k) in enumerate((('SHAWARMA BIG BOSS', '#2a2126', '#ffffff'), ('LAUNDROMAT', '#3f6f9a', '#ffffff'), ('BUCK STOPS HERE', '#2f8a3f', '#ffe45c'), ('PARKING: GOOD LUCK', '#fffdf4', '#c0392f'))): s.box(x-174, y+18+i*50, 348, 44, [tone(c, .08), tone(c, -.12)] if i < 3 else c, 4, 5); s.text(w, x, y+49+i*50, 27, k, w=0)
    s.box(x-198, y-12, 396, 24, ['#d9b38c', '#8a6650'], 9, 9)
    slab(s, 10, '#6e5c78', '#d9c8b8', '#6e4c50', kerb='#c4232b')
    for i in range(-5, 6): s.poly([(X(i*1.75)-4, Y(.15)), (X(i*1.72)+4, Y(.15)), (X(i*1.72)+7, Y(-.02)), (X(i*1.72)-7, Y(-.02))], '#fff0c4', 0)
    cracks(s, 10, '#4a3a58', 15); x = X(9.35); s.poly([(x-9, Y(.95)), (x+9, Y(.95)), (x+27, Y(.12)), (x-27, Y(.12))], ['#ff8a3d', '#e2541f'], 7); s.poly([(x-15, Y(.67)), (x+15, Y(.67)), (x+20, Y(.44)), (x-20, Y(.44))], '#fff', 0)
    s.save(f'{OUT}/set-shawarma.webp')
    s = Ink(540, 290, 1)                                                                # lift: a wrap
    s.blob([(40, 160), (70, 104), (200, 88), (400, 92), (500, 120), (506, 190), (400, 224), (180, 226), (70, 212)], ['#f8dfae', '#dcae6a', '#b98444'], 11); [s.oval(a, b, 12, 6, '#b5783a', 0) for a, b in ((180, 120), (260, 108), (330, 134), (240, 160), (420, 124))]
    s.poly([(60, 98), (300, 82), (276, 232), (66, 222)], ['#ffffff', '#d4dbe4'], 9); [s.poly([(84+i*62, 100-i*4), (108+i*62, 98-i*4), (100+i*62, 226), (78+i*62, 224)], '#c4232b', 0) for i in range(4)]; s.blob([(484, 122), (524, 108), (530, 140), (522, 170), (532, 196), (492, 194)], ['#8bd450', '#4a9a3a'], 8); s.save(f'{OUT}/lift-shawarma.webp')

# ------------------------------------------------------------------ the train station: Aldershot's towers and bridge, Oakville's big garage
def stopsign(s, x, y, r, ink=6, word='STOP'):
    a = [(x+math.cos(math.pi/8+i*math.pi/4)*r, y+math.sin(math.pi/8+i*math.pi/4)*r) for i in range(8)]; s.poly(a, ['#ff9a3c', '#e8641f'], ink); s.poly([(x+(p-x)*.84, y+(q-y)*.84) for p, q in a], None, max(2, ink*.5), colour='#fff3dc'); s.text(word, x, y+r*.24, r*.62, '#ffffff', w=0)
def coach(s, x, y, w, h, cab=0):
    """A double-decker carriage in the made-up line's green and cream."""
    s.poly([(x, y+h*.2), (x+w*.06, y), (x+w*.94, y), (x+w, y+h*.2), (x+w, y+h*.8), (x+w*.94, y+h), (x+w*.06, y+h), (x, y+h*.8)] if not cab else [(x, y+h*.2), (x+w*.06, y), (x+w*.8, y), (x+w, y+h*.5), (x+w*1.01, y+h), (x+w*.04, y+h), (x, y+h*.8)], ['#fff6e4', '#efdcc0'], 7)
    s.clip(x+4, y+h*.3, w-8 if not cab else w*.985, h*.4); s.box(x, y+h*.34, w*1.02, h*.32, ['#2f8f4a', '#1c6333'], 0, 0); s.box(x, y+h*.34, w*1.02, 6, '#ff9a3c', 0, 0); s.box(x, y+h*.63, w*1.02, 6, '#ff9a3c', 0, 0); s.done()
    n = int(w/74)
    for i in range(n):
        a = x+w*.09+i*(w*.83/n)
        if cab and a > x+w*.74: continue
        for q, k in ((.09, .19), (.7, .17)):
            s.box(a, y+h*q, w*.83/n-14, h*k, ['#6f8fb8', '#33486e'], 6, 4); s.poly([(a+8, y+h*(q+k)-2), (a+18, y+h*q+3), (a+28, y+h*q+3), (a+18, y+h*(q+k)-2)], (1, 1, 1, .3), 0)
            if (i*3+int(q*10)) % 5 == 0: hx, hy = a+(w*.83/n-14)*.6, y+h*(q+k)-3; s.clip(a, y+h*q, w*.83/n-14, h*k); s.oval(hx, hy-9, 7, 8, '#e9b083', 3); s.box(hx-11, hy-3, 22, 14, ('#ff6a6a', '#4bb3c9', '#ffd23c')[i % 3], 6, 3); s.done()
    if cab: s.poly([(x+w*.79, y+h*.1), (x+w*.96, y+h*.46), (x+w*.79, y+h*.46)], ['#8fb4d8', '#3f5a84'], 6); s.oval(x+w*.955, y+h*.82, 11, 9, '#fff6c4', 5); s.glow(x+w*.97, y+h*.82, 80, '#ffe9a0', .6)
    for a in (.17, .27, .73, .83): s.oval(x+w*a, y+h+9, 15, 15, '#3a3448', 5); s.oval(x+w*a, y+h+9, 5, 5, '#a9b0c4', 0)
def train():
    s = scene(91); sky(s, ['#4fa0e0', '#9fd0f0', '#e4f1f5', '#ffe9cf'], 0, 480)
    for x, y, k in ((240, 80, 58), (720, 56, 70), (1330, 96, 62)): s.cloud(x, y, k, under='#c9dbea')
    s.poly([(0, 330), (0, 250), (260, 214), (560, 238), (900, 206), (1240, 232), (1600, 200), (1600, 330)], ['#6f9a86', '#5a8674'], 0)             # the escarpment
    for i in range(15): s.tree(i*116-10, 350+(i % 3)*5, 54+(i*37 % 24), ('#4f8f52', '#5f9a4a', '#46804f')[i % 3], ink=3, n=7)
    # parking garage: four decks of people who left at 5:40
    s.box(1010, 176, 610, 236, ['#d9d3c9', '#b3aca2'], 0, 6)
    for j in range(4):
        y = 186+j*56; s.box(1010, y+14, 610, 30, ['#4a4658', '#2f2c3d'], 0, 4)
        for i in range(8):
            if (i*5+j*3) % 7 != 0: a = 1030+i*74; c = ('#d8433b', '#3f6fd0', '#f3ead6', '#6a7a4a', '#ffb52e')[(i+j*2) % 5]; s.blob([(a, y+44), (a+2, y+34), (a+12, y+32), (a+20, y+22), (a+38, y+22), (a+46, y+32), (a+56, y+35), (a+57, y+44)], c, 3)
        s.box(1010, y+42, 610, 13, ['#efeae0', '#c4bcb0'], 0, 4)
    for x in (1010, 1206, 1402, 1598): s.box(x-9, 176, 18, 236, ['#efeae0', '#c4bcb0'], 0, 4)
    s.box(1200, 122, 150, 58, ['#2f8f4a', '#1c6333'], 6, 6); s.text('PARKING', 1275, 150, 27, '#ffffff', w=0); s.text('FULL SINCE 1998', 1275, 170, 14, '#ffd9a0', w=0)
    # two glass stair towers and the footbridge between them
    for x in (150, 830):
        s.box(x, 92, 132, 322, ['#e9e4da', '#c0b8ac'], 0, 7); s.box(x+14, 112, 104, 290, ['#bfe3f2', '#7fb0cc'], 0, 5); [s.line([(x+14, 112+q*58), (x+118, 112+q*58)], 5, '#e9e4da') for q in range(1, 5)]; s.line([(x+66, 112), (x+66, 402)], 5, '#e9e4da')
        [s.line([(x+18, 396-q*58), (x+62, 348-q*58)], 6, '#7a6f8a') or s.line([(x+70, 348-q*58+29), (x+114, 348-q*58)], 6, '#7a6f8a') for q in range(4)]; s.box(x-10, 78, 152, 20, ['#2f8f4a', '#1c6333'], 4, 6)
    stopsign(s, 216, 46, 38); stopsign(s, 896, 46, 38)
    s.box(280, 122, 552, 84, ['#cfe9f4', '#93c0d8'], 0, 7); s.box(272, 112, 568, 16, ['#f3efe6', '#c9c1b5'], 3, 6); s.box(272, 200, 568, 20, ['#f3efe6', '#b9b1a5'], 3, 6); [s.line([(280+i*46, 128), (280+i*46, 200)], 4, '#f3efe6') for i in range(1, 12)]
    for i, (a, c) in enumerate(((340, '#ff6a6a'), (470, '#4bb3c9'), (520, '#ffd23c'), (700, '#8b6fe0'))): s.oval(a, 160, 9, 10, '#e9b083', 4); s.box(a-11, 170, 22, 28, c, 7, 4)
    s.poly([(300, 198), (360, 130), (392, 130), (332, 198)], (1, 1, 1, .3), 0); s.poly([(610, 198), (670, 130), (690, 130), (630, 198)], (1, 1, 1, .3), 0)
    # the train itself, stopped, as promised
    s.box(-20, 566, 1640, 40, ['#8f8690', '#6a616e'], 0, 0); s.speckle(0, 568, W, 36, ['#a39aa3', '#574f5c', '#b9b0b8'], 420, 2, 5); s.line([(0, 562), (W, 562)], 9); s.line([(0, 562), (W, 562)], 4, '#c9ced9')
    for x in (-250, 208, 666): coach(s, x, 384, 444, 164)
    coach(s, 1124, 384, 420, 164, 1); stopsign(s, 430, 466, 38, 5); stopsign(s, 888, 466, 38, 5); [s.box(x, 520, 16, 12, '#3a3448', 2, 4) for x in (194, 652, 1110)]
    s.box(1252, 452, 150, 30, '#1c1626', 4, 4); s.text('NOT IN SERVICE', 1327, 473, 16, '#ffb52e', w=0)
    # the near platform
    s.box(-20, 600, 1640, 300, ['#d9d2c8', '#bfb6aa', '#a0968a'], 0, 0); s.box(-20, 598, 1640, 10, ['#f3efe6', '#c9c1b5'], 0, 5); s.box(0, 612, W, 22, ['#ffd23c', '#eeb92a'], 0, 4); [s.oval(8+i*20, 623, 4, 3, '#d9a01f', 0) for i in range(80)]
    for i in range(-7, 8): s.line([(800+i*140, 636), (800+i*300, 900)], 3, (.35, .3, .28, .32))
    for y in (690, 770): s.line([(0, y), (W, y)], 3, (.35, .3, .28, .32))
    s.glow(800, 640, 560, '#fff1cf', .35, .25); wash(s, '#5a4a9a', .05); s.save(f'{OUT}/map-train.webp', True)

    s = cutout(92)
    # platform shelter on the left
    x, y = X(-6.6), Y(2.75)
    for d in (-1, 0, 1): s.box(x+d*176-10, y+20, 20, Y(.05)-y-20, ['#8d86a0', '#5c5670'], 3, 8)
    for d in (-1, 1): s.box(x+(10 if d > 0 else -168), y+46, 158, 176, (.78, .93, .98, .42), 0, 6); s.shade([(x+(40 if d > 0 else -138), y+220), (x+(100 if d > 0 else -78), y+50), (x+(126 if d > 0 else -52), y+50), (x+(66 if d > 0 else -112), y+220)], '#ffffff', .35)
    s.box(x-120, Y(.62), 240, 16, ['#d99a57', '#a8703c'], 4, 7); [s.line([(x+a, Y(.56)), (x+a, Y(.08))], 9) for a in (-96, 0, 96)]; s.box(x+44, y+62, 94, 104, ['#ffffff', '#e6e0d6'], 3, 5); s.line([(x+56, y+140), (x+76, y+104), (x+96, y+122), (x+124, y+82)], 6, '#2f8f4a'); [s.oval(x+a, y+b, 6, 6, '#ff9a3c', 3) for a, b in ((56, 140), (76, 104), (96, 122), (124, 82))]
    s.box(x-206, y-2, 412, 32, ['#2f8f4a', '#1c6333'], 6, 9); s.text('PLATFORM 1  ·  OR 4', x, y+22, 21, '#ffe9c4', w=0, spread=1); s.box(x-214, y-12, 428, 20, ['#8fd08f', '#3f9a55'], 7, 8)
    # ticket machine
    x, y = X(-2.5), Y(1.85); s.box(x-82, y+4, 164, 180, ['#ff9a3c', '#e8641f', '#b84a14'], 10, 9); s.box(x-62, y+22, 84, 60, '#1c1626', 5, 5); s.text('CARD', x-20, y+46, 16, '#7df0b2', w=0); s.text('DECLINED', x-20, y+66, 15, '#ff5a4a', w=0); [s.box(x+36+a*16, y+24+b*17, 12, 12, '#fff3dc', 2, 3) for a in range(2) for b in range(4)]
    s.box(x-62, y+98, 124, 12, '#1c1626', 4, 3); s.box(x-46, y+128, 92, 34, ['#5a2c10', '#3a1c0a'], 6, 5); s.poly([(x-20, y+134), (x+20, y+132), (x+24, y+152), (x-18, y+154)], '#fff6dd', 4); s.box(x-92, y-11, 184, 22, ['#ffc58a', '#e8742a'], 8, 9)
    # departures board, hung high in the middle
    x, y = X(1.4), Y(5)
    for d in (-1, 1): s.box(x+d*196-9, y+10, 18, Y(.05)-y-10, ['#8d86a0', '#5c5670'], 3, 8); s.box(x+d*196-22, Y(.24), 44, 20, ['#8d86a0', '#5c5670'], 4, 7)
    s.box(x-222, y+4, 444, 178, ['#2a2438', '#161020'], 10, 10); s.box(x-210, y+14, 420, 34, ['#2f8f4a', '#1c6333'], 5, 0); s.text('DEPARTURES', x-98, y+40, 25, '#ffffff', w=0, spread=1); s.oval(x+176, y+31, 13, 13, '#fff', 3); s.line([(x+176, y+31), (x+176, y+23)], 3); s.line([(x+176, y+31), (x+182, y+33)], 3)
    for i, (a, b, c, k) in enumerate((('5:40', 'ALDERSHOT', 'STOPPED', '#ffb52e'), ('5:55', 'OAKVILLE', 'STOPPED', '#ffb52e'), ('6:10', 'THE BLAST ZONE', 'ON TIME', '#7df0b2'))): s.text(a, x-200, y+78+i*38, 23, '#ffe9a8', w=0, align='l'); s.text(b, x-126, y+78+i*38, 23, '#ffffff', w=0, align='l'); s.text(c, x+94, y+78+i*38, 21, k, w=0, align='l')
    s.box(x-236, y-12, 472, 24, ['#efeaf5', '#b3a9c4'], 9, 9)
    # luggage cart: a step up
    x, y = X(5), Y(1.6); s.box(x-104, Y(.42), 208, 16, ['#c9a24a', '#8f6d28'], 5, 7); [s.oval(x+a, Y(.17), 15, 15, '#3a3448', 6) for a in (-72, 72)]; s.line([(x+100, Y(.4)), (x+122, Y(1.75))], 11); s.line([(x+100, Y(.4)), (x+122, Y(1.75))], 5, '#e9c15a')
    s.box(x-92, y+48, 96, 66, ['#4bb3c9', '#2a7f98'], 9, 8); s.box(x+8, y+40, 80, 74, ['#d8433b', '#9a2730'], 9, 8); s.box(x-92, y+6, 180, 44, ['#a8703c', '#744322'], 8, 8); s.box(x-24, y+18, 44, 14, '#ffd23c', 3, 4); s.line([(x-58, y+54), (x-58, y+110)], 6, '#bfe9f2'); s.oval(x+48, y+78, 11, 11, '#fff3dc', 4); s.box(x-98, y-11, 196, 20, ['#d99a57', '#a8703c'], 7, 8)
    # lift tower on the right
    x, y = X(8.1), Y(3.5); s.box(x-128, y+6, 256, Y(.05)-y-6, ['#efeae0', '#bfb6aa'], 5, 10); s.box(x-98, y+92, 196, Y(.1)-y-92, ['#bfe3f2', '#7fb0cc'], 3, 8); s.line([(x, y+96), (x, Y(.1))], 7); s.shade([(x-80, Y(.12)), (x-30, y+100), (x-10, y+100), (x-60, Y(.12))], '#ffffff', .4)
    s.box(x-104, y+22, 208, 56, ['#2f8f4a', '#1c6333'], 7, 7); s.text('ELEVATOR', x, y+48, 25, '#ffffff', w=0, spread=1); s.text('(DECORATIVE)', x, y+69, 15, '#ffc58a', w=0); s.box(x-142, y-12, 284, 26, ['#ffffff', '#c9c1b5'], 8, 9)
    slab(s, 10.8, '#cfc6bb', '#f3efe6', '#7a6f72', kerb='#e8b02a')
    s.poly([(X(-10.7), Y(.1)), (X(10.7), Y(.1)), (X(10.78), Y(.015)), (X(-10.78), Y(.015))], '#ffd23c', 0); [s.oval(X(-10.5+i*.3), Y(.055), 5, 2.6, '#d9a01f', 0) for i in range(71)]
    cracks(s, 10.8, '#a89d92', 12); x = X(-.35); s.box(x-26, Y(.92), 52, 84, ['#5a7bff', '#2f49c4'], 7, 8); s.box(x-31, Y(1.0), 62, 16, '#8fa6ff', 6, 6); s.box(x-15, Y(.64), 30, 9, '#1c2a78', 3, 0)
    s.save(f'{OUT}/set-train.webp')
    s = Ink(540, 290, 1)                                                                # lift: a suitcase
    s.box(200, 50, 140, 50, None, 16, 16); s.box(206, 54, 128, 44, None, 12, 6, colour='#c9ced9'); s.box(40, 88, 460, 156, ['#9a5ac0', '#6a3a8c'], 26, 12); [s.line([(x, 100), (x, 232)], 7, '#4c2468') for x in (130, 410)]; s.box(196, 140, 148, 54, ['#fff6dd', '#ead8b4'], 6, 6); s.text('NOT MINE', 270, 176, 25, '#c22c33', w=0); s.save(f'{OUT}/lift-train.webp')

# ------------------------------------------------------------------ the sim: a golf simulator bay after hours
def sim():
    s = scene(101); s.box(0, 0, W, 640, ['#23222e', '#2f2d3c', '#3a3748'], 0, 0)
    for i in range(27): s.line([(i*62, 0), (i*62, 640)], 3, '#1b1a25')                      # slatted acoustic walls
    s.poly([(0, 0), (W, 0), (1330, 74), (270, 74)], ['#17161f', '#26242f'], 5); [s.line([(x, 0), (800+(x-800)*.66, 74)], 4, '#0f0e16') for x in range(0, 1601, 160)]
    # the screen: a par three at the worst possible hour
    s.box(232, 78, 1136, 512, ['#0f0e16', '#1c1a26'], 10, 9); s.clip(254, 98, 1092, 474); s.box(254, 98, 1092, 474, ['#4f9fe6', '#a6dcf8', '#fff0cf'], 0, 0)
    s.oval(1120, 190, 44, 44, '#fff8d8', 0); s.glow(1120, 190, 220, '#fff0b0', .7); s.cloud(460, 170, 50); s.cloud(830, 142, 38)
    s.poly([(254, 330), (400, 262), (560, 318), (720, 250), (900, 312), (1080, 258), (1346, 326), (1346, 420), (254, 420)], ['#7fae9a', '#6f9f86'], 0); [s.tree(270+i*66, 372, 40+(i*29 % 18), ('#3f8f3a', '#4d9a3f', '#37803c')[i % 3], ink=2, n=6) for i in range(17) if not 6 < i < 10]
    s.poly([(254, 372), (1346, 372), (1346, 572), (254, 572)], ['#74bf55', '#4f9a3f'], 0); s.poly([(742, 372), (858, 372), (1110, 572), (470, 572)], ['#a2dc78', '#83c95c'], 0); [s.poly([(742-j*68+0, 372+j*50), (858+j*63, 372+j*50), (858+j*63+32, 397+j*50), (742-j*68-34, 397+j*50)], (1, 1, 1, .12), 0) for j in range(4)]
    s.blob([(980, 456), (1040, 430), (1130, 438), (1180, 462), (1120, 486), (1010, 482)], ['#f6e3b0', '#dcc07f'], 5); s.blob([(330, 470), (410, 446), (520, 454), (560, 480), (470, 500), (350, 496)], ['#5fc4ea', '#2f8fc4'], 5)
    s.blob([(700, 392), (800, 376), (900, 392), (870, 414), (730, 414)], ['#c2f09a', '#9adb70'], 4); s.line([(806, 396), (806, 318)], 5); s.poly([(808, 318), (850, 332), (808, 346)], '#e8323a', 4)
    s.c.new_path(); s.c.move_to(800, 566); s.c.curve_to(780, 300, 1000, 160, 1200, 240); s.c.set_dash([14, 12]); s.c.set_source_rgba(1, 1, 1, .85); s.c.set_line_width(5); s.c.stroke(); s.c.set_dash([])                    # tee shot, sliced
    s.box(276, 116, 250, 118, (.06, .05, .12, .78), 10, 0); [s.text(a, 292, 144+i*28, 20, '#a9b8d8', w=0, align='l') or s.text(b, 510-len(b)*11.5, 144+i*28, 21, c, w=0, align='l') for i, (a, b, c) in enumerate((('CARRY', '87 M', '#ffffff'), ('CLUB', 'DRIVER', '#ffd23c'), ('SHAPE', 'BANANA', '#ff8a6a'), ('MULLIGANS', '6', '#7df0b2')))]
    s.box(1090, 500, 236, 48, (.06, .05, .12, .78), 10, 0); s.text('HOLE 7 · PAR 3 · SHOT 9', 1208, 531, 17, '#ffffff', w=0); s.done(); s.box(254, 98, 1092, 474, None, 0, 6)
    s.shade([(254, 572), (520, 98), (600, 98), (334, 572)], '#ffffff', .06)
    # ceiling projector light, side nets, wall lamps
    s.poly([(790, 40), (810, 40), (1346, 572), (254, 572)], [(1, 1, 1, .12), (1, 1, 1, .02)], 0); s.box(752, 26, 96, 34, ['#4a4658', '#2a2736'], 8, 6); s.oval(800, 60, 13, 8, '#dff4ff', 4)
    for d, x0 in ((1, 0), (-1, W)):
        s.box(min(x0, x0+d*196), 110, 196, 470, ['#3a3748', '#2a2836'], 0, 5); s.oval(x0+d*100, 176, 46, 14, '#ffdf9a', 5); s.glow(x0+d*100, 190, 210, '#ffcf8a', .55, 1.1)
    for i in range(4): s.box(26+i*40, 250, 30, 150, ('#8a4a2a', '#2f6b46', '#2a4a7a', '#7b2038')[i], 3, 5); s.line([(34+i*40, 262), (34+i*40, 390)], 4, '#ffffff')
    s.box(20, 400, 170, 12, '#c98d4f', 2, 5); s.text('19TH HOLE', 104, 448, 26, '#ffd23c', w=.16); s.box(1424, 262, 156, 118, ['#0f1a14', '#16281e'], 5, 6); s.text('HOUSE RULES', 1502, 290, 16, '#7df0b2', w=0); [s.text(t, 1502, 314+i*20, 13, '#e9f5ee', w=0) for i, t in enumerate(('NO SHIRT, NO SWING', 'FORE MEANS DUCK', 'GIMMES ARE A LIE'))]
    s.box(0, 580, W, 20, ['#17161f', '#0f0e16'], 0, 5); s.box(0, 598, W, 302, ['#3f8f4a', '#357a40', '#2a6336'], 0, 0); s.grass(0, W, 608, '#4fa555', 420, .55); s.speckle(0, 610, W, 280, ['#4a9f55', '#2f6f3b', '#5ab062'], 900, 1.5, 4)
    s.glow(800, 640, 640, '#bfe8ff', .4, .26); wash(s, '#1a2050', .1); s.save(f'{OUT}/map-sim.webp', True)

    global CX; CX = 2000; s = cutout(102)
    # overhead launch monitor on its rail: the high perch
    x, y = X(0), Y(4.9)
    for d in (-1, 1): [s.line([(x+d*150, y-10-k*24), (x+d*150, y-28-k*24)], 12, rgb('#55516a', max(0, 1-k/13))) for k in range(13)]
    s.box(x-186, y+6, 372, 72, ['#3b3850', '#211f30'], 14, 10); s.box(x-150, y+22, 128, 40, ['#0f1a2a', '#16304a'], 6, 5); s.text('BALL SPEED', x-86, y+38, 13, '#7fd0ff', w=0); s.text('OW', x-86, y+57, 17, '#ffffff', w=0)
    for a in (30, 74, 118): s.oval(x+a, y+42, 15, 15, ['#7fb0ff', '#1c3a7a'], 5); s.oval(x+a-4, y+37, 4, 4, '#ffffff', 0)
    s.glow(x+74, y+96, 120, '#7fd0ff', .4); s.box(x-200, y-12, 400, 24, ['#e6e9f2', '#9aa0b8'], 9, 9)
    # leather couch
    x, y = X(-7), Y(1.9); s.box(x-216, y+92, 432, 74, ['#a8602f', '#7c421e'], 16, 9); s.box(x-196, y+4, 392, 108, ['#c47a42', '#9a5629'], 20, 9); [s.line([(x+a, y+14), (x+a, y+104)], 5, '#7c421e') for a in (-66, 66)]; [s.oval(x+a, y+42, 5, 5, '#6a3818', 3) for a in (-132, 0, 132)]
    for d in (-1, 1): s.box(x+d*216-34, y+48, 68, 122, ['#b86c38', '#8a4a22'], 22, 9)
    s.box(x-176, y+98, 116, 32, ['#d08a50', '#a8602f'], 12, 6); s.box(x-54, y+98, 112, 32, ['#d08a50', '#a8602f'], 12, 6); s.box(x+62, y+98, 114, 32, ['#d08a50', '#a8602f'], 12, 6); [s.line([(x+a, Y(.18)), (x+a, Y(.04))], 14) for a in (-190, 190)]; s.box(x-190, y-11, 380, 22, ['#e09a62', '#b06a38'], 11, 9)
    # club bag, tall enough to be a problem
    x, y = X(-3.45), Y(3.2)
    for a, h, c, k in ((-44, 40, '#2a2633', 0), (-18, 62, '#d8433b', 1), (12, 46, '#c9ced9', 2), (40, 58, '#3f6fd0', 1)): pass
    s.poly([(x-62, y+40), (x+62, y+40), (x+72, Y(.08)), (x-72, Y(.08))], ['#e8e4dc', '#c2bbb0', '#948c82'], 10); s.poly([(x-20, y+44), (x+20, y+44), (x+24, Y(.1)), (x-24, Y(.1))], ['#2f8f5a', '#1c5f3a'], 6); s.box(x-54, y+176, 108, 86, ['#ffffff', '#d2cbc0'], 10, 7); s.text('SORRY', x, y+212, 24, '#2f8f5a', w=0); s.text('IN ADVANCE', x, y+234, 15, '#2f8f5a', w=0)
    s.curve((x+60, y+70), (x+112, y+110), (x+112, y+180), (x+66, y+214), 15); s.curve((x+60, y+70), (x+112, y+110), (x+112, y+180), (x+66, y+214), 7, '#2f8f5a'); s.box(x-84, y+14, 168, 34, ['#3b3850', '#211f30'], 12, 8)
    s.box(x-104, y-11, 208, 30, ['#f3f1ea', '#c9c2b6'], 13, 9); [s.line([(x+a, y+4), (x+a+30, y+4)], 5, '#2f8f5a') for a in (-78, -16, 46)]                                                                                                                    # a towel folded flat over the clubs
    # tee mat with a rack of balls
    x, y = X(2.9), Y(1.5); s.box(x-112, y+6, 224, 60, ['#c98d4f', '#8f5a2f'], 8, 9); [s.line([(x+d*88, y+62), (x+d*96, Y(.06))], 15) or s.line([(x+d*88, y+62), (x+d*96, Y(.06))], 7, '#8f5a2f') for d in (-1, 1)]; [s.oval(x-84+i*24, y+36, 11, 11, ['#ffffff', '#d5d2e0'], 4) for i in range(8)]; s.box(x-120, y-11, 240, 22, ['#e6b67c', '#b8783e'], 8, 9)
    s.poly([(x-60, Y(.62)), (x+60, Y(.62)), (x+50, Y(.1)), (x-50, Y(.1))], ['#8d95ad', '#5c637a'], 7); [s.oval(x-38+i*19, Y(.64)-(i % 2)*6, 11, 11, ['#ffffff', '#d5d2e0'], 4) for i in range(5)]
    # bar table with drinks and a scoreboard no one believes
    x, y = X(6.9), Y(2.9); s.box(x-13, y+20, 26, Y(.1)-y-20, ['#55516a', '#2f2c40'], 3, 8); s.box(x-84, Y(.2), 168, 18, ['#55516a', '#2f2c40'], 8, 8); s.box(x-186, y+4, 372, 30, ['#6a3a22', '#45220f'], 8, 9)
    for a, c in ((-118, '#ffb52e'), (104, '#ff7a5a')): s.box(x+a, y+58, 0.1, 0.1, c, 0, 0)
    for d in (-1, 1): s.line([(x+d*128, Y(1.35)), (x+d*150, Y(.06))], 11); s.line([(x+d*92, Y(1.35)), (x+d*78, Y(.06))], 11); s.box(x+d*110-46, Y(1.52), 92, 24, ['#d8433b', '#9a2730'], 10, 8); s.line([(x+d*86, Y(.6)), (x+d*140, Y(.6))], 7)
    s.box(x-196, y-12, 392, 24, ['#a8622f', '#6f3b1a'], 9, 9)
    # turf that runs off both ends, with a putting line someone took seriously
    s.box(-20, Y(-.3), 4040, 860, ['#2f7a3d', '#276634', '#1f522a', '#1a4524'], 0, 0); s.speckle(0, Y(-.5), 4000, 820, ['#3a8f4a', '#1f5a2c', '#4a9f55'], 1700, 2, 6)
    for i in range(-10, 11):
        if i % 2 == 0: s.poly([(X(i*2.1), Y(-.42)), (X(i*2.1+2.1), Y(-.42)), (X(i*3.3+3.3), Y(-8)), (X(i*3.3), Y(-8))], (1, 1, 1, .05), 0)
    s.blob([(X(-5), Y(-2.7)), (X(-2), Y(-2.15)), (X(2.5), Y(-2.2)), (X(5.2), Y(-2.9)), (X(3.6), Y(-3.9)), (X(-1), Y(-4.1)), (X(-4.6), Y(-3.7))], ['#5fbf62', '#48a552'], 7, colour='#1c4a28'); s.oval(X(2.6), Y(-3), 30, 11, '#12301a', 5); s.line([(X(2.6), Y(-3)), (X(2.6), Y(-1.25))], 9); s.line([(X(2.6), Y(-3)), (X(2.6), Y(-1.25))], 4, '#ffffff'); s.poly([(X(2.62), Y(-1.25)), (X(3.3), Y(-1.45)), (X(2.62), Y(-1.68))], '#ffd23c', 6); s.curve((X(-3.4), Y(-3.2)), (X(-1.4), Y(-2.6)), (X(.8), Y(-3.7)), (X(2.1), Y(-3.35)), 5, (1, 1, 1, .7)); s.oval(X(2.05), Y(-3.35), 13, 12, '#ffffff', 5)
    for px, py in ((-7.6, -2), (6.8, -2.1), (8.6, -4), (-9.4, -4.2), (-6.2, -5.2), (4.4, -5.4)): s.oval(X(px), Y(py)+11, 20, 6, (0, 0, 0, .3), 0); s.oval(X(px), Y(py), 14, 14, ['#ffffff', '#d5d2e0'], 5)
    s.box(-20, Y(.02), 4040, 40, ['#4fae58', '#2f7a3d'], 0, 9); s.poly([(-20, Y(.17)), (4020, Y(.17)), (4020, Y(-.04)), (-20, Y(-.04))], ['#7fd077', '#5fb95f'], 8); s.grass(0, 4000, Y(-.02), '#6cc46a', 620, .8)
    s.poly([(X(-1.5), Y(.15)), (X(1.5), Y(.15)), (X(1.6), Y(-.01)), (X(-1.6), Y(-.01))], ['#3a5a48', '#2a4436'], 5); s.poly([(X(.5), Y(.13)), (X(.62), Y(.13)), (X(.6), Y(.42)), (X(.52), Y(.42))], '#ffb52e', 4); s.oval(X(.56), Y(.5), 10, 10, '#ffffff', 4)
    # furniture past the fight
    for px in (-13, 13.2): x = X(px); s.poly([(x-70, Y(1.25)), (x+70, Y(1.25)), (x+54, Y(.06)), (x-54, Y(.06))], ['#c98d4f', '#8a5a2f'], 9); s.blob([(x-60, Y(1.2)), (x-92, Y(2.3)), (x-44, Y(2.9)), (x-14, Y(3.5)), (x+18, Y(3)), (x+66, Y(2.7)), (x+88, Y(1.9)), (x+58, Y(1.2))], ['#4f9a55', '#2c6a38'], 9); [s.curve((x, Y(1.3)), (x+a*.4, Y(2)), (x+a*.8, Y(2.3)), (x+a, Y(2.7)), 5, '#8fd08a') for a in (-56, -20, 18, 54)]
    s.save(f'{OUT}/set-sim.webp'); CX = 1350
    s = Ink(540, 290, 1)                                                                # lift: the roof of a golf cart
    s.box(40, 92, 460, 44, ['#ffffff', '#d2cbc0'], 20, 11); [s.line([(x, 136), (x+d, 236)], 15) or s.line([(x, 136), (x+d, 236)], 7, '#c9ced9') for x, d in ((96, -14), (444, 14))]; s.box(70, 214, 400, 34, ['#2f8f5a', '#1c5f3a'], 12, 10); s.box(170, 168, 200, 48, ['#c47a42', '#9a5629'], 14, 9); s.save(f'{OUT}/lift-sim.webp')

# ------------------------------------------------------------------ McNeill House, a double
def pennant(s, x, y, w, h, turn, felt, trim, word):
    """A felt pennant with tall cut-out letters that shrink toward the tip."""
    s.c.save(); s.c.translate(x, y); s.c.rotate(turn); s.shade([(8, -h/2+12), (8, h/2+12), (w+8, 12)], a=.22)
    for q, a in ((-.34, -9), (-.2, 11), (.16, -9), (.3, 11)): s.poly([(2, h*q-7), (2, h*q+7), (-h*.3, h*q+7+a), (-h*.33, h*q-7+a)], [tone(trim, .1), tone(trim, -.1)], 5)
    s.poly([(0, -h/2), (0, h/2), (w, 0)], [tone(felt, .08), tone(felt, -.1)], 8); s.poly([(-2, -h/2-3), (-2, h/2+3), (17, h/2-3), (17, -h/2+3)], [tone(trim, .1), tone(trim, -.08)], 6)
    s.c.select_font_face('Liberation Sans', 0, 1); s.c.set_font_size(100); wide = [s.c.text_extents(ch)[4]/100 for ch in word]
    def lay(squeeze):                                                                   # letters as tall as the felt allows, narrow enough to fit
        q, out = 30, []
        for ch, k in zip(word, wide): size = h*1.02*(1-(q+k*h*squeeze*.4)/w); out.append((ch, q+k*size*squeeze/2, size)); q += k*size*squeeze+5*(1-q/w)+1
        return q, out
    squeeze = next(k/100 for k in range(110, 30, -1) if lay(k/100)[0] < w*.8)
    for i, (ch, cx, size) in enumerate(lay(squeeze)[1]):
        s.c.save(); s.c.translate(cx, size*.36); s.c.rotate((-.03, .025, -.015, .03)[i % 4]); s.c.scale(squeeze, 1)
        s.text(ch, 4, 3, size, tone(trim, -.45), w=0); s.text(ch, 0, 0, size, trim, trim, .03); s.c.restore()
    s.c.restore()
def napper(s, x, y, turn, hair, shine, deep, freckles=False):
    """Someone asleep on her side: just a head, the blanket does the rest."""
    s.c.save(); s.c.translate(x, y); s.c.rotate(math.radians(turn)); s.c.scale(.92, .92)
    s.blob([(-38, -20), (-20, -46), (12, -48), (38, -26), (46, 12), (44, 48), (30, 62), (14, 50), (-18, 50), (-34, 58), (-46, 40), (-44, 8)], [hair, deep], 7)          # long hair behind
    s.oval(0, 6, 31, 32, ['#ffe0c4', '#f3b48c'], 6)
    s.blob([(-34, 6), (-36, -20), (-16, -42), (14, -42), (35, -20), (34, 6), (24, -10), (8, -20), (-8, -14), (-24, -8)], [shine, hair], 6); s.curve((-20, -28), (-8, -36), (6, -36), (18, -30), 4.5, shine); s.curve((-26, -14), (-16, -26), (-4, -28), (4, -26), 3.5, deep)
    for d in (-1, 1): s.curve((d*13-8, 8), (d*13-4, 14), (d*13+4, 14), (d*13+8, 8), 4.5); s.line([(d*13+d*7, 10), (d*13+d*11, 7)], 3); s.oval(d*20, 20, 6, 4, (1, .45, .42, .5), 0)
    if freckles: [s.oval(a, b, 1.5, 1.5, '#c9764a', 0) for a, b in ((-15, 19), (-9, 21), (9, 21), (15, 19), (-3, 17), (4, 17))]
    s.curve((-6, 26), (-2, 30), (3, 30), (7, 26), 3.5); s.c.restore()

def mcneill():
    s = scene(61); s.box(0, 0, W, 640, ['#f3ead6', '#e9dcc2', '#dccbad'], 0, 0)
    for j in range(13):                                                                 # painted block walls, like every residence
        s.line([(0, 40+j*48), (W, 40+j*48)], 2.5, (.6, .5, .38, .35)); [s.line([(i*110+(j % 2)*55, 40+j*48), (i*110+(j % 2)*55, 88+j*48)], 2.5, (.6, .5, .38, .35)) for i in range(16)]
    s.box(-10, -10, W+20, 44, ['#fffaf0', '#d9cdb8'], 0, 5, colour='#7a6552')
    # the window: limestone, a clock tower and the first real snow
    s.box(536, 128, 528, 356, ['#c58f5c', '#8f5f3a'], 6, 8); s.clip(556, 148, 488, 316); s.box(556, 148, 488, 316, ['#5a6fc0', '#a98fd0', '#f3b9b0'], 0, 0)
    s.poly([(780, 464), (780, 262), (800, 262), (800, 226), (836, 172), (872, 226), (872, 262), (892, 262), (892, 464)], ['#e6dcc6', '#b9ab92'], 5); s.poly([(796, 228), (836, 166), (876, 228)], ['#5aa58f', '#2f6f63'], 5); s.oval(836, 290, 22, 22, '#fffbe8', 5); s.line([(836, 290), (836, 276)], 4); s.line([(836, 290), (846, 294)], 4)
    s.box(556, 340, 230, 130, ['#ded3bb', '#b5a68c'], 0, 5); s.box(886, 356, 170, 120, ['#ded3bb', '#b5a68c'], 0, 5); s.poly([(546, 342), (580, 308), (776, 308), (796, 342)], ['#6b6f88', '#474a63'], 5); s.box(556, 334, 236, 12, '#ffffff', 5, 0)
    [s.pane(574+i*52, 366, 30, 40, ('#ffe9a8', '#f3b45c') if i != 2 else ('#5b6a9a', '#3a456f'), '#8a7c66', ink=3, lit=True) for i in range(4)]; [s.pane(908+i*50, 384, 28, 38, ('#ffe9a8', '#f3b45c'), '#8a7c66', ink=3, lit=True) for i in range(3)]
    s.blob([(540, 470), (640, 432), (760, 446), (880, 430), (1060, 446), (1070, 480), (540, 480)], '#ffffff', 0)
    for _ in range(90): a = s.r.uniform(1.8, 5); s.oval(s.r.uniform(556, 1044), s.r.uniform(148, 460), a, a, (1, 1, 1, s.r.uniform(.6, 1)), 0)
    s.shade([(600, 464), (720, 148), (780, 148), (660, 464)], '#ffffff', .14); s.done(); s.line([(800, 148), (800, 464)], 13, '#8f5f3a'); s.line([(556, 306), (1044, 306)], 13, '#8f5f3a'); s.box(520, 476, 560, 22, ['#fffaf0', '#d9cdb8'], 4, 6)
    s.curve((530, 112), (660, 176), (940, 176), (1070, 112), 4)
    for i in range(13): k = (i+.5)/13; bx, by = 530+540*k, 112+192*k*(1-k); s.glow(bx, by+10, 60, '#ffd98a', .75); s.oval(bx, by+10, 7, 9, '#fff3c4', 3)
    # radiator
    s.box(610, 520, 380, 92, ['#fffaf0', '#cfc3ae'], 8, 6, colour='#7a6552'); [s.line([(634+i*30, 530), (634+i*30, 602)], 5, '#b9aa92') for i in range(12)]
    # one side: warm, pink, photos everywhere
    pennant(s, 88, 146, 410, 176, .05, '#f0989b', '#f6e3b8', 'BRIDGET')
    s.c.save(); s.c.translate(66, 226); s.c.scale(.66, .66); s.box(60, 60, 380, 230, ['#ffd3cf', '#ffb3a9'], 10, 6); s.oval(250, 176, 62, 62, '#fff1c9', 5); s.oval(276, 160, 50, 50, '#ffc4b9', 0); [s.line([(250+math.cos(a)*78, 176+math.sin(a)*78), (250+math.cos(a)*98, 176+math.sin(a)*98)], 6, '#fff1c9') for a in [i*math.pi/7 for i in range(14)]]
    for a, b in ((100, 96), (396, 120), (112, 252), (392, 244)): s.poly([(a, b-13), (a+4, b-4), (a+13, b), (a+4, b+4), (a, b+13), (a-4, b+4), (a-13, b), (a-4, b-4)], '#fff1c9', 0)
    s.c.restore()
    s.curve((30, 412), (160, 450), (330, 450), (480, 410), 3)
    for i, c in enumerate(('#8fd0ff', '#ffcf6b', '#9be0a6', '#ff9cc4', '#c9b0ff', '#ffb38a')): k = (i+.6)/6.2; bx, by = 40+430*k, 412+150*k*(1-k); s.box(bx-22, by+4, 44, 52, '#fff', 2, 4); s.box(bx-17, by+9, 34, 32, [c, tone(c, -.2)], 0, 0); s.oval(bx-6, by+28, 6, 7, tone(c, -.5), 0); s.oval(bx+8, by+28, 6, 7, tone(c, -.5), 0); s.box(bx-4, by-2, 8, 12, '#d99a57', 2, 3)
    # the other side: green, sporty, one record on repeat
    s.c.save(); s.c.translate(300, 206); s.c.scale(.74, .74)
    s.box(1130, 70, 150, 200, ['#2f6f63', '#1d4a45'], 4, 6); s.oval(1205, 150, 52, 52, '#15131f', 5); [s.oval(1205, 150, q, q, None, 2, colour='#4a4560') for q in (42, 33)]; s.oval(1205, 150, 17, 17, '#ffb14a', 3); s.line([(1160, 236), (1250, 236)], 6, '#fff1c9'); s.line([(1178, 250), (1232, 250)], 4, '#fff1c9')
    s.box(1300, 60, 130, 166, ['#ffe08a', '#f2a23c'], 4, 6); s.poly([(1312, 212), (1365, 110), (1418, 212)], ['#5aa58f', '#2f6f63'], 5); s.poly([(1347, 146), (1365, 110), (1383, 146), (1374, 152), (1365, 143), (1356, 152)], '#fff', 3); s.oval(1398, 92, 14, 14, '#ff6a4d', 4)
    s.c.restore()
    pennant(s, 1116, 140, 372, 172, -.04, '#7f9a66', '#e3ebc8', 'AILSA')
    # the door, with a whiteboard
    s.box(1466, 150, 150, 460, ['#a8703f', '#7a4b28'], 4, 9); s.box(1490, 190, 110, 128, '#fff', 4, 6); [s.oval(1545+math.cos(a)*15, 236+math.sin(a)*15, 9, 9, '#ff9fb4', 3) for a in [i*math.pi*.4 for i in range(5)]]; s.oval(1545, 236, 7, 7, '#ffd23c', 3); s.curve((1545, 252), (1540, 266), (1552, 276), (1545, 290), 4, '#2f9a57'); s.line([(1504, 302), (1586, 302)], 4, '#2350b8'); s.oval(1486, 420, 10, 10, '#e9c15a', 5)
    # laminate floor
    s.box(-10, 610, W+20, 26, ['#fffaf0', '#cfc3ae'], 0, 5, colour='#7a6552'); s.box(0, 634, W, 266, ['#c99a63', '#b27f4a', '#8f6136'], 0, 0)
    for j, y in enumerate((634, 664, 702, 750, 812)): s.line([(0, y), (W, y)], 3, (.35, .2, .1, .4)); [s.line([(i*230+(j % 2)*115, y), (i*230+(j % 2)*115+(i*230+(j % 2)*115-800)*.09, (664, 702, 750, 812, 900)[j])], 3, (.35, .2, .1, .4)) for i in range(8)]
    s.oval(800, 742, 420, 66, ['#f3e6d0', '#d9c3a0'], 6); s.oval(800, 742, 350, 50, None, 5, colour='#c77f6a'); s.oval(800, 742, 270, 36, None, 5, colour='#5aa58f')
    s.glow(800, 330, 520, '#ffe0b0', .22); wash(s, '#6a5a9a', .08); s.save(f'{OUT}/map-mcneill.webp', True)

    s = cutout(62)
    # the shelf over the window
    x, y = X(0), Y(5.6)
    for d in (-1, 1): s.poly([(x+d*150-9, y+14), (x+d*150+9, y+14), (x+d*150+9, y+92), (x+d*150-9, y+92)], ['#c58f5c', '#8f5f3a'], 6); s.line([(x+d*150, y+84), (x+d*90, y+22)], 9)
    s.box(x-222, y-11, 444, 30, ['#dba668', '#9a6232'], 7, 9)
    for px, n, c in ((-196, 5, '#5fae6a'), (-60, 3, '#7ac07a'), (196, 6, '#4f9a5a')):
        for q in range(3):
            ex = x+px+(q-1)*30; s.curve((x+px, y+20), (ex, y+50), (ex-10, y+60+n*14), (ex+8, y+40+n*22), 5, '#2f6f43'); [s.oval(ex+(-9 if k % 2 else 9), y+44+k*22, 11, 8, c, 4) for k in range(n)]
    for d, k, blanket, dark, trim in ((-1, 0, '#ff9fb4', '#d8607e', '#fff1c9'), (1, 1, '#4f8f7f', '#28584f', '#ffe08a')):
        x, y = X(d*6.3), Y(3.4)
        # loft bed: a mattress on four posts, with a desk underneath
        for a in (-226, 226): s.box(x+a-13, y-62, 26, Y(.05)-y+62, ['#dba668', '#9a6232'], 6, 9)
        s.box(x-226, y+44, 452, 40, ['#dba668', '#9a6232'], 5, 9); s.box(x-216, y+4, 432, 46, ['#ffffff', '#d9d3e4'], 12, 8)
        def cover(peak, end, top, up=0):                                                # a blanket over somebody, feet on the left
            s.blob([(x-216, y+14), (x-206, y-34-up*.4), (x-150, y-62-up), (peak-78, y-top+8), (peak, y-top), (end-10, y-top+28), (end, y-30-up*.5), (end+4, y+20), (x-80, y+30)], [tone(blanket, .1), blanket], 8)
            s.curve((x-150, y-30-up), (x-100, y-58-up), (peak-58, y-top+42), (peak-8, y-top+46), 5, dark); s.curve((x-120, y-6-up), (x-60, y-26-up), (peak-38, y-top+82), (peak+16, y-top+86), 5, dark); s.curve((peak+4, y-top+4), (end-14, y-top+30), (end-4, y-40-up*.5), (end, y+2), 9, trim)
        if not k:                                                                       # Nathan, head on her pillow, out cold. This bed is the other way round
            s.c.save(); s.c.translate(2*x, 0); s.c.scale(-1, 1)
            s.box(x+118, y-26, 98, 42, ['#ffffff', '#e2dcee'], 16, 7); s.stamp(f'{HERE}/sleep-originals.png', (717, 900, 1084, 1092), x-62, y-128, .71); cover(x+18, x+66, 112); s.c.restore()
        else:                                                                           # two friends who took the other one
            s.box(x+66, y-62, 128, 46, ['#ffffff', '#e2dcee'], 18, 7); napper(s, x+92, y-104, 58, '#e2672c', '#ff9d58', '#a63c14', freckles=True); cover(x-24, x+50, 134, 16)
            s.box(x+118, y-26, 98, 42, ['#ffffff', '#e2dcee'], 16, 7); napper(s, x+160, y-42, 74, '#c79a56', '#ecca8b', '#8a6330'); cover(x+62, x+122, 86, -6)
        s.box(x-(120 if d < 0 else 216), y-6, 336, 74, [blanket, dark], 14, 8)
        if k: [s.line([(x-196+i*44, y+2), (x-196+i*44, y+60)], 7, tone(blanket, -.35)) for i in range(7)]; [s.line([(x-208, y+16+i*22), (x+112, y+16+i*22)], 5, trim) for i in range(2)]
        else: [s.oval(x-96+i*44, y+20+(i % 2)*22, 9, 9, trim, 3) for i in range(7)]
        s.line([(x-(104 if d < 0 else 200), y-1), (x+(200 if d < 0 else 104), y-1)], 5, tone(blanket, .4))
        for i in range(10): bx = x-200+i*44; s.glow(bx, y+94, 34, trim, .6); s.oval(bx, y+94, 5, 7, trim, 3)
        s.line([(x-212, y+86), (x+212, y+86)], 3)
        # desk, lamp, laptop, chair
        s.box(x-186, Y(1.32), 372, 22, ['#f3ead6', '#cdbb9a'], 5, 8); [s.box(x+a-10, Y(1.1), 20, 98, ['#cdbb9a', '#a08c68'], 3, 7) for a in (-166, 166)]; s.box(x+d*92-46, Y(1.1), 92, 84, ['#e6d8bb', '#b9a47c'], 4, 7); [s.line([(x+d*92-14, Y(.86-q*.38)), (x+d*92+14, Y(.86-q*.38))], 6) for q in range(2)]
        s.poly([(x-60, Y(1.92)), (x+40, Y(1.92)), (x+44, Y(1.34)), (x-64, Y(1.34))], ['#e7e9ef', '#a9adbb'], 6); s.poly([(x-52, Y(1.86)), (x+32, Y(1.86)), (x+35, Y(1.42)), (x-55, Y(1.42))], ['#ffd6e4', '#ff9cc4'] if not k else ['#bfeee0', '#5fb8a4'], 0); [s.line([(x-42, Y(1.76-q*.09)), (x+w, Y(1.76-q*.09))], 4, (1, 1, 1, .8)) for q, w in enumerate((18, 6, 14))]
        lx = x+d*130; s.line([(lx, Y(1.36)), (lx-d*6, Y(1.8)), (lx-d*34, Y(2.02))], 8); s.poly([(lx-d*20, Y(2.16)), (lx-d*62, Y(2.0)), (lx-d*56, Y(1.8)), (lx-d*10, Y(1.98))], [trim, tone(trim, -.25)], 6); s.glow(lx-d*50, Y(1.72), 110, '#ffe9a8', .7)
        if not k:                                                                       # a bear, a mug, books
            bx, by = x-150, Y(1.34); [s.oval(bx+q, by-52, 9, 9, '#c98d5a', 5) for q in (-15, 15)]; s.oval(bx, by-20, 22, 21, '#c98d5a', 6); s.oval(bx, by-42, 19, 17, '#dba46f', 6); s.oval(bx, by-37, 8, 6, '#f5dcc0', 0); [s.oval(bx+q, by-45, 2.6, 2.6, INK, 0) for q in (-7, 7)]
            s.poly([(x-214, Y(.6)), (x-150, Y(.6)), (x-158, Y(.06)), (x-206, Y(.06))], ['#fff1c9', '#e5c98a'], 7); s.blob([(x-216, Y(.6)), (x-200, Y(.86)), (x-178, Y(.78)), (x-160, Y(.88)), (x-148, Y(.6))], '#ff9cc4', 6)
        else:                                                                           # skates and a stick
            s.line([(x+206, Y(2.6)), (x+176, Y(.2)), (x+130, Y(.12))], 17); s.line([(x+206, Y(2.6)), (x+176, Y(.2)), (x+130, Y(.12))], 8, '#e9c98f'); s.line([(x+176, Y(.2)), (x+130, Y(.12))], 9, '#1d1830')
            for q in (-196, -152): bx = x+q; s.poly([(bx-14, Y(.72)), (bx+8, Y(.72)), (bx+10, Y(.42)), (bx+32, Y(.34)), (bx+32, Y(.2)), (bx-14, Y(.2))], ['#fff', '#d0c8e0'], 6); s.line([(bx-18, Y(.1)), (bx+38, Y(.1))], 6, '#9aa3ba'); s.line([(bx-4, Y(.2)), (bx-4, Y(.1))], 5); s.line([(bx+22, Y(.2)), (bx+22, Y(.1))], 5)
    # mini fridge and dresser
    x, y = X(-2.3), Y(1.8); s.box(x-80, y+6, 160, 168, ['#ffffff', '#dcd6e6', '#b5aec6'], 12, 9); s.line([(x-72, y+62), (x+72, y+62)], 6, '#8d86a3'); s.box(x+44, y+22, 11, 28, '#8d86a3', 5, 4); s.box(x+44, y+74, 11, 56, '#8d86a3', 5, 4)
    for a, b, c in ((-46, 24, '#ffcf6b'), (-14, 34, '#9be0a6'), (-40, 92, '#ff9cc4')): s.box(x+a, y+b, 28, 24, c, 2, 4); s.line([(x+a+6, y+b+9), (x+a+21, y+b+9)], 2.5); s.line([(x+a+6, y+b+15), (x+a+16, y+b+15)], 2.5)
    s.box(x-88, y-11, 176, 26, ['#ffffff', '#cfc8de'], 9, 8)
    x, y = X(2.2), Y(1.35); s.box(x-98, y+6, 196, 124, ['#dba668', '#a8703f'], 5, 9); [s.box(x-86, y+20+q*36, 172, 30, ['#e6b67c', '#bb8450'], 4, 6) for q in range(3)]; [s.oval(x+a, y+35+q*36, 5, 5, '#fff1c9', 3) for q in range(3) for a in (-46, 46)]; s.poly([(x-20, y+58), (x+14, y+58), (x+22, y+86), (x+6, y+92), (x-14, y+84)], '#8db4ff', 5); s.box(x-108, y-11, 216, 26, ['#f0c792', '#bb8450'], 8, 8)
    slab(s, 9.6, '#c99a63', '#efe3cc', '#b5aa98')
    for i in range(-9, 10): s.line([(X(i*1.03)+3, Y(.15)), (X(i*1.03)-4, Y(-.03))], 3.5, '#8f6136')
    s.save(f'{OUT}/set-mcneill.webp')
    s = Ink(540, 290, 1)                                                                # lift: a laundry basket
    s.blob([(60, 110), (110, 62), (200, 86), (270, 56), (350, 88), (430, 60), (482, 110)], ['#ff9fb4', '#d8607e'], 9); s.blob([(230, 108), (270, 70), (330, 84), (380, 108)], '#8db4ff', 7); s.poly([(48, 118), (492, 118), (462, 232), (78, 232)], ['#ffffff', '#d3cbe0', '#a9a0bf'], 11)
    [s.box(96+i*62, 146, 36, 58, '#8d86a3', 10, 5) for i in range(6)]; s.box(30, 96, 480, 30, ['#ffffff', '#cfc8de'], 13, 11); s.save(f'{OUT}/lift-mcneill.webp')

maps = {'hq': hq, 'school': school, 'wingers': wingers, 'beach': beach, 'plains': plains, 'gas': gas, 'mall': mall, 'shawarma': shawarma, 'train': train, 'sim': sim, 'mcneill': mcneill}
if __name__ == '__main__':
    for k in sys.argv[1:] or maps: maps[k](); print(k)
