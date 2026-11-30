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

# ---------------------------------------------------------------- 1. HOOK
t0 = 0.0
t_end = s("v3")
D = r(t_end - t0)
tA = r(s("v2") - t0 + 0.15)            # wireframe becomes the store
ph = page_h("acacia-page")
scroll = -(ph - (PHONE_H - 2 * BEZEL)) * 0.45
css = """
#hk-bg{background:#F5F4F1;}
#hk-flood{background:#4A0D12;opacity:0;}
#hk-t1{top:340px;font-size:150px;font-weight:700;color:#121212;}
#hk-t2{top:500px;font-size:150px;font-weight:700;color:#fff;opacity:0;}
#hk-wf{position:absolute;left:270px;top:690px;width:540px;height:1110px;}
#hk-wf path,#hk-wf rect,#hk-wf line{fill:none;stroke:#121212;stroke-width:5;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:1;stroke-dashoffset:1;}
#hk-wf #hk-w0{stroke-dashoffset:0.55;}
#hk-cur{position:absolute;left:0;top:0;width:58px;height:58px;}
#hk-phone{top:690px;opacity:0;}
#hk-white{background:#fff;opacity:0;}
"""
body = f"""
    <div id="hk-bg" class="full"></div>
    <div id="hk-flood" class="full"></div>
    <div id="hk-t1" class="t">من فكرة</div>
    <div id="hk-t2" class="t">إلى متجر</div>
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
    <div id="hk-white" class="full"></div>"""
