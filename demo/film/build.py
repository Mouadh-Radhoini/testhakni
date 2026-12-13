# Monte le film de demo : python film/build.py
# Entrees : videos/NN-*/role.webm, voix off (edge-tts) et images de film/cards.mjs.
# Sortie : videos/final/testehkni-demo.mp4 et videos/final/testehkni-demo.srt
import asyncio
import json
import re
import subprocess
import sys
from pathlib import Path

import edge_tts
import imageio_ffmpeg

FF = imageio_ffmpeg.get_ffmpeg_exe()
ROOT = Path(__file__).resolve().parents[2]
V = ROOT / "videos"
OUT = V / "final"
WORK = OUT / "work"
CARDS = WORK / "cards"
VOICE = "en-US-JennyNeural"
FPS = 30
FADE = 0.4

LINES = {
    "01": "Your tap is leaking, and you need a plumber today. But who can you trust, and how much will it cost?",
    "02": "testehkni connects people with trusted local professionals, in three simple steps.",
    "03": "Yasmine finds a plumbing service near her and sends a request in seconds.",
    "04": "She receives offers, compares them, and accepts the best one.",
    "05": "Once the job is done, she pays securely with Stripe and leaves a review.",
    "06": "Nizar, a plumber, publishes his service.",
    "07": "He is notified instantly of new requests, sends his offer, and tracks the job from start to finish.",
    "08": "Every review builds his reputation on his public profile.",
    "09": "Customers and providers can chat directly, and real-time notifications keep everyone updated.",
    "10": "Safety matters. Any user can report a service. After three reports, the admin is alerted.",
    "11": "From the dashboard, the admin reviews the report, suspends the service with a reason, and monitors users, bookings and payments.",
    "12": "Available in French, English and Arabic, in light or dark mode. testehkni: the right professional, right around the corner.",
}

# (video, debut, fin, vitesse, titre, phrase)
CLIPS = [
    ("12-page-accueil/visiteur", 0.5, 12.5, 1.5, "problem", "01"),
    ("12-page-accueil/visiteur", 38.0, 44.0, 1.0, "solution", "02"),
    ("03-demande-client/client", 4.0, 13.0, 1.5, "customer", "03"),
    ("05-reservation-paiement-avis/client", 2.5, 8.0, 1.0, None, "04"),
    ("05-reservation-paiement-avis/client", 97.0, 103.0, 1.25, None, "05"),
    ("05-reservation-paiement-avis/client", 121.0, 127.0, 1.5, None, None),
    ("02-creation-service/prestataire", 27.0, 34.0, 1.25, "provider", "06"),
    ("04-offre-prestataire/prestataire", 5.0, 12.0, 1.5, None, "07"),
    ("05-reservation-paiement-avis/prestataire", 22.0, 29.5, 1.5, None, None),
    ("05-reservation-paiement-avis/client", 139.5, 145.0, 1.0, None, "08"),
    ("06-messagerie/prestataire", 151.0, 159.0, 1.5, "messaging", "09"),
    ("08-notifications/cliente", 14.5, 18.5, 1.0, None, None),
    ("07-signalement-moderation/cliente", 9.0, 17.0, 1.5, "admin", "10"),
    ("07-signalement-moderation/admin", 5.0, 11.0, 1.2, None, None),
    ("07-signalement-moderation/admin", 27.5, 32.5, 1.0, None, "11"),
    ("09-tableau-de-bord-admin/admin", 4.0, 7.0, 1.0, None, None),
    ("09-tableau-de-bord-admin/admin", 74.0, 78.0, 1.25, None, None),
    ("10-mode-sombre-clair/cliente", 8.0, 11.0, 1.0, "languages", "12"),
    ("11-langues/cliente", 30.0, 32.6, 1.0, None, None),
    ("11-langues/cliente", 61.0, 64.0, 1.0, None, None),
    ("END", 0, 3.3, 1.0, None, None),
]


def run(args):
    r = subprocess.run([FF, "-v", "error", "-y", *args], capture_output=True, text=True)
    if r.returncode:
        sys.exit(r.stderr)


def duration(f):
    r = subprocess.run([FF, "-i", str(f)], capture_output=True, text=True)
    h, m, s = re.search(r"Duration: (\d+):(\d+):([\d.]+)", r.stderr).groups()
    return int(h) * 3600 + int(m) * 60 + float(s)


async def voices():
    for k, text in LINES.items():
        f = WORK / f"v{k}.mp3"
        if not f.exists():
            # "testeh-kni" : se prononce comme le nom du projet
            await edge_tts.Communicate(text.replace("testehkni", "testeh-kni"), VOICE, rate="+5%").save(str(f))


