#!/usr/bin/env python3
"""Make public/island-heights.bin from saved map pictures.

  python3 scripts/pack-heights.py urls            print the 17 pictures to save
  python3 scripts/pack-heights.py pack FOLDER     read FOLDER/<name>.png and write the file

The state map server is not open to every machine, so saving the pictures is a
separate step. Any browser can do it. docs/island-heights.md explains the maths.
Needs numpy and opencv.
"""
import gzip, json, math, sys, urllib.parse as url
from pathlib import Path

X, Z, CELL = -700, -12600, 10
M = 6371008.8 * math.pi / 180
EAST = M * math.cos(math.radians(27.5))
IMG = 'https://spatial-img.information.qld.gov.au/arcgis/rest/services/Elevation/DEM_TimeSeries_AllUsers/ImageServer/exportImage'
GIS = 'https://spatial-gis.information.qld.gov.au/arcgis/rest/services/'
LAND = 'PlanningCadastre/QSCF_LandParcelPropertyFramework'
PARK, WET, LAKE = 'Environment/ParksTerrestrialProtectedAreas', 'Environment/MattersOfStateEnvironmentalSignificance', 'InlandWaters/WaterCoursesAndBodies'


def box(x0, z0, x1, z1):
    """Plan metres, as in local() in tunnel-plan.js, to a Web Mercator box."""
    def at(x, z):
        lon, lat = 153.404 + x / EAST, -27.498 - z / M
        return 6378137 * math.radians(lon), 6378137 * math.log(math.tan(math.pi / 4 + math.radians(lat) / 2))
    (a, b), (c, d) = at(x0, z1), at(x1, z0)
    return ','.join('%.3f' % v for v in (a, b, c, d))


def ask(text):
    return url.quote(json.dumps(text, separators=(',', ':')), safe=':,')


def heights(x0, z0, w, h):
    """Red is the height in 1 m steps to 255 m. Green is what is left over after
    dividing by 5.1 m, in 2 cm steps. Together they give the height to 2 cm."""
    def band(r, hi):
        return {'rasterFunction': 'Stretch', 'rasterFunctionArguments': {'Raster': r, 'StretchType': 5, 'Statistics': [[0, hi, hi / 2, 1]], 'Min': 0, 'Max': 255}, 'outputPixelType': 'U8'}
    left = {'rasterFunction': 'Local', 'rasterFunctionArguments': {'Operation': 44, 'Rasters': ['$$', 5.1]}}
    rule = {'rasterFunction': 'CompositeBand', 'rasterFunctionArguments': {'Rasters': [band('$$', 255), band(left, 5.1), band('$$', 25.5)]}}
    return IMG + '?bbox=%s&bboxSR=3857&size=%d,%d&format=png&f=image&renderingRule=%s' % (box(x0, z0, x0 + w * CELL, z0 + h * CELL), w, h, ask(rule))


def flat(service, layer, renderer, x0, z0, w, h, cell=20):
    d = [{'id': layer, 'source': {'type': 'mapLayer', 'mapLayerId': layer}, 'drawingInfo': {'renderer': renderer}}]
    return GIS + service + '/MapServer/export?bbox=%s&bboxSR=3857&imageSR=3857&size=%d,%d&format=png24&f=image&dynamicLayers=%s' % (box(x0, z0, x0 + w * cell, z0 + h * cell), w, h, ask(d))


def pictures():
    fill = lambda c: {'type': 'esriSFS', 'style': 'esriSFSSolid', 'color': c + [255]}
    one = lambda c: {'type': 'simple', 'symbol': fill(c)}
    tenure = {'type': 'uniqueValue', 'field1': 'tenure', 'uniqueValueInfos': [{'value': v, 'symbol': fill(c)} for v, c in KINDS]}
    out = {'height-%d-%d' % (r, c): heights(X + c * 7500, Z + r * 9300, 750, 930) for r in range(4) for c in range(2)}
    out['height-south'] = heights(X, Z + 37200, 750, 220)
    for name, service, layer, ren in (('land', LAND, 120, tenure), ('park', PARK, 10, one([255, 0, 0])), ('wet', WET, 11, one([255, 0, 0])), ('lake', LAKE, 27, one([0, 0, 255]))):
        for half in range(2):
            out['%s-%d' % (name, half)] = flat(service, layer, ren, X, Z + half * 18600, 750, 930)
    return out


KINDS = [('Freehold', [255, 0, 0]), ('State Land', [0, 255, 0]), ('Reserve', [0, 0, 255]), ('Lands Lease', [255, 255, 0]), ('National Park', [255, 0, 255])]