# cursor path points (in frame px): follows the strokes being drawn
wf = (270, 690)
pts = [(810, 1250), (750, 810), (330, 810), (750, 860), (750, 1240), (430, 1310), (750, 1430), (640, 1550), (760, 1550)]
js = []
draw = [("#hk-w0", 0.0, 0.55, 0.55), ("#hk-w1", 0.35, 0.25), ("#hk-w2", 0.5, 0.4), ("#hk-w3", 0.8, 0.2), ("#hk-w4", 0.9, 0.2), ("#hk-w5", 1.0, 0.2), ("#hk-w6", 1.15, 0.3)]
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
    tl.fromTo('#hk-white', {{opacity: 0}}, {{opacity: 1, duration: 0.18, ease: 'power2.in'}}, {r(D - 0.2)});""")
scenes.append(scene("hook", D, css, body, "\n".join(js)))
SFX += [("sfx-pen", "pen.wav", 0.05, 0.5), ("sfx-snap1", "snap.wav", tA, 0.8), ("sfx-zoom1", "whoosh.wav", t_end - 0.45, 0.7)]

# ---------------------------------------------------------------- 2. NAME + 8
t0 = s("v3"); t_end = s("v5"); D = r(t_end - t0)
t8 = r(s("v4") - t0)
css = """
#nm-bg{background:#ffffff;}
#nm-name{top:340px;font-size:128px;font-weight:700;color:#121212;}
#nm-role{top:510px;font-size:52px;font-weight:300;color:#121212;}
#nm-role span{display:inline-block;}
#nm-eight-wrap{position:absolute;left:0;right:0;top:600px;height:700px;display:flex;flex-direction:row-reverse;justify-content:center;align-items:center;gap:30px;direction:ltr;}
#nm-eight{font-size:760px;font-weight:700;line-height:1;background-image:url('assets/work/acacia-laptop.jpg');background-size:auto 130%;background-position:30% 50%;-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-stroke:6px #E4572E;}
#nm-years{display:flex;flex-direction:column;align-items:flex-end;direction:rtl;}
#nm-y1{font-size:56px;font-weight:300;color:#121212;}
#nm-y2{font-size:150px;font-weight:700;color:#121212;line-height:1;}
"""
body = """
    <div id="nm-bg" class="full"></div>
    <div id="nm-name" class="t">حليمة الشهري</div>
    <div id="nm-role" class="t"><span id="nm-r1">مصممة</span> <span id="nm-r2">سعودية</span> <span id="nm-r3">·</span> <span id="nm-r4">UI/UX</span></div>
    <div id="nm-eight-wrap"><div id="nm-eight">8</div><div id="nm-years"><div id="nm-y1">خبرة</div><div id="nm-y2">سنين</div></div></div>"""
js = f"""    tl.fromTo('#nm-name', {{clipPath: 'inset(0 0 0 100%)', filter: 'blur(6px)'}}, {{clipPath: 'inset(0 0 0 0%)', filter: 'blur(0px)', duration: 0.7, ease: 'expo.out'}}, 0.1);
    tl.fromTo(['#nm-r1','#nm-r2','#nm-r3','#nm-r4'], {{color: '#d4d4d4'}}, {{color: '#121212', duration: 0.12, stagger: 0.09, ease: 'none'}}, 0.55);
    tl.fromTo('#nm-eight', {{scale: 1.7, opacity: 0, filter: 'blur(20px)'}}, {{scale: 1, opacity: 1, filter: 'blur(0px)', duration: 0.6, ease: 'back.out(1.3)'}}, {t8});
    tl.fromTo('#nm-eight', {{backgroundPosition: '20% 50%'}}, {{backgroundPosition: '80% 50%', duration: {r(D - t8)}, ease: 'none'}}, {t8});
    tl.fromTo('#nm-years', {{opacity: 0, x: -40}}, {{opacity: 1, x: 0, duration: 0.5, ease: 'expo.out'}}, {r(t8 + 0.18)});
    tl.to(['#nm-name','#nm-role','#nm-years'], {{opacity: 0, filter: 'blur(8px)', duration: 0.2, ease: 'power2.in'}}, {r(D - 0.4)});
    tl.to('#nm-eight', {{scale: 7, duration: 0.42, ease: 'power3.in'}}, {r(D - 0.42)});"""
scenes.append(scene("name", D, css, body, js))
SFX += [("sfx-wipe", "swish.wav", t0 + 0.1, 0.5), ("sfx-impact", "impact.wav", t0 + t8 + 0.12, 0.9), ("sfx-zoom2", "whoosh.wav", t_end - 0.45, 0.7)]

# ---------------------------------------------------------------- 3. CHAIN
t0 = s("v5"); t_end = s("v7"); D = r(t_end - t0)
b = r(s("v5") + (e("v5") - s("v5")) * 0.62 - t0)
c = r(s("v6") - t0)
d = r((s("v6") + e("v6")) / 2 - t0)
gh, sh_ = page_h("gold-page"), page_h("sakan-page")
vis = PHONE_H - 2 * BEZEL
css = """
#ch-a{background:#4A0D12;}
#ch-b{background:#E7DCC8;opacity:0;}
#ch-c{background:#0A1F9E;clip-path:circle(0% at 50% 50%);}
#ch-d{background:#0E3F8E;opacity:0;}
.lbl{top:300px;font-size:120px;font-weight:700;}
.sub{top:450px;font-size:48px;font-weight:300;}
#ch-gphone,#ch-sphone{top:620px;}
"""
body = """
    <div id="ch-a" class="full"><img id="ch-a-img" class="cover" src="assets/work/acacia-laptop.jpg" alt=""/>
      <div id="ch-a-l" class="t lbl" style="color:#fff">محمصة أكاسيا</div><div id="ch-a-s" class="t sub" style="color:#fff">متجر قهوة · سلة</div></div>
    <div id="ch-b" class="full"><div id="ch-b-l" class="t lbl" style="color:#3b2b14">ذهب وفضة</div><div id="ch-b-s" class="t sub" style="color:#3b2b14">متجر إكسسوارات · سلة</div>
      <div id="ch-gphone" class="phone"><img id="ch-gpg" class="pg" src="assets/work/gold-page.jpg" alt=""/></div></div>
    <div id="ch-c" class="full"><img id="ch-c-img" src="assets/work/somnium.jpg" alt="" style="position:absolute;left:-180px;width:1440px;top:640px;height:810px;object-fit:cover;"/>
      <div id="ch-c-l" class="t lbl" style="color:#fff">تطبيق جوال</div><div id="ch-c-s" class="t sub" style="color:#fff">Somnium · UI/UX</div></div>
    <div id="ch-d" class="full"><div id="ch-d-l" class="t lbl" style="color:#fff">سكن</div><div id="ch-d-s" class="t sub" style="color:#fff">صفحة هبوط عقارية</div>
      <div id="ch-sphone" class="phone"><img id="ch-spg" class="pg" src="assets/work/sakan-page.jpg" alt=""/></div></div>"""
js = f"""    tl.fromTo('#ch-a-img', {{scale: 1.35, filter: 'blur(10px)'}}, {{scale: 1.0, filter: 'blur(0px)', duration: 0.7, ease: 'expo.out'}}, 0);
    tl.fromTo('#ch-a-img', {{xPercent: 0}}, {{xPercent: 3, duration: {r(b - 0.7)}, ease: 'none'}}, 0.7);
    tl.fromTo(['#ch-a-l','#ch-a-s'], {{opacity: 0, filter: 'blur(8px)'}}, {{opacity: 1, filter: 'blur(0px)', duration: 0.18, stagger: 0.1, ease: 'power4.out'}}, 0.15);
    // whip to gold
    tl.to('#ch-a', {{x: 1080, filter: 'blur(18px)', duration: 0.3, ease: 'power3.in'}}, {r(b - 0.3)});
    tl.fromTo('#ch-b', {{opacity: 0}}, {{opacity: 1, duration: 0.01}}, {r(b - 0.05)});
    tl.fromTo('#ch-gphone', {{x: -900, filter: 'blur(14px)'}}, {{x: 0, filter: 'blur(0px)', duration: 0.55, ease: 'expo.out'}}, {r(b - 0.05)});
    tl.fromTo(['#ch-b-l','#ch-b-s'], {{opacity: 0, filter: 'blur(8px)'}}, {{opacity: 1, filter: 'blur(0px)', duration: 0.18, stagger: 0.1, ease: 'power4.out'}}, {r(b + 0.15)});
    tl.fromTo('#ch-gpg', {{y: 0}}, {{y: {r(-(gh - vis) * 0.5)}, duration: {r(c - b)}, ease: 'power1.inOut'}}, {r(b + 0.3)});
    // iris into Somnium
    tl.to('#ch-gphone', {{y: 1400, duration: 0.35, ease: 'power3.in'}}, {r(c - 0.3)});
    tl.fromTo('#ch-c', {{clipPath: 'circle(0% at 50% 60%)'}}, {{clipPath: 'circle(120% at 50% 60%)', duration: 0.45, ease: 'power2.inOut'}}, {r(c - 0.15)});
    tl.fromTo('#ch-c-img', {{scale: 1.15}}, {{scale: 1.0, duration: {r(d - c + 0.15)}, ease: 'power2.out'}}, {r(c - 0.15)});
    tl.fromTo(['#ch-c-l','#ch-c-s'], {{opacity: 0, filter: 'blur(8px)'}}, {{opacity: 1, filter: 'blur(0px)', duration: 0.18, stagger: 0.1, ease: 'power4.out'}}, {r(c + 0.2)});
    // match cut to Sakan phone
    tl.fromTo('#ch-d', {{opacity: 0}}, {{opacity: 1, duration: 0.25, ease: 'power2.inOut'}}, {r(d - 0.1)});
    tl.fromTo('#ch-sphone', {{scale: 0.6, y: 120, filter: 'blur(10px)'}}, {{scale: 1, y: 0, filter: 'blur(0px)', duration: 0.6, ease: 'expo.out'}}, {r(d - 0.1)});
    tl.fromTo(['#ch-d-l','#ch-d-s'], {{opacity: 0, filter: 'blur(8px)'}}, {{opacity: 1, filter: 'blur(0px)', duration: 0.18, stagger: 0.1, ease: 'power4.out'}}, {r(d + 0.15)});
    tl.fromTo('#ch-spg', {{y: 0}}, {{y: {r(-(sh_ - vis) * 0.6)}, duration: {r(max(0.5, D - d - 0.6))}, ease: 'power1.inOut'}}, {r(d + 0.3)});
    tl.to(['#ch-d-l','#ch-d-s','#ch-sphone'], {{opacity: 0, filter: 'blur(10px)', duration: 0.2, ease: 'power2.in'}}, {r(D - 0.25)});"""
scenes.append(scene("chain", D, css, body, js))
SFX += [("sfx-whip1", "whoosh.wav", t0 + b - 0.32, 0.6), ("sfx-iris", "swish.wav", t0 + c - 0.15, 0.5), ("sfx-pop1", "snap.wav", t0 + d - 0.1, 0.6)]

# ---------------------------------------------------------------- 4. TOOLS
t0 = s("v7"); t_end = s("v8"); D = r(t_end - t0)
tools = [  # label, word, ground, ink, image, word-size
    ("أصمم على", "Figma", "#E4EEDB", "#1d3b1a", "matcha", 190),
    ("وأبني على", "سلة", "#ECE7F3", "#3B2A5A", "noura", 200),
    ("و", "زد", "#3A2A33", "#ffffff", "fashion-laptop", 220),
    ("و", "WordPress", "#0E4C92", "#ffffff", "health", 160),
    ("وأسرّع شغلي بـ", "الذكاء الاصطناعي", "#132019", "#C9A45C", "nor-hero", 112),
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
    <div id="tl-{i}" class="tb" style="opacity:0"><div class="band" style="background:{g}"></div>
      <div class="img"><img id="tl-{i}-img" src="assets/work/{img}.jpg" alt=""/></div>
      <div id="tl-{i}-lab" class="t lab" style="color:{ink}">{lab}</div><div id="tl-{i}-wd" class="t wd" style="color:{ink};font-size:{fs}px">{wd}</div></div>"""
    js.append(f"    tl.fromTo('#tl-{i}', {{opacity: 0}}, {{opacity: 1, duration: 0.01}}, {st});")
    if i:
        js.append(f"    tl.to('#tl-{i-1}', {{opacity: 0, duration: 0.01}}, {r(st + 0.02)});")
    js.append(f"    tl.fromTo('#tl-{i}-img', {{yPercent: 18, scale: 1.12}}, {{yPercent: 0, scale: 1.0, duration: {r(seg)}, ease: 'expo.out'}}, {st});")
    js.append(f"    tl.fromTo('#tl-{i}-lab', {{opacity: 0}}, {{opacity: 1, duration: 0.12}}, {st});")
    js.append(f"    tl.fromTo('#tl-{i}-wd', {{opacity: 0, filter: 'blur(10px)', scale: 1.08}}, {{opacity: 1, filter: 'blur(0px)', scale: 1, duration: 0.25, ease: 'power4.out'}}, {r(st + 0.05)});")
    SFX.append((f"sfx-tick{i}", "tick.wav", t0 + st, 0.55))
