"""Paints Sam's AirPods onto his art and writes the compressed copies the game loads.

Run from the repo root: python3 art/airpods.py   (needs Pillow and numpy)
IP is on some of the same sheets, so his swimwear (ip_suit.py) goes on here too.
Each entry is ear x, ear y, size, lean in degrees (positive swings the stem forward).
The originals in art/ are never changed.
"""
from PIL import Image, ImageDraw
import numpy as np
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
EARS = {
 'sam-frames': [(140,81,1,8),(480,143,1,14),(751,70,1,6),(1070,122,1,8),(175,397,1,10),(475,397,1,10),(794,398,1,10),(1106,394,1,10),
                (183,746,1,14),(430,698,1,8),(703,700,1,8),(1060,699,1,8),(199,1051,1,12),(525,1071,1,18),(695,1042,1,-4)],
 'ultimate-frames': [(171,893,1.7,-8)],
 'sleep-originals': [(174,98,1.2,8),(513,100+70,1.2,8),(957,264,1.2,14),(1245,154,1.2,6)],
 'ip-frames': [],
 'sam-intro': [(727,241,2.7,-6)],
 'title': [(158,402,3.6,8)],
}
def airpod(size, lean):
    """One earbud, drawn large and shrunk so the ink line matches the hand-drawn art."""
    k, r = 16, int(26*size)
    im = Image.new('RGBA', (r*2*k, r*2*k)); d = ImageDraw.Draw(im); c = r*k; u = size*k
    def shape(grow, colour, dx=0):
        d.rounded_rectangle((c-2.5*u-grow+dx, c-1*u-grow, c+2.5*u+grow+dx, c+13*u+grow), 2.6*u+grow, fill=colour)
        d.ellipse((c-4.4*u-grow, c-4.6*u-grow, c+4.4*u+grow, c+4*u+grow), fill=colour)
    shape(1.5*u, (27, 16, 24, 255)); shape(0, (250, 251, 255, 255))
    d.rounded_rectangle((c-2.5*u, c+3.6*u, c-.9*u, c+12*u), .8*u, fill=(196, 203, 218, 255))   # shaded side
    d.rectangle((c-2.3*u, c+11*u, c+2.3*u, c+12*u), fill=(168, 176, 194, 255))                  # charging tip
    d.ellipse((c-1.6*u, c-2.4*u, c+1.1*u, c+.6*u), fill=(52, 50, 60, 255))                      # vent
    return im.rotate(lean, Image.BICUBIC, center=(c, c)).resize((r*2, r*2), Image.LANCZOS), r
def bleed(a):
    """Clear faint noise and spread edge colour outward so compression can't tint cut-outs."""
    al = a[..., 3].copy(); al[al < 14] = 0; a[..., 3] = al; rgb = a[..., :3].copy(); solid = al > 0
    for _ in range(6):
        for ax, s in ((0, 1), (0, -1), (1, 1), (1, -1)):
            near, near_solid = np.roll(rgb, s, ax), np.roll(solid, s, ax); new = near_solid & ~solid
            rgb[new] = near[new]; solid = solid | new
    rgb[~solid] = 0; a[..., :3] = rgb; return a
if __name__ == '__main__':
    from ip_suit import dress
    for name, ears in EARS.items():
        im = Image.fromarray(dress(name, np.array(Image.open(f'art/{name}.png').convert('RGBA')))); opaque = name in ('sam-intro', 'title')
        for x, y, size, lean in ears:
            pod, r = airpod(size, lean); im.alpha_composite(pod, (int(x-r), int(y-r)))
        if opaque: im.convert('RGB').save(f'public/{name}.webp', quality=86, method=6)
        else: Image.fromarray(bleed(np.array(im))).save(f'public/{name}.webp', quality=92, alpha_quality=100, method=6, exact=True)
