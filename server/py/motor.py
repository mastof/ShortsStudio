# Motor local do ShortsStudio: Kokoro (voz) e faster-whisper (tempo de cada palavra).
#
# Roda no ambiente Python do programa (py\.venv), que o botão Instalar de Conexões prepara.
# Fica vivo esperando pedidos: uma linha JSON no stdin -> uma linha JSON no stdout.
# Assim o import pesado (mais de 1 min a frio) é pago uma vez só.
#
#   {"id": 1, "op": "ping"}
#   {"id": 2, "op": "kokoro", "texto": "...", "voz": "pm_alex", "velocidade": 1.0, "saida": "x.wav",
#    "pausa": 0.3, "pausa_paragrafo": 0.7, "inicio": 0.1, "fim": 0.3}
#   {"id": 3, "op": "tempos", "audio": "x16k.wav", "texto": "... (opcional)", "idioma": "pt", "modelo": "small"}
#
# Resposta: {"id": n, "ok": true, ...}  ou  {"id": n, "ok": false, "erro": "mensagem"}
import os
import sys
import warnings

# O ShortsStudio sempre passa HF_HOME; rodando à mão, os modelos ficam em <programa>/py/hf.
os.environ.setdefault("HF_HOME", os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "py", "hf"))
os.environ.setdefault("HF_HUB_DISABLE_SYMLINKS_WARNING", "1")
warnings.filterwarnings("ignore")

import difflib
import json
import re
import time
import traceback
import unicodedata

# O protocolo usa o stdout verdadeiro; qualquer print de biblioteca vai para o stderr.
PROTO = os.fdopen(os.dup(sys.stdout.fileno()), "w", encoding="utf-8", newline="\n")
sys.stdout = sys.stderr
try:
    sys.stdin.reconfigure(encoding="utf-8")
except Exception:
    pass

SR = 24000
_pipes = {}
_whisper = {}


def responder(obj):
    PROTO.write(json.dumps(obj, ensure_ascii=False) + "\n")
    PROTO.flush()


def norm(w):
    w = unicodedata.normalize("NFD", w.lower())
    w = "".join(c for c in w if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]", "", w)


# ------------------------------------------------------------------ Kokoro
def pipeline(lang):
    if lang not in _pipes:
        from kokoro import KPipeline

        _pipes[lang] = KPipeline(lang_code=lang, repo_id="hexgrad/Kokoro-82M")
    return _pipes[lang]


def aparar(np, x, lim=0.006, pad=int(0.03 * SR)):
    idx = np.where(np.abs(x) > lim)[0]
    return x if len(idx) == 0 else x[max(idx[0] - pad, 0): min(idx[-1] + pad, len(x))]


def op_kokoro(p):
    import numpy as np
    import soundfile as sf

    texto = (p.get("texto") or "").strip()
    if not texto:
        raise ValueError("Texto vazio para narrar.")
    voz = p.get("voz") or "pm_alex"
    vel = float(p.get("velocidade") or 1.0)
    pausa = float(p.get("pausa", 0.30))
    pausa_par = float(p.get("pausa_paragrafo", 0.70))
    ini = float(p.get("inicio", 0.10))
    fim = float(p.get("fim", 0.30))
    pipe = pipeline(voz[0])           # a primeira letra da voz é o idioma (p = pt-BR, a = en-US, e = es...)

    # Uma frase por linha; linha em branco = pausa maior (parágrafo).
    frases, novo_par = [], []
    par = False
    for l in texto.replace("\r", "").split("\n"):
        l = l.strip()
        if not l:
            par = True
            continue
        frases.append(l)
        novo_par.append(par)
        par = False

    partes = [np.zeros(int(ini * SR), dtype=np.float32)]
    janelas = []
    t = int(ini * SR) / SR
    for i, frase in enumerate(frases):
        if i > 0:
            n = int((pausa_par if novo_par[i] else pausa) * SR)
            partes.append(np.zeros(n, dtype=np.float32))
            t += n / SR
        ped = [np.asarray(a, dtype=np.float32) for _, _, a in pipe(frase, voice=voz, speed=vel)]
        if not ped:
            continue
        fala = aparar(np, np.concatenate(ped))
        janelas.append({"texto": frase, "s": round(t, 3), "e": round(t + len(fala) / SR, 3)})
        partes.append(fala)
        t += len(fala) / SR
    partes.append(np.zeros(int(fim * SR), dtype=np.float32))
    audio = np.concatenate(partes)
    pico = float(np.max(np.abs(audio))) or 1.0
    audio = (audio / pico * 0.92).astype(np.float32)
    sf.write(p["saida"], audio, SR, subtype="PCM_16")
    return {"arquivo": p["saida"], "duracao": round(len(audio) / SR, 3), "frases": janelas}


