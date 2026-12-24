"""Ricky: python3 art/ricky.py   (needs Pillow, numpy, scipy and cairocffi)
He is built like Tank, so he starts from Tank's drawings in art/ and gets his own hair, glasses, moustache, goatee,
white ribbed tank top, grey gym shorts and crocs: purple on his left foot, black on his right.
Writes ricky-frames (the usual 16 poses), ricky-extras (flexing and four sleeping poses) and ricky-rage (the furious
version his ultimate uses), and prints the frame boxes that atlas-data.ts needs.
All points below are pixels on the sheet each pose comes from."""
import os, sys, math
import numpy as np, cairocffi as cairo
from PIL import Image
from scipy import ndimage as nd
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', 'public')
sys.path.insert(0, HERE)
from ricky_poses import POSES, EXTRAS
INK = np.array([18, 12, 16.])
SKIN = [np.array(c, float) for c in ((150, 78, 48), (203, 116, 72), (238, 157, 101), (253, 190, 132))]  # deep, shade, main, light
CLOTH = [np.array(c, float) for c in ((120, 122, 142), (188, 191, 208), (238, 239, 246), (255, 255, 255))]
SHORT = [np.array(c, float) for c in ((52, 55, 68), (84, 89, 106), (124, 130, 148), (168, 174, 190))]
CROC = {'L': [np.array(c, float) for c in ((66, 26, 122), (98, 46, 172), (136, 74, 220), (186, 136, 250))],
        'R': [np.array(c, float) for c in ((26, 26, 34), (42, 43, 54), (62, 64, 78), (112, 116, 136))]}
def ramp(cols, k):
    """k from 0 (deep) to 1 (light) along four colours."""
    k = np.clip(k, 0, 1)*3; i = np.minimum(k.astype(int), 2); f = (k-i)[..., None]; c = np.array(cols)
    return c[i]*(1-f)+c[i+1]*f
def hsv(a):
    r, g, b = [a[..., i]/255 for i in range(3)]; mx = np.maximum(np.maximum(r, g), b); mn = np.minimum(np.minimum(r, g), b); d = mx-mn+1e-6
    h = np.where(mx == r, (g-b)/d % 6, np.where(mx == g, (b-r)/d+2, (r-g)/d+4))*60
    return h, d/(mx+1e-6), mx
def smooth(c, pts, close=False, first=True):
    n = len(pts)
    if first: c.move_to(*pts[0])
    else: c.line_to(*pts[0])
    for i in range(n if close else n-1):
        g = (lambda k: pts[k % n]) if close else (lambda k: pts[max(0, min(n-1, k))])
        a, b, d, e = g(i-1), g(i), g(i+1), g(i+2)
        c.curve_to(b[0]+(d[0]-a[0])/6, b[1]+(d[1]-a[1])/6, d[0]-(e[0]-b[0])/6, d[1]-(e[1]-b[1])/6, *d)
    if close: c.close_path()
