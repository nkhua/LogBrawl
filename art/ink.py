"""Small cartoon-ink drawing kit on top of cairo: bold outlines, two-tone shading, soft light."""
import cairocffi as cairo, math, random
INK = (.106, .063, .141)
def rgb(h, a=1):
    if isinstance(h, tuple): return h if len(h) == 4 else h + (a,)
    h = h.lstrip('#'); h = ''.join(c*2 for c in h) if len(h) == 3 else h; return tuple(int(h[i:i+2], 16)/255 for i in (0, 2, 4)) + (a,)
def tone(h, k):
    r, g, b, a = rgb(h); t = 1 if k > 0 else 0; k = abs(k)
    return (r+(t-r)*k, g+(t-g)*k, b+(t-b)*k, a)
class Ink:
    def __init__(s, w, h, seed=7):
        s.w, s.h = w, h; s.surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, w, h); s.c = cairo.Context(s.surf)
        s.c.set_line_join(cairo.LINE_JOIN_ROUND); s.c.set_line_cap(cairo.LINE_CAP_ROUND); s.r = random.Random(seed)
    # paint: '#hex', (r,g,b,a) or a list of colours for a vertical gradient over the shape
    def paint(s, fill, ink=5, colour=INK, sideways=False):
        c = s.c
        if fill is not None:
            if isinstance(fill, list):
                x0, y0, x1, y1 = c.path_extents(); g = cairo.LinearGradient(x0, y0, x1, y0) if sideways else cairo.LinearGradient(0, y0, 0, y1)
                for i, f in enumerate(fill): g.add_color_stop_rgba(i/(len(fill)-1), *rgb(f))
                c.set_source(g)
            else: c.set_source_rgba(*rgb(fill))
            c.fill_preserve() if ink else c.fill()
        if ink: c.set_source_rgba(*rgb(colour)); c.set_line_width(ink); c.stroke()
    def box(s, x, y, w, h, fill, r=0, ink=5, **k):
        c = s.c; c.new_path(); r = min(r, w/2, h/2)
        if r <= 0: c.rectangle(x, y, w, h)
        else:
            for cx, cy, a in ((x+w-r, y+r, -90), (x+w-r, y+h-r, 0), (x+r, y+h-r, 90), (x+r, y+r, 180)): c.arc(cx, cy, r, math.radians(a), math.radians(a+90))
            c.close_path()
        s.paint(fill, ink, **k)
    def poly(s, pts, fill, ink=5, close=True, **k):
        c = s.c; c.new_path(); c.move_to(*pts[0])
        for p in pts[1:]: c.line_to(*p)
        if close: c.close_path()
        s.paint(fill, ink, **k)
    def blob(s, pts, fill, ink=5, **k):
        """Closed smooth curve through points."""
        c = s.c; c.new_path(); n = len(pts); c.move_to(*pts[0])
        for i in range(n):
            p0, p1, p2, p3 = pts[i-1], pts[i], pts[(i+1) % n], pts[(i+2) % n]
            c.curve_to(p1[0]+(p2[0]-p0[0])/6, p1[1]+(p2[1]-p0[1])/6, p2[0]-(p3[0]-p1[0])/6, p2[1]-(p3[1]-p1[1])/6, *p2)
        c.close_path(); s.paint(fill, ink, **k)
    def oval(s, x, y, rx, ry, fill, ink=5, **k):
        c = s.c; c.save(); c.new_path(); c.translate(x, y); c.scale(rx, ry); c.arc(0, 0, 1, 0, 2*math.pi); c.restore(); s.paint(fill, ink, **k)
    def line(s, pts, w=5, colour=INK, dash=None):
        c = s.c; c.new_path(); c.move_to(*pts[0])
        for p in pts[1:]: c.line_to(*p)
        c.set_dash(dash or []); c.set_source_rgba(*rgb(colour)); c.set_line_width(w); c.stroke(); c.set_dash([])
    def curve(s, a, b, d, e, w=5, colour=INK):
        c = s.c; c.new_path(); c.move_to(*a); c.curve_to(*b, *d, *e); c.set_source_rgba(*rgb(colour)); c.set_line_width(w); c.stroke()
    def glow(s, x, y, r, colour, a=.6, sy=1):
        c = s.c; g = cairo.RadialGradient(0, 0, 0, 0, 0, r); f = rgb(colour)
        g.add_color_stop_rgba(0, *f[:3], a); g.add_color_stop_rgba(.45, *f[:3], a*.35); g.add_color_stop_rgba(1, *f[:3], 0)
        c.save(); c.translate(x, y); c.scale(1, sy); c.set_operator(cairo.OPERATOR_SCREEN); c.set_source(g); c.arc(0, 0, r, 0, 7); c.fill(); c.restore()
    def shade(s, pts, colour=INK, a=.25):
        s.poly(pts, rgb(colour)[:3]+(a,), 0)
    def text(s, t, x, y, size, fill='#fff', edge=INK, w=.2, family='Liberation Sans', slant=False, align='c', spread=0):
        c = s.c; c.select_font_face(family, cairo.FONT_SLANT_ITALIC if slant else cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD); c.set_font_size(size)
        total = c.text_extents(t)[4]+spread*(len(t)-1); x -= total/2 if align == 'c' else 0
        def path():
            c.new_path(); q = x
            for ch in t: c.move_to(q, y); c.text_path(ch); q += c.text_extents(ch)[4]+spread
        if w: path(); c.set_source_rgba(*rgb(edge)); c.set_line_width(size*w); c.stroke()
        path(); s.paint(fill, 0)
    def clip(s, x, y, w, h): s.c.save(); s.c.new_path(); s.c.rectangle(x, y, w, h); s.c.clip()
    def done(s): s.c.restore()
    # ---- scenery
    def brick(s, x, y, w, h, base, bw=46, bh=17, mortar=-.28):
        s.box(x, y, w, h, [tone(base, .1), tone(base, -.12)], ink=0); s.clip(x, y, w, h)
        for j in range(int(h/bh)+1):
            for i in range(-1, int(w/bw)+2):
                bx, by = x+i*bw+(j % 2)*bw/2, y+j*bh; k = s.r.random()
                if k < .3: s.box(bx+1.5, by+1.5, bw-3, bh-3, tone(base, -.13 if k < .17 else .12), 2, 0)
                s.line([(bx, by), (bx, by+bh)], 1.8, tone(base, mortar)[:3]+(.55,))
            s.line([(x, y+j*bh), (x+w, y+j*bh)], 1.8, tone(base, mortar)[:3]+(.55,))
        s.done()
    def tree(s, x, y, r, base='#3f8f3a', trunk='#6a4630', n=9, ink=5):
        s.poly([(x-r*.13, y), (x-r*.08, y-r*1.1), (x+r*.1, y-r*1.1), (x+r*.15, y)], [tone(trunk, .1), tone(trunk, -.2)], ink)
        bs = [(x+math.cos(i*2.4)*r*(.3+.42*(i % 3)/2), y-r*1.55+math.sin(i*2.4)*r*(.22+.32*(i % 3)/2), r*(.42+.14*s.r.random())) for i in range(n)]
        for bx, by, br in bs: s.oval(bx, by, br+ink*.7, (br+ink*.7)*.92, INK, 0)
        for bx, by, br in bs: s.oval(bx, by, br, br*.92, tone(base, -.16), 0)
        for bx, by, br in bs: s.oval(bx-br*.12, by-br*.16, br*.8, br*.72, base, 0)
        for bx, by, br in bs: s.oval(bx-br*.25, by-br*.32, br*.48, br*.36, tone(base, .2), 0)
        for _ in range(int(r/5)):
            a, q = s.r.random()*6.3, s.r.random(); s.curve(*[(x+math.cos(a)*r*.7*q+d, y-r*1.55+math.sin(a)*r*.6*q+e) for d, e in ((0, 0), (3, -5), (8, -5), (11, 0))], 2, tone(base, -.38)[:3]+(.6,))
    def cloud(s, x, y, k, fill='#ffffff', under='#cfe2f4', a=1):
        ps = [(-1.5, .1, .5), (-.85, -.25, .68), (-.05, -.5, .85), (.8, -.2, .66), (1.45, .12, .46)]
        for dx, dy, r in ps: s.oval(x+dx*k, y+dy*k, r*k, r*k*.72, rgb(under, a), 0)
        for dx, dy, r in ps: s.oval(x+dx*k-r*k*.06, y+dy*k-r*k*.13, r*k*.9, r*k*.6, rgb(fill, a), 0)
    def pane(s, x, y, w, h, fill=('#a9d8ee', '#4c86ac'), frame='#e8e3da', cols=1, rows=1, ink=4, lit=False):
        s.box(x-6, y-6, w+12, h+12, frame, 2, ink); s.box(x, y, w, h, list(fill), 0, 0)
        if not lit:
            s.clip(x, y, w, h); s.poly([(x+w*.1, y+h), (x+w*.45, y), (x+w*.62, y), (x+w*.27, y+h)], (1, 1, 1, .28), 0); s.poly([(x+w*.36, y+h), (x+w*.71, y), (x+w*.77, y), (x+w*.42, y+h)], (1, 1, 1, .2), 0); s.done()
        for i in range(1, cols): s.line([(x+w*i/cols, y), (x+w*i/cols, y+h)], 6, frame); 
        for j in range(1, rows): s.line([(x, y+h*j/rows), (x+w, y+h*j/rows)], 6, frame)
        s.box(x, y, w, h, None, 0, 3)
    def grass(s, x0, x1, y, colour, n=60, k=1):
        for _ in range(n):
            x = s.r.uniform(x0, x1); h = s.r.uniform(8, 22)*k; d = s.r.uniform(-5, 5)
            s.poly([(x-3*k, y+2), (x+d, y-h), (x+3*k, y+2)], tone(colour, s.r.uniform(-.15, .2)), 0)
    def speckle(s, x, y, w, h, colours, n, lo=1.5, hi=4, sy=.6):
        for _ in range(n): r = s.r.uniform(lo, hi); s.oval(s.r.uniform(x, x+w), s.r.uniform(y, y+h), r, r*sy, s.r.choice(colours), 0)
    def stamp(s, file, box, x, y, k):
        """Paste part of another picture, scaled by k."""
        from PIL import Image
        im = Image.open(file).convert('RGBA').crop(box); im = im.resize((round(im.width*k), round(im.height*k)), Image.LANCZOS).convert('RGBa'); r, g, b, a = im.split()
        data = bytearray(Image.merge('RGBa', (b, g, r, a)).tobytes()); s.c.set_source_surface(cairo.ImageSurface(cairo.FORMAT_ARGB32, *im.size, data, im.width*4), x, y); s.c.paint()
    def image(s):
        from PIL import Image
        return Image.frombuffer('RGBA', (s.w, s.h), bytes(s.surf.get_data()), 'raw', 'BGRa', s.surf.get_stride(), 1)
    def save(s, path, opaque=False, q=88):
        im = s.image(); (im.convert('RGB') if opaque else im).save(path, quality=q, method=6, **({} if opaque else {'alpha_quality': 100, 'exact': True})); return im
