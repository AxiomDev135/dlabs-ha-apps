"""Build studio.js from src/ (inlines CSS and pod geometry). Run: python3 build.py"""
import json, re, os
H = os.path.dirname(os.path.abspath(__file__))
rd = lambda p: open(os.path.join(H, p)).read()
css = rd('src/base.css') + rd('src/extra.css')
css = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
css = re.sub(r'\n\s*\n', '\n', css).strip()
assert '`' not in css and '${' not in css
js = rd('src/studio.src.js')
assert js.count('@@GEOM@@') == 1 and js.count('@@CSS@@') == 1
js = js.replace('@@GEOM@@', json.dumps(json.load(open(os.path.join(H, 'src/geom.json'))), separators=(',', ':'))).replace('@@CSS@@', css)
small = [m.group(0) for m in re.finditer(r'font(?:-size)?:[^;}]*?(\d+)px', css) if int(m.group(1)) < 13]
assert not small, small
open(os.path.join(H, 'studio.js'), 'w').write(js)
print('studio.js', len(js), 'bytes')