class Layer:
    """A cairo canvas in sheet pixels, offset to the pose being drawn."""
    def __init__(s, w, h, ox, oy):
        s.w, s.h = w, h; s.s = cairo.ImageSurface(cairo.FORMAT_ARGB32, w, h); s.c = cairo.Context(s.s); s.c.translate(-ox, -oy)
        s.c.set_line_join(cairo.LINE_JOIN_ROUND); s.c.set_line_cap(cairo.LINE_CAP_ROUND)
    def array(s):
        a = np.frombuffer(bytes(s.s.get_data()), np.uint8).reshape(s.h, s.s.get_stride()//4, 4)[:, :s.w].astype(float)
        return np.dstack([a[..., 2], a[..., 1], a[..., 0]]), a[..., 3]/255
def over(img, lay):
    """img is straight RGBA floats (0-255), lay a Layer. Returns lay on top."""
    rgb, al = lay.array(); A = img[..., 3]/255; out = al+A*(1-al)
    img[..., :3] = np.where(out[..., None] > 0, (rgb+img[..., :3]*(A*(1-al))[..., None])/np.maximum(out, 1e-6)[..., None], 0); img[..., 3] = out*255
    return img
def under(img, below):
    A, B = img[..., 3]/255, below[..., 3]/255; out = A+B*(1-A)
    rgb = np.where(out[..., None] > 0, (img[..., :3]*A[..., None]+below[..., :3]*(B*(1-A))[..., None])/np.maximum(out, 1e-6)[..., None], 0)
    return np.dstack([rgb, out*255])
def col(c, v, a=1): c.set_source_rgba(*(np.asarray(v)/255), a)
def mix(a, b, k): return a+(b-a)*k
def fill_in(rgb, hole, src):
    """Fill a hole smoothly from the source pixels around it."""
    if not hole.any() or not src.any(): return rgb
    out = rgb.copy(); num = np.zeros_like(rgb); den = np.zeros(hole.shape)
    for s in (2, 5, 11, 24):
        w = nd.gaussian_filter(src.astype(float), s); k = np.clip(w*6, 0, 1)*(1-np.clip(den, 0, 1))
        for i in range(3): num[..., i] += k*nd.gaussian_filter(rgb[..., i]*src, s)/np.maximum(w, 1e-6)
        den += k
    f = num/np.maximum(den, 1e-6)[..., None]; out[hole] = f[hole]; return out
def croc_frame(heel, toe, flip=False):
    ux, uy = toe[0]-heel[0], toe[1]-heel[1]; n = math.hypot(ux, uy); f = -1 if flip else 1; return n, lambda x, y: (heel[0]+ux*x+uy*y*f, heel[1]+uy*x-ux*y*f)
def draw_croc(c, heel, toe, side, flip=False):
    deep, shade, main, light = CROC[side]; n, P = croc_frame(heel, toe, flip); p = lambda *q: [P(*k) for k in q]
    body = p((-.02, .02), (-.05, .2), (-.02, .36), (.1, .42), (.24, .37), (.36, .43), (.5, .5), (.7, .47), (.92, .34), (1.03, .18), (1.0, .02), (.5, -.01))
    c.new_path(); smooth(c, body, True); col(c, INK); c.set_line_width(8.4); c.stroke_preserve(); col(c, main); c.fill_preserve()
    c.save(); c.clip()
    c.new_path(); smooth(c, p((-.2, .2), (.2, .2), (.6, .22), (.9, .17), (1.2, .1), (1.2, -.2), (-.2, -.2)), True); col(c, shade); c.fill()
    c.new_path(); smooth(c, p((.42, .47), (.62, .46), (.82, .37), (.95, .25))); col(c, light, .8); c.set_line_width(n*.05); c.stroke()
    c.new_path(); smooth(c, p((-.2, .115), (.4, .1), (1.2, .115))); col(c, deep); c.set_line_width(n*.028+.8); c.stroke()   # sole
    c.restore()
    for x, y in ((.56, .39), (.7, .37), (.63, .28), (.78, .27), (.88, .24), (.5, .28)):     # the holes
        q = P(x, y); c.new_path(); c.arc(*q, max(1.3, n*.028), 0, 7); col(c, INK*.6+deep*.2); c.fill()
    c.new_path(); smooth(c, p((.38, .33), (.2, .27), (.02, .25), (-.05, .28))); col(c, INK); c.set_line_width(n*.115+2.6); c.stroke_preserve(); col(c, mix(main, light, .35)); c.set_line_width(n*.115-1); c.stroke()
    q = P(.38, .33); c.new_path(); c.arc(*q, n*.06, 0, 7); col(c, light); c.fill_preserve(); col(c, INK); c.set_line_width(1.4); c.stroke()
def draw_leg(c, L, skin):
    deep, shade, main, light = skin; kx, ky = L['knee']; n, P = croc_frame(L['heel'], L['toe'], L.get('flip')); ax, ay = P(.17, .3)
    dx, dy = ax-kx, ay-ky; d = math.hypot(dx, dy) or 1; dx, dy = dx/d, dy/d; nx, ny = -dy, dx
    wk, wa = L.get('w', 40)/2, L.get('a', 25)/2
    at = lambda t, s: (kx+(ax-kx)*t+nx*s, ky+(ay-ky)*t+ny*s)
    shape = [at(-.25, wk*.9), at(.05, wk), at(.4, wk*.98), at(.8, wa*1.12), at(1.15, wa), at(1.15, -wa), at(.8, -wa*1.1), at(.4, -wk*.92), at(.05, -wk), at(-.25, -wk*.9)]
    c.new_path(); smooth(c, shape, True); col(c, INK); c.set_line_width(8.4); c.stroke_preserve(); col(c, main); c.fill_preserve()
    c.save(); c.clip(); s = 1 if nx > 0 or (abs(nx) < .2 and ny > 0) else -1
    c.new_path(); smooth(c, [at(-.3, s*wk*.35), at(.3, s*wk*.5), at(.7, s*wa*.3), at(1.2, s*wa*.3), at(1.2, s*60), at(-.3, s*60)], True); col(c, shade); c.fill()
    c.new_path(); smooth(c, [at(-.1, -s*wk*.72), at(.4, -s*wk*.68), at(.85, -s*wa*.62)]); col(c, light, .85); c.set_line_width(3.2); c.stroke()
    c.new_path(); smooth(c, [at(.2, s*wk*.05), at(.5, s*wk*.2), at(.72, s*wk*.05)]); col(c, deep, .75); c.set_line_width(1.8); c.stroke()
    c.restore()
    draw_croc(c, L['heel'], L['toe'], L['side'], L.get('flip'))
def draw_face(c, F, rage):
    """Glasses, moustache and goatee, hung off the two eyes."""
    (ex, ey), (fx, fy) = F['eye'], F['far']; g = F.get('k', 1); r = math.atan2(fy-ey, fx-ex)+F.get('tilt', 0); co, si = math.cos(r), math.sin(r)
    at = lambda x, y: (ex+(x*co-y*si)*g, ey+(x*si+y*co)*g); hair = np.array([34, 20, 20.])
    gap = math.hypot(fx-ex, fy-ey)/g
    def lens(x, w, h):
        q = [(x-w/2, -h/2-1), (x+w/2, -h/2-.6), (x+w/2-.8, h/2-1), (x-w/2+.8, h/2-1)]; rr = 2.8
        c.new_path(); m = len(q)
        for i in range(m):
            a, b, d = q[i-1], q[i], q[(i+1) % m]; la, ld = math.dist(a, b), math.dist(d, b)
            s = (b[0]+(a[0]-b[0])*rr/la, b[1]+(a[1]-b[1])*rr/la); e = (b[0]+(d[0]-b[0])*rr/ld, b[1]+(d[1]-b[1])*rr/ld)
            (c.move_to if i == 0 else c.line_to)(*at(*s)); c.curve_to(*at(*b), *at(*b), *at(*e))
        c.close_path()
    nw, fw, h = F.get('lens', (21, 13.6, 13.6))
    if rage:      # eyes burn right through the lenses
        for x, w in ((0, nw), (gap+.5, fw)):
            lens(x, w, h); col(c, (255, 236, 120)); c.fill(); c.new_path(); q = at(x+w*.08, .4); c.arc(*q, w*.2, 0, 7); col(c, (255, 255, 255)); c.fill()
            c.new_path(); c.move_to(*at(x-w/2-1, -h/2-1)); c.line_to(*at(x+w/2+1, -h/2-1)); c.line_to(*at(x+w/2+1, -h/2+(5 if x == 0 else 1.5))); c.line_to(*at(x-w/2-1, -h/2+(1.5 if x == 0 else 5))); c.close_path(); col(c, INK); c.fill()
    if not F.get('closed') or True:
        for x, w in ((0, nw), (gap+.5, fw)):
            lens(x, w, h); col(c, (255, 255, 255), .1); c.fill_preserve(); col(c, (40, 40, 50)); c.set_line_width(2.7*g); c.stroke_preserve(); col(c, (196, 202, 216)); c.set_line_width(1.15*g); c.stroke()
        for q in ([(nw/2, -2.2), (gap+.5-fw/2, -2.2)], [(-nw/2, -2.5), F.get('temple', (-23, 4))]):
            c.new_path(); c.move_to(*at(*q[0])); c.line_to(*at(*q[1])); col(c, (40, 40, 50)); c.set_line_width(2.7*g); c.stroke_preserve(); col(c, (196, 202, 216)); c.set_line_width(1.15*g); c.stroke()
    mx, my = F['lip']; q = lambda x, y: (mx+(x*co-y*si)*g, my+(x*si+y*co)*g)      # middle of the upper lip
    W = F.get('tash', 11)
    c.new_path(); smooth(c, [q(-W, 2.6), q(-W*.55, -1.6), q(0, -3.1), q(W*.5, -2.4), q(W*.9, 1.6), q(W*.45, .3), q(0, -.4), q(-W*.5, .6)], True); col(c, hair, .93); c.fill()
    gx, gy = F['chin']; q = lambda x, y: (gx+(x*co-y*si)*g, gy+(x*si+y*co)*g)     # middle of the bottom of the chin
    H = F.get('goat', 8)
    c.new_path(); smooth(c, [q(-6.5, -2.2), q(-4.2, -H*.62), q(-1.6, -H), q(2, -H), q(5, -H*.6), q(6.6, -2), q(3, .8), q(-3, .8)], True); col(c, hair, .9); c.fill()
def build(src, box, F, rage=False, pad=46):
    l, r, t, b = box; H, W = src.shape[:2]; ox, oy = l-pad, t-pad; w, h = r-l+pad*2, b-t+pad*2
    img = np.zeros((h, w, 4)); x0, y0, x1, y1 = max(0, ox), max(0, oy), min(W, ox+w), min(H, oy+h); img[y0-oy:y1-oy, x0-ox:x1-ox] = src[y0:y1, x0:x1]
    # Neighbouring poses can poke into the crop.
    lab, n = nd.label(img[..., 3] > 20)
    if n > 1:
        size = nd.sum(np.ones_like(lab), lab, range(1, n+1)); img[(lab != 1+int(np.argmax(size)))] = 0
    yy, xx = np.mgrid[0:h, 0:w]; X, Y = xx+ox, yy+oy
    def area(pts, curve=False):
        la = Layer(w, h, ox, oy); la.c.new_path()
        if curve: smooth(la.c, pts, True)
        else: [la.c.line_to(*p) for p in pts]; la.c.close_path()
        la.c.set_source_rgb(1, 1, 1); la.c.fill(); return la.array()[1]
    def strokes(paths, width):
        la = Layer(w, h, ox, oy)
        for p in paths: la.c.new_path(); smooth(la.c, p); la.c.set_source_rgb(1, 1, 1); la.c.set_line_width(width); la.c.stroke()
        return la.array()[1] > .5
    rgb = img[..., :3]; al = img[..., 3]; hue, sat, val = hsv(rgb); solid = al > 128; inside = nd.distance_transform_edt(al > 150)
    teal = solid & (hue > 160) & (hue < 212) & (sat > .4) & (val > .13); navy = solid & (hue > 218) & (hue < 270) & (sat > .22) & (val > .12) & (val < .55)
    lab, n = nd.label(navy); big = nd.sum(np.ones_like(lab), lab, range(n+1)) > 220; big[0] = False; navy = big[lab]
    skin = solid & (hue > 8) & (hue < 40) & (sat > .32) & (val > .62)
    ex, ey = F['eye']; g = F.get('k', 1)
    lab, _ = nd.label(skin); face = lab == lab[int(ey+(14 if not F.get('cheek') else F['cheek'][1])*g-oy), int(ex+(-12 if not F.get('cheek') else F['cheek'][0])*g-ox)]
    parts = skin & ~face; lab, n = nd.label(parts); big = nd.sum(np.ones_like(lab), lab, range(n+1)) > 160*g*g; big[0] = False; arms = big[lab]
    if F['tank'][0]['path'] and len(F['tank'][0]['edges']) == 3:      # the bare neck inside the collar belongs with the head
        q = F['tank'][0]['edges'][0]; coll = area([(q[0][0]-3, q[0][1]-28), *q, (q[-1][0]+3, q[-1][1]-28)]) > .5; tot = nd.sum(np.ones_like(lab), lab, range(n+1)); ins = nd.sum(coll, lab, range(n+1))
        near = ins > .55*tot; near[0] = False; face |= near[lab]; arms &= ~near[lab]
    lum = rgb@np.array([.3, .59, .11])
    # 1. Shirt off: scrubs, and everything pinned to them, become skin.
    torso = area(F['chest']) > .5
    bare = rgb.copy(); k = np.clip((lum-38)/(122-38), 0, 1); tone = ramp(SKIN, .3+.5*k)
    edge = np.clip((lum-14)/26, 0, 1)[..., None]
    cover = solid & (nd.distance_transform_edt(~teal) < 7) & ~arms & ~face & (Y < F['box'][3]-60) & ~(F_head(X, Y, F) > 0) & ~navy; tone = ramp(SKIN, np.where(lum > 130, .84+.16*np.clip((lum-130)/80, 0, 1), .3+.5*k))
    cover &= (nd.distance_transform_edt(~arms) > 2.2) | teal | (hue > 120); cover |= teal | solid & (hue > 150) & (hue < 215) & (sat > .3) & (val > .05) & ~arms & ~navy & (Y < F['box'][3]-60*g); bare[cover] = (INK*(1-edge)+tone*edge)[cover]
    near_arm = nd.distance_transform_edt(~arms) < 4.6; near_navy = nd.distance_transform_edt(~navy) < 4
    junk = torso & ~teal & ~skin & solid & (inside > 5.2) & ~near_arm & ~near_navy & (nd.distance_transform_edt(~face) > 4.6)
    pale = solid & (hue > 28) & (hue < 62) & (sat > .15) & (val > .6) & torso
    hole = (nd.binary_dilation(junk, iterations=1) & ~arms & ~face & (inside > 5)) | (strokes(F['cuffs'], F.get('cuff', 11)) & (inside > 5))
    vee = (lum < 90) & solid & (nd.distance_transform_edt(~teal) < 7) & (nd.distance_transform_edt(~face) < 7) & (Y > ey+30*g) & (inside > 5) & ~(F_head(X, Y, F, .92) > 0) & ~arms & ~near_arm
    hole |= nd.binary_dilation(vee, iterations=2) & (inside > 4) & ~(F_head(X, Y, F, .95) > 0) & ~near_arm
    clean = (teal | skin) & (lum > 60) & ~nd.binary_dilation(hole, iterations=2) & solid
    bare = fill_in(bare, hole & solid, clean)
    # a tan for the skin he was drawn with
    tan = skin & solid; bare[tan] = bare[tan]*np.array([.955, .925, .885])
    # 2. The tank top.
    T = sum(area(p, False) if False else tank_area(p, w, h, ox, oy) for p in F['tank']); T = np.clip(T, 0, 1)
    can = solid & (inside > 3.2) & ~arms & ~navy & ~(near_navy & (lum < 46))
    keep_line = near_arm & (lum < 62) & ~teal & ~junk
    can &= ~keep_line; can = nd.gaussian_filter(can.astype(float), .6)
    shade = nd.gaussian_filter(np.where(teal, lum, 0), 5)/np.maximum(nd.gaussian_filter(teal.astype(float), 5), .02); shade = np.clip((shade-52)/46, 0, 1)
    fold = np.clip((nd.gaussian_filter(np.where(teal, lum, shade*46+52), 1.2)-(shade*46+52))/40, -.5, .3)*(teal & ~hole)
    cloth = ramp(CLOTH, .42+.36*shade+.3*fold)
    ux, uy = F.get('axis', (0, 1)); across = X*uy-Y*ux; rib = .5+.5*np.cos(across*2*math.pi/5.2*g**-1); cloth *= (1-.085*rib[..., None]**3)
    rim = pale & (T > .5); cloth[rim] = (255, 250, 232)
    m = (T*can)[..., None]; bare = bare*(1-m)+cloth*m
    lay = Layer(w, h, ox, oy)
    for p in F['tank']:
        for e in p['edges']: lay.c.new_path(); smooth(lay.c, e); col(lay.c, INK); lay.c.set_line_width(3.1*g); lay.c.stroke()
    lr, la = lay.array(); ok = nd.gaussian_filter((solid & (inside > 2) & ~nd.binary_dilation(arms, iterations=1) & (nd.distance_transform_edt(~face) > (0 if F.get('chinfree') else 0))).astype(float), .7)*la*(1-F_head(X, Y, F)); bare = bare*(1-ok[..., None])+INK*ok[..., None]
    # Loose dots and hairlines left where two colours met.
    for _ in range(2):
        L2 = bare@np.array([.3, .59, .11]); thin = (nd.grey_closing(L2, size=(4, 4))-L2 > 26) | (L2-nd.grey_opening(L2, size=(3, 3)) > 40)
        thin &= nd.binary_dilation(cover | hole, iterations=3) & (inside > 5.5) & ~near_navy & ~near_arm & (la < .1) & ~(F_head(X, Y, F, .97) > 0); good = solid & ~nd.binary_dilation(thin) & (L2 > 70); wt = np.maximum(nd.gaussian_filter(good.astype(float), 1.8), 1e-4)
        blur = np.dstack([nd.gaussian_filter(bare[..., i]*good, 1.8)/wt for i in range(3)]); fix = nd.binary_dilation(thin) & (wt > .08) & ~near_navy & ~near_arm & (la < .1) & (inside > 5); bare[fix] = blur[fix]
    # 3. Shorts.
    zone = solid & (nd.distance_transform_edt(~navy) < 9) & ~face & ~teal & (nd.distance_transform_edt(~arms) > 1.5) & (nd.distance_transform_edt(~teal) > 2.5) & ~(F_head(X, Y, F) > 0)
    k = np.clip((lum-26)/(82-26), 0, 1); s = ramp(SHORT, np.where(lum > 82, .87+.13*np.clip((lum-82)/60, 0, 1), .12+.75*k)); edge = np.clip((lum-14)/20, 0, 1)[..., None]
    bare[zone | navy] = (INK*(1-edge)+s*edge)[zone | navy]
    if F.get('pockets'):
        P = sum(area(p) for p in F['pockets']) > .5; P &= (inside > 6) & solid & ~arms & ~near_arm
        flat = fill_in(bare, P, navy & (lum > 40) & ~nd.binary_dilation(P, iterations=2)); f = np.clip(nd.gaussian_filter(P.astype(float), 2.2)*1.5-.25, 0, 1)[..., None]*(navy | P)[..., None]*(inside > 5)[..., None]; bare = bare*(1-f)+flat*f
    soft = nd.binary_dilation(cover | hole | zone, iterations=1) & (T < .5); calm = np.dstack([nd.median_filter(bare[..., i], 3) for i in range(3)]); bare[soft] = calm[soft]
    img[..., :3] = np.clip(bare, 0, 255)
    # 4. Darker, bigger hair.
    head = ((X-ex+6*g)/(64*g))**2+((Y-ey+6*g)/(58*g))**2 < 1
    if 'headbox' in F: q = F['headbox']; head = (X > q[0]) & (X < q[2]) & (Y > q[1]) & (Y < q[3])
    brown = solid & head & (hue > 5) & (hue < 45) & (val < .6) & (sat > .22) & (lum < 105); gold = solid & head & (hue > 25) & (hue < 62) & (val > .5) & (sat > .15) & ~skin & ~face & (Y < ey+30*g) & ((Y < ey-14*g) | (X < ex-22*g))
    gold &= nd.distance_transform_edt(~brown) < 7*g
    c = img[..., :3]; c[brown] = c[brown]*np.array([.56, .5, .54])+np.array([4, 1, 3]); c[gold] = c[gold]*np.array([.42, .34, .3])
    al2 = img[..., 3].copy()
    if F.get('grow', True):
        # His curls again, bigger, showing all round where the edge of the old ones was.
        H = nd.binary_dilation(brown | gold, iterations=int(5*g)) & (al > 0) & head & ~face & ~arms & (nd.distance_transform_edt(~arms) > 8) & (Y < ey+np.where(X < ex-14*g, F.get('nape', 34), -2)*g) & ~(torso & (Y > ey+26*g)); z = F.get('puff', 1.17); hx, hy = ex-2*g, ey-15*g
        a = np.where(H, al, 0.); sy, sx = (Y-hy)/z+hy-oy, (X-hx)/z+hx-ox; A = nd.map_coordinates(a, [sy, sx], order=1)
        C = np.dstack([nd.map_coordinates(img[..., i]*a/255, [sy, sx], order=1) for i in range(3)])/np.maximum(A/255, 1e-3)[..., None]; big = np.dstack([np.clip(C, 0, 255), A*((X < ex-14*g) | (Y < ey+2*g))])
        ring = H & (inside < 8.5*g) & (Y < ey+14*g) & (big[..., 3] > 200); keep = np.clip(nd.gaussian_filter((~ring).astype(float), .8), 0, 1); top = img.copy(); top[..., 3] = np.where(ring | (keep < 1) & (big[..., 3] > 200), top[..., 3]*keep, top[..., 3])
        img = under(top, big)
    # 5. Below the hem: bare shins and crocs. Feet seen end on keep their drawing and only change colour.
    c = img[..., :3]
    for kind, pts in F.get('paint', []):
        P = (area(pts) > .5) & solid & ~arms
        if kind == 'skin': m = P & (zone | navy); c[m] = (INK*(1-edge)+ramp(SKIN, .3+.75*k)*edge)[m]
        else: m = P & (sat < .3) & (lum > 26); q = np.clip((lum-90)/150, 0, 1); c[m] = (INK*(1-np.clip((lum-26)/50, 0, 1))[..., None]+ramp(CROC[kind], q*.92)*np.clip((lum-26)/50, 0, 1)[..., None])[m]
    if F.get('lines') or F.get('dots'):
        la = Layer(w, h, ox, oy)
        for p in F.get('lines', []): la.c.new_path(); smooth(la.c, p); col(la.c, INK); la.c.set_line_width(4.6*g); la.c.stroke()
        for x, y in F.get('dots', []): la.c.new_path(); la.c.arc(x, y, 2.3, 0, 7); col(la.c, INK); la.c.fill()
        over(img, la)
    legs = F['legs']
    for L in legs: e = area(L['cut']); img[..., 3] *= 1-e
    back = np.zeros_like(img)
    for L in legs:
        if L.get('over'): continue
        la = Layer(w, h, ox, oy); draw_leg(la.c, L, SKIN); over(back, la)
    img = under(img, back)
    for L in legs:
        la = Layer(w, h, ox, oy)
        if L.get('over'): draw_leg(la.c, L, SKIN)
        if L.get('hem'):
            a, b = L['hem']; mx, my = (a[0]+b[0])/2, (a[1]+b[1])/2; dx, dy = L['heel'][0]-mx, L['heel'][1]-my; d = math.hypot(dx, dy); s = 3.2; m = (mx+dx/d*s, my+dy/d*s)
            la.c.new_path(); smooth(la.c, [(mix(m[0], a[0], .93), mix(m[1], a[1], .93)), m, (mix(m[0], b[0], .93), mix(m[1], b[1], .93))]); col(la.c, INK); la.c.set_line_width(4.8*g); la.c.stroke()
            ux, uy = -dx/d*6*g, -dy/d*6*g; k = .86
            la.c.new_path(); smooth(la.c, [(mix(m[0], a[0], k)+ux, mix(m[1], a[1], k)+uy), (m[0]+ux, m[1]+uy), (mix(m[0], b[0], k)+ux, mix(m[1], b[1], k)+uy)]); col(la.c, SHORT[0], .75); la.c.set_line_width(1.7*g); la.c.stroke()
        over(img, la)
    if rage: img = furious(img, F, X, Y, brown, arms)
    la = Layer(w, h, ox, oy); draw_face(la.c, F, rage); over(img, la)
    return img, ox, oy
def skin_near(arms): return nd.distance_transform_edt(~arms) < 5
def F_head(X, Y, F, z=1.):
    """1 over the head, so shirt lines never cross his face."""
    ex, ey = F['eye']; g = F.get('k', 1); cx, cy = F.get('jaw', (ex+3*g, ey+4*g)); return (((X-cx)/(31*g*z))**2+((Y-cy)/(33*g*z))**2 < 1).astype(float)
def tank_area(p, w, h, ox, oy):
    la = Layer(w, h, ox, oy); c = la.c; c.new_path(); first = True
    for q in p['path']:
        if isinstance(q, list): smooth(c, q, False, first)
        else: (c.move_to if first else c.line_to)(*q)
        first = False
    c.close_path(); c.set_source_rgb(1, 1, 1); c.fill(); return la.array()[1]
def furious(img, F, X, Y, brown, arms):
    """Skin goes from tan to red hot, with veins."""
    c = img[..., :3]; h, s, v = hsv(c); al = img[..., 3] > 0; skin = al & (h > 5) & (h < 42) & (s > .34) & (v > .5) & ~brown; lum = c@np.array([.3, .59, .11])
    k = np.clip((lum-85)/(205-85), 0, 1); hot = ramp([np.array(q, float) for q in ((120, 8, 16), (190, 18, 22), (240, 52, 34), (255, 150, 84))], k)
    c[skin] = hot[skin]; img[..., :3] = c; return img
def boxed(img, thr=14):
    a = img[..., 3] > thr; ys, xs = np.where(a); return xs.min(), xs.max()+1, ys.min(), ys.max()+1
def sheet(items, cols, cell, name):
    from airpods import bleed
    rows = -(-len(items)//cols); S = np.zeros((rows*cell[1], cols*cell[0], 4)); frames = []
    for i, (img, ox, oy, foot, anchor) in enumerate(items):
        l, r, t, b = boxed(img); w, h = r-l, b-t; assert w <= cell[0]-10 and h <= cell[1]-10, (name, i, w, h)
        cx, cy = i % cols*cell[0]+(cell[0]-w)//2, i//cols*cell[1]+(cell[1]-h)//2; S[cy:cy+h, cx:cx+w] = img[t:b, l:r]
        frames.append([int(v) for v in (cx, cx+w, cy, cy+foot-oy-t, cx+anchor-ox-l)])
    out = np.clip(S, 0, 255).astype(np.uint8); Image.fromarray(bleed(out)).save(os.path.join(OUT, name+'.webp'), quality=92, alpha_quality=100, method=6, exact=True)
    print(f' "{name}": [\n'+',\n'.join('  '+str(f) for f in frames)+'\n ],', out.shape[1::-1]); return out
if __name__ == '__main__':
    load = lambda n: np.array(Image.open(os.path.join(HERE, n+'.png')).convert('RGBA')).astype(float)
    src = {n: load(n) for n in ('owen-frames', 'ult-tech-gym', 'sleep-newcomers')}
    def make(F, rage=False): img, ox, oy = build(src[F['sheet']], F['box'], F, rage); return img, ox, oy, F['box'][3], F['anchor']
    only = [int(a) for a in sys.argv[1:]]
    if only:
        for i in only:
            img = make((POSES+EXTRAS)[i], '-r' in sys.argv)[0]; g = np.full(img.shape[:2]+(3,), (120, 130, 150.)); a = img[..., 3:]/255; Image.fromarray(np.clip(img[..., :3]*a+g*(1-a), 0, 255).astype(np.uint8)).save(f'/tmp/m/r{i}.png')
        sys.exit()
    sheet([make(F) for F in POSES], 4, (350, 350), 'ricky-frames')
    sheet([make(F) for F in EXTRAS], 3, (420, 440), 'ricky-extras')
    sheet([make(F, True) for F in POSES], 4, (350, 350), 'ricky-rage')