# ------------------------------------------------------------------ Whisper
def op_tempos(p):
    import numpy as np
    import soundfile as sf
    from faster_whisper import WhisperModel

    # O Node já entrega WAV mono 16 kHz (ffmpeg). Passamos o array direto:
    # deixar o faster-whisper abrir o arquivo quebra com o PyAV instalado (metadata_errors).
    audio, sr = sf.read(p["audio"], dtype="float32", always_2d=False)
    if audio.ndim > 1:
        audio = audio.mean(axis=1)
    if sr != 16000:
        n16 = int(len(audio) * 16000 / sr)
        audio = np.interp(np.arange(n16) * (sr / 16000), np.arange(len(audio)), audio).astype(np.float32)
    total = len(audio) / 16000

    nome = p.get("modelo") or "small"
    if nome not in _whisper:
        _whisper[nome] = WhisperModel(nome, device="cpu", compute_type="int8")
    idioma = (p.get("idioma") or "pt").split("-")[0].lower()
    segs, _ = _whisper[nome].transcribe(audio, language=idioma, word_timestamps=True, beam_size=5)
    ouvidas = [(w.word.strip(), float(w.start), float(w.end)) for s in segs for w in (s.words or [])]
    ouvidas = [o for o in ouvidas if o[0]]

    texto = (p.get("texto") or "").strip()
    if not texto:
        return {"palavras": [{"w": w, "s": round(s, 3), "e": round(e, 3)} for w, s, e in ouvidas],
                "duracao": round(total, 3), "casadas": len(ouvidas), "total": len(ouvidas)}

    # Alinha o que foi ouvido com o texto original: a grafia vem do texto, o tempo vem do Whisper.
    orig = texto.split()
    a = [norm(w) for w in orig]
    b = [norm(w[0]) for w in ouvidas]
    tempos = [None] * len(orig)
    casadas = 0
    for tag, i1, i2, j1, _ in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
        if tag == "equal":
            for k in range(i2 - i1):
                tempos[i1 + k] = [ouvidas[j1 + k][1], ouvidas[j1 + k][2]]
                casadas += 1
    # Buracos: reparte o intervalo entre os vizinhos casados, proporcional ao tamanho da palavra.
    i = 0
    while i < len(orig):
        if tempos[i] is None:
            j = i
            while j < len(orig) and tempos[j] is None:
                j += 1
            t0 = tempos[i - 1][1] if i > 0 else (ouvidas[0][1] if ouvidas else 0.0)
            t1 = max(tempos[j][0] if j < len(orig) else (ouvidas[-1][2] if ouvidas else total), t0)
            pesos = [max(len(a[k]), 1) for k in range(i, j)]
            acc = t0
            for k in range(i, j):
                d = (t1 - t0) * pesos[k - i] / sum(pesos)
                tempos[k] = [acc, acc + d]
                acc += d
            i = j
        else:
            i += 1
    ant = 0.0
    for tp in tempos:
        tp[0] = max(tp[0], ant)
        tp[1] = max(tp[1], tp[0] + 0.04)
        ant = tp[0]
    return {"palavras": [{"w": orig[k], "s": round(tempos[k][0], 3), "e": round(tempos[k][1], 3)} for k in range(len(orig))],
            "duracao": round(total, 3), "casadas": casadas, "total": len(orig)}


OPS = {"kokoro": op_kokoro, "tempos": op_tempos, "ping": lambda p: {"pong": True}}

responder({"id": 0, "ok": True, "pronto": True})
for linha in sys.stdin:
    linha = linha.strip()
    if not linha:
        continue
    pid = None
    try:
        ped = json.loads(linha)
        pid = ped.get("id")
        if ped.get("op") == "sair":
            break
        t0 = time.time()
        res = OPS[ped["op"]](ped)
        res.update({"id": pid, "ok": True, "segundos": round(time.time() - t0, 2)})
        responder(res)
    except Exception as e:  # noqa: BLE001
        traceback.print_exc(file=sys.stderr)
        responder({"id": pid, "ok": False, "erro": f"{type(e).__name__}: {e}"})
