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
    s.glow(x, y+132, 190, '#ff5a8a', .55, .6); s.line([(x-60, y+24), (x-60, y+96)], 4); s.line([(x+60, y+24), (x+60, y+96)], 4)
    s.text('HQ', x, y+166, 88, '#ff3f7d', INK, .3); s.text('HQ', x, y+166, 88, '#ffd6e4', '#ff3f7d', .08)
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
    s.box(X(1.5), Y(.66), 24, 62, ['#36508c', '#1c2a55'], 6, 5); s.box(X(1.5)+4, Y(.8), 16, 16, '#d9c6a2', 4, 5)
    # the mini fridge, level enough to stand on
    x, y = X(-3.1), Y(1.7); s.box(x-90, y+6, 180, 158, ['#8ee6d4', '#46b8a6', '#2c8c80'], 14, 9); s.line([(x-80, y+58), (x+80, y+58)], 6, '#1d6a62'); s.box(x+52, y+24, 12, 26, ['#fff', '#c3c0cc'], 5, 4); s.box(x+52, y+70, 12, 54, ['#fff', '#c3c0cc'], 5, 4)
    s.box(x-66, y+76, 84, 34, ['#ffd23c', '#f0a32a'], 5, 5); s.text('SNACKS', x-24, y+99, 18, '#5a1f16', w=0); s.poly([(x-60, y+22), (x-38, y+18), (x-34, y+42), (x-57, y+46)], '#fff', 4); s.oval(x-6, y+34, 10, 10, '#ff5d7a', 4); s.line([(x-76, y+20), (x-76, y+140)], 5, '#c9fff3')
    s.box(x-96, y-10, 192, 24, ['#d6fff6', '#6fcfbf'], 9, 8)
    # a speaker and a game pad
    x = X(3.95); s.box(x-34, Y(1.02), 68, 92, ['#3b3648', '#1b1726'], 8, 7); s.oval(x, Y(.42), 22, 22, ['#8d86a3', '#4a4460'], 5); s.oval(x, Y(.42), 8, 8, '#1b1726', 0); s.oval(x, Y(.8), 11, 11, ['#8d86a3', '#4a4460'], 4)
    x, y = X(2.75), Y(.2); s.blob([(x-34, y+12), (x-30, y-14), (x-12, y-18), (x+12, y-18), (x+30, y-14), (x+34, y+12), (x+20, y+8), (x, y-1), (x-20, y+8)], ['#fff', '#cfcbdc'], 5); s.oval(x+18, y-9, 3.5, 3.5, '#ff5d7a', 0); s.oval(x-18, y-9, 5, 5, '#3b3648', 0)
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