js.append(f"    tl.to('#tl-{len(tools)-1}', {{opacity: 0, filter: 'blur(10px)', duration: 0.2, ease: 'power2.in'}}, {r(D - 0.22)});")
scenes.append(scene("tools", D, css, body, "\n".join(js)))

# ---------------------------------------------------------------- 5. CLAIM
t0 = s("v8"); t_end = s("v9"); D = r(t_end - t0)
nh = page_h("noura-page")
tw = r((s("v8") + e("v8")) / 2 - t0)
css = f"""
#cl-bg{{background:#ECE7F3;}}
#cl-a{{top:300px;font-size:110px;font-weight:300;color:#3B2A5A;}}
#cl-strike{{position:absolute;left:390px;width:300px;top:375px;height:8px;background:{ACCENT};transform-origin:100% 50%;}}
#cl-b{{top:420px;font-size:180px;font-weight:700;color:#3B2A5A;}}
#cl-phone{{top:700px;}}
"""
body = """
    <div id="cl-bg" class="full"></div>
    <div id="cl-a" class="t">شكل</div>
    <div id="cl-strike"></div>
    <div id="cl-b" class="t">تجربة</div>
    <div id="cl-phone" class="phone"><img id="cl-pg" class="pg" src="assets/work/noura-page.jpg" alt=""/></div>"""
