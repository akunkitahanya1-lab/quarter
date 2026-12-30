# Menggabungkan modul asli menjadi satu HTML (untuk artifact). Jalankan: python3 build-preview.py
import re, pathlib
CDN = 'https://cdn.jsdelivr.net/npm/three@0.180.0/'
import sys
GARAGE = 'garage' in sys.argv
NAMES = ['cars', 'pixel-art', 'car-models', 'garage'] if GARAGE else ['cars', 'pixel-art', 'car-models', 'materials', 'weather', 'water', 'postfx', 'lighting', 'road', 'chasecam', 'solo-core', 'world', 'scene', 'solo-scene', 'preview']
TITLE = 'Island Racing: Garasi' if GARAGE else 'Island Racing: Preview Lingkungan'
out = []
DESC = 'Garasi 3D delapan mobil game balap Island Racing. Pilih mobil, putar dan perbesar, lihat mesin dan roda.' if GARAGE else 'Preview 3D interaktif pulau untuk game balap Island Racing.'
for name in NAMES:
    src = pathlib.Path(f'assets/js/{name}.js').read_text()
    def imp(m):
        names, path = m.group(1), m.group(2)
        if not path.startswith('./'): return ''
        return f"const {{{names.replace(' as ', ': ')}}} = M['{path[2:-3]}'];"
    src = re.sub(r"^import\s*\{([^}]*)\}\s*from\s*'([^']+)';", imp, src, flags=re.M)
    src = re.sub(r"^import \* as THREE from .*$", '', src, flags=re.M)
    ex = re.findall(r"^export\s+(?:async\s+)?(?:const|let|function|class)\s+([\w$]+)", src, flags=re.M)
    src = re.sub(r"^export\s+", '', src, flags=re.M)
    assert not re.search(r"^(import|export)\b", src, flags=re.M), name
    out.append(f"M['{name}'] = (() => {{\n{src}\nreturn {{{', '.join(ex)}}};\n}})();")
html = f'''<!doctype html>
<html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>{TITLE}</title>
<meta name="claude:search" content="{DESC}">
<script type="importmap">{{"imports":{{"three":"{CDN}build/three.module.js","three/addons/":"{CDN}examples/jsm/"}}}}</script></head>
<body><script type="module">
import * as THREE from 'three';
import {{ OrbitControls }} from 'three/addons/controls/OrbitControls.js';
const M = {{}};
{chr(10).join(out)}
</script></body></html>'''
pathlib.Path('dev/island-racing-garage.html' if GARAGE else 'dev/island-racing-preview.html').write_text(html)
