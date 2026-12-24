"""Ethan's haircut: python3 art/ethan_hair.py
His sheets in art/ were drawn with curls. This shaves them off and gives him a straight-fringed bowl cut with a very
high taper, on every pose he appears in, and writes the public WebPs. Run it again after redrawing any of his sheets.
Every head is placed by two points: the middle of the ear, and the far edge of the face level with the eyebrows."""
import os, sys, math
import numpy as np, cairocffi as cairo
from PIL import Image
from scipy import ndimage as nd
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', 'public')
sys.path.insert(0, HERE)
E0, T0 = (44, 73), (100, 45)   # the same two points on the template head
# sheet: [(corner of the head box, ear, far edge of the face, fringe lift, mirrored)]
heads = {
 'ethan-frames': [((90, 5), (44, 73), (100, 45), 0), ((425, 72), (46, 76), (105, 47), 0), ((710, 0), (43, 70), (99, 43), 0), ((1036, 55), (47, 72), (105, 46), 0),
  ((116, 332), (42, 70), (101, 50), 0), ((425, 330), (45, 71), (105, 46), 0), ((735, 330), (45, 71), (103, 47), 0), ((1060, 330), (45, 71), (104, 48), 0),
  ((123, 668), (36, 71), (98, 52), 0), ((384, 636), (51, 73), (106, 44), 0), ((670, 640), (47, 73), (103, 46), 0), ((1018, 638), (41, 73), (97, 45), 0),
  ((130, 960), (41, 72), (101, 53), 0), ((460, 995), (43, 70), (103, 55), 0), ((652, 952), (54, 83), (107, 45), 5), ((1035, 965), (42, 66), (95, 41), 2, False, 0)],
 'ult-props': [((355, 98), (120, 93), (32, 68), 1, True), ((1020, 98), (37, 87), (127, 72), 3)],
 'ult-friends': [((520, 838), (69, 108), (143, 64), 0), ((940, 838), (56, 107), (138, 62), 4, False, .78)],
 'sleep-newcomers': [((140, 748), (35, 77), (109, 75), 0), ((455, 798), (28, 80), (112, 81), 0), ((915, 895), (41, 63), (124, 88), 0), ((1190, 772), (46, 103), (121, 60), 0)],
}
ZONE = [(8, 58), (2, 30), (22, 2), (60, -4), (100, 0), (116, 24), (116, 60), (103, 66), (97, 40), (60, 40), (55, 80), (49, 100), (36, 104), (14, 92)]
FACE = [(49, 38), (75, 36), (98, 33), (99.5, 50), (108, 64), (106, 92), (60, 96), (54, 80), (49, 62)]
def curve(c, pts, close=True):
    """Smooth line through points."""
    n = len(pts); c.move_to(*pts[0])
    for i in range(n if close else n-1):
        g = lambda k: pts[k % n] if close else pts[max(0, min(n-1, k))]
        a, b, d, e = g(i-1), g(i), g(i+1), g(i+2)
        c.curve_to(b[0]+(d[0]-a[0])/6, b[1]+(d[1]-a[1])/6, d[0]-(e[0]-b[0])/6, d[1]-(e[1]-b[1])/6, *d)
    if close: c.close_path()
