#!/usr/bin/env python3
"""Turn map pictures of a real place into the ground, photo and trees for its 3D scene.

  python3 scripts/pack-site.py urls              print the pictures to save
  python3 scripts/pack-site.py grid FOLDER SITE X0 Z0 X1 Z1 OUT.jpg [SCALE]
                                                 a close-up with a metre grid, for tracing
  python3 scripts/pack-site.py pack FOLDER       write public/town-ground.js and the photos

The state map server is not open to every machine, so saving the pictures is a
separate step. Any browser can do it. Save photos as PNG or JPG and heights as PNG
only, because a JPG would spoil the numbers. Metres are the island frame in
tunnel-plan.js: x east, z south. docs/dunwich-yards.md explains each step.
Needs numpy, scipy and opencv.
"""
import base64, importlib.util, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location('heights', HERE / 'pack-heights.py')
base = importlib.util.module_from_spec(spec)
spec.loader.exec_module(base)
AIR = 'https://spatial-img.information.qld.gov.au/arcgis/rest/services/Basemaps/LatestStateProgram_AllUsers/ImageServer/exportImage?bbox=%s&bboxSR=3857&imageSR=3857&size=%d,%d&format=png&f=image'
W, H = 950, 980  # one photo tile, 10 cm a pixel

# `tiles` is the corner and count of photo tiles. `box` is the block to keep. `dem`
# is the corner of a 300 m square of heights at 50 cm. `shade` is how far a shadow
# falls for a vehicle, in metres. `moves` are the outlines of vehicles that drive off
# in the story, each with where to borrow fine texture from. `hide` covers a home with
# bush from somewhere close. `open` and `roads` are places where no tree is planted.
SITES = {
    'plant': dict(
        tiles=(1135, -2096, 2, 3), box=(1145, -2090, 1315, -1880), dem=(1080, -2150), level=15.3, shade=(-.8, 2.5),
        moves=[([(1220.6, -1926.6), (1228.4, -1929.4), (1229.4, -1926.2), (1221.6, -1923.6)], 1.15, (9, -14)),
               ([(1227.4, -1944.6), (1229.6, -1946.6), (1233.6, -1941.4), (1231.4, -1939.2)], 1, (6, 14))],
        hide=[],
        open=[[(1190, -2003), (1205, -2016), (1214, -2030), (1222, -2036), (1229, -2020), (1236, -2004), (1244, -1990), (1252, -1984), (1262, -1970), (1262, -1948), (1268, -1941), (1262, -1926), (1252, -1915), (1240, -1915), (1226, -1917), (1220, -1922), (1222, -1938), (1214, -1949), (1204, -1961), (1196, -1968), (1190, -1980), (1183, -1995)],
              [(1206, -1930), (1222.7, -1943), (1237.4, -1915.6), (1243.7, -1901), (1214.3, -1882), (1205, -1901)],
              [(1262, -1950), (1276, -1950), (1285, -1944), (1283, -1934), (1268, -1932)], [(1171, -1993), (1190, -2003), (1192, -1996), (1181, -1984), (1166, -1983)]],
        roads=[([(1186, -2096), (1196, -2078), (1206, -2062), (1218, -2040), (1228, -2022), (1238, -2000), (1246, -1988)], 7), ([(1160, -1996), (1130, -1975)], 5), ([(1315, -2082), (1280, -2074), (1250, -2058), (1232, -2040)], 6)],
        extra=[(1224.8, -1911.5), (1209, -1909), (1231, -1899)]),
    'bus': dict(
        tiles=(725, -1935, 2, 2), box=(732, -1930, 908, -1782), dem=(670, -1985), level=4.4, shade=(-1.25, 2.4),
        moves=[([(803.3, -1822.3), (805.7, -1823.3), (808.8, -1810.7), (806.5, -1810.1)], 1, (-12, .5)), ([(807.9, -1822.5), (810.3, -1823.1), (812.7, -1810.2), (810.2, -1809.7)], 1, (-15.2, 4.6)),
               ([(812, -1822.8), (814.7, -1823.4), (817.2, -1809.3), (814.8, -1808.8)], 1, (-19.8, -2.7)), ([(815.2, -1825.8), (817.7, -1826.5), (820.7, -1812.7), (818.2, -1812)], 1, (-22.6, 6.9)), ([(819.3, -1826.3), (821.6, -1827.3), (825.2, -1816.8), (822.9, -1816.1)], 1, (-27.3, 1.8))],
        hide=[([(784.5, -1792.2), (799.5, -1792.2), (800.5, -1780), (783.5, -1780)], (28, 6)), ([(752, -1790), (776, -1790), (774, -1780), (750, -1780)], (52, 2))],
        open=[[(828, -1880), (815, -1874), (797, -1858), (781, -1810), (783, -1803), (806, -1794), (822, -1789), (846, -1822), (864, -1842), (850, -1856), (836, -1876)]],
        roads=[([(732, -1752), (748, -1788), (762, -1823), (778, -1851), (796, -1874), (815, -1893), (842, -1911), (872, -1926), (890, -1934)], 10), ([(790, -1838), (800, -1862), (812, -1884), (826, -1896)], 9), ([(835, -1888), (846, -1866), (858, -1852), (868, -1840)], 3.5), ([(866, -1822), (864.7, -1810), (860, -1785), (856, -1765)], 5), ([(744, -1744), (752, -1770), (766, -1794), (775, -1806)], 5)],
        extra=[]),
}


