"""Generate the voiceover with ElevenLabs: a soft, natural female Saudi voice.
The API key is injected by the environment's network secret for api.elevenlabs.io
(header xi-api-key), so nothing secret lives in this file.

  python3 make_voice_elevenlabs.py <project_dir> --list          # show Saudi female voices
  python3 make_voice_elevenlabs.py <project_dir> [--voice ID] [line ids...]
"""
import json, os, subprocess, sys, urllib.request, urllib.parse

API = "https://api.elevenlabs.io"
HDR = {"xi-api-key": os.environ.get("ELEVENLABS_API_KEY", "injected-by-proxy"), "Content-Type": "application/json"}
MODEL = "eleven_multilingual_v2"
SETTINGS = {"stability": 0.45, "similarity_boost": 0.8, "style": 0.25, "use_speaker_boost": True, "speed": 0.95}
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tts_text import TTS_TEXT  # noqa: E402

def call(method, path, body=None, raw=False):
    req = urllib.request.Request(API + path, method=method, headers=HDR, data=json.dumps(body).encode() if body is not None else None)
    with urllib.request.urlopen(req, timeout=120) as r:
        data = r.read()
    return data if raw else json.loads(data)

def saudi_female():
    q = urllib.parse.urlencode({"language": "ar", "gender": "female", "accent": "saudi", "page_size": 30, "sort": "usage_character_count_1y"})
    vs = call("GET", "/v1/shared-voices?" + q).get("voices", [])
    if not vs:
        q = urllib.parse.urlencode({"language": "ar", "gender": "female", "page_size": 30})
        vs = call("GET", "/v1/shared-voices?" + q).get("voices", [])
    return vs

def ensure_in_library(v):
    mine = {x["voice_id"] for x in call("GET", "/v1/voices").get("voices", [])}
    if v["voice_id"] in mine:
        return v["voice_id"]
    out = call("POST", f"/v1/voices/add/{v['public_owner_id']}/{v['voice_id']}", {"new_name": v["name"][:40]})
    return out.get("voice_id", v["voice_id"])

def main():
    proj = sys.argv[1]; args = sys.argv[2:]
    if "--list" in args:
        for v in saudi_female():
            print(v["voice_id"], "|", v.get("name"), "|", v.get("accent"), "|", v.get("age"), "|", (v.get("description") or "")[:80])
        return
    vid_arg = args[args.index("--voice") + 1] if "--voice" in args else None
    ids = [a for a in args if a.startswith("v") and a in TTS_TEXT] or list(TTS_TEXT)
    if vid_arg:
        voice = vid_arg
    else:
        cands = saudi_female()
        if not cands: raise SystemExit("no Arabic female voices found")
        voice = ensure_in_library(cands[0]); print("voice:", cands[0]["name"], voice)
    os.makedirs(os.path.join(proj, "assets/voice"), exist_ok=True)
    prev = None
    for lid in ids:
        body = {"text": TTS_TEXT[lid], "model_id": MODEL, "voice_settings": SETTINGS}
        if prev: body["previous_text"] = prev
        mp3 = call("POST", f"/v1/text-to-speech/{voice}?output_format=mp3_44100_192", body, raw=True)
        tmp = os.path.join(proj, "assets/voice", lid + ".mp3")
        open(tmp, "wb").write(mp3)
        wav = os.path.join(proj, "assets/voice", lid + ".wav")
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", tmp, "-af",
                        "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,loudnorm=I=-16:TP=-1.5:LRA=11",
                        "-ar", "44100", wav], check=True)
        os.remove(tmp); prev = TTS_TEXT[lid]
        print(lid, "ok", flush=True)

if __name__ == "__main__":
    main()
