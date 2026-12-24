#!/usr/bin/env python3
"""The real ground, rocks and photo at the Amity boat ramp, for the reef terminal.

  python3 scripts/pack-ramp.py urls           print the four pictures to save
  python3 scripts/pack-ramp.py pack FOLDER    write public/ramp-ground.js and both photos

Save heights-near and heights-far as PNG, because a JPG would spoil the numbers.
The photos can be JPGs. Metres run east (x) and south (z) from Luke's reef pin.
docs/amity-ramp.md says what each part of the place was read from.
Needs numpy and opencv.
"""
import base64, importlib.util, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location('heights', HERE / 'pack-heights.py')
base = importlib.util.module_from_spec(spec)
spec.loader.exec_module(base)
PIN = (3314.7724, -10805.3717)
AIR = 'https://spatial-img.information.qld.gov.au/arcgis/rest/services/Basemaps/LatestStateProgram_AllUsers/ImageServer/exportImage?bbox=%s&bboxSR=3857&imageSR=3857&size=1200,990&format=png&f=image'
# West, north, metres across, metres down and pixels a metre for each height picture,
# then where its third colour starts and stops. Red is -2 to 3.1 m, green 2 to 12.2 m.
NEAR, FAR = (-75, -60, 150, 160, 4, -5, 5.2), (-195, -140, 350, 280, 2, -25.5, 0)
PHOTO, WIDE = (-10 - 121.2121 / 2, 2 - 100 / 2, 1200 / 121.2121), (-20 - 303.0303 / 2, 2 - 250 / 2, 1200 / 303.0303)


def pictures():
    def heights(x, z, w, d, k, low, high):
        band = lambda a, b: {'rasterFunction': 'Stretch', 'rasterFunctionArguments': {'Raster': '$$', 'StretchType': 5, 'Statistics': [[a, b, round((a + b) / 2, 3), 1]], 'Min': 0, 'Max': 255}, 'outputPixelType': 'U8'}
        rule = {'rasterFunction': 'CompositeBand', 'rasterFunctionArguments': {'Rasters': [band(-2, 3.1), band(2, 12.2), band(low, high)]}}
        a, b = PIN[0] + x, PIN[1] + z
        return base.IMG + '?bbox=%s&bboxSR=3857&imageSR=3857&size=%d,%d&format=png&f=image&renderingRule=%s' % (base.box(a, b, a + w, b + d), w * k, d * k, base.ask(rule))
    air = lambda x, z, k: AIR % base.box(PIN[0] + x, PIN[1] + z, PIN[0] + x + 1200 / k, PIN[1] + z + 990 / k)
    return {'heights-near': heights(*NEAR), 'heights-far': heights(*FAR), 'photo-near': air(*PHOTO), 'photo-far': air(*WIDE)}


def load(folder, name):
    import cv2
    found = list(Path(folder).glob(name + '.*'))
    if not found:
        raise SystemExit('Save %s first. python3 scripts/pack-ramp.py urls prints its link.' % name)
    return cv2.imread(str(found[0]))


def metres(im, low, high):
    """Colours back to metres above mean sea level."""
    import numpy as np
    b, g, r = [im[:, :, i].astype(float) for i in range(3)]
    deep = low + b * (high - low) / 255
    return np.where(r >= 254, np.maximum(2 + g * .04, 3.08), np.where(r <= 1, np.minimum(deep, -1.98), -2 + r * .02)).astype(np.float32)