def pictures():
    out = {}
    for name, s in SITES.items():
        x, z, nx, nz = s['tiles']
        for j in range(nz):
            for i in range(nx):
                a, b = x + i * W / 10, z + j * H / 10
                out['%s-photo-%d-%d' % (name, j, i)] = AIR % (base.box(a, b, a + W / 10, b + H / 10), W, H)
        base.CELL = .5
        out[name + '-height'] = base.heights(*s['dem'], 600, 600)
    return out


def load(folder, name):
    import cv2
    found = [p for p in Path(folder).glob(name + '.*')]
    if not found:
        raise SystemExit('Save %s first. python3 scripts/pack-site.py urls prints its link.' % name)
    return cv2.imread(str(found[0]))


def photo(folder, name):
    import numpy as np
    _, _, nx, nz = SITES[name]['tiles']
    return np.vstack([np.hstack([load(folder, '%s-photo-%d-%d' % (name, j, i)) for i in range(nx)]) for j in range(nz)])


def grid(folder, name, x0, z0, x1, z1, out, scale=2):
    import cv2, numpy as np
    x0, z0, x1, z1, scale = map(float, (x0, z0, x1, z1, scale))
    X, Z = SITES[name]['tiles'][:2]
    c = photo(folder, name)[int((z0 - Z) * 10):int((z1 - Z) * 10), int((x0 - X) * 10):int((x1 - X) * 10)]
    c = cv2.resize(c, None, fx=scale, fy=scale, interpolation=cv2.INTER_CUBIC)
    k, step = 10 * scale, 10 if x1 - x0 > 45 else 5 if x1 - x0 > 20 else 1
    for x in range(int(np.ceil(x0 / step)) * step, int(x1) + 1, step):
        a = int((x - x0) * k); cv2.line(c, (a, 0), (a, c.shape[0]), (255, 255, 0), 1); cv2.putText(c, str(x), (a + 2, 12), 0, .42, (0, 255, 255), 1, cv2.LINE_AA)
    for z in range(int(np.ceil(z0 / step)) * step, int(z1) + 1, step):
        b = int((z - z0) * k); cv2.line(c, (0, b), (c.shape[1], b), (255, 255, 0), 1); cv2.putText(c, str(z), (2, b - 3), 0, .42, (0, 255, 255), 1, cv2.LINE_AA)
    cv2.imwrite(out, c)


def cleaned(folder, name):
    """The photo without the vehicles that drive off, or the homes that should not show."""
    import cv2, numpy as np
    s = SITES[name]; X, Z = s['tiles'][:2]; im = photo(folder, name)
    px = lambda p: np.round((np.asarray(p, float) - [X, Z]) * 10).astype(np.int32)
    shift = lambda img, dx, dz: cv2.warpAffine(img, np.float32([[1, 0, -dx * 10], [0, 1, -dz * 10]]), im.shape[1::-1], borderMode=cv2.BORDER_REFLECT)
    masks = []; every = np.zeros(im.shape[:2], np.uint8)
    for poly, k, borrow in s['moves']:
        q = np.array(poly, float); m = np.zeros_like(every)
        cv2.fillConvexPoly(m, cv2.convexHull(np.vstack([px(q), px(q + np.array(s['shade']) * k)])), 255)
        m = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15))); every |= m; masks.append((m, borrow))
    # Broad colour comes from the edges of the gap. Fine grain comes from close by.
    small = cv2.resize(im, None, fx=.25, fy=.25, interpolation=cv2.INTER_AREA)
    sm = (cv2.resize(every, small.shape[1::-1], interpolation=cv2.INTER_AREA) > 0).astype(np.uint8) * 255
    low = cv2.GaussianBlur(cv2.inpaint(small, cv2.dilate(sm, np.ones((3, 3), np.uint8)), 6, cv2.INPAINT_TELEA), (0, 0), 3)
    low = cv2.resize(low, im.shape[1::-1], interpolation=cv2.INTER_CUBIC).astype(np.float32)
    f = im.astype(np.float32); high = f - cv2.GaussianBlur(f, (0, 0), 12); out = f.copy()
    for m, borrow in masks:
        w = np.maximum(cv2.GaussianBlur(m.astype(np.float32) / 255, (0, 0), 2.5), (m > 0) * 1.); w = cv2.GaussianBlur(w.astype(np.float32), (0, 0), 2)[..., None]
        out = out * (1 - w) + (low + shift(high, *borrow) * .9) * w
    for poly, borrow in s['hide']:
        m = np.zeros_like(every); cv2.fillConvexPoly(m, cv2.convexHull(px(poly)), 255); w = cv2.GaussianBlur(m.astype(np.float32) / 255, (0, 0), 6)[..., None]
        out = out * (1 - w) + shift(out.astype(np.float32), *borrow) * w
    a, b, c, d = s['box']
    return np.clip(out, 0, 255).astype(np.uint8)[int((b - Z) * 10):int((d - Z) * 10), int((a - X) * 10):int((c - X) * 10)]