def clip(i, src, a, b, speed, title):
    out = WORK / f"c{i:02d}.mp4"
    if src == "END":
        run(["-loop", "1", "-t", str(b), "-i", str(CARDS / "end.png"), "-r", str(FPS),
             "-vf", "format=yuv420p", "-c:v", "libx264", "-crf", "18", str(out)])
        return out, b
    path = V / "final" / f"{src}.mp4" if src.startswith("story/") else V / f"{src}.webm"
    inputs = ["-ss", str(a), "-to", str(b), "-i", str(path)]
    vf = f"setpts=PTS/{speed},fps={FPS},scale=1920:1080:flags=lanczos,format=yuv420p"
    if title:
        inputs += ["-loop", "1", "-i", str(CARDS / f"title-{title}.png")]
        flt = (f"[0:v]{vf}[v];[1:v]format=rgba,fade=in:st=0.2:d=0.4:alpha=1,fade=out:st=2.6:d=0.4:alpha=1[t];"
               f"[v][t]overlay=0:0:shortest=1:enable='lt(t,3.1)',format=yuv420p")
        args = [*inputs, "-filter_complex", flt]
    else:
        args = [*inputs, "-vf", vf]
    run([*args, "-an", "-c:v", "libx264", "-crf", "18", "-preset", "medium", str(out)])
    return out, duration(out)


def main(clips=None, name="testehkni-demo"):
    CLIPS_ = clips or CLIPS
    WORK.mkdir(parents=True, exist_ok=True)
    asyncio.run(voices())
    files, lens = [], []
    for i, (src, a, b, speed, title, _) in enumerate(CLIPS_):
        f, d = clip(i, src, a, b, speed, title)
        files.append(f)
        lens.append(d)
    # debut de chaque plan dans le film (fondus enchaines de FADE s)
    starts, t = [], 0.0
    for d in lens:
        starts.append(t)
        t += d - FADE
    total = t + FADE

    # video : xfade en chaine
    inputs = sum((["-i", str(f)] for f in files), [])
    chain, last = [], "[0:v]"
    for i in range(1, len(files)):
        off = starts[i]
        lab = f"[x{i}]"
        chain.append(f"{last}[{i}:v]xfade=transition=fade:duration={FADE}:offset={off:.3f}{lab}")
        last = lab
    chain.append(f"{last}fade=in:st=0:d=0.5,fade=out:st={total - 0.7:.3f}:d=0.7,format=yuv420p[vout]")

    # audio : chaque phrase commence 0,35 s apres le debut de son plan
    cues, audio = [], []
    n = len(files)
    for i, c in enumerate(CLIPS_):
        voice = c[5]
        for key, off in ([(voice, 0.35)] if isinstance(voice, str) else voice or []):
            vf = WORK / f"v{key}.mp3" if key.isdigit() else V / "final" / "story" / f"s{key}.mp3"
            st = starts[i] + off
            cues.append((key, st, st + duration(vf), vf))
    for j in range(len(cues) - 1):
        if cues[j][2] > cues[j + 1][1] - 0.15:
            print(f"ATTENTION chevauchement voix {cues[j][0]} / {cues[j + 1][0]}: {cues[j][2]:.2f} > {cues[j + 1][1]:.2f}")
    for k, (_, st, _, vf) in enumerate(cues):
        inputs += ["-i", str(vf)]
        ms = int(st * 1000)
        audio.append(f"[{n + k}:a]aresample=48000,adelay={ms}|{ms}[a{k}]")
    audio.append("".join(f"[a{k}]" for k in range(len(cues))) +
                 f"amix=inputs={len(cues)}:normalize=0,volume=1.3,alimiter=limit=0.89,apad,atrim=0:{total:.3f}[aout]")
    flt = ";".join(chain + audio)
    final = OUT / f"{name}.mp4"
    run([*inputs, "-filter_complex", flt, "-map", "[vout]", "-map", "[aout]",
         "-c:v", "libx264", "-crf", "20", "-preset", "medium", "-pix_fmt", "yuv420p",
         "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", str(final)])

    def ts(x):
        ms = int(round(x * 1000))
        return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"

    srt = [f"{k + 1}\n{ts(st)} --> {ts(en)}\n{LINES[key]}\n" for k, (key, st, en, _) in enumerate(cues)]
    (OUT / f"{name}.srt").write_text("\n".join(srt), encoding="utf-8")
    (WORK / "timeline.json").write_text(json.dumps({"starts": starts, "lens": lens, "total": total,
                                                    "cues": [(c[0], c[1], c[2]) for c in cues]}, indent=1))
    print(f"OK {final} {duration(final):.1f} s")


if __name__ == "__main__":
    main()
