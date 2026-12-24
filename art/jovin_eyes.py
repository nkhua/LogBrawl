"""Jovin's far eye: python3 art/jovin_eyes.py
In his sheet the far eye was a smear of a few pixels, different in every pose. This paints a clean one to match the
near eye and writes public/jovin-frames.webp. The original in art/ is never changed."""
import os, sys, math
import numpy as np, cairocffi as cairo
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from airpods import bleed
# centre of the eye, then how squinted it is
EYES = [(181.7, 60, 0), (523.7, 132.4, 0), (793.2, 57.2, 0), (1122.9, 117.2, 0), (213.9, 391.4, 0), (522.8, 387.8, 0), (839.7, 390.6, 0), (1155, 388.6, 0),
        (214.6, 725.2, 0), (476.6, 688.8, 0), (752, 688.4, 0), (1101.9, 688.6, 0), (224.6, 1040, 0), (544.2, 1065, 1)]
INK = (.05, .03, .03)
def eye(c, skin, squint):
    drop = 1.3 if squint else 0
    def shape():
        c.move_to(-3.7, -1.7+drop*.2); c.curve_to(-2.4, -3.5+drop, 1.6, -3.9+drop, 3.6, -2.7+drop*1.2); c.curve_to(4, .2, 3, 2.9, .5, 3.9); c.curve_to(-1.9, 3.7, -3.3, 1.2, -3.7, -1.7+drop*.2); c.close_path()
    c.save(); c.new_path(); c.scale(5, 5.7); c.arc(0, 0, 1, 0, 7); c.restore(); c.set_source_rgb(*skin); c.fill()
    c.save(); c.new_path(); shape(); c.set_source_rgb(1, 1, 1); c.fill_preserve(); c.clip()
    c.new_path(); c.save(); c.translate(1.25, -.5); c.scale(2.2, 2.75); c.arc(0, 0, 1, 0, 7); c.restore(); c.set_source_rgb(*INK); c.fill(); c.restore()
    c.set_line_cap(cairo.LINE_CAP_ROUND); c.set_line_join(cairo.LINE_JOIN_ROUND); c.new_path(); shape(); c.set_source_rgb(*INK); c.set_line_width(1.05); c.stroke()
    # the heavy upper lid
    c.new_path(); c.move_to(-4.1, -1.5+drop*.2); c.curve_to(-2.4, -3.7+drop, 1.6, -4.1+drop, 3.9, -2.8+drop*1.2); c.set_line_width(2); c.stroke()
def paint(im):
    s = cairo.ImageSurface(cairo.FORMAT_ARGB32, *im.size); c = cairo.Context(s); a = np.asarray(im).astype(int)
    for x, y, squint in EYES:
        near = a[int(y)-9:int(y)+12, int(x)-9:int(x)+6, :3].reshape(-1, 3); near = near[(near[:, 0] > 225) & (near[:, 2] < 150) & (near[:, 1] > 130)]
        c.save(); c.translate(x, y); eye(c, tuple(np.median(near, axis=0)/255), squint); c.restore()
    top = Image.frombuffer('RGBA', im.size, bytes(s.get_data()), 'raw', 'BGRa', s.get_stride(), 1); out = im.copy(); out.alpha_composite(top); return out
if __name__ == '__main__':
    im = paint(Image.open(f'{HERE}/jovin-frames.png').convert('RGBA'))
    if '--preview' in sys.argv: im.save('/tmp/m/jovin.png')
    else: Image.fromarray(bleed(np.array(im))).save(f'{HERE}/../public/jovin-frames.webp', quality=92, alpha_quality=100, method=6, exact=True)