js = f"""    tl.fromTo('#cl-bg', {{opacity: 0}}, {{opacity: 1, duration: 0.3, ease: 'power2.inOut'}}, 0);
    tl.fromTo('#cl-a', {{opacity: 0, filter: 'blur(8px)'}}, {{opacity: 1, filter: 'blur(0px)', duration: 0.18, ease: 'power4.out'}}, 0.15);
    tl.fromTo('#cl-phone', {{y: 700}}, {{y: 0, duration: 0.7, ease: 'expo.out'}}, 0.1);
    tl.fromTo('#cl-pg', {{y: 0}}, {{y: {r(-(nh - vis) * 0.55)}, duration: {r(D - 0.8)}, ease: 'power1.inOut'}}, 0.6);
    tl.fromTo('#cl-strike', {{scaleX: 0}}, {{scaleX: 1, duration: 0.3, ease: 'power3.inOut'}}, {r(max(0.6, tw - 0.5))});
    tl.fromTo('#cl-b', {{opacity: 0, filter: 'blur(10px)', scale: 1.1}}, {{opacity: 1, filter: 'blur(0px)', scale: 1, duration: 0.3, ease: 'power4.out'}}, {r(tw)});
    tl.to(['#cl-a','#cl-strike','#cl-b'], {{opacity: 0, filter: 'blur(8px)', duration: 0.2, ease: 'power2.in'}}, {r(D - 0.35)});
    tl.to('#cl-phone', {{scale: 0.24, y: -560, borderRadius: 120, duration: 0.45, ease: 'power3.in'}}, {r(D - 0.45)});
    tl.to('#cl-pg', {{opacity: 0, duration: 0.3}}, {r(D - 0.35)});
    tl.to('#cl-phone', {{backgroundColor: '{ACCENT}', borderColor: '{ACCENT}', duration: 0.3}}, {r(D - 0.35)});"""
