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
PHONE_W, PHONE_H, BEZEL = 720, 1480, 20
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
LINES = T["texts"]

def cue(vid, sub, t0):
    """Seconds (scene-local) where `sub` is spoken inside line `vid`, by character position."""
    txt = LINES[vid]; i = txt.find(sub)
    if i < 0: raise SystemExit(f"cue: '{sub}' not in {vid}")
    return r(s(vid) + (e(vid) - s(vid)) * i / len(txt) - t0)

def blur_in(sel, at, d=0.18):
    return f"    tl.fromTo({sel!r}, {{opacity: 0, filter: 'blur(8px)'}}, {{opacity: 1, filter: 'blur(0px)', duration: {d}, ease: 'power4.out'}}, {r(at)});"

def blur_out(sel, at, d=0.2):
    return f"    tl.to({sel!r}, {{opacity: 0, filter: 'blur(8px)', duration: {d}, ease: 'power2.in'}}, {r(at)});"

# ---------------------------------------------------------------- 0. HOOK (silent pre-roll)
t0 = 0.0; t_end = s("v1"); D = r(t_end - t0)
tA = r(min(1.75, D - 1.0))
ph = page_h("acacia-page")
PT = 640
css = f"""
#hk-bg{{background:#F5F4F1;}}
#hk-flood{{background:#4A0D12;opacity:0;}}
#hk-t1{{top:300px;font-size:130px;font-weight:700;color:#121212;}}
#hk-t2{{top:450px;font-size:130px;font-weight:700;color:#fff;opacity:0;}}
#hk-wf{{position:absolute;left:{(W-PHONE_W)//2}px;top:{PT}px;width:{PHONE_W}px;height:{PHONE_H}px;}}
#hk-wf path,#hk-wf rect,#hk-wf line{{fill:none;stroke:#121212;stroke-width:5;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:1;stroke-dashoffset:1;}}
#hk-wf #hk-w0{{stroke-dashoffset:0;}}
#hk-cur{{position:absolute;left:0;top:0;width:64px;height:64px;}}
#hk-phone{{top:{PT}px;opacity:0;}}
#hk-out{{background:#04051A;opacity:0;}}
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
sc = PHONE_W / 540; ox = (W - PHONE_W) / 2
pts = [(ox + x * sc, PT + y * sc) for x, y in [(520, 560), (480, 120), (60, 170), (480, 200), (480, 550), (160, 620), (480, 740), (370, 860), (480, 860)]]
js = []
for sel, st, du in [("#hk-w1", 0.1, 0.22), ("#hk-w2", 0.25, 0.35), ("#hk-w3", 0.6, 0.18), ("#hk-w4", 0.7, 0.18), ("#hk-w5", 0.8, 0.18), ("#hk-w6", 0.95, 0.3)]:
    js.append(f"    tl.fromTo('{sel}', {{strokeDashoffset: 1}}, {{strokeDashoffset: 0, duration: {du}, ease: 'power2.inOut'}}, {st});")
js.append(f"    tl.set('#hk-cur', {{x: {r(pts[0][0])}, y: {r(pts[0][1])}}}, 0);")
step = 1.25 / (len(pts) - 1)
for i in range(1, len(pts)):
    js.append(f"    tl.to('#hk-cur', {{x: {r(pts[i][0])}, y: {r(pts[i][1])}, duration: {r(step)}, ease: 'power1.inOut'}}, {r((i - 1) * step)});")
js.append(f"""    tl.to('#hk-cur', {{opacity: 0, duration: 0.15}}, {r(tA - 0.15)});
    tl.fromTo('#hk-wf', {{opacity: 1, filter: 'blur(0px)'}}, {{opacity: 0, filter: 'blur(10px)', duration: 0.3, ease: 'power2.in'}}, {tA});
    tl.fromTo('#hk-phone', {{opacity: 0, scale: 0.96}}, {{opacity: 1, scale: 1, duration: 0.5, ease: 'expo.out'}}, {r(tA + 0.1)});
    tl.fromTo('#hk-flood', {{opacity: 0}}, {{opacity: 1, duration: 0.4, ease: 'power2.inOut'}}, {tA});
    tl.fromTo('#hk-t1', {{color: '#121212'}}, {{color: '#ffffff', duration: 0.4, ease: 'power2.inOut'}}, {tA});
{blur_in('#hk-t2', tA + 0.3)}
    tl.fromTo('#hk-pg', {{y: 0}}, {{y: {r(-(page_h('acacia-page') - vis_h) * 0.25)}, duration: {r(max(0.5, D - tA - 0.8))}, ease: 'power1.inOut'}}, {r(tA + 0.4)});
{blur_out(['#hk-t1', '#hk-t2'], D - 0.45)}
    tl.to('#hk-phone', {{scale: 3.2, y: -200, duration: 0.4, ease: 'power3.in'}}, {r(D - 0.42)});
    tl.fromTo('#hk-out', {{opacity: 0}}, {{opacity: 1, duration: 0.18, ease: 'power2.in'}}, {r(D - 0.2)});""")
scenes.append(scene("hook", D, css, body, "\n".join(js)))
SFX += [("sfx-pen", "pen.wav", 0.05, 0.5), ("sfx-snap1", "snap.wav", tA, 0.8), ("sfx-zoom1", "whoosh.wav", t_end - 0.45, 0.7)]

# ---------------------------------------------------------------- 1. WHO
t0 = s("v1"); t_end = s("v2"); D = r(t_end - t0)
c_name = cue("v1", "أنا", t0); c_sa = cue("v1", "مصممة", t0); c_dg = cue("v1", "التصميم الرقمي", t0); c_ux = cue("v1", "UI/UX", t0)
css = """
#wh-bg{background:#04051A;}
#wh-hi{top:300px;font-size:64px;font-weight:300;color:#fff;}
#wh-img{position:absolute;left:0;top:200px;width:1080px;height:1080px;}
#wh-img img{width:100%;height:100%;object-fit:cover;display:block;}
#wh-fade{position:absolute;left:0;right:0;top:720px;height:560px;background:linear-gradient(to bottom, rgba(4,5,26,0) 0%, rgba(4,5,26,0.9) 60%, #04051A 100%);}
#wh-name{top:860px;font-size:110px;font-weight:700;color:#fff;}
#wh-r1{top:1020px;font-size:54px;font-weight:500;color:#fff;}
#wh-r2{top:1100px;font-size:46px;font-weight:300;color:#fff;}
#wh-r2 span{display:inline-block;}
"""
body = """
    <div id="wh-bg" class="full"></div>
    <div id="wh-img"><img id="wh-im" src="assets/work/portrait.jpg" alt=""/></div>
    <div id="wh-fade"></div>
    <div id="wh-hi" class="t">مرحباً</div>
    <div id="wh-name" class="t">حليمة الشهري</div>
    <div id="wh-r1" class="t">مصممة سعودية</div>
    <div id="wh-r2" class="t"><span id="wh-r2a">التصميم الرقمي</span> · <span id="wh-r2b">UI/UX</span></div>"""
js = "\n".join([
    "    tl.fromTo('#wh-im', {scale: 1.18, filter: 'blur(14px)'}, {scale: 1.0, filter: 'blur(0px)', duration: 0.9, ease: 'expo.out'}, 0);",
    f"    tl.fromTo('#wh-img', {{y: 0}}, {{y: -40, duration: {r(D - 1.3)}, ease: 'none'}}, 0.9);",
    blur_in('#wh-hi', 0.1), blur_out('#wh-hi', max(0.6, c_name - 0.2)),
    f"    tl.fromTo('#wh-name', {{clipPath: 'inset(0 0 0 100%)', filter: 'blur(6px)'}}, {{clipPath: 'inset(0 0 0 0%)', filter: 'blur(0px)', duration: 0.7, ease: 'expo.out'}}, {max(0.7, c_name)});",
    blur_in('#wh-r1', c_sa), blur_in('#wh-r2a', c_dg), blur_in('#wh-r2b', c_ux),
    blur_out(['#wh-name', '#wh-r1', '#wh-r2'], D - 0.3),
    f"    tl.to('#wh-img', {{scale: 0.6, y: -300, opacity: 0, duration: 0.35, ease: 'power3.in'}}, {r(D - 0.35)});"])
scenes.append(scene("who", D, css, body, js))
SFX += [("sfx-hi", "swish.wav", t0 + 0.1, 0.4), ("sfx-name", "swish.wav", t0 + max(0.7, c_name), 0.5), ("sfx-r1", "tick.wav", t0 + c_sa, 0.4), ("sfx-r2", "tick.wav", t0 + c_dg, 0.4), ("sfx-r3", "tick.wav", t0 + c_ux, 0.4)]

# ---------------------------------------------------------------- 2. JOURNEY (8 years + 5 stations, designs large)
t0 = s("v2"); t_end = s("v3"); D = r(t_end - t0)
stations = [("التصميم الجرافيكي", "تصميم جرافيكي", "gold-title", "50% 50%"), ("المواقع الإلكترونية", "مواقع إلكترونية", "health-page", "50% 0%"),
            ("المتاجر الرقمية", "متاجر رقمية", "acacia-page", "50% 0%"), ("المنصات التعليمية", "منصات تعليمية", "atwar-page", "50% 0%"),
            ("تطبيقات الجوال", "تطبيقات الجوال", "somnium", "50% 50%")]
cs_ = [cue("v2", k, t0) for k, *_ in stations]
css = """
#jr-bg{background:#ffffff;}
#jr-top{position:absolute;left:0;right:0;top:300px;height:400px;display:flex;flex-direction:row-reverse;justify-content:center;align-items:center;gap:36px;direction:ltr;}
#jr-eight{font-size:460px;font-weight:700;line-height:1;background-image:url('assets/work/acacia-laptop.jpg');background-size:auto 130%;background-position:30% 50%;-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-stroke:5px #E4572E;}
#jr-col{display:flex;flex-direction:column;align-items:flex-end;direction:rtl;}
#jr-y1{font-size:50px;font-weight:300;color:#121212;}
#jr-y2{font-size:120px;font-weight:700;color:#121212;line-height:1;}
#jr-y3{font-size:40px;font-weight:500;color:#121212;margin-top:8px;direction:ltr;}
#jr-step{position:absolute;left:150px;right:150px;top:760px;height:4px;background:#e6e6e6;}
#jr-fill{position:absolute;inset:0;background:#121212;transform-origin:100% 50%;}
.jr-dot{position:absolute;top:-10px;width:24px;height:24px;border-radius:50%;background:#e6e6e6;}
#jr-lab{position:absolute;left:120px;right:120px;top:800px;height:110px;}
.jr-l{position:absolute;left:0;right:0;top:0;text-align:center;direction:rtl;font-size:84px;font-weight:700;color:#121212;opacity:0;}
#jr-img{position:absolute;left:0;right:0;top:940px;bottom:0;overflow:hidden;background:#f2f2f2;}
.jr-i{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;}
"""
n = len(stations)
dots = "".join(f'<div id="jr-d{i}" class="jr-dot" style="right:{r(i * 780 / (n - 1) - 12)}px"></div>' for i in range(n))
body = f"""
    <div id="jr-bg" class="full"></div>
    <div id="jr-top"><div id="jr-eight">8</div><div id="jr-col"><div id="jr-y1">أكثر من</div><div id="jr-y2">سنوات</div><div id="jr-y3">2018 — 2026</div></div></div>
    <div id="jr-step"><div id="jr-fill"></div>{dots}</div>
    <div id="jr-lab">""" + "".join(f'<div id="jr-l{i}" class="jr-l">{lab}</div>' for i, (_, lab, _, _) in enumerate(stations)) + """</div>
    <div id="jr-img">""" + "".join(f'<img id="jr-i{i}" class="jr-i" src="assets/work/{img}.jpg" style="object-position:{pos}" alt=""/>' for i, (_, _, img, pos) in enumerate(stations)) + "</div>"
js = [f"""    tl.fromTo('#jr-eight', {{scale: 1.7, opacity: 0, filter: 'blur(20px)'}}, {{scale: 1, opacity: 1, filter: 'blur(0px)', duration: 0.6, ease: 'back.out(1.3)'}}, 0.05);
    tl.fromTo('#jr-eight', {{backgroundPosition: '20% 50%'}}, {{backgroundPosition: '80% 50%', duration: {D}, ease: 'none'}}, 0);
    tl.fromTo('#jr-col', {{opacity: 0, x: -40}}, {{opacity: 1, x: 0, duration: 0.5, ease: 'expo.out'}}, 0.25);
    tl.fromTo('#jr-step', {{opacity: 0}}, {{opacity: 1, duration: 0.3}}, {r(cs_[0] - 0.4)});
    tl.fromTo('#jr-img', {{yPercent: 100}}, {{yPercent: 0, duration: 0.6, ease: 'expo.out'}}, {r(cs_[0] - 0.3)});
    tl.fromTo('#jr-fill', {{scaleX: 0}}, {{scaleX: 0, duration: 0.01}}, 0);"""]
for i, c in enumerate(cs_):
    js.append(f"    tl.to('#jr-fill', {{scaleX: {r(i / (n - 1))}, duration: 0.35, ease: 'power2.inOut'}}, {c});")
    js.append(f"    tl.fromTo('#jr-d{i}', {{backgroundColor: '#e6e6e6', scale: 1}}, {{backgroundColor: '{ACCENT}', scale: 1.25, duration: 0.3, ease: 'back.out(2)'}}, {r(c + 0.2)});")
    js.append(f"    tl.fromTo('#jr-l{i}', {{opacity: 0, yPercent: 60, filter: 'blur(6px)'}}, {{opacity: 1, yPercent: 0, filter: 'blur(0px)', duration: 0.3, ease: 'power3.out'}}, {c});")
    js.append(f"    tl.fromTo('#jr-i{i}', {{opacity: 0, scale: 1.12}}, {{opacity: 1, scale: 1, duration: 0.5, ease: 'expo.out'}}, {c});")
    if i < n - 1:
        js.append(f"    tl.to('#jr-l{i}', {{opacity: 0, yPercent: -60, filter: 'blur(6px)', duration: 0.2, ease: 'power3.in'}}, {r(cs_[i + 1] - 0.15)});")
        js.append(f"    tl.to('#jr-i{i}', {{opacity: 0, duration: 0.2}}, {r(cs_[i + 1] + 0.3)});")
    SFX.append((f"sfx-jr{i}", "whip.wav", t0 + c - 0.05, 0.45))
js.append(blur_out(['#jr-col', '#jr-step', '#jr-lab'], D - 0.4))
js.append(f"    tl.to('#jr-img', {{yPercent: 100, duration: 0.35, ease: 'power3.in'}}, {r(D - 0.4)});")
js.append(f"    tl.to('#jr-eight', {{scale: 6, opacity: 0, duration: 0.42, ease: 'power3.in'}}, {r(D - 0.42)});")
scenes.append(scene("journey", D, css, body, "\n".join(js)))
SFX += [("sfx-impact", "impact.wav", t0 + 0.15, 0.9), ("sfx-zoom2", "whoosh.wav", t_end - 0.45, 0.6)]

# ---------------------------------------------------------------- 3. SUCCESS PARTNERS (all, spoken ones light up)
t0 = s("v3"); t_end = s("v4"); D = r(t_end - t0)
partners = ["جمعية الكوثر الصحية", "جمعية مكنون", "بيتزا لاب", "Smiley Dent", "أسرار الشوكولاتة", "جامعة الطائف",
            "جامعة الملك عبدالعزيز", "جامعة الملك خالد", "جامعة أمريكية", "شركة طيران", "مدرسة الأندلس", "كوفي أوبلند",
            "فندق بيات", "المحامي عبدالعزيز البراك", "المؤسسة العامة للتدريب التقني والمهني", "الرميزان للذهب",
            "د. مودة عبدالحكيم · مستشفى د. سليمان الحبيب"]
spoken = ["جمعية الكوثر", "جمعية مكنون", "بيتزا لاب", "Smiley Dent", "أسرار الشوكولاتة", "جامعة الطائف", "جامعة الملك عبدالعزيز",
          "جامعة الملك خالد", "جامعة أمريكية", "شركة طيران", "مدرسة الأندلس", "كوفي أوبلند", "فندق بيات", "المحامي",
          "المؤسسة العامة", "الرميزان", "الدكتورة مودة"]
cc = [cue("v3", k, t0) for k in spoken]
ROW = 49
css = f"""
#cl-bg{{background:#F5F4F1;}}
#cl-h{{top:300px;font-size:92px;font-weight:700;color:#121212;}}
.cl-n{{position:absolute;left:100px;right:100px;height:{ROW}px;line-height:{ROW}px;text-align:center;direction:rtl;font-size:39px;font-weight:500;color:#121212;opacity:0;white-space:nowrap;}}
"""
body = """
    <div id="cl-bg" class="full"></div>
    <div id="cl-h" class="t">شركاء النجاح</div>""" + "".join(f'<div id="cl-n{i}" class="cl-n" style="top:{410 + i * ROW}px">{nm}</div>' for i, nm in enumerate(partners))
js = [f"    tl.fromTo('#cl-h', {{clipPath: 'inset(0 0 0 100%)'}}, {{clipPath: 'inset(0 0 0 0%)', duration: 0.6, ease: 'expo.out'}}, 0.05);"]
for i in range(len(partners)):
    js.append(f"    tl.fromTo('#cl-n{i}', {{opacity: 0, y: 24}}, {{opacity: 0.22, y: 0, duration: 0.4, ease: 'expo.out'}}, {r(0.4 + i * 0.07)});")
for i, c in enumerate(cc):
    js.append(f"    tl.to('#cl-n{i}', {{opacity: 1, color: '{ACCENT}', scale: 1.08, duration: 0.3, ease: 'expo.out'}}, {c});")
    js.append(f"    tl.to('#cl-n{i}', {{color: '#121212', scale: 1, duration: 0.4}}, {r(c + 0.5)});")
    SFX.append((f"sfx-cl{i}", "tick.wav", t0 + c, 0.45))
js.append(f"    tl.to('.cl-n', {{opacity: 0, x: -80, filter: 'blur(8px)', duration: 0.25, stagger: 0.02, ease: 'power3.in'}}, {r(D - 0.5)});")
js.append(blur_out('#cl-h', D - 0.3))
scenes.append(scene("clients", D, css, body, "\n".join(js)))

# ---------------------------------------------------------------- 4. PROJECT TYPES (designs fill the lower 62%)
t0 = s("v4"); t_end = s("v5"); D = r(t_end - t0)
pt = [("واجهات وتجارب", "UI/UX", "#E4EEDB", "#1d3b1a", "matcha", "50% 50%"),
      ("متاجر سلة", "سلة وزد", "#E7DCC8", "#3b2b14", "gold-page", "50% 0%"),
      ("مواقع WordPress", "WordPress", "#0E4C92", "#ffffff", "health-page", "50% 0%"),
      ("صفحات الهبوط", "صفحات هبوط", "#0E3F8E", "#ffffff", "sakan-page", "50% 0%"),
      ("المنصات الرقمية", "منصات رقمية", "#ECE7F3", "#3B2A5A", "noura-page", "50% 0%")]
pc = [cue("v4", k, t0) for k, *_ in pt]
pc[0] = 0.0
css = """
.tb{position:absolute;inset:0;}
.tb .band{position:absolute;left:0;right:0;top:0;height:720px;}
.tb .img{position:absolute;left:0;right:0;top:720px;bottom:0;overflow:hidden;}
.tb .img img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;}
.tb .lab{top:330px;font-size:48px;font-weight:300;}
.tb .wd{top:410px;font-weight:700;line-height:1.1;}
"""
body = ""; js = []
for i, (_, wd, g, ink, img, pos) in enumerate(pt):
    st = pc[i]
    body += f"""
    <div id="pt-{i}" class="tb" style="opacity:0"><div class="band" style="background:{g}"></div>
      <div class="img"><img id="pt-{i}-img" src="assets/work/{img}.jpg" style="object-position:{pos}" alt=""/></div>
      <div class="t lab" style="color:{ink}">مشاريع متنوعة</div><div id="pt-{i}-wd" class="t wd" style="color:{ink};font-size:{150 if len(wd) < 9 else 130}px">{wd}</div></div>"""
    js.append(f"    tl.fromTo('#pt-{i}', {{opacity: 0}}, {{opacity: 1, duration: 0.01}}, {st});")
    if i: js.append(f"    tl.to('#pt-{i-1}', {{opacity: 0, duration: 0.01}}, {r(st + 0.02)});")
    nxt = pc[i + 1] if i + 1 < len(pt) else D
    js.append(f"    tl.fromTo('#pt-{i}-img', {{yPercent: 14, scale: 1.1}}, {{yPercent: 0, scale: 1.0, duration: 0.7, ease: 'expo.out'}}, {st});")
    js.append(f"    tl.fromTo('#pt-{i}-img', {{y: 0}}, {{y: -60, duration: {r(max(0.3, nxt - st - 0.7))}, ease: 'none'}}, {r(st + 0.7)});")
    js.append(f"    tl.fromTo('#pt-{i}-wd', {{opacity: 0, filter: 'blur(10px)', scale: 1.08}}, {{opacity: 1, filter: 'blur(0px)', scale: 1, duration: 0.25, ease: 'power4.out'}}, {r(st + 0.05)});")
    SFX.append((f"sfx-pt{i}", "whip.wav", t0 + st - 0.05, 0.5))
js.append(blur_out(f'#pt-{len(pt)-1}', D - 0.22))
scenes.append(scene("projects", D, css, body, "\n".join(js)))

# ---------------------------------------------------------------- 5. CONTENT (kinetic type)
t0 = s("v5"); t_end = s("v6"); D = r(t_end - t0)
ct = [("المحتوى التسويقي", "المحتوى التسويقي", "#4A0D12", "#fff"), ("التواصل الاجتماعي", "السوشال ميديا", "#0E3F8E", "#fff"),
      ("المنشورات الإعلانية", "المنشورات الإعلانية", "#E7DCC8", "#3b2b14"), ("والمونتاج", "المونتاج", "#132019", "#C9A45C")]
kc = [cue("v5", k, t0) for k, *_ in ct]; kc[0] = min(kc[0], 0.6)
css = """
#ct-bg{background:#F5F4F1;}
.ct{position:absolute;inset:0;opacity:0;}
#ct-h{top:330px;font-size:52px;font-weight:300;}
.ct-w{top:780px;font-size:140px;font-weight:700;line-height:1.1;}
"""
body = '\n    <div id="ct-bg" class="full"></div>' + "".join(f"""
    <div id="ct-{i}" class="ct" style="background:{g}"><div class="t" id="ct-h{i}" style="top:330px;font-size:52px;font-weight:300;color:{ink}">امتدت خبرتي إلى</div><div id="ct-w{i}" class="t ct-w" style="color:{ink}">{wd}</div></div>""" for i, (_, wd, g, ink) in enumerate(ct))
moves = [("{yPercent: 80, opacity: 0}", "{yPercent: 0, opacity: 1, duration: 0.4, ease: 'expo.out'}"),
         ("{xPercent: -60, opacity: 0, filter: 'blur(12px)'}", "{xPercent: 0, opacity: 1, filter: 'blur(0px)', duration: 0.35, ease: 'expo.out'}"),
         ("{scale: 1.6, opacity: 0}", "{scale: 1, opacity: 1, duration: 0.35, ease: 'power4.out'}"),
         ("{clipPath: 'inset(0 0 0 100%)'}", "{clipPath: 'inset(0 0 0 0%)', duration: 0.5, ease: 'expo.out'}"),
         ("{rotation: -8, scale: 0.6, opacity: 0}", "{rotation: 0, scale: 1, opacity: 1, duration: 0.6, ease: 'back.out(1.6)'}")]
js = []
for i, c in enumerate(kc):
    js.append(f"    tl.fromTo('#ct-{i}', {{opacity: 0}}, {{opacity: 1, duration: 0.01}}, {c});")
    if i: js.append(f"    tl.to('#ct-{i-1}', {{opacity: 0, duration: 0.01}}, {r(c + 0.02)});")
    js.append(f"    tl.fromTo('#ct-w{i}', {moves[i][0]}, {moves[i][1]}, {c});")
    SFX.append((f"sfx-ct{i}", "snap.wav" if i % 2 else "whip.wav", t0 + c, 0.5))
js.append(blur_out(f'#ct-{len(ct)-1}', D - 0.22))
scenes.append(scene("content", D, css, body, "\n".join(js)))

# ---------------------------------------------------------------- 6. AI (scan reveals the colour design)
t0 = s("v6"); t_end = s("v7"); D = r(t_end - t0)
c_q = cue("v6", "الجودة", t0); c_sp = cue("v6", "وسرعة", t0)
css = f"""
#ai-bg{{background:#F5F4F1;}}
#ai-h{{top:300px;font-size:50px;font-weight:300;color:#121212;}}
#ai-t{{top:380px;font-size:118px;font-weight:700;color:#121212;}}
#ai-q{{top:560px;font-size:54px;font-weight:500;color:#121212;}}
#ai-q span{{display:inline-block;}}
#ai-img{{position:absolute;left:0;right:0;top:720px;bottom:0;overflow:hidden;}}
#ai-img img{{position:absolute;left:0;top:0;width:100%;}}
#ai-col{{clip-path:inset(0 0 100% 0);}}
#ai-line{{position:absolute;left:0;right:0;top:720px;height:6px;background:{ACCENT};}}
"""
body = """
    <div id="ai-bg" class="full"></div>
    <div id="ai-h" class="t">أوظّف</div>
    <div id="ai-t" class="t">الذكاء الاصطناعي</div>
    <div id="ai-q" class="t"><span id="ai-q1">جودة</span> + <span id="ai-q2">سرعة تنفيذ</span></div>
    <div id="ai-img"><img id="ai-gray" src="assets/work/noura-page-gray.jpg" alt=""/><img id="ai-col" src="assets/work/noura-page.jpg" alt=""/></div>
    <div id="ai-line"></div>"""
scan = r(min(3.2, D - 1.2))
js = "\n".join([blur_in('#ai-h', 0.1), f"    tl.fromTo('#ai-t', {{opacity: 0, filter: 'blur(12px)', scale: 1.06}}, {{opacity: 1, filter: 'blur(0px)', scale: 1, duration: 0.35, ease: 'power4.out'}}, 0.3);",
    "    tl.fromTo('#ai-img', {yPercent: 100}, {yPercent: 0, duration: 0.6, ease: 'expo.out'}, 0.2);",
    f"    tl.fromTo('#ai-col', {{clipPath: 'inset(0 0 100% 0)'}}, {{clipPath: 'inset(0 0 0% 0)', duration: {scan}, ease: 'power1.inOut'}}, 0.9);",
    f"    tl.fromTo('#ai-line', {{y: 0}}, {{y: 1200, duration: {scan}, ease: 'power1.inOut'}}, 0.9);",
    f"    tl.to('#ai-line', {{opacity: 0, duration: 0.2}}, {r(0.9 + scan)});",
    f"    tl.fromTo(['#ai-gray', '#ai-col'], {{y: 0}}, {{y: -260, duration: {r(D - 0.9)}, ease: 'none'}}, 0.9);",
    "    tl.fromTo('#ai-q', {opacity: 0}, {opacity: 1, duration: 0.01}, " + str(r(c_q - 0.05)) + ");",
    "    tl.fromTo('#ai-q1', {opacity: 0, filter: 'blur(6px)'}, {opacity: 1, filter: 'blur(0px)', duration: 0.18}, " + str(c_q) + ");",
    "    tl.fromTo('#ai-q2', {opacity: 0, filter: 'blur(6px)'}, {opacity: 1, filter: 'blur(0px)', duration: 0.18}, " + str(c_sp) + ");",
    blur_out(['#ai-h', '#ai-t', '#ai-q'], D - 0.3), f"    tl.to('#ai-img', {{yPercent: 100, duration: 0.35, ease: 'power3.in'}}, {r(D - 0.38)});"])
scenes.append(scene("ai", D, css, body, js))
SFX += [("sfx-ai", "swish.wav", t0 + 0.3, 0.5), ("sfx-scan", "pen.wav", t0 + 0.9, 0.35), ("sfx-q1", "tick.wav", t0 + c_q, 0.4), ("sfx-q2", "tick.wav", t0 + c_sp, 0.4)]

# ---------------------------------------------------------------- 7. NUMBERS
t0 = s("v7"); t_end = r(e("v7") + 0.5); D = r(t_end - t0)
stats = [("18", "موقعاً ومنصة رقمية", min(0.5, cue("v7", "تنفيذ", t0))), ("8", "جهات وعلامات تجارية", cue("v7", "والتعاون", t0)), ("85", "عميلاً راضياً", cue("v7", "وتحقيق", t0))]
css = """
#nb-bg{background:#0E3F8E;}
#nb-h{top:300px;font-size:52px;font-weight:300;color:#fff;}
.nb{position:absolute;left:0;right:0;top:400px;text-align:center;opacity:0;}
.nb .n{font-size:360px;font-weight:700;color:#fff;line-height:1;direction:ltr;}
.nb .l{font-size:72px;font-weight:500;color:#fff;direction:rtl;margin-top:24px;}
#nb-bar{position:absolute;left:240px;width:600px;top:1150px;height:4px;background:rgba(255,255,255,.25);}
#nb-fill{position:absolute;left:0;top:0;height:100%;width:100%;background:#fff;transform-origin:100% 50%;}
"""
body = """
    <div id="nb-bg" class="full"></div>
    <div id="nb-h" class="t">أبرز إنجازاتي</div>""" + "".join(f"""
    <div id="nb-{i}" class="nb"><div class="n">+<span id="nb-{i}-v">{nn}</span></div><div class="l">{lab}</div></div>""" for i, (nn, lab, _) in enumerate(stats)) + """
    <div id="nb-bar"><div id="nb-fill"></div></div>"""
js = ["    tl.fromTo('#nb-bg', {opacity: 0}, {opacity: 1, duration: 0.3, ease: 'power2.inOut'}, 0);", blur_in('#nb-h', 0.1),
      f"    tl.fromTo('#nb-fill', {{scaleX: 0}}, {{scaleX: 1, duration: {r(D - 0.3)}, ease: 'none'}}, 0.1);"]
for i, (nn, lab, st) in enumerate(stats):
    st = max(st, 0.3); end = stats[i + 1][2] if i + 1 < len(stats) else D - 0.25
    js.append(f"    tl.fromTo('#nb-{i}', {{opacity: 0, scale: 0.92, filter: 'blur(10px)'}}, {{opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.4, ease: 'expo.out'}}, {r(st)});")
    js.append(f"    tl.fromTo('#nb-{i}-v', {{textContent: 0}}, {{textContent: {nn}, snap: {{textContent: 1}}, duration: 0.8, ease: 'power2.out'}}, {r(st)});")
    js.append(f"    tl.to('#nb-{i}', {{opacity: 0, scale: 1.06, filter: 'blur(10px)', duration: 0.2, ease: 'power2.in'}}, {r(end - 0.2)});")
    SFX += [(f"sfx-nb{i}", "impact.wav", t0 + st + 0.05, 0.55), (f"sfx-cnt{i}", "count.wav", t0 + st, 0.35)]
js.append(blur_out(['#nb-bar', '#nb-h'], D - 0.25))
scenes.append(scene("numbers", D, css, body, "\n".join(js)))

# ---------------------------------------------------------------- 9. ADOBE + TRAINING + CERTIFICATES
t0 = s("v8"); t_end = r(e("v8") + 0.3); D = r(t_end - t0)
c_tr = cue("v8", "وفي التدريب", t0); c_25 = cue("v8", "وحصلت", t0); c_6 = cue("v8", "و6", t0)
apps = [("Ai", "#330000", "#FF9A00"), ("Ps", "#001E36", "#31A8FF"), ("Id", "#49021F", "#FF3366"), ("Pr", "#00005B", "#9999FF"), ("Lr", "#001E36", "#31A8FF"), ("Dn", "#062E2E", "#4DDCB8")]
css = """
#tr-bg{background:#132019;}
#tr-a{top:300px;font-size:58px;font-weight:300;color:#fff;}
#tr-b{top:380px;font-size:120px;font-weight:700;color:#C9A45C;direction:ltr;}
#tr-apps{position:absolute;left:0;right:0;top:560px;display:flex;justify-content:center;gap:22px;direction:ltr;}
.tr-ap{width:118px;height:118px;border-radius:26px;display:flex;align-items:center;justify-content:center;font-size:52px;font-weight:700;opacity:0;}
#tr-t{top:740px;font-size:50px;font-weight:300;color:#fff;}
#tr-n1{top:860px;font-size:150px;font-weight:700;color:#C9A45C;direction:ltr;}
#tr-n1l{top:1040px;font-size:56px;font-weight:500;color:#fff;}
#tr-n2{top:1130px;font-size:64px;font-weight:700;color:#fff;}
"""
body = """
    <div id="tr-bg" class="full"></div>
    <div id="tr-a" class="t">خبرة في برامج</div>
    <div id="tr-b" class="t">Adobe</div>
    <div id="tr-apps">""" + "".join(f'<div id="tr-ap{i}" class="tr-ap" style="background:{bg};color:{fg};border:4px solid {fg}">{a_}</div>' for i, (a_, bg, fg) in enumerate(apps)) + """</div>
    <div id="tr-t" class="t">وتدريب على برامج التصميم</div>
    <div id="tr-n1" class="t">+25</div>
    <div id="tr-n1l" class="t">شهادة في التصميم</div>
    <div id="tr-n2" class="t">و 6 شهادات تميّز</div>"""
js = ["    tl.fromTo('#tr-bg', {opacity: 0}, {opacity: 1, duration: 0.3}, 0);", blur_in('#tr-a', 0.15),
      "    tl.fromTo('#tr-b', {opacity: 0, scale: 1.3, filter: 'blur(12px)'}, {opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.4, ease: 'power4.out'}, 0.3);",
      "    tl.fromTo('.tr-ap', {opacity: 0, y: 40, scale: 0.7}, {opacity: 1, y: 0, scale: 1, duration: 0.45, stagger: 0.09, ease: 'back.out(1.6)'}, 0.6);",
      blur_in('#tr-t', c_tr),
      f"    tl.fromTo('#tr-n1', {{opacity: 0, scale: 0.85, filter: 'blur(10px)'}}, {{opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.4, ease: 'expo.out'}}, {c_25});",
      blur_in('#tr-n1l', c_25 + 0.15),
      f"    tl.fromTo('#tr-n2', {{opacity: 0, scale: 1.2, filter: 'blur(10px)'}}, {{opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.35, ease: 'power4.out'}}, {c_6});",
      blur_out(['#tr-a', '#tr-b', '#tr-apps', '#tr-t', '#tr-n1', '#tr-n1l', '#tr-n2'], D - 0.3)]
scenes.append(scene("training", D, css, body, "\n".join(js)))
SFX += [("sfx-tr", "impact.wav", t0 + 0.3, 0.5), ("sfx-apps", "tick.wav", t0 + 0.6, 0.4), ("sfx-tt", "swish.wav", t0 + c_tr, 0.4),
        ("sfx-25", "impact.wav", t0 + c_25, 0.55), ("sfx-6", "snap.wav", t0 + c_6, 0.5)]

# ---------------------------------------------------------------- 10. WORKS (silent; designs full-width)
t0 = r(e("v8") + 0.3); t_end = s("v9"); D = r(t_end - t0)
works = [("atwar-page", "#FFFFFF", "#1F3B6E", "منصة أكاديمية أطوار العالي للتدريب"), ("acacia-page", "#4A0D12", "#fff", "محمصة أكاسيا"), ("gold-page", "#E7DCC8", "#3b2b14", "متجر ذهب وفضة"),
         ("sakan-page", "#0E3F8E", "#fff", "سكن العقارية"), ("noura-page", "#ECE7F3", "#3B2A5A", "متجر نورة البدران"),
         ("noura-page", "#ECE7F3", "#3B2A5A", "متجر نورة البدران")][:5]
ks = D / len(works)
css = """
.wk{position:absolute;inset:0;opacity:0;}
.wk .bar{position:absolute;left:0;right:0;top:0;height:440px;}
.wk .lab{top:300px;font-size:64px;font-weight:700;}
.wk .nm{top:380px;font-size:40px;font-weight:300;}
.wk .pg{position:absolute;left:0;top:440px;width:1080px;}
"""
body = "".join(f"""
    <div id="wk-{i}" class="wk" style="background:{g}"><img id="wk-{i}-pg" class="pg" src="assets/work/{img}.jpg" alt=""/><div class="bar" style="background:{g}"></div>
      <div class="t lab" style="color:{ink}">لمحة من أعمالي</div><div class="t nm" style="color:{ink}">{nm}</div></div>""" for i, (img, g, ink, nm) in enumerate(works))
js = []
for i, (img, g, ink, nm) in enumerate(works):
    st = r(i * ks)
    hh = Image.open(os.path.join(ROOT, "assets/work", img + ".jpg")).size[1]
    js.append(f"    tl.fromTo('#wk-{i}', {{opacity: 0}}, {{opacity: 1, duration: 0.01}}, {st});")
    if i: js.append(f"    tl.to('#wk-{i-1}', {{opacity: 0, duration: 0.01}}, {r(st + 0.02)});")
    js.append(f"    tl.fromTo('#wk-{i}-pg', {{yPercent: 0, y: 160}}, {{y: {r(-min(hh - 1480, 900))}, duration: {r(ks + 0.1)}, ease: 'power2.out'}}, {st});")
    SFX.append((f"sfx-wk{i}", "whip.wav", t0 + st - 0.05, 0.45))
js.append(blur_out(f'#wk-{len(works)-1}', D - 0.22))
scenes.append(scene("works", D, css, body, "\n".join(js)))

# ---------------------------------------------------------------- 11. PHILOSOPHY
t0 = s("v9"); t_end = s("v10"); D = r(t_end - t0)
c_not = cue("v9", "ليس", t0); c_bal = cue("v9", "بل", t0)
ws = [("فكرة", cue("v9", "فكرة", t0)), ("تجربة", cue("v9", "وتجربة", t0)), ("رسالة", cue("v9", "ورسالة", t0)), ("حل يصنع فرقاً", cue("v9", "وحل", t0))]
css = f"""
#ph-bg{{background:#ECE7F3;}}
#ph-a{{top:300px;font-size:54px;font-weight:300;color:#3B2A5A;}}
#ph-b{{top:370px;font-size:104px;font-weight:500;color:#3B2A5A;}}
#ph-s{{position:absolute;left:250px;width:580px;top:440px;height:8px;background:{ACCENT};transform-origin:100% 50%;}}
.ph-w{{font-size:116px;font-weight:700;color:#3B2A5A;}}
"""
body = """
    <div id="ph-bg" class="full"></div>
    <div id="ph-a" class="t">بالنسبة لي، التصميم ليس مجرد</div>
    <div id="ph-b" class="t">ألوان وأشكال</div>
    <div id="ph-s"></div>""" + "".join(f'<div id="ph-w{i}" class="t ph-w" style="top:{560 + i * 150}px">{w_}</div>' for i, (w_, _) in enumerate(ws))
js = ["    tl.fromTo('#ph-bg', {opacity: 0}, {opacity: 1, duration: 0.3}, 0);", blur_in('#ph-a', 0.15), blur_in('#ph-b', max(0.4, c_not + 0.4)),
      f"    tl.fromTo('#ph-s', {{scaleX: 0}}, {{scaleX: 1, duration: 0.3, ease: 'power3.inOut'}}, {r(c_bal - 0.1)});",
      f"    tl.to(['#ph-a', '#ph-b'], {{opacity: 0.35, duration: 0.3}}, {r(c_bal + 0.2)});"]
for i, (_, c) in enumerate(ws):
    js.append(f"    tl.fromTo('#ph-w{i}', {{opacity: 0, scale: 1.25, filter: 'blur(10px)'}}, {{opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.3, ease: 'power4.out'}}, {c});")
    SFX.append((f"sfx-ph{i}", "snap.wav", t0 + c, 0.5))
js.append(blur_out(['#ph-a', '#ph-b', '#ph-s', '.ph-w'], D - 0.35))
scenes.append(scene("philosophy", D, css, body, "\n".join(js)))
SFX += [("sfx-strike", "swish.wav", t0 + c_bal - 0.1, 0.5)]

# ---------------------------------------------------------------- 11b. GROWTH
t0 = s("v10"); t_end = s("v11"); D = r(t_end - t0)
c_dip = cue("v10", "وأدرس", t0); c_ux = cue("v10", "وأواصل", t0)
css = f"""
#gr-bg{{background:#E4EEDB;}}
#gr-a{{top:300px;font-size:120px;font-weight:700;color:#1d3b1a;}}
#gr-b{{top:450px;font-size:50px;font-weight:300;color:#1d3b1a;}}
.gr-card{{position:absolute;left:120px;right:120px;height:210px;border-radius:28px;background:#fff;opacity:0;}}
.gr-k{{position:absolute;right:44px;top:34px;font-size:36px;font-weight:300;color:#1d3b1a;direction:rtl;}}
.gr-v{{position:absolute;right:44px;top:84px;font-size:56px;font-weight:700;color:#1d3b1a;direction:rtl;}}
.gr-bar{{position:absolute;left:44px;right:44px;bottom:30px;height:8px;border-radius:4px;background:#e3eadc;overflow:hidden;}}
.gr-fill{{position:absolute;inset:0;background:{ACCENT};transform-origin:100% 50%;transform:scaleX(0);}}
"""
body = """
    <div id="gr-bg" class="full"></div>
    <div id="gr-a" class="t">أتعلّم باستمرار</div>
    <div id="gr-b" class="t">طوّرت نفسي ومهاراتي</div>
    <div id="gr-c1" class="gr-card" style="top:600px"><div class="gr-k">أدرس حالياً</div><div class="gr-v">دبلوم التصميم الجرافيكي</div><div class="gr-bar"><div id="gr-f1" class="gr-fill"></div></div></div>
    <div id="gr-c2" class="gr-card" style="top:850px"><div class="gr-k">وأطوّر نفسي في</div><div class="gr-v" style="direction:ltr;right:44px">UI/UX Design</div><div class="gr-bar"><div id="gr-f2" class="gr-fill"></div></div></div>"""
js = "\n".join(["    tl.fromTo('#gr-bg', {opacity: 0}, {opacity: 1, duration: 0.3}, 0);",
    "    tl.fromTo('#gr-a', {opacity: 0, filter: 'blur(12px)', scale: 1.06}, {opacity: 1, filter: 'blur(0px)', scale: 1, duration: 0.35, ease: 'power4.out'}, 0.15);",
    blur_in('#gr-b', 0.5),
    f"    tl.fromTo('#gr-c1', {{opacity: 0, y: 80}}, {{opacity: 1, y: 0, duration: 0.5, ease: 'expo.out'}}, {c_dip});",
    f"    tl.to('#gr-f1', {{scaleX: 0.7, duration: 1.2, ease: 'power2.out'}}, {r(c_dip + 0.3)});",
    f"    tl.fromTo('#gr-c2', {{opacity: 0, y: 80}}, {{opacity: 1, y: 0, duration: 0.5, ease: 'expo.out'}}, {c_ux});",
    f"    tl.to('#gr-f2', {{scaleX: 0.85, duration: 1.2, ease: 'power2.out'}}, {r(c_ux + 0.3)});",
    blur_out(['#gr-a', '#gr-b', '#gr-c1', '#gr-c2'], D - 0.3)])
scenes.append(scene("growth", D, css, body, js))
SFX += [("sfx-gr", "swish.wav", t0 + 0.15, 0.45), ("sfx-gr1", "snap.wav", t0 + c_dip, 0.45), ("sfx-gr2", "snap.wav", t0 + c_ux, 0.45)]

# ---------------------------------------------------------------- 12. END CARD
t0 = s("v11"); D = r(e("v11") - t0 + 3.5)
css = f"""
#en-bg{{background:#F5F4F1;}}
#en-mark{{position:absolute;left:430px;top:330px;width:220px;height:220px;border-radius:56px;background:{ACCENT};display:flex;align-items:center;justify-content:center;}}
#en-mark span{{font-size:80px;font-weight:700;color:#fff;letter-spacing:2px;}}
#en-name{{top:590px;font-size:104px;font-weight:700;color:#121212;direction:ltr;}}
#en-ar{{top:725px;font-size:56px;font-weight:500;color:#121212;}}
#en-q{{top:840px;font-size:62px;font-weight:700;color:{ACCENT};}}
#en-line{{position:absolute;left:340px;width:400px;top:950px;height:3px;background:#121212;}}
#en-url{{top:980px;font-size:46px;font-weight:500;color:#121212;direction:ltr;}}
#en-be{{top:1050px;font-size:38px;font-weight:300;color:#121212;direction:ltr;}}
"""
body = """
    <div id="en-bg" class="full"></div>
    <div id="en-mark"><span>HLM</span></div>
    <div id="en-name" class="t">HLM Designer</div>
    <div id="en-ar" class="t">حليمة الشهري</div>
    <div id="en-q" class="t">نتعاون في مشروعك القادم؟</div>
    <div id="en-line"></div>
    <div id="en-url" class="t">hlm-designer1.com</div>
    <div id="en-be" class="t">behance.net/hlmdesigner</div>"""
c_me = cue("v11", "أصمم", t0)
js = "\n".join(["    tl.fromTo('#en-mark', {scale: 0.3, rotation: -12}, {scale: 1, rotation: 0, duration: 0.6, ease: 'back.out(1.4)'}, 0);",
    "    tl.fromTo('#en-mark span', {opacity: 0}, {opacity: 1, duration: 0.2}, 0.2);",
    "    tl.fromTo('#en-name', {clipPath: 'inset(0 100% 0 0)'}, {clipPath: 'inset(0 0% 0 0)', duration: 0.6, ease: 'expo.out'}, 0.3);",
    blur_in('#en-ar', 0.6),
    f"    tl.fromTo('#en-q', {{opacity: 0, filter: 'blur(10px)', scale: 1.08}}, {{opacity: 1, filter: 'blur(0px)', scale: 1, duration: 0.3, ease: 'power4.out'}}, {r(max(1.0, c_me))});",
    f"    tl.fromTo('#en-line', {{scaleX: 0}}, {{scaleX: 1, duration: 0.45, ease: 'power3.inOut'}}, {r(max(1.0, c_me) + 0.3)});",
    blur_in('#en-url', max(1.0, c_me) + 0.5), blur_in('#en-be', max(1.0, c_me) + 0.65)])
scenes.append(scene("endcard", D, css, body, js))
SFX += [("sfx-mark", "impact.wav", t0 + 0.02, 0.6), ("sfx-type", "swish.wav", t0 + 0.3, 0.4), ("sfx-q", "snap.wav", t0 + max(1.0, c_me), 0.5)]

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
