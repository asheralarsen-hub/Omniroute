"""Download the open (CC0) scans and MakeHuman 1.2 assets this episode uses. Usage: fetch_assets.py <folder>
Then set PH_ASSETS=<folder>/ph, MH_ASSETS=<folder>/mh, and MH_REPO to a clone of makehumancommunity/makehuman."""
import json, os, re, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
OUT = sys.argv[1]; UA = {'User-Agent': 'asset-fetch'}; MB = 'https://download.tuxfamily.org/makehuman/assets/1.2/base/'
TEX = ['decrepit_wallpaper', 'wood_floor_worn', 'old_wood_floor', 'worn_cracked_plaster', 'damaged_plaster']
MODELS = ['hanging_picture_frame_01', 'hanging_picture_frame_02', 'fancy_picture_frame_01', 'painted_wooden_chair_01', 'chinese_console_table', 'GothicCabinet_01', 'vintage_grandfather_clock_01']
HUMAN = ['skins/textures/', 'clothes/male_casualsuit04/', 'clothes/female_sportsuit01/', 'clothes/shoes01/', 'hair/short02/', 'hair/long01/', 'eyes/materials/', 'teeth/materials/', 'teeth/teeth_base/']
def get(u): return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=90).read()
def save(u, p):
    if not os.path.exists(p): os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'wb').write(get(u))
def texture(n):
    d = json.loads(get(f'https://api.polyhaven.com/files/{n}'))
    for m in ('Diffuse', 'nor_gl', 'Rough'): save(d[m]['2k']['jpg']['url'], f'{OUT}/ph/{n}/{m}.jpg')
def model(n):
    g = json.loads(get(f'https://api.polyhaven.com/files/{n}'))['gltf']['1k']['gltf']; save(g['url'], f'{OUT}/ph/{n}/{n}.gltf')
    for p, i in g['include'].items(): save(i['url'], f'{OUT}/ph/{n}/{p}')
def human(d):
    for h in re.findall(r'href="([^"?/]+)"', get(MB+d).decode('utf8', 'ignore')):
        if not h.endswith('.thumb') and h != '..': save(MB+d+h, f'{OUT}/mh/{d}{h}')
if __name__ == '__main__':
    with ThreadPoolExecutor(6) as ex:
        for f, xs in ((texture, TEX), (model, MODELS), (human, HUMAN)): list(ex.map(f, xs))
    print('done')
