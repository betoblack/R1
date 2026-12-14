import os
import pickle
import numpy as np


CLASES = ["buena", "grietas", "burbujas", "decoloracion", "esmaltado"]


class ClasificadorCentroides:
    def __init__(self, umbral_distancia=4.0):
        self.umbral_distancia = umbral_distancia
        self.centroides = {}
        self.conteo = {}
        self.entrenado = False

    def entrenar(self, X, y):
        self.centroides = {}
        self.conteo = {}
        for clase in CLASES:
            idx = [i for i, etiqueta in enumerate(y) if etiqueta == clase]
            if len(idx) == 0:
                continue
            vectores = np.array([X[i] for i in idx], dtype=np.float32)
            self.centroides[clase] = vectores.mean(axis=0)
            self.conteo[clase] = len(idx)
        self.entrenado = len(self.centroides) > 0

    def predecir(self, vector):
        if not self.entrenado:
            return "no_entrenado", 0.0, {}

        vector = np.asarray(vector, dtype=np.float32).reshape(1, -1)
        distancias = {}
        for clase, centroide in self.centroides.items():
            c = np.asarray(centroide, dtype=np.float32).reshape(1, -1)
            dist = float(np.linalg.norm(vector - c))
            distancias[clase] = dist

        mejor_clase = min(distancias, key=distancias.get)
        mejor_dist = distancias[mejor_clase]

        if mejor_dist > self.umbral_distancia:
            return "buena", 0.5, distancias

        confianza = max(0.0, min(1.0, 1.0 - (mejor_dist / self.umbral_distancia)))
        return mejor_clase, confianza, distancias

    def guardar(self, ruta):
        datos = {
            "centroides": self.centroides,
            "conteo": self.conteo,
            "umbral_distancia": self.umbral_distancia,
            "entrenado": self.entrenado,
        }
        with open(ruta, "wb") as f:
            pickle.dump(datos, f)

    def cargar(self, ruta):
        if not os.path.exists(ruta):
            return False
        with open(ruta, "rb") as f:
            datos = pickle.load(f)
        self.centroides = datos.get("centroides", {})
        self.conteo = datos.get("conteo", {})
        self.umbral_distancia = datos.get("umbral_distancia", 1.5)
        self.entrenado = datos.get("entrenado", False)
        return True
