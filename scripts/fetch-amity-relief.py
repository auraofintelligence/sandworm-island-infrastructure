"""Refresh the Amity relief extract with Python 3 and Pillow.

Run python scripts/fetch-amity-relief.py or pass a saved WCS GeoTIFF.
A refresh updates only the data between markers in public/amity-relief.js.
Review changed spot checks and maps against the source before accepting them.
"""
from datetime import datetime, timezone
from pathlib import Path
from urllib.request import urlopen
import base64
import io
import json
import math
import struct
import sys
from PIL import Image

path = Path(__file__).resolve().parents[1] / 'public' / 'amity-relief.js'
url = 'https://services.ga.gov.au/gis/services/DEM_LiDAR_5m_2025/MapServer/WCSServer?SERVICE=WCS&REQUEST=GetCoverage&VERSION=1.0.0&COVERAGE=1&CRS=EPSG:4283&BBOX=153.435,-27.407,153.447,-27.4&WIDTH=264&HEIGHT=154&FORMAT=GeoTIFF'
west, south, east, north = 153.435, -27.407, 153.447, -27.4
width, height = 264, 154
dx, dy = (east-west)/width, (north-south)/height

if len(sys.argv) == 2:
    source = Path(sys.argv[1])
    raw = source.read_bytes()
    sampled = datetime.fromtimestamp(source.stat().st_mtime, timezone.utc)
else:
    with urlopen(url, timeout=40) as response:
        raw = response.read()
    sampled = datetime.now(timezone.utc)
image = Image.open(io.BytesIO(raw))
if image.format != 'TIFF' or image.mode != 'F' or image.size != (width, height):
    raise ValueError('Expected the registered bare earth float GeoTIFF')
keys = image.tag_v2[34735]
if (2048, 0, 1, 4283) not in zip(*[iter(keys[4:])]*4):
    raise ValueError('Expected GDA94')
if ((1025, 0, 1, 1) not in zip(*[iter(keys[4:])]*4)
        or 34264 in image.tag_v2):
    raise ValueError('Expected a north-up area grid')
for actual, expected in [(image.tag_v2[33550], (dx, dy, 0)),
                         (image.tag_v2[33922], (0, 0, 0, west, north, 0))]:
    if len(actual) != len(expected) or any(abs(a-b)>1e-10 for a,b in zip(actual, expected)):
        raise ValueError('Unexpected geographic extent or orientation')

# 16-bit signed centimetres preserve the source gradient for fitting.
# The UI rounds heights to decimetres. Encoding is not survey precision.
nodata = float(str(image.tag_v2.get(42113, 'nan')).strip('\0'))
def encode(value):
    if value == nodata or value < -1e30 or math.isnan(value):
        return -32768
    if not -10 <= value <= 100:
        raise ValueError('Unexpected Amity height, check units and source')
    return round(value*100)

rows = []
for row in range(height):
    samples = [encode(image.getpixel((i,row))) for i in range(width)]
    rows.append(base64.b64encode(struct.pack('<'+'h'*width,*samples)).decode('ascii'))
if any(encode(image.getpixel(p)) == -32768 for p in [(214,64),(102,102)]):
    raise ValueError('Missing terrain at a study centre')

meta = dict(west=west, north=north, dx=dx, dy=dy, width=width, height=height,
            sampled=sampled.date().isoformat(), download=url)
block = ('const grid='+json.dumps(meta,separators=(',',':'))+'\n'
         +'const rows=[\n'+',\n'.join(" '"+r+"'" for r in rows)+'\n]\n')
start, end = '// Start GA extract\n', '// End GA extract\n'
original = path.read_text(encoding='utf-8')
if original.count(start) != 1 or original.count(end) != 1:
    raise ValueError('Cannot identify the extract, leaving the file alone')
path.write_bytes((original.split(start)[0]+start+block+end+original.split(end)[1]).encode('utf-8'))
print('Amity DEM refreshed for',sampled.date(),width*height,'samples')
