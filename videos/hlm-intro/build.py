#!/usr/bin/env python3
"""Generates index.html + compositions/*.html from timings.json (voice line timings).
Run: python3 build.py   (re-run whenever the voiceover timings change)."""
import json, os
from PIL import Image

ROOT = os.path.dirname(os.path.abspath(__file__))
T = json.load(open(os.path.join(ROOT, "timings.json")))
V = T["lines"]            # id -> {start, end}  (absolute seconds in the film)
SFX = []                  # (id, file, start, volume)

def s(i): return V[i]["start"]
def e(i): return V[i]["end"]

W, H = 1080, 1920
ACCENT = "#E4572E"
PHONE_W, PHONE_H, BEZEL = 540, 1110, 16
INNER_W = PHONE_W - 2 * BEZEL

def page_h(name):
    w, h = Image.open(os.path.join(ROOT, "assets/work", name + ".jpg")).size
    return round(h * INNER_W / w)

FONTS = """
@font-face{font-family:'Plex Arabic';font-weight:300;src:url('assets/fonts/ibm-plex-sans-arabic-arabic-300-normal.woff2') format('woff2');unicode-range:U+0600-06FF,U+0750-077F,U+0870-088E,U+0890-0891,U+0898-08E1,U+08E3-08FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FE74,U+FE76-FEFC;}
@font-face{font-family:'Plex Arabic';font-weight:500;src:url('assets/fonts/ibm-plex-sans-arabic-arabic-500-normal.woff2') format('woff2');unicode-range:U+0600-06FF,U+0750-077F,U+0870-088E,U+0890-0891,U+0898-08E1,U+08E3-08FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FE74,U+FE76-FEFC;}
@font-face{font-family:'Plex Arabic';font-weight:700;src:url('assets/fonts/ibm-plex-sans-arabic-arabic-700-normal.woff2') format('woff2');unicode-range:U+0600-06FF,U+0750-077F,U+0870-088E,U+0890-0891,U+0898-08E1,U+08E3-08FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FE74,U+FE76-FEFC;}
@font-face{font-family:'Plex Arabic';font-weight:300;src:url('assets/fonts/ibm-plex-sans-arabic-latin-300-normal.woff2') format('woff2');unicode-range:U+0000-00FF,U+2000-206F;}
@font-face{font-family:'Plex Arabic';font-weight:500;src:url('assets/fonts/ibm-plex-sans-arabic-latin-500-normal.woff2') format('woff2');unicode-range:U+0000-00FF,U+2000-206F;}
@font-face{font-family:'Plex Arabic';font-weight:700;src:url('assets/fonts/ibm-plex-sans-arabic-latin-700-normal.woff2') format('woff2');unicode-range:U+0000-00FF,U+2000-206F;}
"""

