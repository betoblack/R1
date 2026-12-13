import os
import sqlite3
import json
import threading
import time
from datetime import datetime
from uuid import uuid4
from flask import Flask, request, jsonify, send_from_directory, send_file

APP_ROOT = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.dirname(APP_ROOT)
FRONTEND_ROOT = os.path.join(PROJECT_ROOT, "frontend")
UPLOADS_ROOT = os.path.join(APP_ROOT, "uploads")
DB_PATH = os.path.join(APP_ROOT, "inspeccion.db")

os.makedirs(UPLOADS_ROOT, exist_ok=True)

app = Flask(__name__, static_folder=FRONTEND_ROOT, static_url_path="")
app.secret_key = "inspeccion-ceramica-gti171-web"
app.config["MAX_CONTENT_LENGTH"] = 50 * 1024 * 1024

ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg", "webp"}
ALLOWED_VIDEO_EXTENSIONS = {"mp4", "avi", "mov", "webm", "mkv"}
DEFECTOS = ["grietas", "burbujas", "decoloracion", "esmaltado"]

try:
    import cv2  # noqa: F401
    HAS_OPENCV = True
except Exception:
    HAS_OPENCV = False

import sys
_BACKEND_DIR = APP_ROOT
if _BACKEND_DIR not in sys.path:
    sys.path.insert(0, _BACKEND_DIR)
from ia.modelo import modelo as modelo_ia

LOTES = {}


def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    schema_path = os.path.join(APP_ROOT, "schema.sql")
    conn = get_db()
    with open(schema_path, "r", encoding="utf-8") as f:
        schema_sql = f.read()
    conn.executescript(schema_sql)
    conn.commit()
    conn.close()


def allowed_file(filename):
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS


def allowed_video(filename):
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_VIDEO_EXTENSIONS


def diagnosticar_imagen(imagen_bytes=None):
    defectos, alerta = modelo_ia.diagnosticar(imagen_bytes)
    return defectos


def procesar_frame(frame_bytes=None):
    defectos = diagnosticar_imagen(frame_bytes)
    alerta = len(defectos) > 0
    return {"defectos": defectos, "alerta": alerta}


