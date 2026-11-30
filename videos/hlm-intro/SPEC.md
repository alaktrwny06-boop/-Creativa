# SPEC — HLM Designer intro (storyline A «من خط إلى متجر»)

GOAL:    a stranger finishes the film knowing Halima turns an idea into a real, selling digital product, and has her name + Behance.
OUTPUT:  HyperFrames, 1080 x 1920, 30 fps
TIME:    ~32–38 s, driven by the voiceover (SCRIPT.md); timings in timings.json
LOOK:    each world takes its ground from the project it shows:
         hook/name/end #F5F4F1 · Acacia #4A0D12 · gold #E7DCC8 · Somnium #0B24C9 · Sakan #0E3F8E ·
         matcha #E4EEDB · Noura lilac #ECE7F3 · fashion #3A2A33 · Health #0E4C92 · NOR #132019 (+gold #C9A45C)
         ink #121212 / #FFFFFF; ONE accent coral #E4572E: the "8" outline, the word يرجع, the end-card mark only.
         Type: IBM Plex Sans Arabic 700 display (130–170 px titles, 760 px for the "8"), 300 for secondary (44–56 px).
         Medium: her real mockups and full-page captures; a physical phone (radius 72, 16 px bezel #0d0d0d,
         shadow 0 40 80 rgba(0,0,0,.35)) is the carrier the eye follows.
OBJECTS: the wireframe (browser rect, header bar, hero block, 3 text lines, a button) drawn by a cursor;
         the phone; the "8" filled with her work.
MOTION:  enter expo.out 0.5–0.7 s · camera/flood power2.inOut 0.4 s · exits/zoom-through power3.in 0.3–0.35 s ·
         springs back.out(1.3) on the "8" and the end mark only · words 0.08 s apart · page scrolls power1.inOut.
SHOTS:   hook (wireframe draws → becomes Acacia phone, flood to maroon) → zoom through phone to white →
         name wipe RTL + "8 سنين" filled with work → zoom through the 8 into Acacia laptop →
         whip to gold phone → iris to Somnium → match-cut to Sakan phone → tools: one word per cut on split
         colour band + project image → claim on Noura phone (شكل struck → تجربة) → end card, mark springs in, holds 3 s.
BANNED:  dark void with floating elements, glow/particles, purple-blue mesh gradients, glass cards,
         cream+serif+mono labels, everything fading up, three cards in a row, title over dimmed screenshot,
         docked corner logo, text moving after it lands, splitting Arabic words into letters (breaks joining).
QA:      0.0 (thumbnail reads: title + wireframe), hook→name seam, the "8", each chain world, each tool word, end card hold.
