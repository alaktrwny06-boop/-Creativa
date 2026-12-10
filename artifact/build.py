#!/usr/bin/env python3
"""Bundle the app into one self-contained page for claude.ai (artifact/darb-1448.html).

Run:  python3 artifact/build.py   (needs artifact/icon-256.png; see README)
"""
import base64, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'artifact' / 'darb-1448.html'

html = (ROOT / 'index.html').read_text(encoding='utf-8')
css = (ROOT / 'styles.css').read_text(encoding='utf-8')
app = (ROOT / 'app.js').read_text(encoding='utf-8')
bridge = (ROOT / 'artifact' / 'bridge.js').read_text(encoding='utf-8')
icon = base64.b64encode((ROOT / 'artifact' / 'icon-256.png').read_bytes()).decode()

body = html.split('<body>', 1)[1].split('<script src="app.js"></script>', 1)[0]
for js in (app, bridge):
    assert '</script' not in js.lower(), 'inline script would close early'

page = f"""<title>دَرْب ١٤٤٨</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Baloo+Bhaijaan+2:wght@500;700;800&family=Tajawal:wght@400;500;700;800&display=swap">
<script type="application/json" id="claude-artifacts-manifest">{{"permissions": ["notifications"]}}</script>
<style>
{css}
</style>
<div dir="rtl" lang="ar">
{body}
</div>
<script>window.DARB_ICON = "data:image/png;base64,{icon}";</script>
<script>
{bridge}
</script>
<script>
{app}
</script>
"""
OUT.write_text(page, encoding='utf-8')
print(f'wrote {OUT.relative_to(ROOT)} ({len(page.encode()) // 1024} KB)')
