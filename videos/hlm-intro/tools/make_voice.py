"""Generate the Arabic voiceover lines locally with Chatterbox Multilingual (MIT).
Usage: python make_voice.py <project_dir> [line ids...]
Writes assets/voice/<id>.wav (24 kHz mono) for each line in TTS_TEXT."""
import sys, os, re
import torch, torchaudio as ta
from chatterbox.mtl_tts import ChatterboxMultilingualTTS

# Spoken forms: digits and Latin names spelled the way they should be heard.
TTS_TEXT = {
 "v1": "مرحباً، أنا حليمة الشهري، مصممة سعودية متخصصة في التصميم الرقمي، وتجربة المستخدم، وواجهات المستخدم.",
 "v2": "أمتلك خبرة تتجاوز ثماني سنوات في مجال التصميم. بدأت رحلتي في التصميم الجرافيكي، وتطورت خبرتي لتشمل تصميم المواقع الإلكترونية، والمتاجر الرقمية، والمنصات التعليمية، وتطبيقات الجوال.",
 "v3": "خلال مسيرتي المهنية، عملت مع العديد من الجهات والعلامات التجارية، من أبرزها معهد أكاديمية أطوار العالي للتدريب، وجمعية الكوثر الصحية، وجمعية مكنون، وبيتزا لاب، وسمايلي دنت، وأسرار الشوكولاتة.",
 "v4": "وقد عملت على مشاريع متنوعة شملت تصميم وتطوير الهويات البصرية، وتصميم واجهات وتجارب المستخدم، وتصميم متاجر سلة وزد، ومواقع ووردبريس، وصفحات الهبوط، والمنصات الرقمية.",
 "v5": "كما امتدت خبرتي إلى صناعة المحتوى التسويقي، وإدارة حسابات التواصل الاجتماعي، وتصميم المنشورات الإعلانية، والمونتاج، والموشن جرافيك.",
 "v6": "وأهتم كذلك بتوظيف تقنيات الذكاء الاصطناعي في التصميم والإنتاج الإبداعي، لتقديم حلول مبتكرة تجمع بين الجودة وسرعة التنفيذ.",
 "v7": "ومن أبرز إنجازاتي تنفيذ أكثر من ثمانية عشر موقعاً ومنصة رقمية، والتعاون مع أكثر من ثماني جهات وعلامات تجارية، وتحقيق رضا أكثر من خمسة وثمانين عميلاً.",
 "v8": "كما أمتلك خبرة في التدريب على برامج التصميم، وتطوير المهارات الإبداعية، وحصلت على العديد من الشهادات والدورات المتخصصة في التصميم الجرافيكي وتجربة المستخدم.",
 "v9": "بالنسبة لي، التصميم ليس مجرد ألوان وأشكال جميلة، بل هو فكرة، وتجربة، ورسالة، وحل يصنع فرقاً حقيقياً.",
 "v10": "أنا حليمة الشهري، أصمم الأفكار وأحوّلها إلى تجارب رقمية متكاملة.",
}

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
