"""Set timings.json line starts/ends from the real voice files, then rebuild.
Silent beats: 3 s hook before v1, partners (6.5 s) before v8, work reel (5 s) before v9."""
import json, os, subprocess
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
T = json.load(open(os.path.join(ROOT, "timings.json")))
GAP = 0.45
lead = {"v1": 3.0, "v8": 0.5 + 6.5, "v9": 0.3 + 5.0}
t = 0.0
for vid in T["texts"]:
    f = os.path.join(ROOT, "assets/voice", vid + ".wav")
    d = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]))
    t += lead.get(vid, GAP)
    T["lines"][vid] = {"start": round(t, 3), "end": round(t + d, 3)}
    t += d
json.dump(T, open(os.path.join(ROOT, "timings.json"), "w"), indent=1, ensure_ascii=False)
print({k: v for k, v in T["lines"].items()})