def grid(h, frame, west, north, east, south, step, soft):
    import cv2, numpy as np
    x, z, _, _, k = frame[:5]; h = cv2.GaussianBlur(h, (0, 0), soft)
    X, Z = np.meshgrid(np.arange(west, east + .1, step), np.arange(north, south + .1, step))
    v = cv2.remap(h, ((X - x) * k - .5).astype(np.float32), ((Z - z) * k - .5).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    return "{west:%d,north:%d,step:%d,cols:%d,rows:%d,data:'%s'}" % (west, north, step, v.shape[1], v.shape[0], base64.b64encode(np.round(v * 100).astype('<i2').tobytes()).decode())


ROCKY = {
    'north spur': [(-27, -16), (-20, -13.5), (-15, -8), (-11, -6.5), (-9.8, -2.4), (-12, -1), (-15.5, -2), (-16, 1.6), (-21, 1.2), (-26, -.8), (-32.5, .2), (-32, -5), (-25.5, -6)],
    'south spur': [(-24.5, 8.2), (-29, 7.4), (-35.4, 9), (-36.5, 16), (-33.5, 18.6), (-25, 18.2), (-24.6, 14), (-28, 12)],
    'north wall': [(-9, -48), (-1.6, -48), (-1.8, -20), (-3, -13.5), (-6.6, -13), (-9, -22)],
    'between': [(-16, 17.8), (-7, 18.8), (-4.2, 20), (5, 18.2), (5, 15), (1.5, 12.6), (-4.4, 12.4), (-6, 17), (-10, 17.6)],
}


def rocks(im):
    """A bright lump with a dark side is a rock. Biggest first, and none on top of another."""
    import cv2, numpy as np
    x0, z0, s = PHOTO; L = cv2.cvtColor(im, cv2.COLOR_BGR2LAB)[:, :, 0].astype(np.float32); blur = lambda k: cv2.GaussianBlur(L, (0, 0), k); out = []
    for ring in ROCKY.values():
        m = np.zeros(L.shape, np.uint8); cv2.fillPoly(m, [np.round((np.array(ring, float) - [x0, z0]) * s).astype(np.int32)], 1); mine = []
        for soft, size, least in ((6.2, 1.25, 7), (4.4, .92, 7), (3.1, .66, 7.5), (2.2, .46, 8.5)):
            d = blur(soft) - blur(soft * 1.6); k = int(soft * 2.2) | 1
            for j, i in zip(*np.where((d >= cv2.dilate(d, np.ones((k, k))) - 1e-4) & (m > 0) & (d > least))):
                x, z = x0 + i / s, z0 + j / s
                if all((x - a) ** 2 + (z - b) ** 2 > ((size + c) * .46) ** 2 for a, b, c, _ in mine):
                    mine.append((x, z, size * (.86 + .028 * ((i * 7 + j * 13) % 10)), im[max(0, j - 2):j + 3, max(0, i - 2):i + 3].reshape(-1, 3).mean(0)))
        out += mine
    return out


def close_photo(im):
    """The same photo without somebody's parked ute."""
    import cv2, numpy as np
    x0, z0, s = PHOTO; m = np.zeros(im.shape[:2], np.uint8)
    cv2.fillPoly(m, [np.round((np.array([(-21.6, 11), (-16.4, 8.3), (-14.6, 9), (-14.7, 11.8), (-20, 13.4), (-21.6, 12.4)]) - [x0, z0]) * s).astype(np.int32)], 255)
    low = cv2.GaussianBlur(cv2.inpaint(im, m, 9, cv2.INPAINT_TELEA), (0, 0), 5).astype(np.float32); f = im.astype(np.float32)
    grain = f - cv2.GaussianBlur(f, (0, 0), 6); grain = np.roll(grain, (int(2.6 * s), int(-7.2 * s)), (0, 1))
    w = cv2.GaussianBlur(m.astype(np.float32) / 255, (0, 0), 2)[..., None]
    return np.clip(f * (1 - w) + (low + grain) * w, 0, 255).astype(np.uint8)


def still(im, frame, wet):
    """Sun glints on the water look like litter close up. Bright specks over the sea
    take the colour of the water beside them. Foam on the rocks stays."""
    import cv2, numpy as np
    x0, z0, s = frame; X, Z = np.meshgrid((np.arange(im.shape[1]) + .5) / s + x0, (np.arange(im.shape[0]) + .5) / s + z0)
    # Survey heights at every pixel of the photo, softened so the edge never shows.
    h = cv2.GaussianBlur(wet(X, Z), (0, 0), 6); water = np.clip((-.45 - h) / .5, 0, 1)
    size = int(1.9 * s) | 1; base = cv2.medianBlur(im, size); L = lambda q: cv2.cvtColor(q, cv2.COLOR_BGR2LAB)[:, :, 0].astype(np.float32)
    speck = cv2.dilate(np.clip((L(im) - L(base) - 5) / 9, 0, 1), np.ones((3, 3))); w = (cv2.GaussianBlur(speck, (0, 0), .8) * water)[..., None]
    return np.clip(im * (1 - w) + base * w, 0, 255).astype(np.uint8)


def calm(im):
    """Midday glare turns gravel into snow once a second sun shines on it, so the
    brightest tones come down. Everything darker than mid grey stays as it was."""
    import cv2, numpy as np
    v = np.arange(256) / 255.; t = np.clip((v - .42) / .58, 0, 1); lut = v * (1 - .3 * t * t * (3 - 2 * t))
    out = cv2.LUT(im, np.round(lut * 255).astype(np.uint8)); warm = np.clip((im.min(2).astype(np.float32) - 150) / 80, 0, 1)[..., None]
    return np.clip(out * (1 - warm * np.float32([.07, .02, 0])), 0, 255).astype(np.uint8)


def pack(folder):
    import cv2, numpy as np
    public = HERE.parent / 'public'; near, far = metres(load(folder, 'heights-near'), *NEAR[5:]), metres(load(folder, 'heights-far'), *FAR[5:])
    # The close picture stops counting 5 m down. Below 4 m, take the wide one's depth.
    x, z, w, d, k = NEAR[:5]; X, Z = np.meshgrid(x + (np.arange(w * k) + .5) / k, z + (np.arange(d * k) + .5) / k)
    deep = cv2.remap(far, ((X - FAR[0]) * FAR[4] - .5).astype(np.float32), ((Z - FAR[1]) * FAR[4] - .5).astype(np.float32), cv2.INTER_LINEAR)
    t = np.clip((-4 - near) / .8, 0, 1); near = near * (1 - t) + np.minimum(deep, -4) * t
    im = load(folder, 'photo-near'); stones = rocks(im)
    rows = ['[%s,%s,%s,0x%02x%02x%02x]' % (('%.1f' % x), ('%.1f' % z), ('%.2f' % r).lstrip('0'), *[int(v) for v in c[::-1]]) for x, z, r, c in stones]
    (public / 'ramp-ground.js').write_text('''// The real ground at the Amity boat ramp. Metres east (x) and south (z) of Luke's
// reef pin. Heights are centimetres from mean sea level, every metre close in and
// every three metres further out. They cover the seabed too.
// Heights: State of Queensland elevation service, laser survey of 2022 with older
// depth soundings. Rocks: [x, z, size, colour], each one read off the 2022 aerial
// photo. Made by scripts/pack-ramp.py.
export const near=%s
export const far=%s
export const rocks=[
%s
]
''' % (grid(near, NEAR, -62, -50, 48, 96, 1, 1.4), grid(far, FAR, -174, -126, 135, 132, 3, 2), ',\n'.join(' ' + ','.join(rows[i:i + 9]) for i in range(0, len(rows), 9))))
    look = lambda X, Z: cv2.remap(far, ((X - FAR[0]) * FAR[4] - .5).astype(np.float32), ((Z - FAR[1]) * FAR[4] - .5).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    for name, picture in (('reef-near', still(close_photo(im), PHOTO, look)), ('reef-far', still(load(folder, 'photo-far'), WIDE, look))):
        cv2.imwrite(str(public / ('images/coast-works/%s.jpg' % name)), calm(picture), [cv2.IMWRITE_JPEG_QUALITY, 84, cv2.IMWRITE_JPEG_PROGRESSIVE, 1])
    print(len(stones), 'rocks')


if __name__ == '__main__':
    if sys.argv[1:] == ['urls']:
        for n, u in pictures().items(): print(n, u)
    elif sys.argv[1:2] == ['pack'] and len(sys.argv) == 3: pack(sys.argv[2])
    else: print(__doc__)
