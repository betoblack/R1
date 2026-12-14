import cv2
import numpy as np


def _redimensionar(imagen, tamano=(128, 128)):
    return cv2.resize(imagen, tamano, interpolation=cv2.INTER_AREA)


def extraer_features(imagen_bgr):
    if imagen_bgr is None:
        return np.zeros(40, dtype=np.float32)

    img = _redimensionar(imagen_bgr)
    gris = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)

    h_hist = cv2.calcHist([hsv], [0], None, [16], [0, 180]).flatten()
    s_hist = cv2.calcHist([hsv], [1], None, [8], [0, 256]).flatten()
    v_hist = cv2.calcHist([hsv], [2], None, [8], [0, 256]).flatten()

    def _norm(h):
        total = h.sum()
        if total == 0:
            return h
        return h / total

    h_hist = _norm(h_hist)
    s_hist = _norm(s_hist)
    v_hist = _norm(v_hist)

    brillo_medio = float(gris.mean()) / 255.0
    brillo_std = float(gris.std()) / 255.0

    enfoque = min(float(cv2.Laplacian(gris, cv2.CV_64F).var()) / 1000.0, 1.0)

    bordes = cv2.Canny(gris, 50, 150)
    densidad_bordes = float((bordes > 0).sum()) / bordes.size

    _, mascara_oscura = cv2.threshold(gris, 60, 255, cv2.THRESH_BINARY_INV)
    contornos_oscuros, _ = cv2.findContours(
        mascara_oscura, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE
    )
    contornos_oscuros = [c for c in contornos_oscuros if cv2.contourArea(c) > 20]
    num_manchas = float(len(contornos_oscuros))

    lineas = cv2.HoughLinesP(
        bordes, rho=1, theta=np.pi / 180, threshold=40,
        minLineLength=30, maxLineGap=5
    )
    num_lineas = float(len(lineas)) if lineas is not None else 0.0

    saturacion_media = float(hsv[:, :, 1].mean()) / 255.0

    _, muy_oscuro = cv2.threshold(gris, 30, 255, cv2.THRESH_BINARY_INV)
    proporcion_oscuro = float((muy_oscuro > 0).sum()) / muy_oscuro.size

    return np.concatenate([
        h_hist, s_hist, v_hist,
        [brillo_medio, brillo_std],
        [enfoque],
        [densidad_bordes],
        [num_manchas],
        [num_lineas],
        [saturacion_media],
        [proporcion_oscuro],
    ]).astype(np.float32)


def extraer_features_de_bytes(imagen_bytes):
    arr = np.frombuffer(imagen_bytes, dtype=np.uint8)
    imagen = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    if imagen is None:
        return np.zeros(40, dtype=np.float32)
    return extraer_features(imagen)


def extraer_features_de_archivo(ruta):
    imagen = cv2.imread(ruta, cv2.IMREAD_COLOR)
    if imagen is None:
        return np.zeros(40, dtype=np.float32)
    return extraer_features(imagen)