scenes.append(scene("claim", D, css, body, js))
SFX += [("sfx-strike", "swish.wav", t0 + max(0.6, tw - 0.5), 0.5), ("sfx-pop2", "snap.wav", t0 + tw, 0.6), ("sfx-shrink", "whoosh.wav", t_end - 0.45, 0.5)]

# ---------------------------------------------------------------- 6. END CARD
t0 = s("v9"); D = r(e("v9") - t0 + 3.2)
css = f"""
#en-bg{{background:#F5F4F1;}}
#en-mark{{position:absolute;left:410px;top:420px;width:260px;height:260px;border-radius:64px;background:{ACCENT};display:flex;align-items:center;justify-content:center;}}
#en-mark span{{font-size:96px;font-weight:700;color:#fff;letter-spacing:2px;font-family:'Plex Arabic',sans-serif;}}
#en-name{{top:730px;font-size:120px;font-weight:700;color:#121212;direction:ltr;}}
#en-ar{{top:890px;font-size:56px;font-weight:500;color:#121212;}}
#en-sv{{top:980px;font-size:42px;font-weight:300;color:#121212;}}
#en-url{{top:1170px;font-size:44px;font-weight:500;color:#121212;direction:ltr;}}
#en-line{{position:absolute;left:340px;width:400px;top:1140px;height:3px;background:#121212;transform-origin:50% 50%;}}
"""
body = """
    <div id="en-bg" class="full"></div>
    <div id="en-mark"><span>HLM</span></div>
    <div id="en-name" class="t">HLM Designer</div>
    <div id="en-ar" class="t">حليمة الشهري</div>
    <div id="en-sv" class="t">UI/UX · متاجر سلة وزد · مواقع ووردبريس</div>
    <div id="en-line"></div>
    <div id="en-url" class="t">behance.net/hlmdesigner</div>"""
js = """    tl.fromTo('#en-mark', {scale: 0.35}, {scale: 1, duration: 0.6, ease: 'back.out(1.3)'}, 0);
    tl.fromTo('#en-mark span', {opacity: 0}, {opacity: 1, duration: 0.2}, 0.2);
    tl.fromTo('#en-name', {clipPath: 'inset(0 100% 0 0)'}, {clipPath: 'inset(0 0% 0 0)', duration: 0.6, ease: 'expo.out'}, 0.35);
    tl.fromTo('#en-ar', {opacity: 0, filter: 'blur(8px)'}, {opacity: 1, filter: 'blur(0px)', duration: 0.18, ease: 'power4.out'}, 0.65);
    tl.fromTo('#en-sv', {color: '#d6d4cf'}, {color: '#121212', duration: 0.3, ease: 'none'}, 0.8);
    tl.fromTo('#en-line', {scaleX: 0}, {scaleX: 1, duration: 0.45, ease: 'power3.inOut'}, 1.0);
    tl.fromTo('#en-url', {opacity: 0, filter: 'blur(8px)'}, {opacity: 1, filter: 'blur(0px)', duration: 0.18, ease: 'power4.out'}, 1.2);"""
scenes.append(scene("endcard", D, css, body, js))
SFX += [("sfx-mark", "impact.wav", t0 + 0.05, 0.6), ("sfx-type", "swish.wav", t0 + 0.35, 0.4)]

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
