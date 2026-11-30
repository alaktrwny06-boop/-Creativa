"""Generate the Arabic voiceover lines locally with Chatterbox Multilingual (MIT).
Usage: python make_voice.py <project_dir> [line ids...]
Writes assets/voice/<id>.wav (24 kHz mono) for each line in TTS_TEXT."""
import sys, os, re
import torch, torchaudio as ta
from chatterbox.mtl_tts import ChatterboxMultilingualTTS

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tts_text import TTS_TEXT  # noqa: E402

def chunks(text, limit=110):
    """Split on sentence / clause marks so each generate() call stays short."""
    parts = [p.strip() for p in re.split(r"(?<=[\.،؛])\s+", text) if p.strip()]
    out, cur = [], ""
    for p in parts:
        if cur and len(cur) + len(p) + 1 > limit:
            out.append(cur); cur = p
        else:
            cur = (cur + " " + p).strip()
    if cur: out.append(cur)
    return out

def main():
    proj = sys.argv[1]; ids = sys.argv[2:] or list(TTS_TEXT)
    torch.manual_seed(7)
    model = ChatterboxMultilingualTTS.from_pretrained(device="cpu")
    os.makedirs(os.path.join(proj, "assets/voice"), exist_ok=True)
    for vid in ids:
        pieces = []
        for c in chunks(TTS_TEXT[vid]):
            torch.manual_seed(7)
            w = model.generate(c, language_id="ar", exaggeration=0.45, cfg_weight=0.5, temperature=0.7)
            pieces += [w, torch.zeros(1, int(model.sr * 0.22))]
        wav = torch.cat(pieces[:-1], dim=1)
        out = os.path.join(proj, "assets/voice", vid + ".wav")
        ta.save(out, wav, model.sr)
        print(vid, round(wav.shape[1] / model.sr, 2), "s", flush=True)

if __name__ == "__main__":
    main()