INK = (.07, .04, .05)
def hexed(h): return tuple(int(h[i:i+2], 16)/255 for i in (1, 3, 5))
def layer(w, h, place, draw):
    s = cairo.ImageSurface(cairo.FORMAT_ARGB32, w, h); c = cairo.Context(s); c.transform(place); c.set_line_join(cairo.LINE_JOIN_ROUND); c.set_line_cap(cairo.LINE_CAP_ROUND); draw(c)
    a = np.frombuffer(bytes(s.get_data()), np.uint8).reshape(h, s.get_stride()//4, 4)[:, :w].astype(np.float32)/255
    return a[..., [2, 1, 0, 3]]        # premultiplied RGBA
def over(top, under): return top+under*(1-top[..., 3:])
def rim(lift): return [(16.5, 41-lift*.5), (28, 44.5-lift*.7), (42, 45.5-lift), (58, 43.8-lift), (75, 40.5-lift), (90, 36.8-lift), (102, 33-lift*.8)]
def dome(lift): return [(105, 22.5-lift*.5), (99.5, 13), (86, 7), (64, 4.6), (42, 6), (25, 13), (15.5, 26-lift*.3)]
HEAD = [(28, 20), (18, 40), (17.8, 54), (22, 66), (30, 76), (40, 85), (47, 95), (55, 99), (64, 88), (90, 80), (102.4, 66), (101.6, 58), (98.9, 50.5), (97, 43), (96.6, 34), (97, 24), (60, 14)]
def along(r, k):
    j = k*(len(r)-1); q = min(int(j), len(r)-2); f = j-q; return r[q][0]+(r[q+1][0]-r[q][0])*f, r[q][1]+(r[q+1][1]-r[q][1])*f
def skull(skin, lift):
    def draw(c):
        c.new_path(); curve(c, HEAD); c.set_source_rgb(*skin); c.fill()
        c.save(); c.new_path(); curve(c, HEAD); c.clip(); c.new_path()
        # the fade: hair-dark at the rim, bare skin well above the ear
        g = cairo.LinearGradient(0, 42-lift, 0, 63-lift*.6); d = hexed('#3f2618')
        for k, a in ((0, .92), (.22, .74), (.5, .36), (.78, .1), (1, 0)): g.add_color_stop_rgba(k, *d, a)
        c.set_source(g); c.rectangle(0, 10, 54, 60); c.fill()
        rnd = np.random.default_rng(3)
        for _ in range(150):
            x, k = rnd.uniform(18, 53), rnd.random()**1.4; y = 45-lift+k*19; c.arc(x, y, .5, 0, 7); c.set_source_rgba(*d, .6*(1-k)); c.fill()
        g = cairo.LinearGradient(16, 0, 32, 0); g.add_color_stop_rgba(0, .7, .34, .2, .5); g.add_color_stop_rgba(1, .7, .34, .2, 0); c.set_source(g); c.rectangle(0, 40, 50, 70); c.fill()
        g = cairo.LinearGradient(0, 38-lift, 0, 47-lift); g.add_color_stop_rgba(0, .62, .3, .18, .55); g.add_color_stop_rgba(1, .62, .3, .18, 0); c.set_source(g); c.rectangle(54, 20, 60, 40); c.fill()
        c.restore(); c.new_path(); curve(c, HEAD); c.set_source_rgb(*INK); c.set_line_width(3.4); c.stroke()
    return draw
def lobe(skin, share):
    def draw(c):
        c.save(); c.rectangle(20, 50, 40, 12.5+22*share); c.clip()
        ear = [(35.5, 69), (37.5, 63.5), (43, 62.5), (48, 66), (49.5, 72), (48.5, 80), (45, 83.5), (40.5, 81), (36.5, 75.5)]
        c.new_path(); curve(c, ear); c.set_source_rgb(*skin); c.fill_preserve(); c.set_source_rgb(*INK); c.set_line_width(3.2); c.stroke()
        c.new_path(); curve(c, [(39.5, 72.5), (40, 67.5), (44, 67), (46, 71), (45.5, 77), (43, 78)]); c.set_source_rgba(.76, .33, .2, .8); c.fill()
        c.new_path(); curve(c, [(40, 69.5), (43, 66.8), (46.3, 70), (45.8, 75)], False); c.set_source_rgba(.35, .12, .08, .95); c.set_line_width(1.5); c.stroke(); c.restore()
    return draw
def bowl(lift):
    r, d = rim(lift), dome(lift); crown = (47, 10)
    def shape(c):
        # blunt scissor-cut edge: tiny steps, never quite even
        c.new_path(); c.move_to(*r[0]); n = 15; jag = (0, 1.3, -.4, 1, .1, 1.5, -.3, .8, 0, 1.4, .2, -.4, 1.1, 0, .8, 0)
        for i in range(1, n+1): x, y = along(r, i/n); x0, y0 = along(r, (i-.5)/n); c.line_to(x0, y0+jag[i]*.6+.5); c.line_to(x, y+jag[i]-.6)
        q = [r[-1]]+d+[r[0]]
        for i in range(len(q)-1):
            a, b, e, f = q[max(0, i-1)], q[i], q[i+1], q[min(len(q)-1, i+2)]; c.curve_to(b[0]+(e[0]-a[0])/6, b[1]+(e[1]-a[1])/6, e[0]-(f[0]-b[0])/6, e[1]-(f[1]-b[1])/6, *e)
        c.close_path()
    def lock(c, k, w, start, end, colour, a):
        """One tapered strand of hair falling from the crown toward the fringe."""
        x, y = along(r, k); dx, dy = x-crown[0], y-crown[1]
        at = lambda u: (crown[0]+dx*math.sin(u*math.pi/2)**.8, crown[1]+dy*(1-math.cos(u*math.pi/2))**.92)
        pts = [at(start+(end-start)*i/9) for i in range(10)]; side = []
        for i, (px, py) in enumerate(pts):
            q, s = pts[min(9, i+1)], pts[max(0, i-1)]; m = math.hypot(q[0]-s[0], q[1]-s[1]) or 1; wide = w*math.sin((i+.6)/10.2*math.pi)**.7; side.append(((s[1]-q[1])/m*wide, (q[0]-s[0])/m*wide))
        c.new_path(); curve(c, [(p[0]+v[0], p[1]+v[1]) for p, v in zip(pts, side)]+[(p[0]-v[0], p[1]-v[1]) for p, v in list(zip(pts, side))[::-1]]); c.set_source_rgba(*hexed(colour), a); c.fill()
    def draw(c):
        shape(c); g = cairo.LinearGradient(34, 2, 46, 46); g.add_color_stop_rgb(0, *hexed('#8a5a3a')); g.add_color_stop_rgb(.45, *hexed('#6e452d')); g.add_color_stop_rgb(1, *hexed('#4f301f')); c.set_source(g); c.fill()
        c.save(); shape(c); c.clip()
        for k, w, s, e, col, a in ((.03, 2, .25, 1, '#3f2416', .8), (.1, 1.2, .3, 1.02, '#3f2416', .7), (.17, 2.4, .2, .8, '#8f6040', .55), (.24, 1.6, .22, 1.02, '#3f2416', .85), (.31, 1, .4, 1.02, '#3f2416', .6), (.38, 2.8, .16, .74, '#96663f', .6),
          (.45, 1.7, .25, 1.02, '#3f2416', .85), (.52, 1, .5, 1.02, '#3f2416', .6), (.57, 2.6, .2, .82, '#96663f', .55), (.64, 1.8, .18, 1.02, '#3f2416', .85), (.71, 1, .45, 1.02, '#3f2416', .6), (.77, 2.6, .22, .78, '#96663f', .55), (.84, 1.6, .2, 1.02, '#3f2416', .8), (.91, 1.1, .4, 1.02, '#3f2416', .65), (.97, 1.6, .3, .9, '#8f6040', .5)): lock(c, k, w, s, e, col, a)
        # broken patches of shine, as straight hair catches light, and the golden rim the other poses have
        for k, s, e, w in ((.2, .42, .6, 1.3), (.27, .4, .56, 1), (.41, .36, .57, 1.5), (.48, .38, .53, .9), (.6, .36, .56, 1.4), (.67, .4, .53, .9), (.8, .4, .58, 1.2)): lock(c, k, w, s, e, '#e0ab72', .75)
        c.new_path(); curve(c, [(17.6, 31), (20.5, 21.5), (30, 13), (44, 8.2), (64, 6.8), (80, 8.4)], False); c.set_source_rgba(*hexed('#f0b45c'), .95); c.set_line_width(1.9); c.stroke()
        c.restore(); shape(c); c.set_source_rgb(*INK); c.set_line_width(3.2); c.stroke()
    return draw
def mask(w, h, place, pts):
    def draw(c): c.new_path(); [c.line_to(*p) for p in pts]; c.close_path(); c.set_source_rgb(1, 1, 1); c.fill()
    return layer(w, h, place, draw)[..., 3] > .5
def cut(im, box, ear, edge, lift, flip=False, share=1):
    pad = 60; x0, y0 = box[0]-pad, box[1]-pad; w = h = 300
    tile = np.asarray(im.crop((x0, y0, x0+w, y0+h)).convert('RGBA')).astype(np.float32)/255
    e, t = [(p[0]+pad, p[1]+pad) for p in (ear, edge)]
    if flip: tile = tile[:, ::-1].copy(); e, t = (w-e[0], e[1]), (w-t[0], t[1])
    a0, a1 = math.atan2(T0[1]-E0[1], T0[0]-E0[0]), math.atan2(t[1]-e[1], t[0]-e[0]); k = math.dist(e, t)/math.dist(E0, T0)
    place = cairo.Matrix(); place.translate(*e); place.rotate(a1-a0); place.scale(k, k); place.translate(-E0[0], -E0[1])
    r, g, b, a = tile.transpose(2, 0, 1); solid = a > .5; v = np.maximum(r, np.maximum(g, b))
    zone, face = mask(w, h, place, ZONE), mask(w, h, place, FACE)
    earhole = layer(w, h, place, lambda c: (c.new_path(), c.save(), c.translate(42.5, 73.5), c.scale(8.2, 11), c.arc(0, 0, 1, 0, 7), c.restore(), c.set_source_rgb(1, 1, 1), c.fill()))[..., 3] > .5
    dark = solid & (v <= .2)
    curls = solid & ~dark & (r > g) & (g > b) & ((r < .52) & (b < g*.92) | (g > r*.69) & (b < r*.47) & (r < .99) | (r < .66) & (b < r*.5))
    # Things that aren't hair come in big pieces: face, shirt, arms. Hold on to those and their outlines.
    ball = lambda n: np.hypot(*np.mgrid[-n:n+1, -n:n+1]) <= n+.3
    body = nd.binary_closing(nd.binary_opening(solid & ~dark & ~curls, ball(2)), ball(3)); body = nd.binary_fill_holes(body) & ~(curls & face)
    # Thin brown slivers are just where skin meets ink; real curls come in clumps.
    lab, n = nd.label(curls & ~body); core = np.bincount(lab[nd.binary_erosion(curls & ~body, ball(1))], minlength=n+1); core[0] = 0; curls = core[lab] >= 4
    lab, n = nd.label(nd.binary_dilation(curls, ball(4))); mass = np.bincount(lab[curls & zone & ~face], minlength=n+1); curls &= (lab == mass.argmax()) | (k > 1.4)
    reach = zone | mask(w, h, place, [(-30, -16), (126, -16), (142, 100), (104, 100), (98, 40), (52, 44), (54, 90), (60, 96), (60, 114), (-30, 114)])
    near_hair, near_body = nd.distance_transform_edt(~(curls & ~body & reach)), nd.distance_transform_edt(~body)
    temple = mask(w, h, place, [(46, 40), (57, 40), (57.5, 68), (53, 77), (49.5, 70), (49, 62)])      # sideburn
    inner = face & ~temple
    # In the hair's own space only body and its outlines survive; on the face only curls and what outlines them go.
    fuzz = ~body & ~curls & (near_hair < 6.5*k) & (near_hair < near_body+1.2)
    gone = reach & ~inner & (curls | fuzz)
    far = mask(w, h, place, [(99.5, 40), (142, 40), (142, 100), (96, 100)]); gone |= far & (curls | fuzz)
    gone |= temple & ~body | earhole
    # Above the brows only skin stays, and the far temple gets a clean new edge from the skull underneath.
    gone |= inner & ~body & mask(w, h, place, [(40, 10), (112, 4), (112, 25), (99, 35-lift*.8), (84, 39.5-lift*.8), (57, 43.5-lift*.8), (40, 46)])
    side = mask(w, h, place, [(97.5, 20), (130, 20), (130, 57), (100.5, 57)])
    inside = layer(w, h, place, lambda c: (c.new_path(), curve(c, HEAD), c.set_source_rgb(1, 1, 1), c.fill()))[..., 3] > .5
    gone |= side & (near_hair < 9*k) & (~body | ~nd.binary_erosion(inside, iterations=1)) & (~body | nd.binary_dilation(inside, iterations=4))
    # Beside the far brow the old hairline left a second edge that read as another ear. Clear it, so the skull's own
    # outline is the only one there, and stop short of any raised arm.
    beside = mask(w, h, place, [(95.4, 22), (105, 22), (105, 60), (102.4, 60), (100.6, 56.5), (98, 51), (96.4, 46), (95.4, 40)])
    gone |= beside
    left = tile.copy(); left[..., :3] *= left[..., 3:]; left *= np.clip(nd.gaussian_filter((~gone).astype(np.float32), .8)*1.8-.8, 0, 1)[..., None]
    keep = body; crumbs, n = nd.label(left[..., 3] > .1, np.ones((3, 3))); size = np.bincount(crumbs.ravel(), minlength=n+1); left[(size[crumbs] < 60) & reach] = 0
    skin = np.median(tile[face & keep & (r > .85) & (g > .55) & (b < .62)][:, :3], axis=0)
    head = over(left, layer(w, h, place, skull(tuple(map(float, skin)), lift)))
    if share: head = over(layer(w, h, place, lobe(tuple(map(float, skin)), share)), head)
    # anything in front of the head, such as a raised arm, stays in front of the hair
    front = keep & ~mask(w, h, place, [(8, 6), (112, 6), (112, 70), (100, 100), (40, 100), (12, 70)]) if not flip else np.zeros_like(keep)
    hat = layer(w, h, place, bowl(lift)); hat[front] = 0
    done = over(hat, head); al = done[..., 3:]; done[..., :3] = np.where(al > 0, done[..., :3]/np.maximum(al, 1e-6), 0)
    if flip: done = done[:, ::-1]
    im.paste(Image.fromarray((done.clip(0, 1)*255+.5).astype(np.uint8), 'RGBA'), (x0, y0))
def style(name, im):
    # Cropped heads overlap their neighbours' boxes, so each is cut from its own window on the running sheet.
    for hd in heads.get(name, ()): cut(im, *hd)
    if name == 'ult-props': im.paste((0, 0, 0, 0), (1147, 194, 1165, 214))      # one last curl beyond his cheek
    return im
if __name__ == '__main__':
    from airpods import bleed
    for name in heads:
        im = style(name, Image.open(f'{HERE}/{name}.png').convert('RGBA'))
        if '--preview' in sys.argv: im.save(f'/tmp/m/{name}.png')
        else: Image.fromarray(bleed(np.array(im))).save(f'{OUT}/{name}.webp', quality=92, alpha_quality=100, method=6, exact=True)
        print(name)