BASE_CSS = """
#root{position:absolute;inset:0;overflow:hidden;font-family:'Plex Arabic',sans-serif;}
.full{position:absolute;inset:0;}
.t{position:absolute;left:120px;right:120px;text-align:center;direction:rtl;line-height:1.15;}
.phone{position:absolute;width:%dpx;height:%dpx;left:%dpx;border-radius:72px;border:%dpx solid #0d0d0d;background:#fff;overflow:hidden;box-shadow:0 40px 80px rgba(0,0,0,.35);}
.phone .pg{position:absolute;left:0;top:0;width:100%%;display:block;}
.cover{position:absolute;inset:0;width:100%%;height:100%%;object-fit:cover;}
""" % (PHONE_W, PHONE_H, (W - PHONE_W) // 2, BEZEL)

def scene(cid, dur, css, body, js):
    html = f"""<template>
  <style>{FONTS}{BASE_CSS}{css}</style>
  <div id="root" data-composition-id="{cid}" data-width="{W}" data-height="{H}" data-layout-allow-overlap>
{body}
  </div>
  <script>
    const tl = gsap.timeline({{ paused: true }});
{js}
    window.__timelines["{cid}"] = tl;
  </script>
</template>
"""
    open(os.path.join(ROOT, "compositions", cid + ".html"), "w").write(html)
    return cid, dur

def r(x): return round(x, 3)

scenes = []
os.makedirs(os.path.join(ROOT, "compositions"), exist_ok=True)

vis_h = PHONE_H - 2 * BEZEL

# ---------------------------------------------------------------- 1. HOOK
t0 = 0.0
t_end = s("v3")
D = r(t_end - t0)
tA = r(s("v1") + (e("v1") - s("v1")) * 0.62)      # wireframe becomes the store
ph = page_h("acacia-page")
scroll = -(ph - (PHONE_H - 2 * BEZEL)) * 0.45
css = """
#hk-bg{background:#F5F4F1;}
#hk-flood{background:#4A0D12;opacity:0;}
#hk-t1{top:340px;font-size:150px;font-weight:700;color:#121212;}
#hk-t2{top:500px;font-size:150px;font-weight:700;color:#fff;opacity:0;}
#hk-wf{position:absolute;left:270px;top:690px;width:540px;height:1110px;}
#hk-wf path,#hk-wf rect,#hk-wf line{fill:none;stroke:#121212;stroke-width:5;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:1;stroke-dashoffset:1;}
#hk-wf #hk-w0{stroke-dashoffset:0;}
#hk-cur{position:absolute;left:0;top:0;width:58px;height:58px;}
#hk-phone{top:690px;opacity:0;}
#hk-out{background:#04051A;opacity:0;}
"""
body = """
    <div id="hk-bg" class="full"></div>
    <div id="hk-flood" class="full"></div>
    <div id="hk-t1" class="t">من فكرة</div>
    <div id="hk-t2" class="t">إلى تجربة</div>
    <svg id="hk-wf" viewBox="0 0 540 1110">
      <rect id="hk-w0" x="3" y="3" width="534" height="1104" rx="70" pathLength="1"/>
      <line id="hk-w1" x1="60" y1="120" x2="480" y2="120" pathLength="1"/>
      <rect id="hk-w2" x="60" y="170" width="420" height="380" rx="24" pathLength="1"/>
      <line id="hk-w3" x1="480" y1="620" x2="160" y2="620" pathLength="1"/>
      <line id="hk-w4" x1="480" y1="680" x2="230" y2="680" pathLength="1"/>
      <line id="hk-w5" x1="480" y1="740" x2="290" y2="740" pathLength="1"/>
      <rect id="hk-w6" x="260" y="820" width="220" height="80" rx="40" pathLength="1"/>
    </svg>
    <div id="hk-phone" class="phone"><img id="hk-pg" class="pg" src="assets/work/acacia-page.jpg" alt=""/></div>
    <svg id="hk-cur" viewBox="0 0 24 24"><path d="M3 2l17 9.5-7.4 1.6L9 20z" fill="#121212" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/></svg>
    <div id="hk-out" class="full"></div>"""
pts = [(810, 1250), (750, 810), (330, 810), (750, 860), (750, 1240), (430, 1310), (750, 1430), (640, 1550), (760, 1550)]
js = []
draw = [("#hk-w1", 0.35, 0.25), ("#hk-w2", 0.5, 0.4), ("#hk-w3", 0.8, 0.2), ("#hk-w4", 0.9, 0.2), ("#hk-w5", 1.0, 0.2), ("#hk-w6", 1.15, 0.3)]
for item in draw:
    sel, st, du = item[:3]; f0 = item[3] if len(item) > 3 else 1
    js.append(f"    tl.fromTo('{sel}', {{strokeDashoffset: {f0}}}, {{strokeDashoffset: 0, duration: {du}, ease: 'power2.inOut'}}, {st});")
js.append(f"    tl.set('#hk-cur', {{x: {pts[0][0]}, y: {pts[0][1]}}}, 0);")
step = 1.45 / (len(pts) - 1)
for i in range(1, len(pts)):
    js.append(f"    tl.to('#hk-cur', {{x: {pts[i][0]}, y: {pts[i][1]}, duration: {r(step)}, ease: 'power1.inOut'}}, {r((i - 1) * step)});")
js.append(f"""    tl.to('#hk-cur', {{opacity: 0, duration: 0.2}}, {r(tA - 0.2)});
    tl.fromTo('#hk-wf', {{opacity: 1, filter: 'blur(0px)'}}, {{opacity: 0, filter: 'blur(10px)', duration: 0.3, ease: 'power2.in'}}, {tA});
    tl.fromTo('#hk-phone', {{opacity: 0, scale: 0.96}}, {{opacity: 1, scale: 1, duration: 0.5, ease: 'expo.out'}}, {r(tA + 0.1)});
    tl.fromTo('#hk-flood', {{opacity: 0}}, {{opacity: 1, duration: 0.4, ease: 'power2.inOut'}}, {tA});
    tl.fromTo('#hk-t1', {{color: '#121212'}}, {{color: '#ffffff', duration: 0.4, ease: 'power2.inOut'}}, {tA});
    tl.fromTo('#hk-t2', {{opacity: 0, filter: 'blur(8px)'}}, {{opacity: 1, filter: 'blur(0px)', duration: 0.18, ease: 'power4.out'}}, {r(tA + 0.35)});
    tl.fromTo('#hk-pg', {{y: 0}}, {{y: {r(scroll)}, duration: {r(max(0.6, D - tA - 0.9))}, ease: 'power1.inOut'}}, {r(tA + 0.5)});
    tl.to(['#hk-t1', '#hk-t2'], {{opacity: 0, filter: 'blur(8px)', duration: 0.2, ease: 'power2.in'}}, {r(D - 0.45)});
    tl.to('#hk-phone', {{scale: 3.2, y: -200, duration: 0.4, ease: 'power3.in'}}, {r(D - 0.42)});
    tl.fromTo('#hk-out', {{opacity: 0}}, {{opacity: 1, duration: 0.18, ease: 'power2.in'}}, {r(D - 0.2)});""")
scenes.append(scene("hook", D, css, body, "\n".join(js)))
SFX += [("sfx-pen", "pen.wav", 0.05, 0.5), ("sfx-snap1", "snap.wav", tA, 0.8), ("sfx-zoom1", "whoosh.wav", t_end - 0.45, 0.7)]

# ---------------------------------------------------------------- 2. WHO (portrait + name + roles + Abha)
t0 = s("v3"); t_end = s("v4"); D = r(t_end - t0)
w = [r(t0 + (e("v3") - t0) * f - t0) for f in (0.08, 0.38, 0.6, 0.75, 0.9)]   # name, role1, role2, role3, abha
css = """
#wh-bg{background:#04051A;}
#wh-img{position:absolute;left:0;top:120px;width:1080px;height:1080px;}
#wh-img img{width:100%;height:100%;object-fit:cover;display:block;}
#wh-fade{position:absolute;left:0;right:0;top:760px;height:460px;background:linear-gradient(to bottom, rgba(4,5,26,0) 0%, rgba(4,5,26,0.92) 70%, #04051A 100%);}
#wh-name{top:860px;font-size:124px;font-weight:700;color:#fff;}
#wh-roles{top:1030px;font-size:46px;font-weight:300;color:#fff;}
#wh-roles span{display:inline-block;opacity:0;}
#wh-chip{position:absolute;left:50%;top:1120px;transform:translateX(-50%);padding:10px 30px;border:2px solid rgba(255,255,255,.55);border-radius:40px;font-size:38px;font-weight:500;color:#fff;direction:rtl;white-space:nowrap;}
"""
body = """
    <div id="wh-bg" class="full"></div>
    <div id="wh-img"><img id="wh-im" src="assets/work/portrait.jpg" alt=""/></div>
    <div id="wh-fade"></div>
    <div id="wh-name" class="t">حليمة الشهري</div>
    <div id="wh-roles" class="t"><span id="wh-r1">UI/UX</span> · <span id="wh-r2">مواقع إلكترونية</span> · <span id="wh-r3">جرافيك</span></div>
    <div id="wh-chipwrap"><div id="wh-chip">أبها · السعودية</div></div>"""
js = f"""    tl.fromTo('#wh-im', {{scale: 1.18, filter: 'blur(14px)'}}, {{scale: 1.0, filter: 'blur(0px)', duration: 0.9, ease: 'expo.out'}}, 0);
    tl.fromTo('#wh-name', {{clipPath: 'inset(0 0 0 100%)', filter: 'blur(6px)'}}, {{clipPath: 'inset(0 0 0 0%)', filter: 'blur(0px)', duration: 0.7, ease: 'expo.out'}}, {w[0]});
    tl.fromTo('#wh-r1', {{opacity: 0, filter: 'blur(6px)'}}, {{opacity: 1, filter: 'blur(0px)', duration: 0.15, ease: 'power4.out'}}, {w[1]});
    tl.fromTo('#wh-r2', {{opacity: 0, filter: 'blur(6px)'}}, {{opacity: 1, filter: 'blur(0px)', duration: 0.15, ease: 'power4.out'}}, {w[2]});
    tl.fromTo('#wh-r3', {{opacity: 0, filter: 'blur(6px)'}}, {{opacity: 1, filter: 'blur(0px)', duration: 0.15, ease: 'power4.out'}}, {w[3]});
    tl.fromTo('#wh-chipwrap', {{opacity: 0, y: 20}}, {{opacity: 1, y: 0, duration: 0.45, ease: 'expo.out'}}, {w[4]});
    tl.to(['#wh-name','#wh-roles','#wh-chipwrap'], {{opacity: 0, filter: 'blur(8px)', duration: 0.2, ease: 'power2.in'}}, {r(D - 0.3)});
    tl.to('#wh-img', {{scale: 0.6, y: -300, opacity: 0, duration: 0.35, ease: 'power3.in'}}, {r(D - 0.35)});"""
scenes.append(scene("who", D, css, body, js))
SFX += [("sfx-wipe", "swish.wav", t0 + w[0], 0.5)] + [(f"sfx-role{i}", "tick.wav", t0 + w[i], 0.45) for i in (1, 2, 3)] + [("sfx-chip", "snap.wav", t0 + w[4], 0.5)]

# ---------------------------------------------------------------- 3. YEARS (8 + clients roll)
t0 = s("v4"); t_end = s("v5"); D = r(t_end - t0)
clients = ["Smiley Dent", "أسرار الشوكلاتة", "بيرلا بيتزا", "جمعية الكوثر الصحية", "أكاديمية أطوار"]
c0 = 0.9; cs = (D - c0 - 0.5) / len(clients)
css = """
#yr-bg{background:#ffffff;}
#yr-wrap{position:absolute;left:0;right:0;top:300px;height:640px;display:flex;flex-direction:row-reverse;justify-content:center;align-items:center;gap:30px;direction:ltr;}
#yr-eight{font-size:720px;font-weight:700;line-height:1;background-image:url('assets/work/acacia-laptop.jpg');background-size:auto 130%;background-position:30% 50%;-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-stroke:6px #E4572E;}
#yr-col{display:flex;flex-direction:column;align-items:flex-end;direction:rtl;}
#yr-y1{font-size:56px;font-weight:300;color:#121212;}
#yr-y2{font-size:150px;font-weight:700;color:#121212;line-height:1;}
#yr-y3{font-size:44px;font-weight:500;color:#121212;margin-top:10px;direction:ltr;}
#yr-lab{top:990px;font-size:44px;font-weight:300;color:#121212;}
#yr-roll{position:absolute;left:120px;right:120px;top:1060px;height:110px;overflow:hidden;}
.yr-c{position:absolute;left:0;right:0;top:0;text-align:center;direction:rtl;font-size:80px;font-weight:700;color:#121212;line-height:110px;opacity:0;}
"""
body = """
    <div id="yr-bg" class="full"></div>
    <div id="yr-wrap"><div id="yr-eight">8</div><div id="yr-col"><div id="yr-y1">سنين</div><div id="yr-y2">خبرة</div><div id="yr-y3">2018 — 2026</div></div></div>
    <div id="yr-lab" class="t">اشتغلت مع</div>
    <div id="yr-roll" data-layout-allow-overflow>""" + "".join(f'<div id="yr-c{i}" class="yr-c">{c}</div>' for i, c in enumerate(clients)) + "</div>"
js = [f"""    tl.fromTo('#yr-eight', {{scale: 1.7, opacity: 0, filter: 'blur(20px)'}}, {{scale: 1, opacity: 1, filter: 'blur(0px)', duration: 0.6, ease: 'back.out(1.3)'}}, 0.05);
    tl.fromTo('#yr-eight', {{backgroundPosition: '20% 50%'}}, {{backgroundPosition: '80% 50%', duration: {D}, ease: 'none'}}, 0);
    tl.fromTo('#yr-col', {{opacity: 0, x: -40}}, {{opacity: 1, x: 0, duration: 0.5, ease: 'expo.out'}}, 0.25);
    tl.fromTo('#yr-lab', {{opacity: 0}}, {{opacity: 1, duration: 0.2}}, {r(c0 - 0.1)});"""]
for i in range(len(clients)):
    st = r(c0 + i * cs)
    js.append(f"    tl.fromTo('#yr-c{i}', {{yPercent: 100, opacity: 0, filter: 'blur(6px)'}}, {{yPercent: 0, opacity: 1, filter: 'blur(0px)', duration: 0.28, ease: 'power3.out'}}, {st});")
    if i < len(clients) - 1:
        js.append(f"    tl.to('#yr-c{i}', {{yPercent: -100, opacity: 0, filter: 'blur(6px)', duration: 0.22, ease: 'power3.in'}}, {r(st + cs - 0.12)});")
    SFX.append((f"sfx-roll{i}", "tick.wav", t0 + st, 0.45))
js.append(f"""    tl.to(['#yr-col','#yr-lab','#yr-roll'], {{opacity: 0, filter: 'blur(8px)', duration: 0.2, ease: 'power2.in'}}, {r(D - 0.4)});
    tl.to('#yr-eight', {{scale: 7, duration: 0.42, ease: 'power3.in'}}, {r(D - 0.42)});""")
scenes.append(scene("years", D, css, body, "\n".join(js)))
SFX += [("sfx-impact", "impact.wav", t0 + 0.15, 0.9), ("sfx-zoom2", "whoosh.wav", t_end - 0.45, 0.7)]

# ---------------------------------------------------------------- 4. SKILLS
t0 = s("v5"); t_end = s("v6"); D = r(t_end - t0)
tools = [  # label, word, ground, ink, image, word-size
    ("واجهات وتجارب المستخدم", "UI/UX", "#E4EEDB", "#1d3b1a", "matcha", 210),
    ("متاجر إلكترونية", "سلة وزد", "#ECE7F3", "#3B2A5A", "noura", 190),
    ("مواقع وصفحات هبوط", "WordPress", "#0E4C92", "#ffffff", "health", 160),
    ("هويات بصرية", "Branding", "#132019", "#C9A45C", "nor-hero", 170),
    ("محتوى", "سوشال ميديا", "#3A2A33", "#ffffff", "fashion-laptop", 150),
]
seg = D / len(tools)
css = """
.tb{position:absolute;inset:0;}
.tb .band{position:absolute;left:0;right:0;top:0;height:820px;}
.tb .img{position:absolute;left:0;right:0;top:820px;bottom:0;overflow:hidden;}
.tb .img img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 10%;}
.tb .lab{top:380px;font-size:54px;font-weight:300;}
.tb .wd{top:470px;font-weight:700;line-height:1.1;}
"""
body = ""
js = []
for i, (lab, wd, g, ink, img, fs) in enumerate(tools):
    st = r(i * seg)
    body += f"""
    <div id="sk-{i}" class="tb" style="opacity:0"><div class="band" style="background:{g}"></div>
      <div class="img"><img id="sk-{i}-img" src="assets/work/{img}.jpg" alt=""/></div>
      <div id="sk-{i}-lab" class="t lab" style="color:{ink}">{lab}</div><div id="sk-{i}-wd" class="t wd" style="color:{ink};font-size:{fs}px">{wd}</div></div>"""
    js.append(f"    tl.fromTo('#sk-{i}', {{opacity: 0}}, {{opacity: 1, duration: 0.01}}, {st});")
    if i:
        js.append(f"    tl.to('#sk-{i-1}', {{opacity: 0, duration: 0.01}}, {r(st + 0.02)});")
    js.append(f"    tl.fromTo('#sk-{i}-img', {{yPercent: 18, scale: 1.12}}, {{yPercent: 0, scale: 1.0, duration: {r(seg)}, ease: 'expo.out'}}, {st});")
    js.append(f"    tl.fromTo('#sk-{i}-lab', {{opacity: 0}}, {{opacity: 1, duration: 0.12}}, {st});")
    js.append(f"    tl.fromTo('#sk-{i}-wd', {{opacity: 0, filter: 'blur(10px)', scale: 1.08}}, {{opacity: 1, filter: 'blur(0px)', scale: 1, duration: 0.25, ease: 'power4.out'}}, {r(st + 0.05)});")
    SFX.append((f"sfx-sk{i}", "whip.wav", t0 + st - 0.05, 0.5))
js.append(f"    tl.to('#sk-{len(tools)-1}', {{opacity: 0, filter: 'blur(10px)', duration: 0.2, ease: 'power2.in'}}, {r(D - 0.22)});")
scenes.append(scene("skills", D, css, body, "\n".join(js)))

# ---------------------------------------------------------------- 5. NUMBERS
t0 = s("v6"); t_end = s("v7"); D = r(t_end - t0)
stats = [("85", "عميل راضي", 0.15), ("17", "موقع ومتجر ومنصة", r((e("v6") - t0) * 0.5)), ("9", "شركات تعاقدت معي", r(min(D - 1.4, (e("v6") - t0) * 0.88)))]
css = """
#nb-bg{background:#0E3F8E;}
.nb{position:absolute;left:0;right:0;top:330px;text-align:center;opacity:0;}
.nb .n{font-size:360px;font-weight:700;color:#fff;line-height:1;direction:ltr;}
.nb .l{font-size:72px;font-weight:500;color:#fff;direction:rtl;margin-top:30px;}
#nb-cap{top:1130px;font-size:40px;font-weight:300;color:rgba(255,255,255,.8);}
#nb-bar{position:absolute;left:240px;width:600px;top:1100px;height:4px;background:rgba(255,255,255,.25);}
#nb-fill{position:absolute;left:0;top:0;height:100%;width:100%;background:#fff;transform-origin:100% 50%;}
"""
body = """
    <div id="nb-bg" class="full"></div>""" + "".join(f"""
    <div id="nb-{i}" class="nb"><div id="nb-{i}-n" class="n">+<span id="nb-{i}-v">{n}</span></div><div class="l">{lab}</div></div>""" for i, (n, lab, _) in enumerate(stats)) + """
    <div id="nb-bar"><div id="nb-fill"></div></div>
    <div id="nb-cap" class="t">من 2018 لين اليوم</div>"""
js = [f"    tl.fromTo('#nb-bg', {{opacity: 0}}, {{opacity: 1, duration: 0.3, ease: 'power2.inOut'}}, 0);",
      f"    tl.fromTo('#nb-fill', {{scaleX: 0}}, {{scaleX: 1, duration: {r(D - 0.3)}, ease: 'none'}}, 0.1);",
      "    tl.fromTo('#nb-cap', {opacity: 0}, {opacity: 1, duration: 0.3}, 0.3);"]
for i, (n, lab, st) in enumerate(stats):
    end = stats[i + 1][2] if i + 1 < len(stats) else D - 0.25
    js.append(f"    tl.fromTo('#nb-{i}', {{opacity: 0, scale: 0.92, filter: 'blur(10px)'}}, {{opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.4, ease: 'expo.out'}}, {st});")
    js.append(f"    tl.fromTo('#nb-{i}-v', {{textContent: 0}}, {{textContent: {n}, snap: {{textContent: 1}}, duration: 0.7, ease: 'power2.out'}}, {st});")
    js.append(f"    tl.to('#nb-{i}', {{opacity: 0, scale: 1.06, filter: 'blur(10px)', duration: 0.2, ease: 'power2.in'}}, {r(end - 0.2)});")
    SFX += [(f"sfx-nb{i}", "impact.wav", t0 + st + 0.05, 0.55), (f"sfx-cnt{i}", "count.wav", t0 + st, 0.35)]
js.append(f"    tl.to(['#nb-bar','#nb-cap'], {{opacity: 0, duration: 0.2}}, {r(D - 0.25)});")
scenes.append(scene("numbers", D, css, body, "\n".join(js)))

# ---------------------------------------------------------------- 6. WORKS (short montage)
t0 = s("v7"); t_end = s("v8"); D = r(t_end - t0)
works = [("acacia-page", "#4A0D12", "#fff", "محمصة أكاسيا"), ("gold-page", "#E7DCC8", "#3b2b14", "متجر ذهب وفضة"),
         ("sakan-page", "#0E3F8E", "#fff", "سكن العقارية"), ("noura-page", "#ECE7F3", "#3B2A5A", "متجر نورة البدران"),
         ("flower-page", "#F3E6C9", "#4a3a17", "بستان للورد")]
k0 = 0.35; ks = (D - k0 - 0.5) / len(works)
css = f"""
.wk-g{{position:absolute;inset:0;opacity:0;}}
#wk-lab{{top:300px;font-size:96px;font-weight:700;}}
#wk-name{{position:absolute;left:120px;right:120px;top:430px;height:70px;}}
.wk-n{{position:absolute;left:0;right:0;top:0;text-align:center;direction:rtl;font-size:48px;font-weight:300;opacity:0;}}
#wk-phone{{top:540px;}}
.wk-p{{opacity:0;}}
"""
body = "".join(f"""
    <div id="wk-g{i}" class="wk-g" style="background:{g}"></div>""" for i, (_, g, _, _) in enumerate(works)) + """
    <div id="wk-lab" class="t">لمحة من أعمالي</div>
    <div id="wk-name">""" + "".join(f'<div id="wk-n{i}" class="wk-n" style="color:{ink}">{nm}</div>' for i, (_, _, ink, nm) in enumerate(works)) + """</div>
    <div id="wk-phone" class="phone">""" + "".join(f'<img id="wk-p{i}" class="pg wk-p" src="assets/work/{img}.jpg" alt=""/>' for i, (img, _, _, _) in enumerate(works)) + "</div>"
js = [f"    tl.fromTo('#wk-phone', {{y: 900}}, {{y: 0, duration: 0.6, ease: 'expo.out'}}, 0);",
      f"    tl.fromTo('#wk-lab', {{opacity: 0, filter: 'blur(8px)'}}, {{opacity: 1, filter: 'blur(0px)', duration: 0.18, ease: 'power4.out'}}, 0.15);"]
for i, (img, g, ink, nm) in enumerate(works):
    st = r(k0 + i * ks) if i else 0
    phh = page_h(img)
    js.append(f"    tl.fromTo('#wk-g{i}', {{opacity: 0}}, {{opacity: 1, duration: 0.3, ease: 'power2.inOut'}}, {st});")
    js.append(f"    tl.fromTo('#wk-lab', {{color: '{'#121212' if i == 0 else ('#121212' if works[i-1][2] != '#fff' else '#ffffff')}'}}, {{color: '{ink if ink != '#fff' else '#ffffff'}', duration: 0.3, ease: 'power2.inOut'}}, {st});")
    js.append(f"    tl.fromTo('#wk-p{i}', {{opacity: 0, filter: 'blur(12px)', y: 0}}, {{opacity: 1, filter: 'blur(0px)', duration: 0.2, ease: 'power2.out'}}, {st});")
    js.append(f"    tl.fromTo('#wk-p{i}', {{y: 0}}, {{y: {r(-(phh - vis_h) * 0.35)}, duration: {r(ks + 0.3)}, ease: 'power1.inOut'}}, {r(st + 0.15)});")
    js.append(f"    tl.fromTo('#wk-n{i}', {{opacity: 0}}, {{opacity: 1, duration: 0.15}}, {r(st + 0.1)});")
    if i < len(works) - 1:
        nxt = r(k0 + (i + 1) * ks)
        js.append(f"    tl.to('#wk-n{i}', {{opacity: 0, duration: 0.1}}, {r(nxt - 0.05)});")
        js.append(f"    tl.to('#wk-p{i}', {{opacity: 0, duration: 0.15}}, {r(nxt + 0.12)});")
    SFX.append((f"sfx-wk{i}", "whip.wav" if i else "whoosh.wav", t0 + st - (0.05 if i else 0.2), 0.45))
# phone shrinks into the end-card mark (mark centre: x 540, y 670; size 220)
cy = 540 + PHONE_H / 2
js.append(f"""    tl.to(['#wk-lab','#wk-name'], {{opacity: 0, filter: 'blur(8px)', duration: 0.2, ease: 'power2.in'}}, {r(D - 0.45)});
    tl.to('#wk-phone', {{scaleX: {r(220 / PHONE_W)}, scaleY: {r(220 / PHONE_H)}, y: {r(670 - cy)}, duration: 0.45, ease: 'power3.in'}}, {r(D - 0.45)});
    tl.to('#wk-phone', {{backgroundColor: '{ACCENT}', borderColor: '{ACCENT}', duration: 0.25}}, {r(D - 0.3)});
    tl.to('.wk-p', {{opacity: 0, duration: 0.2}}, {r(D - 0.3)});
    tl.to('.wk-g', {{opacity: 0, duration: 0.3}}, {r(D - 0.3)});""")
scenes.append(scene("works", D, css + "\n.wk-g:first-child{}\n", "\n    <div class=\"full\" style=\"background:#F5F4F1\"></div>" + body, "\n".join(js)))
SFX.append(("sfx-shrink", "swish.wav", t_end - 0.45, 0.5))

# ---------------------------------------------------------------- 7. END CARD (collaboration CTA)
t0 = s("v8"); D = r(e("v8") - t0 + 3.2)
css = f"""
#en-bg{{background:#F5F4F1;}}
#en-q{{top:300px;font-size:120px;font-weight:700;color:#121212;}}
#en-mark{{position:absolute;left:430px;top:560px;width:220px;height:220px;border-radius:56px;background:{ACCENT};display:flex;align-items:center;justify-content:center;}}
#en-mark span{{font-size:80px;font-weight:700;color:#fff;letter-spacing:2px;}}
#en-name{{top:810px;font-size:100px;font-weight:700;color:#121212;direction:ltr;}}
#en-ar{{top:940px;font-size:52px;font-weight:500;color:#121212;}}
#en-line{{position:absolute;left:340px;width:400px;top:1040px;height:3px;background:#121212;}}
#en-url{{top:1065px;font-size:46px;font-weight:500;color:#121212;direction:ltr;}}
#en-be{{top:1135px;font-size:38px;font-weight:300;color:#121212;direction:ltr;}}
"""
body = """
    <div id="en-bg" class="full"></div>
    <div id="en-q" class="t">نتعاون؟</div>
    <div id="en-mark"><span>HLM</span></div>
    <div id="en-name" class="t">HLM Designer</div>
    <div id="en-ar" class="t">حليمة الشهري</div>
    <div id="en-line"></div>
    <div id="en-url" class="t">hlm-designer1.com</div>
    <div id="en-be" class="t">behance.net/hlmdesigner</div>"""
tq = r(min(1.0, (e("v8") - t0) * 0.15))
js = f"""    tl.fromTo('#en-mark', {{scale: 0.9}}, {{scale: 1, duration: 0.6, ease: 'back.out(1.3)'}}, 0);
    tl.fromTo('#en-mark span', {{opacity: 0}}, {{opacity: 1, duration: 0.2}}, 0.15);
    tl.fromTo('#en-q', {{opacity: 0, filter: 'blur(10px)', scale: 1.08}}, {{opacity: 1, filter: 'blur(0px)', scale: 1, duration: 0.3, ease: 'power4.out'}}, {tq});
    tl.fromTo('#en-name', {{clipPath: 'inset(0 100% 0 0)'}}, {{clipPath: 'inset(0 0% 0 0)', duration: 0.6, ease: 'expo.out'}}, {r(tq + 0.5)});
    tl.fromTo('#en-ar', {{opacity: 0, filter: 'blur(8px)'}}, {{opacity: 1, filter: 'blur(0px)', duration: 0.18, ease: 'power4.out'}}, {r(tq + 0.8)});
    tl.fromTo('#en-line', {{scaleX: 0}}, {{scaleX: 1, duration: 0.45, ease: 'power3.inOut'}}, {r(tq + 1.0)});
    tl.fromTo('#en-url', {{opacity: 0, filter: 'blur(8px)'}}, {{opacity: 1, filter: 'blur(0px)', duration: 0.18, ease: 'power4.out'}}, {r(tq + 1.2)});
    tl.fromTo('#en-be', {{opacity: 0, filter: 'blur(8px)'}}, {{opacity: 1, filter: 'blur(0px)', duration: 0.18, ease: 'power4.out'}}, {r(tq + 1.35)});"""
scenes.append(scene("endcard", D, css, body, js))
SFX += [("sfx-mark", "impact.wav", t0 + 0.02, 0.6), ("sfx-q", "snap.wav", t0 + tq, 0.5), ("sfx-type", "swish.wav", t0 + tq + 0.5, 0.4), ("sfx-url", "tick.wav", t0 + tq + 1.2, 0.4)]

# ---------------------------------------------------------------- ROOT
total = r(sum(d_ for _, d_ in scenes))
hosts, t = [], 0.0
for cid, d_ in scenes:
    hosts.append(f'      <div id="{cid}" data-composition-id="{cid}" data-composition-src="compositions/{cid}.html" data-start="{r(t)}" data-duration="{d_}" data-track-index="0" data-track-kind="graphics" data-width="{W}" data-height="{H}"></div>')
    t += d_
audio = []
for vid in V:
    if not os.path.exists(os.path.join(ROOT, 'assets/voice', vid + '.wav')): continue
    audio.append(f'      <audio id="vo-{vid}" class="clip" src="assets/voice/{vid}.wav" data-start="{r(s(vid))}" data-duration="{r(e(vid)-s(vid)+0.05)}" data-track-index="1" data-volume="1"></audio>')
if T.get("music"):
    m = T["music"]
    audio.append(f'      <audio id="music" class="clip" src="{m["src"]}" data-start="0" data-duration="{total}" data-media-start="{m.get("offset", 0)}" data-track-index="2" data-volume="{m.get("volume", 0.18)}" data-fade-in="0.3" data-fade-out="1.5"></audio>')
# sfx lane: avoid overlaps per lane
import subprocess
SFXLEN = {f: r(float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',os.path.join(ROOT,'assets/sfx',f)]))) for f in os.listdir(os.path.join(ROOT,'assets/sfx'))}
lanes = []
for sid, f, st, vol in sorted(SFX, key=lambda x: x[2]):
    st = max(0, st)
    for li, endt in enumerate(lanes):
        if st >= endt:
            lanes[li] = st + 0.9; lane = li; break
    else:
        lanes.append(st + 0.9); lane = len(lanes) - 1
    audio.append(f'      <audio id="{sid}" class="clip" src="assets/sfx/{f}" data-start="{r(st)}" data-duration="{SFXLEN[f]}" data-track-index="{3 + lane}" data-volume="{vol}"></audio>')

index = f"""<!doctype html>
<html lang="ar">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width={W}, height={H}" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      * {{ margin: 0; padding: 0; box-sizing: border-box; }}
      html, body {{ margin: 0; width: {W}px; height: {H}px; overflow: hidden; background: #F5F4F1; }}
      #root {{ position: relative; width: 100%; height: 100%; }}
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="{total}" data-width="{W}" data-height="{H}">
{chr(10).join(hosts)}
{chr(10).join(audio)}
    </div>
    <script>
      window.__timelines = window.__timelines || {{}};
      window.__timelines["main"] = gsap.timeline({{ paused: true }});
    </script>
  </body>
</html>
"""
open(os.path.join(ROOT, "index.html"), "w").write(index)
print("total", total, [(c, d_) for c, d_ in scenes])