def trees(name, im):
    """Where the photo is dark, green and rough. Scenery, not a tree survey."""
    import cv2, numpy as np
    from scipy.ndimage import distance_transform_edt as edt
    s = SITES[name]; x0, z0, x1, z1 = s['box']; k = 5
    im = cv2.resize(im, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA)
    hsv = cv2.cvtColor(cv2.GaussianBlur(im, (0, 0), 3), cv2.COLOR_BGR2HSV).astype(int); g = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY).astype(np.float32)
    rough = cv2.GaussianBlur((g - cv2.GaussianBlur(g, (0, 0), 3)) ** 2, (0, 0), 6) ** .5
    t = (rough > 9) & (hsv[..., 2] < 150) & ~((hsv[..., 1] < 34) & (hsv[..., 2] > 120))
    no = np.zeros(t.shape, np.uint8); p = lambda q: np.round((np.asarray(q, float) - [x0, z0]) * k).astype(np.int32)
    for q in s['open']: cv2.fillPoly(no, [p(q)], 1)
    for r, w in s['roads']: cv2.polylines(no, [p(r)], False, 1, int(w * k))
    t = cv2.morphologyEx((t & (no == 0)).astype(np.uint8), cv2.MORPH_OPEN, np.ones((9, 9), np.uint8))
    d = edt(no == 0) / k; o = np.argwhere(t > 0); np.random.default_rng(7).shuffle(o); out = []; cell = {}
    for j, i in o:
        x, z = x0 + i / k, z0 + j / k
        if x < x0 + 3 or z < z0 + 3 or x > x1 - 3 or z > z1 - 3: continue
        gap = 5.4 if d[j, i] < 14 else 7.2; c = (int(x // 7.3), int(z // 7.3))
        if any((x - a) ** 2 + (z - b) ** 2 < gap ** 2 for u in (-1, 0, 1) for v in (-1, 0, 1) for a, b in cell.get((c[0] + u, c[1] + v), ())): continue
        cell.setdefault(c, []).append((x, z)); out.append((x, z))
    return out + s['extra']


def pack(folder):
    import cv2, numpy as np
    public = HERE.parent / 'public'; (public / 'images/town').mkdir(parents=True, exist_ok=True); rows = []
    for name, s in SITES.items():
        im = cleaned(folder, name); spots = trees(name, im); x0, z0, x1, z1 = s['box']; a, b = s['dem']; step = 2
        i = load(folder, name + '-height')[..., ::-1].astype(float); rest = i[..., 1] / 255 * 5.1; h = (np.round((i[..., 0] - rest) / 5.1) * 5.1 + rest).astype(np.float32)
        h = cv2.GaussianBlur(h, (0, 0), 1.2); c, r = int((x1 - x0) / step) + 1, int((z1 - z0) / step) + 1
        X, Z = np.meshgrid(np.arange(c) * step + x0, np.arange(r) * step + z0)
        v = cv2.remap(h, ((X - a) * 2 - .5).astype(np.float32), ((Z - b) * 2 - .5).astype(np.float32), cv2.INTER_LINEAR)
        text = lambda n: base64.b64encode(n.astype('<u2').tobytes()).decode()
        rows.append(" %s:{west:%d,north:%d,width:%d,depth:%d,step:%d,cols:%d,rows:%d,level:%s,\n  heights:'%s',\n  trees:'%s'}" % (name, x0, z0, x1 - x0, z1 - z0, step, c, r, s['level'], text(np.round(v * 100)), text(np.round((np.round(np.array(spots), 1) - [x0, z0]) * 10))))
        k = min(1, 2048 / max(im.shape[:2])); im = cv2.resize(im, None, fx=k, fy=k, interpolation=cv2.INTER_AREA)
        cv2.imwrite(str(public / ('images/town/%s-2022.webp' % name)), im, [cv2.IMWRITE_WEBP_QUALITY, 74]); print(name, len(spots), 'trees, ground', v.min().round(1), 'to', v.max().round(1), 'm')
    (public / 'town-ground.js').write_text('''// Ground heights and tree positions for the two Dunwich yards. Metres in the
// island frame of tunnel-plan.js: x east, z south. Heights are bare ground above
// sea level, every 2 m, in centimetres. Trees are in decimetres from the corner.
// Heights: State of Queensland elevation service. Trees: read off the 2022
// aerial photo, so they are scenery and not a tree survey. Made by
// scripts/pack-site.py.
export const grounds={
''' + ',\n'.join(rows) + '\n}\n')


if __name__ == '__main__':
    if sys.argv[1:] == ['urls']:
        for n, u in pictures().items(): print(n, u)
    elif sys.argv[1:2] == ['grid'] and len(sys.argv) >= 9: grid(*sys.argv[2:])
    elif sys.argv[1:2] == ['pack'] and len(sys.argv) == 3: pack(sys.argv[2])
    else: print(__doc__)
