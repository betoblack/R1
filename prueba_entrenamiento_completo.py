import requests
import cv2
import numpy as np
import os
import io

BASE = "http://localhost:5000"

def crear_imagen_sintetica(tipo):
    """Crea una imagen sintética de una taza con el tipo de defecto dado."""
    img = np.full((400, 400, 3), 240, dtype=np.uint8)  # fondo claro
    # Taza blanca
    cv2.ellipse(img, (200, 220), (70, 90), 0, 0, 360, (250, 250, 250), -1)
    cv2.ellipse(img, (200, 220), (70, 90), 0, 0, 360, (100, 100, 100), 2)
    cv2.ellipse(img, (200, 210), (50, 60), 0, 0, 180, (235, 235, 235), -1)
    cv2.ellipse(img, (280, 220), (25, 50), 0, 0, 360, (250, 250, 250), 2)

    if tipo == "grietas":
        cv2.line(img, (140, 160), (260, 280), (80, 40, 40), 4)
        cv2.line(img, (145, 170), (255, 290), (100, 60, 60), 3)
    elif tipo == "burbujas":
        cv2.circle(img, (170, 190), 14, (200, 200, 200), -1)
        cv2.circle(img, (230, 250), 10, (210, 210, 210), -1)
        cv2.circle(img, (190, 260), 8, (190, 190, 190), -1)
    elif tipo == "decoloracion":
        cv2.ellipse(img, (200, 260), (40, 25), 0, 0, 180, (180, 150, 100), -1)
        cv2.ellipse(img, (160, 180), (30, 20), 0, 0, 180, (190, 160, 120), -1)
    elif tipo == "esmaltado":
        cv2.circle(img, (230, 190), 20, (60, 60, 60), -1)
        cv2.circle(img, (170, 250), 15, (50, 50, 50), -1)
    # tipo "buena" -> sin defectos

    _, buf = cv2.imencode(".jpg", img, [int(cv2.IMWRITE_JPEG_QUALITY), 90])
    return buf.tobytes()


def verificar_servidor():
    try:
        r = requests.get(BASE + "/api/ia/estado", timeout=3)
        return r.status_code == 200
    except Exception:
        return False


def entrenar_con_imagenes_sinteticas():
    print("=== ENTRENANDO MODELO CON IMÁGENES SINTÉTICAS ===\n")
    
    for tipo in ["buena", "grietas", "burbujas", "decoloracion", "esmaltado"]:
        print(f"Entrenando clase: {tipo} ...")
        
        archivos = []
        for i in range(6):  # 6 imágenes por clase
            bytes_img = crear_imagen_sintetica(tipo)
            archivos.append(("imagen", (f"{tipo}_{i}.jpg", bytes_img, "image/jpeg")))
            archivos.append(("etiqueta", (None, tipo)))

        try:
            resp = requests.post(BASE + "/api/ia/entrenar", files=archivos, timeout=60)
            if resp.status_code == 200:
                datos = resp.json()
                print(f"  OK: {datos.get('mensaje')}")
                print(f"  Modelo entrenado: {datos.get('estado_modelo', {}).get('entrenado')}")
                print(f"  Conteo: {datos.get('estado_modelo', {}).get('conteo_por_clase')}")
            else:
                print(f"  ERROR {resp.status_code}: {resp.text}")
        except Exception as e:
            print(f"  ERROR de conexión: {e}")
        print()


def probar_predicciones():
    print("=== PROBANDO PREDICCIONES ===\n")
    
    for tipo in ["buena", "grietas", "burbujas", "decoloracion", "esmaltado"]:
        bytes_img = crear_imagen_sintetica(tipo)
        files = {"imagen": ("test.jpg", bytes_img, "image/jpeg")}
        
        try:
            resp = requests.post(BASE + "/api/ia/predecir", files=files, timeout=30)
            data = resp.json()
            print(f"Imagen tipo '{tipo}':")
            print(f"  Defectos: {data.get('defectos')}")
            print(f"  Alerta: {data.get('alerta')}")
            print(f"  Modelo entrenado: {data.get('modelo_entrenado')}")
        except Exception as e:
            print(f"  ERROR: {e}")
        print()


def consultar_estado():
    print("=== ESTADO FINAL DEL MODELO ===\n")
    try:
        resp = requests.get(BASE + "/api/ia/estado", timeout=5)
        datos = resp.json()
        print(f"Entrenado: {datos.get('entrenado')}")
        print(f"Total muestras: {datos.get('total_muestras')}")
        print(f"Clases: {', '.join(datos.get('clases', []))}")
        print("Conteo por clase:")
        for clase, cantidad in (datos.get('conteo_por_clase') or {}).items():
            print(f"  - {clase}: {cantidad}")
    except Exception as e:
        print(f"ERROR: {e}")


if __name__ == "__main__":
    if not verificar_servidor():
        print("ERROR: El servidor Flask no está corriendo en http://localhost:5000")
        print("Inícialo con: python backend/app.py")
        exit(1)

    print("Servidor detectado. Iniciando entrenamiento...\n")
    
    entrenar_con_imagenes_sinteticas()
    consultar_estado()
    probar_predicciones()
    
    print("\n=== PRUEBA COMPLETADA ===")
