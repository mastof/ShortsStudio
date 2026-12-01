# Microsoft Edge TTS (gratuito, sem chave). Roda no ambiente Python do programa (py\.venv).
#
#   python edge.py vozes                       -> JSON com todas as vozes no stdout
#   python edge.py falar <voz> <texto.txt> <saida.mp3> [rate] [pitch]
#        rate no formato do Edge: "+0%", "-10%", "+15%";  pitch: "+0Hz"
import asyncio
import json
import sys

import edge_tts


async def vozes():
    lista = await edge_tts.list_voices()
    saida = [{"id": v["ShortName"], "nome": v.get("FriendlyName") or v["ShortName"],
              "idioma": v.get("Locale", ""), "genero": v.get("Gender", "")} for v in lista]
    sys.stdout.buffer.write(json.dumps(saida, ensure_ascii=False).encode("utf-8"))


async def falar(voz, arq_texto, saida, rate="+0%", pitch="+0Hz"):
    with open(arq_texto, encoding="utf-8") as f:
        texto = f.read().strip()
    if not texto:
        sys.exit("Texto vazio para narrar.")
    await edge_tts.Communicate(texto, voz, rate=rate, pitch=pitch).save(saida)


if __name__ == "__main__":
    a = sys.argv[1:]
    if a and a[0] == "vozes":
        asyncio.run(vozes())
    elif len(a) >= 4 and a[0] == "falar":
        asyncio.run(falar(*a[1:6]))
    else:
        sys.exit("uso: edge.py vozes | edge.py falar <voz> <texto.txt> <saida.mp3> [rate] [pitch]")
