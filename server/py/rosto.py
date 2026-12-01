"""Acha onde está o rosto principal ao longo de trechos de um vídeo, para reenquadrar em 9:16.

Uso: python rosto.py <video> <json com [[inicio, fim], ...]> [amostras_por_segundo]
Saída (stdout): {"largura": W, "altura": H, "detector": "...", "trechos": [[{"t": seg, "cx": 0..1 ou null, "tam": 0..1}], ...]}
"t" é o tempo absoluto no vídeo; "cx" é o centro horizontal do maior rosto (fração da largura).
Em caso de falha: {"erro": "mensagem com o que fazer"} (código de saída 0, para o Node ler a mensagem).

Detector (o primeiro que existir):
  1. YuNet (cv2.FaceDetectorYN) com o modelo em server/py/modelos/face_detection_yunet_2023mar.onnx
     (ou no caminho da variável SHORTS_YUNET). Funciona no OpenCV 4.8+ e no 5.x.
  2. Classificadores Haar que vêm com o OpenCV 4.x (cv2.CascadeClassifier + cv2.data.haarcascades).
     O OpenCV 5 tirou os Haar do pacote: nele, só o YuNet funciona.
Tudo em CPU, sem rede.
"""
import json
import os
import sys

import cv2

AQUI = os.path.dirname(os.path.abspath(__file__))
YUNET = os.environ.get("SHORTS_YUNET") or os.path.join(AQUI, "modelos", "face_detection_yunet_2023mar.onnx")
LARG_DETECCAO = 480.0  # detecta numa cópia pequena: bem mais rápido


def sair(obj):
    sys.stdout.write(json.dumps(obj, ensure_ascii=False))
    sys.stdout.flush()


def montar_detector():
    """Devolve (nome, funcao(imagem_bgr_pequena) -> [(x, y, w, h), ...]) ou (None, motivo)."""
    if hasattr(cv2, "FaceDetectorYN") and os.path.isfile(YUNET):
        det = cv2.FaceDetectorYN.create(YUNET, "", (320, 320), 0.7, 0.3, 50)

        def yunet(img):
            h, w = img.shape[:2]
            det.setInputSize((w, h))
            _, faces = det.detect(img)
            if faces is None:
                return []
            return [(float(f[0]), float(f[1]), float(f[2]), float(f[3])) for f in faces]

        return "yunet", yunet

    haar = getattr(cv2, "data", None)
    pasta = getattr(haar, "haarcascades", "") if haar else ""
    if hasattr(cv2, "CascadeClassifier") and pasta and os.path.isfile(os.path.join(pasta, "haarcascade_frontalface_default.xml")):
        frente = cv2.CascadeClassifier(os.path.join(pasta, "haarcascade_frontalface_default.xml"))
        perfil = cv2.CascadeClassifier(os.path.join(pasta, "haarcascade_profileface.xml"))

        def haar_fn(img):
            cinza = cv2.equalizeHist(cv2.cvtColor(img, cv2.COLOR_BGR2GRAY))
            minimo = (max(24, int(img.shape[0] * 0.08)),) * 2
            rostos = list(frente.detectMultiScale(cinza, 1.15, 5, minSize=minimo))
            if not rostos:
                rostos = list(perfil.detectMultiScale(cinza, 1.15, 5, minSize=minimo))
            if not rostos:  # perfil virado para o outro lado
                esp = cv2.flip(cinza, 1)
                rostos = [(img.shape[1] - x - w, y, w, h) for (x, y, w, h) in perfil.detectMultiScale(esp, 1.15, 5, minSize=minimo)]
            return [tuple(map(float, r)) for r in rostos]

        return "haar", haar_fn

    versao = getattr(cv2, "__version__", "?")
    return None, (
        f"Nenhum detector de rosto disponível no OpenCV {versao}. "
        f"Baixe o modelo YuNet (face_detection_yunet_2023mar.onnx, do repositório opencv/opencv_zoo no GitHub) "
        f"e salve em {YUNET}; ou instale opencv-python-headless 4.x, que traz os classificadores Haar."
    )


def main():
    if len(sys.argv) < 3:
        return sair({"erro": "Uso: rosto.py <video> <json [[inicio, fim], ...]> [amostras_por_segundo]"})
    video, trechos = sys.argv[1], json.loads(sys.argv[2])
    fps_amostra = max(0.2, float(sys.argv[3]) if len(sys.argv) > 3 else 2.0)
    nome, detectar = montar_detector()
    if nome is None:
        return sair({"erro": detectar})
    cap = cv2.VideoCapture(video)
    if not cap.isOpened():
        return sair({"erro": f"O OpenCV não abriu o vídeo {video}. Confira se o arquivo existe e não está corrompido."})
    W = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    H = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    escala = min(1.0, LARG_DETECCAO / max(1, W))
    saida = []
    for ini, fim in trechos:
        pontos = []
        # Pula de amostra em amostra pelo tempo (seek), em vez de decodificar todos os quadros.
        t = max(0.0, float(ini))
        while t <= float(fim) + 1e-6:
            cap.set(cv2.CAP_PROP_POS_MSEC, t * 1000.0)
            ok, quadro = cap.read()
            if not ok:
                break
            peq = cv2.resize(quadro, (0, 0), fx=escala, fy=escala) if escala < 1 else quadro
            rostos = detectar(peq)
            if rostos:
                x, y, w, h = max(rostos, key=lambda r: r[2] * r[3])
                pontos.append({"t": round(t, 3), "cx": round((x + w / 2) / peq.shape[1], 4), "tam": round(w / peq.shape[1], 4)})
            else:
                pontos.append({"t": round(t, 3), "cx": None, "tam": 0})
            t += 1.0 / fps_amostra
        saida.append(pontos)
    sair({"largura": W, "altura": H, "detector": nome, "trechos": saida})


if __name__ == "__main__":
    try:
        main()
    except Exception as e:  # o Node lê a mensagem em vez de um traceback
        sair({"erro": f"O rosto.py falhou: {e}"})