@app.route("/api/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}
    usuario = data.get("usuario")
    clave = data.get("clave")
    if not usuario or not clave:
        return jsonify({"error": "usuario y clave requeridos"}), 400
    conn = get_db()
    cur = conn.cursor()
    cur.execute(
        "SELECT id, nombre, usuario FROM inspectores WHERE usuario=? AND clave=?",
        (usuario, clave),
    )
    row = cur.fetchone()
    conn.close()
    if not row:
        return jsonify({"error": "credenciales invalidas"}), 401
    return jsonify(
        {
            "token": f"sess-{row['id']}-{uuid4().hex[:8]}",
            "inspector": {
                "id": row["id"],
                "nombre": row["nombre"],
                "usuario": row["usuario"],
            },
        }
    )


@app.route("/api/panel", methods=["GET"])
def panel():
    conn = get_db()
    cur = conn.cursor()
    cur.execute("SELECT COUNT(*) AS total FROM analisis")
    total = cur.fetchone()["total"]
    cur.execute("SELECT COUNT(*) AS marcadas FROM analisis WHERE alerta=1")
    marcadas = cur.fetchone()["marcadas"]
    cur.execute("SELECT COUNT(*) AS veredicto FROM analisis WHERE veredicto IS NOT NULL")
    con_veredicto = cur.fetchone()["veredicto"]
    conn.close()
    tasa = round((marcadas / total * 100), 2) if total else 0.0
    return jsonify(
        {
            "piezas_dia": total,
            "piezas_marcadas": marcadas,
            "con_veredicto": con_veredicto,
            "tasa_marcadas": tasa,
            "meta": "< 1%",
            "defectos": DEFECTOS,
        }
    )


@app.route("/api/analisis", methods=["POST"])
def analisis():
    if "imagen" not in request.files:
        return jsonify({"error": "no se envio ninguna imagen"}), 400
    file = request.files["imagen"]
    if file.filename == "":
        return jsonify({"error": "nombre de archivo vacio"}), 400
    if not allowed_file(file.filename):
        return jsonify({"error": "tipo de archivo no permitido"}), 400

    inspector_id = request.form.get("inspector_id")
    if not inspector_id:
        return jsonify({"error": "id de inspector requerido"}), 400

    nombre_seguro = f"{uuid4().hex}_{file.filename}"
    ruta_disco = os.path.join(UPLOADS_ROOT, nombre_seguro)
    file.save(ruta_disco)

    with open(ruta_disco, "rb") as f:
        imagen_bytes = f.read()

    resultado = procesar_frame(imagen_bytes)
    defectos = resultado["defectos"]
    alerta = 1 if resultado["alerta"] else 0
    analisis_id = f"AN-{uuid4().hex[:10].upper()}"
    fecha = datetime.now().isoformat(timespec="seconds")

    conn = get_db()
    cur = conn.cursor()
    cur.execute(
        """
        INSERT INTO analisis
            (analisis_id, inspector_id, archivo_imagen, fecha, defectos, alerta)
        VALUES (?, ?, ?, ?, ?, ?)
    """,
        (
            analisis_id,
            int(inspector_id),
            nombre_seguro,
            fecha,
            json.dumps(defectos, ensure_ascii=False),
            alerta,
        ),
    )
    conn.commit()
    conn.close()

    return jsonify(
        {
            "analisis_id": analisis_id,
            "imagen_url": f"/api/uploads/{nombre_seguro}",
            "defectos": defectos,
            "alerta": bool(alerta),
            "fecha": fecha,
            "modo": "unica",
        }
    )


@app.route("/api/analisis-tiempo-real", methods=["POST"])
def analisis_tiempo_real():
    return analisis()


@app.route("/api/analisis-lote", methods=["POST"])
def analisis_lote():
    if "video" not in request.files:
        return jsonify({"error": "no se envio ningun video"}), 400
    file = request.files["video"]
    if file.filename == "":
        return jsonify({"error": "nombre de archivo vacio"}), 400
    if not allowed_video(file.filename):
        return jsonify(
            {"error": "tipo de video no permitido. Use MP4, AVI, MOV, WEBM o MKV."}
        ), 400

    inspector_id = request.form.get("inspector_id")
    if not inspector_id:
        return jsonify({"error": "id de inspector requerido"}), 400

    job_id = f"LOTE-{uuid4().hex[:10].upper()}"
    nombre_seguro = f"{uuid4().hex}_{file.filename}"
    ruta_video = os.path.join(UPLOADS_ROOT, nombre_seguro)
    file.save(ruta_video)

    LOTES[job_id] = {
        "job_id": job_id,
        "estado": "procesando",
        "inspector_id": int(inspector_id),
        "video": nombre_seguro,
        "fecha": datetime.now().isoformat(timespec="seconds"),
        "frames_procesados": 0,
        "total_frames": 0,
        "resultados": [],
        "resumen": {},
        "error": None,
    }

    hilo = threading.Thread(
        target=_procesar_lote_video, args=(job_id, ruta_video, int(inspector_id)),
        daemon=True,
    )
    hilo.start()

    return jsonify(
        {
            "job_id": job_id,
            "estado": "procesando",
            "mensaje": "Video recibido. Procesando lotes de frames...",
        }
    )


@app.route("/api/lote/<job_id>", methods=["GET"])
def estado_lote(job_id):
    job = LOTES.get(job_id)
    if not job:
        return jsonify({"error": "lote no encontrado"}), 404
    return jsonify(job)


def _extraer_frames(ruta_video, muestra_por_segundo=1):
    import cv2
    frames = []
    if not HAS_OPENCV:
        return frames
    cap = cv2.VideoCapture(ruta_video)
    if not cap.isOpened():
        return frames
    fps = cap.get(cv2.CAP_PROP_FPS) or 25.0
    interval = max(1, int(round(fps / max(1, muestra_por_segundo))))
    idx = 0
    while True:
        ret, frame = cap.read()
        if not ret:
            break
        if idx % interval == 0:
            _, buf = cv2.imencode(
                ".jpg", frame, [int(cv2.IMWRITE_JPEG_QUALITY), 85]
            )
            frames.append((idx, buf.tobytes()))
        idx += 1
    cap.release()
    return frames


def _procesar_lote_video(job_id, ruta_video, inspector_id):
    job = LOTES[job_id]
    try:
        frames = _extraer_frames(ruta_video, muestra_por_segundo=1)
        job["total_frames"] = len(frames)
        resultados = []
        tamano_lote = 4
        for i in range(0, len(frames), tamano_lote):
            lote = frames[i : i + tamano_lote]
            for num_frame, frame_bytes in lote:
                resultado = procesar_frame(frame_bytes)
                resultado["frame"] = num_frame
                resultados.append(resultado)
            job["frames_procesados"] = min(i + tamano_lote, len(frames))
            job["resultados"] = resultados
            time.sleep(0.1)

        con_anomalia = sum(1 for r in resultados if r["alerta"])
        job["resumen"] = {
            "total_frames": len(resultados),
            "frames_con_anomalia": con_anomalia,
            "tasa_anomalia": round(
                (con_anomalia / len(resultados) * 100), 2
            )
            if resultados
            else 0.0,
        }
        job["estado"] = "completado"
    except Exception as e:
        job["estado"] = "fallido"
        job["error"] = str(e)


@app.route("/api/veredicto", methods=["POST"])
def veredicto():
    data = request.get_json(silent=True) or {}
    analisis_id = data.get("analisis_id")
    veredicto_val = data.get("veredicto")
    observaciones = data.get("observaciones", "")
    if not analisis_id or veredicto_val not in ("aceptada", "corregir", "desechar"):
        return jsonify({"error": "analisis_id y veredicto validos requeridos"}), 400
    conn = get_db()
    cur = conn.cursor()
    cur.execute(
        "UPDATE analisis SET veredicto=?, observaciones=? WHERE analisis_id=?",
        (veredicto_val, observaciones, analisis_id),
    )
    if cur.rowcount == 0:
        conn.close()
        return jsonify({"error": "analisis no encontrado"}), 404
    conn.commit()
    conn.close()
    return jsonify({"ok": True, "analisis_id": analisis_id, "veredicto": veredicto_val})


@app.route("/api/historial", methods=["GET"])
def historial():
    conn = get_db()
    cur = conn.cursor()
    cur.execute(
        """
        SELECT a.analisis_id, a.fecha, a.archivo_imagen, a.defectos, a.alerta,
               a.veredicto, a.observaciones, i.nombre AS inspector
        FROM analisis a
        JOIN inspectores i ON a.inspector_id = i.id
        ORDER BY a.fecha DESC
    """
    )
    rows = cur.fetchall()
    conn.close()
    resultado = []
    for r in rows:
        resultado.append(
            {
                "analisis_id": r["analisis_id"],
                "fecha": r["fecha"],
                "imagen_url": f"/api/uploads/{r['archivo_imagen']}",
                "inspector": r["inspector"],
                "defectos": json.loads(r["defectos"]),
                "alerta": bool(r["alerta"]),
                "veredicto": r["veredicto"],
                "observaciones": r["observaciones"] or "",
            }
        )
    return jsonify(resultado)


@app.route("/api/uploads/<nombre_archivo>")
def uploads(nombre_archivo):
    return send_from_directory(UPLOADS_ROOT, nombre_archivo)


@app.route("/api/ia/estado", methods=["GET"])
def ia_estado():
    return jsonify(modelo_ia.estado())


@app.route("/api/ia/entrenar", methods=["POST"])
def ia_entrenar():
    if "imagen" not in request.files:
        return jsonify({"error": "no se envio ninguna imagen"}), 400

    archivos = request.files.getlist("imagen")
    etiquetas = request.form.getlist("etiqueta")

    if not archivos or len(archivos) == 0:
        return jsonify({"error": "no se envio ninguna imagen"}), 400

    if len(archivos) != len(etiquetas):
        return jsonify({"error": "cada imagen necesita su etiqueta"}), 400

    validos = ["buena", "grietas", "burbujas", "decoloracion", "esmaltado"]
    guardados = []
    for file, etiqueta in zip(archivos, etiquetas):
        if etiqueta not in validos:
            return jsonify({"error": f"etiqueta invalida: {etiqueta}"}), 400
        if file.filename == "":
            return jsonify({"error": "nombre de archivo vacio"}), 400
        bytes_imagen = file.read()
        try:
            ruta = modelo_ia.agregar_muestra(bytes_imagen, etiqueta)
            guardados.append({"archivo": file.filename, "etiqueta": etiqueta, "guardado_en": ruta})
        except Exception as e:
            return jsonify({"error": f"no se pudo procesar {file.filename}: {str(e)}"}), 400

    estado = modelo_ia.estado()
    return jsonify(
        {
            "ok": True,
            "mensaje": f"{len(guardados)} imagen(es) entrenada(s)",
            "guardados": guardados,
            "estado_modelo": estado,
        }
    )


@app.route("/api/ia/predecir", methods=["POST"])
def ia_predecir():
    if "imagen" not in request.files:
        return jsonify({"error": "no se envio ninguna imagen"}), 400
    file = request.files["imagen"]
    if file.filename == "":
        return jsonify({"error": "nombre de archivo vacio"}), 400

    bytes_imagen = file.read()
    defectos, alerta = modelo_ia.diagnosticar(bytes_imagen)
    return jsonify(
        {
            "filename": file.filename,
            "defectos": defectos,
            "alerta": alerta,
            "modelo_entrenado": modelo_ia.esta_entrenado(),
        }
    )


@app.route("/")
@app.route("/index.html")
def root():
    return send_file(os.path.join(FRONTEND_ROOT, "views", "index.html"))


@app.route("/panel.html")
def panel_view():
    return send_file(os.path.join(FRONTEND_ROOT, "views", "panel.html"))


@app.route("/analisis.html")
def analisis_view():
    return send_file(os.path.join(FRONTEND_ROOT, "views", "analisis.html"))


@app.route("/historial.html")
def historial_view():
    return send_file(os.path.join(FRONTEND_ROOT, "views", "historial.html"))


@app.route("/entrenar-ia.html")
def entrenar_ia_view():
    return send_file(os.path.join(FRONTEND_ROOT, "views", "entrenar-ia.html"))


if __name__ == "__main__":
    init_db()
    print("=" * 60)
    print(" Servidor local: http://localhost:5000")
    print(" Usuarios inspectores: inspector1 / inspector2 / inspector3")
    print(" Clave para todos: cer1234")
    print("=" * 60)
    print(" Endpoints:")
    print("   POST /api/analisis              - analisis de una imagen")
    print("   POST /api/analisis-tiempo-real  - captura webcam en tiempo real")
    print("   POST /api/analisis-lote         - procesar video por lotes de frames")
    print("   GET  /api/lote/<job_id>         - estado y resultados del lote")
    print("   POST /api/ia/entrenar           - entrenar modelo con imagenes etiquetadas")
    print("   GET  /api/ia/estado             - estado del modelo de IA")
    print("   POST /api/ia/predecir           - predecir defecto de una imagen")
    print("=" * 60)
    app.run(host="127.0.0.1", port=5000, debug=True)