# ------------------------------------------------------------------ Right Wingers, after dark
def wingers():
    s = scene(21); sky(s, ['#0b1030', '#1d2456', '#51376f'], 0, 420)
    for _ in range(120): x, y = s.r.uniform(0, W), s.r.uniform(0, 170); s.oval(x, y, *(2*[s.r.uniform(.8, 2.4)]), (1, .97, .85, s.r.uniform(.3, .95)), 0)
    s.oval(1410, 74, 34, 34, '#fff3cf', 0); s.oval(1398, 66, 30, 30, '#1a2150', 0); s.glow(1412, 74, 160, '#aab6ff', .35)
    for i in range(14): s.tree(i*128-10, 250, 58+(i*31 % 26), '#1f3a4a', '#241c33', ink=2, n=7)
    # plaza: green metal roof, brown brick, one long red sign band
    s.poly([(-20, 206), (60, 116), (1540, 116), (1620, 206)], ['#3f8f77', '#23594f'], 6); [s.line([(60+i*41, 118), (-20+i*45.5, 204)], 4, '#1d4a43') for i in range(37)]
    s.box(-20, 200, 1640, 116, ['#b81f2c', '#8c1220'], 0, 6); s.box(-20, 204, 1640, 9, '#ff6a5e', 0, 0); s.box(-20, 303, 1640, 9, '#5d0a17', 0, 0)
    s.brick(-20, 316, 1640, 306, '#7a4632', 48, 17)
    for t, x in (('PIZZA', 232), ('WINGS', 1236)):
        s.glow(x, 258, 250, '#5a7bff', .6, .42); s.text(t, x, 285, 74, '#ffffff', '#2f55ff', .2, spread=7); s.text(t, x, 285, 74, '#ffffff', w=0, spread=7)
    for x in (996,): s.line([(x-34, 260), (x+34, 260)], 20, '#2f55ff'); s.line([(x-34, 260), (x+34, 260)], 10, '#ffffff')
    # an invented mascot, not the restaurant's own logo: a hot sauce bottle who is up for a fight
    s.c.save(); s.c.translate(566, 222); s.c.scale(1.12, 1.12); s.c.translate(-800, -226)      # left of the lamp post, so nothing stands in front of him
    s.glow(800, 226, 260, '#ffb15a', .6, .7)
    s.poly([(800+math.cos(i*math.pi/15)*(182 if i % 2 else 142), 226+math.sin(i*math.pi/15)*(112 if i % 2 else 88)) for i in range(30)], ['#fff3a6', '#ffc22e'], 7)
    for d in (-1, 1): s.curve((800+d*34, 246), (800+d*70, 262), (800+d*92, 250), (800+d*92, 226), 19); s.curve((800+d*34, 246), (800+d*70, 262), (800+d*92, 250), (800+d*92, 226), 10, '#e8323a')
    for d in (-1, 1):
        g = [(800+d*70, 214), (800+d*74, 184), (800+d*98, 172), (800+d*122, 186), (800+d*124, 212), (800+d*104, 228), (800+d*82, 228)]; s.blob(g, ['#4f8bff', '#1f49c8'], 6); s.oval(800+d*76, 206, 11, 15, ['#5d97ff', '#2a57d8'], 5); s.box(800+d*98-19, 224, 38, 13, '#fff', 4, 5); s.curve((800+d*92, 184), (800+d*100, 179), (800+d*108, 181), (800+d*113, 188), 4, '#bcd3ff')
    s.box(778, 292, 17, 26, '#b81f2c', 6, 5); s.box(805, 292, 17, 26, '#b81f2c', 6, 5); s.oval(778, 318, 21, 9, '#1b1024', 0); s.oval(822, 318, 21, 9, '#1b1024', 0)
    s.blob([(764, 296), (756, 250), (758, 206), (778, 182), (800, 177), (822, 182), (842, 206), (844, 250), (836, 296), (800, 302)], ['#ff6a4d', '#e02a30', '#a81526'], 7)
    s.box(783, 152, 34, 30, ['#ff7a5a', '#d92b33'], 4, 6); s.box(776, 136, 48, 20, ['#3fbf5f', '#1f8a40'], 6, 6); s.blob([(800, 138), (784, 122), (792, 112), (790, 94), (806, 106), (812, 90), (820, 112), (816, 126)], ['#fff08a', '#ff8a1e'], 6)
    s.curve((770, 216), (772, 202), (778, 196), (784, 194), 6, '#ffb3a0')
    for d in (-1, 1): s.oval(800+d*16, 225, 13, 15, '#ffffff', 5); s.oval(800+d*16+3, 228, 5.5, 7, INK, 0); s.line([(800+d*32, 200), (800+d*6, 211)], 9)
    s.c.new_path(); s.c.move_to(774, 252); s.c.curve_to(784, 262, 816, 262, 826, 252); s.c.curve_to(824, 284, 776, 284, 774, 252); s.c.close_path(); s.paint('#5d1420', 5); s.poly([(780, 257), (820, 257), (816, 265), (784, 265)], '#fff', 0)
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
    x = X(6.3)+62; s.box(x-118, Y(1.98), 226, 66, ['#d8323a', '#a81c29'], 10, 6); s.text('HOT WINGS', x-5, Y(1.52), 33, '#ffffff', '#5d0a17', .16)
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
    # the pier: sandy planks on pilings that go all the way down
    a, b = X(-8.6)-8, X(8.6)+8
    for i, px in enumerate((-8, -5.35, -2.7, 0, 2.7, 5.35, 8)):
        x = X(px); s.box(x-21, Y(-.8), 42, 1000, ['#9a6a42', '#7a5032', '#4f3524'], 4, 9); s.line([(x-9, Y(-1)), (x-9, Y(-4.5))], 5, '#c39363')
        s.box(x-27, Y(-3.75), 54, 26, ['#e8dcc0', '#b9a67e'], 8, 6); s.line([(x-25, Y(-3.87)), (x+25, Y(-3.87))], 3, '#8d7a55')
        for k in range(5): s.oval(x-15+k*8+s.r.uniform(-2, 2), Y(-4.35)+s.r.uniform(-9, 9), 5, 5, '#cfe0d2', 3)
        if i < 6: s.line([(x+22, Y(-1.1)), (X((-8, -5.35, -2.7, 0, 2.7, 5.35, 8)[i+1])-22, Y(-3.3))], 17); s.line([(x+22, Y(-1.1)), (X((-8, -5.35, -2.7, 0, 2.7, 5.35, 8)[i+1])-22, Y(-3.3))], 8, '#8a5c39')
    s.box(a+20, Y(-.42), b-a-40, 52, ['#7f5232', '#5c3a24'], 4, 9)
    for x in (X(-6.7), X(6.7)): s.oval(x, Y(-1.2), 40, 44, ['#4a4560', '#211d30'], 8); s.oval(x, Y(-1.2), 17, 20, '#5c3a24', 6); s.line([(x, Y(-.75)), (x, Y(-.45))], 7, '#e8dcc0')
    s.box(a, Y(.02), b-a, 46, ['#dba668', '#a8703f'], 7, 9)
    for i in range(43): x = a+18+i*(b-a-36)/42; s.line([(x, Y(-.02)), (x, Y(-.4))], 4, '#7d5130'); s.oval(x+20, Y(-.2), 3, 3, '#5c3a24', 0)
    s.poly([(a+26, Y(.17)), (b-26, Y(.17)), (b, Y(-.04)), (a, Y(-.04))], ['#fbe3a6', '#f0cb82'], 8)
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
    for i in range(14): s.tree(i*126-10, 470+(i % 3)*6, 92+(i*41 % 36), ('#2c5a5e', '#33665a', '#28505c')[i % 3], '#2a2440', ink=3, n=8)
    # shop: tan brick, shingled roof, white fascia with stripes
    s.poly([(250, 360), (340, 246), (1210, 246), (1300, 360)], ['#6b5563', '#4a3a4c'], 6); [s.line([(330-j*14, 262+j*18), (1220+j*14, 262+j*18)], 3, '#392c40') for j in range(6)]
    s.brick(290, 350, 970, 236, '#a57a5e', 44, 15); s.box(290, 350, 970, 236, None, 0, 6); s.box(280, 346, 990, 62, ['#ffffff', '#dfe2ec'], 3, 6); s.box(283, 384, 984, 11, '#e0252f', 0, 0); s.box(283, 396, 984, 8, '#2350b8', 0, 0)
    [(s.box(x-122, 336, 244, 62, ['#e8323a', '#b31a28'], 10, 6), s.text(w, x, 380, 40, '#ffffff', w=0, spread=2), s.glow(x, 366, 190, '#ff8f80', .4, .5)) for x, w in ((424, 'CORNER'), (1126, 'MART'))]
    s.box(330, 426, 890, 160, ['#fff6d6', '#ffe0a0', '#e6b06a'], 0, 6)
    for i in range(3): s.box(350+i*92, 446, 80, 124, ['#d8f3ff', '#8cc8ea'], 3, 4); [s.box(357+i*92+k*17, 460+j*36, 12, 26, ('#ff5d5d', '#ffd23c', '#4bbf73', '#5a7bff')[(i+j*2+k) % 4], 3, 2) for j in range(3) for k in range(4)]
    s.box(958, 470, 250, 100, ['#c98d4f', '#8f5a2f'], 2, 4); [s.box(970+k*29, 482+j*44, 22, 32, ('#ffd23c', '#ff8a3d', '#e8323a', '#4bbf73', '#fff')[(k*2+j) % 5], 3, 2) for j in range(2) for k in range(8)]
    s.box(650, 436, 250, 150, '#4a3a4c', 0, 5); s.box(662, 446, 110, 140, ['#fff9e2', '#ffd58a'], 0, 0); s.box(780, 446, 110, 140, ['#fff9e2', '#ffd58a'], 0, 0); s.line([(764, 500), (764, 540)], 6, '#8d95ad'); s.line([(788, 500), (788, 540)], 6, '#8d95ad'); s.box(684, 460, 66, 26, '#2350b8', 4, 3); s.text('24 HRS', 717, 479, 16, '#fff', w=0)
    for x in (320, 510, 930, 1236): s.glow(x, 430, 200, '#ffe9b0', .5)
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
    s.line([(130, 600), (130, 150)], 13, '#2f2a44'); s.line([(130, 160), (270, 160)], 9, '#2f2a44'); s.box(246, 164, 34, 86, '#e3b02c', 6, 5); [s.oval(263, 182+k*25, 9, 9, c, 3) for k, c in enumerate(('#ff4b3a', '#5c4a20', '#3c5a30'))]; s.glow(263, 182, 80, '#ff5a4a', .7)
    s.box(-20, 586, 1640, 22, ['#d8d6e2', '#9793ac'], 0, 5); s.box(-20, 606, 1640, 294, ['#7a7696', '#555277', '#353457'], 0, 0); s.speckle(0, 612, W, 288, ['#8d89a8', '#45426a', '#9b97b3'], 420, 1.5, 4)
    for i in range(-5, 6): s.line([(800+i*170, 608), (800+i*330, 900)], 3, (.2, .18, .35, .5))
    for y in (660, 750): s.line([(0, y), (W, y)], 3, (.2, .18, .35, .5))
    s.glow(790, 630, 620, '#ffe2a2', .5, .26); wash(s, '#2a2f6a', .1); s.save(f'{OUT}/map-gas.webp', True)

    s = cutout(52)
    y = Y(4.6)                                                                          # the canopy: a huge high floor
    for d in (-1, 1): s.box(X(d*2.1)-28, y+80, 56, Y(.05)-y-80, ['#ffffff', '#c9cede'], 4, 9); s.box(X(d*2.1)-28, y+250, 56, 26, '#e0252f', 0, 0); s.box(X(d*2.1)-28, y+282, 56, 14, '#2350b8', 0, 0); s.line([(X(d*2.1)-28, y+84), (X(d*2.1)-28, Y(.05))], 9); s.line([(X(d*2.1)+28, y+84), (X(d*2.1)+28, Y(.05))], 9)
    s.poly([(X(-5.8), y+84), (X(5.8), y+84), (X(5.5), y+112), (X(-5.5), y+112)], ['#6f7392', '#9ea3bf'], 8)
    for a in (-4.2, -1.05, 1.05, 4.2): s.box(X(a)-46, y+90, 92, 14, '#fffbe0', 5, 4); s.poly([(X(a)-46, y+112), (X(a)+46, y+112), (X(a)+140, y+390), (X(a)-140, y+390)], [(1, .95, .7, .26), (1, .95, .7, 0)], 0)
    s.box(X(-5.95), y+2, 1190, 84, ['#ffffff', '#dfe3ee'], 10, 10); s.box(X(-5.95)+5, y+46, 1180, 18, '#e0252f', 0, 0); s.box(X(-5.95)+5, y+68, 1180, 10, '#2350b8', 0, 0); s.text('GAS  ·  SNACKS  ·  SMASH', X(0), y+37, 25, '#e0252f', w=0, spread=5); s.box(X(-6.02), y-13, 1204, 22, ['#eef1f8', '#a3a9bf'], 9, 9)
    # ice freezer on the left, price sign on the right
    x, y = X(-8.4), Y(1.7); s.box(x-108, y+6, 216, 156, ['#ffffff', '#cfe2f2', '#9dbfd8'], 8, 9); [s.box(x+a, y+62, 92, 88, ['#dff3ff', '#8cc4e6'], 5, 6) for a in (-98, 6)]; [s.line([(x+a, y+92), (x+a, y+122)], 7, '#4a6f94') for a in (-14, 16)]
    s.box(x-98, y+16, 196, 40, ['#2f6be0', '#1c46a8'], 5, 5); s.text('ICE', x, y+48, 34, '#fff', w=0, spread=8); [s.poly([(x-104+i*30, y+10), (x-80+i*30, y+10), (x-92+i*30, y+17+i % 3*4)], '#fff', 3) for i in range(8)]; s.box(x-118, y-11, 236, 24, ['#ffffff', '#c3dcee'], 10, 9)
    x, y = X(8.6), Y(3.3); s.box(x-15, y+190, 30, Y(.05)-y-190, ['#b9bfd2', '#7d859e'], 3, 8); s.box(x-112, y+6, 224, 208, ['#f7f8fc', '#cfd4e2'], 10, 9); s.box(x-104, y+12, 208, 52, ['#e8323a', '#b31a28'], 6, 0); s.text('GAS', x, y+53, 42, '#fff', w=0, spread=6)
    for i, (a, b) in enumerate((('REG', '139.9'), ('PLUS', '154.9'), ('KO', '100%'))): s.text(a, x-98, y+94+i*45, 21, '#3a3350', w=0, align='l'); s.box(x-20, y+72+i*45, 118, 36, '#1a1526', 4, 4); s.text(b, x+39, y+101+i*45, 30, '#ff4b3a' if i < 2 else '#ffd23c', w=0)
    s.glow(x, y+110, 220, '#ffb0a0', .25); s.box(x-124, y-11, 248, 24, ['#ffffff', '#b9bfd2'], 9, 9)
    # the pumps
    for x in (X(-4.2), X(0), X(4.2)):
        t = Y(1.85); s.box(x-86, Y(.24), 172, 22, ['#f3d24a', '#caa01f'], 6, 7); s.box(x-68, t+20, 136, 150, ['#f7f8fc', '#c3c8d8'], 8, 9); s.box(x-52, t+34, 104, 48, '#1a1c30', 5, 5); s.text('42.0', x, t+56, 20, '#ffb03a', w=0); s.text('$ OUCH', x, t+76, 15, '#7df0b2', w=0)
        for i, c in enumerate(('#4bbf73', '#2350b8', '#e0252f')): s.box(x-46+i*33, t+92, 26, 22, c, 4, 4)
        s.box(x-52, t+124, 104, 36, ['#e0252f', '#a81824'], 4, 4); d = -1 if x < X(0) else 1; s.box(x+d*74-9, t+54, 18, 46, '#2b2740', 5, 6); s.curve((x+d*78, t+96), (x+d*128, t+170), (x+d*100, t+176), (x+d*70, t+150), 9); s.box(x-84, t-11, 168, 34, ['#ff5d58', '#c21d2a'], 9, 9); s.line([(x-70, t-2), (x+70, t-2)], 4, '#ffb3aa')
    slab(s, 10.2, '#8f8bab', '#c9c6d6', '#6a5a6c', kerb='#e0252f')
    for x in range(-9, 10): s.line([(X(x*1.06)+4, Y(.15)), (X(x*1.06)-2, Y(-.03))], 3, '#6a6689')
    s.oval(X(2.4), Y(.05), 86, 8, (.25, .2, .45, .5), 0); s.oval(X(2.4)-14, Y(.06), 40, 4, (.55, .9, 1, .4), 0); s.oval(X(2.4)+22, Y(.045), 26, 3, (1, .6, .9, .4), 0); cracks(s, 10.2, '#625e82', 13)
    x = X(6.6); s.box(x-24, Y(.95), 48, 86, ['#3fae6a', '#1f7443'], 6, 8); s.box(x-30, Y(1.02), 60, 14, '#2c8d53', 5, 6); s.text('TRASH', x, Y(.5), 12, '#fff', w=0); x = X(-6.4); s.box(x-24, Y(.6), 48, 50, ['#5a7bff', '#2f49c4'], 5, 7); s.line([(x+6, Y(.55)), (x+24, Y(1.2))], 7, '#d9a45c'); s.box(x+8, Y(1.3), 40, 12, '#1d1826', 3, 4)
    s.save(f'{OUT}/set-gas.webp')
    s = Ink(540, 290, 1)                                                                # lift: a tire on its side
    s.box(36, 104, 468, 116, ['#4a4560', '#211d30'], 40, 12); [s.line([(70+i*36, 118), (58+i*36, 206)], 7, '#17131f') for i in range(12)]; s.oval(270, 108, 226, 24, ['#5d5876', '#37324a'], 10); s.oval(270, 106, 120, 11, '#c9cede', 7); s.save(f'{OUT}/lift-gas.webp')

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
        if k:
            s.box(x+118, y-26, 98, 42, ['#ffffff', '#e2dcee'], 16, 7); s.stamp(f'{HERE}/sleep-originals.png', (717, 900, 1084, 1092), x-62, y-128, .71)
            s.blob([(x-216, y+14), (x-206, y-34), (x-150, y-62), (x-60, y-104), (x+18, y-112), (x+56, y-84), (x+66, y-30), (x+70, y+20), (x-80, y+30)], [tone(blanket, .1), blanket], 8); s.curve((x-150, y-30), (x-100, y-58), (x-40, y-70), (x+10, y-66), 5, dark); s.curve((x-120, y-6), (x-60, y-26), (x-20, y-30), (x+34, y-26), 5, dark); s.curve((x+22, y-108), (x+52, y-82), (x+62, y-40), (x+66, y+2), 9, trim)
        s.box(x-(120 if d < 0 else 216), y-6, 336, 74, [blanket, dark], 14, 8)
        if k: [s.line([(x-196+i*44, y+2), (x-196+i*44, y+60)], 7, tone(blanket, -.35)) for i in range(7)]; [s.line([(x-208, y+16+i*22), (x+112, y+16+i*22)], 5, trim) for i in range(2)]
        else: [s.oval(x-96+i*44, y+20+(i % 2)*22, 9, 9, trim, 3) for i in range(7)]
        if not k: s.box(x+d*170-46, y-8, 92, 30, ['#ffffff', '#e2dcee'], 14, 7)
        s.line([(x-200, y-5), (x+200, y-5)], 5, tone(blanket, .4))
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

maps = {'hq': hq, 'school': school, 'wingers': wingers, 'beach': beach, 'plains': plains, 'gas': gas, 'mcneill': mcneill}
if __name__ == '__main__':
    for k in sys.argv[1:] or maps: maps[k](); print(k)