def pack(folder):
    import cv2
    import numpy as np

    def pic(name, w, h):
        a = cv2.imread(str(Path(folder) / (name + '.png')))
        assert a is not None, 'Missing ' + name
        y, x = (a.shape[0] - h) // 2, (a.shape[1] - w) // 2  # a browser centres a picture on black
        return a[y:y + h, x:x + w]

    def read(a):
        a = a.astype(np.float32)
        coarse, fine = a[:, :, 2], a[:, :, 1] * 5.1 / 255
        guess = np.round((coarse - fine) / 5.1) * 5.1 + fine
        options = np.stack([guess, guess - 5.1, guess + 5.1])
        pick = np.abs(options - coarse).argmin(0)
        return np.maximum(np.take_along_axis(options, pick[None], 0)[0], 0)

    main = np.vstack([np.hstack([read(pic('height-%d-%d' % (r, c), 750, 930)) for c in range(2)]) for r in range(4)])
    south = np.zeros((220, 1500), np.float32)
    south[:, :750] = read(pic('height-south', 750, 220))
    south[160:, 430:] = 0  # South Stradbroke starts here
    h = np.vstack([main, south])

    # Still water shows up as ground that is dead level. The lake map misses mine ponds and swamps.
    k5, k3 = np.ones((5, 5), np.uint8), np.ones((3, 3), np.uint8)
    still = cv2.dilate(((cv2.dilate(main, k5) - cv2.erode(main, k5) < .09) & (main > 1.2)).astype(np.uint8), k5)
    n, lab, st, _ = cv2.connectedComponentsWithStats(still, connectivity=8)
    still = np.isin(lab, [i for i in range(1, n) if st[i, 4] >= 100]).astype(np.uint8)

    both = lambda name: np.vstack([pic(name + '-0', 750, 930), pic(name + '-1', 750, 930)])
    red = lambda a: ((a[:, :, 2] > 200) & (a[:, :, 1] < 60) & (a[:, :, 0] < 60)).astype(np.uint8)
    t = both('land').astype(np.int16)
    inks = np.array([[255, 255, 255]] + [c[::-1] for _, c in KINDS], np.int16)
    off = np.stack([np.abs(t - c).sum(2) for c in inks])
    kind = off.argmin(0).astype(np.uint8)
    kind[off.min(0) > 60] = 255  # lot numbers printed on the map

    def vote(size):
        v = np.stack([cv2.boxFilter((kind == i).astype(np.float32), -1, (size, size), normalize=False) for i in range(6)])
        return v.argmax(0).astype(np.uint8), v.max(0)
    for _ in range(12):
        gaps = kind == 255
        if not gaps.any():
            break
        best, votes = vote(5)
        kind = np.where(gaps & (votes > 0), best, kind)
    kind = vote(3)[0]
    # The clearing's own lot, 67SP104056, is a reserve in flinders-footprint.json. The map leaves it blank.
    kind[670:691, 132:146] = 3
    park = cv2.morphologyEx(red(both('park')), cv2.MORPH_CLOSE, k5)
    wet, lake = red(both('wet')), both('lake')
    lake = ((lake[:, :, 0] > 200) & (lake[:, :, 2] < 120)).astype(np.uint8)
    water = (cv2.resize(still, (750, 1860), interpolation=cv2.INTER_AREA) > 0) | (lake == 1)
    land = np.vstack([kind | park << 3 | wet << 4 | water.astype(np.uint8) << 5, np.full((110, 750), 1 | 8, np.uint8)]).astype(np.uint8)

    h[h < .8] = 0
    land[cv2.resize(h, (750, 1970), interpolation=cv2.INTER_AREA) < .5] = 0
    q = np.round(h / .2).astype(np.int32)
    p = np.zeros_like(q)
    p[1:, 1:] = q[1:, :-1] + q[:-1, 1:] - q[:-1, :-1]
    p[0, 1:], p[1:, 0] = q[0, :-1], q[:-1, 0]
    step = q - p
    step = np.where(step >= 0, 2 * step, -2 * step - 1)
    assert step.max() < 256
    return gzip.compress(step.astype(np.uint8).tobytes() + land.tobytes(), 9, mtime=0)


if __name__ == '__main__':
    if sys.argv[1:] == ['urls']:
        for name, link in pictures().items():
            print(name + '.png', link)
    elif len(sys.argv) == 3 and sys.argv[1] == 'pack':
        out = pack(sys.argv[2])
        file = Path(__file__).resolve().parent.parent / 'public/island-heights.bin'
        same = file.exists() and gzip.decompress(file.read_bytes()) == gzip.decompress(out)
        file.write_bytes(out)
        print(len(out), 'bytes,', 'same as before' if same else 'changed')
    else:
        sys.exit(__doc__)
