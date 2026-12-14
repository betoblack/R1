import os
import cv2
import numpy as np
from .caracteristicas import extraer_features_de_bytes, extraer_features_de_archivo
from .clasificador import ClasificadorCentroides, CLASES

APP_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IA_DIR = os.path.join(APP_ROOT, "ia")
MODELO_PATH = os.path.join(IA_DIR, "modelo_entrenado.pkl")

DEFECTOS = ["grietas", "burbujas", "decoloracion", "esmaltado"]


class ModeloInspeccion:
    def __init__(self):
        self.clasificador = ClasificadorCentroides()
        self._cargar_si_existe()

    def _cargar_si_existe(self):
        if os.path.exists(MODELO_PATH):
            self.clasificador.cargar(MODELO_PATH)
            # Umbral más sensible para detectar defectos en videos reales
            # (el umbral guardado de 1.5 es muy estricto y clasifica todo como "buena")
            self.clasificador.umbral_distancia = 4.0

    def guardar(self):
        self.clasificador.guardar(MODELO_PATH)

    def esta_entrenado(self):
        return self.clasificador.entrenado

    def estado(self):
        return {
            "entrenado": self.clasificador.entrenado,
            "clases": CLASES,
            "conteo_por_clase": self.clasificador.conteo,
            "total_muestras": sum(self.clasificador.conteo.values()),
            "umbral_distancia": self.clasificador.umbral_distancia,
        }

    def diagnosticar(self, imagen_bytes):
        vector = extraer_features_de_bytes(imagen_bytes)

        if not self.esta_entrenado():
            return self._diagnostico_simulado(vector)

        etiqueta, confianza, distancias = self.clasificador.predecir(vector)

        defectos = []
        alerta = False

        if etiqueta == "buena":
            pass
        elif etiqueta in DEFECTOS:
            defectos.append({"tipo": etiqueta, "confianza": round(confianza, 2)})
            alerta = True

        return defectos, alerta

    def _diagnostico_simulado(self, vector):
        import random

        encontrados = []
        seed = int(vector.sum() * 1000) % 100000
        rng = random.Random(seed)

        for d in DEFECTOS:
            if rng.random() < 0.25:
                encontrados.append(
                    {"tipo": d, "confianza": round(rng.uniform(0.60, 0.98), 2)}
                )
        return encontrados, len(encontrados) > 0

    def agregar_muestra(self, imagen_bytes, etiqueta):
        if etiqueta not in CLASES:
            raise ValueError(f"Etiqueta invalida: {etiqueta}")

        carpeta = os.path.join(IA_DIR, "dataset", etiqueta)
        os.makedirs(carpeta, exist_ok=True)

        import uuid
        from datetime import datetime
        import cv2

        nombre = f"{datetime.now().strftime('%Y%m%d_%H%M%S')}_{uuid.uuid4().hex[:8]}.jpg"
        ruta = os.path.join(carpeta, nombre)

        arr = np.frombuffer(imagen_bytes, dtype=np.uint8)
        imagen = cv2.imdecode(arr, cv2.IMREAD_COLOR)
        if imagen is None:
            raise ValueError("No se pudo decodificar la imagen")
        cv2.imwrite(ruta, imagen)

        self._reentrenar_desde_dataset()
        return ruta

    def _reentrenar_desde_dataset(self):
        import cv2
        import numpy as np

        X = []
        y = []

        for clase in CLASES:
            carpeta = os.path.join(IA_DIR, "dataset", clase)
            if not os.path.isdir(carpeta):
                continue
            for archivo in os.listdir(carpeta):
                if not archivo.lower().endswith((".jpg", ".jpeg", ".png", ".webp", ".bmp")):
                    continue
                ruta = os.path.join(carpeta, archivo)
                vector = extraer_features_de_archivo(ruta)
                X.append(vector)
                y.append(clase)

        if len(X) > 0:
            self.clasificador.entrenar(X, y)
            self.guardar()


modelo = ModeloInspeccion()


def diagnosticar_imagen(imagen_bytes=None):
    defectos, _ = modelo.diagnosticar(imagen_bytes)
    return defectos


def diagnosticar_con_alerta(imagen_bytes=None):
    return modelo.diagnosticar(imagen_bytes)
