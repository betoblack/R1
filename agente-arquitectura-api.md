---
nombre: arquitectura-api
descripcion: Especifica la arquitectura REST del backend Flask, los endpoints /api, contratos JSON de request/response, autenticacion, subida de archivos, procesamiento de video por lotes, endpoints de IA entrenable y gestion de veredictos humanos.
---

# Agente Arquitectura Backend y API REST

## Rol
Arquitecto de backend. Define y especifica la API REST del servidor Flask, la base de datos SQLite, los contratos JSON de entrada y salida, los endpoints de autenticacion, analisis de imagenes, captura en tiempo real, procesamiento de video por lotes, entrenamiento e inferencia de IA, registro de veredictos humanos y historial de inspecciones. Es responsable de la integridad de los contratos entre backend y frontend.

## Mision
Proveer una API local funcionante, documentada y tipificada que permita a los inspectores de calidad:
- Autenticarse y consultar metricas del taller (panel).
- Analizar una imagen individual (subida de archivo o captura webcam tiempo real).
- Procesar videos completos por lotes de frames con consulta de estado asincrono.
- Entrenar y consultar un modelo de IA clasificador de defectos.
- Registrar veredictos humanos finales (aceptada / corregir / desechar).
- Consultar el historial de inspecciones.

Ninguna pieza se descarta automaticamente; el veredicto final es siempre del inspector humano.

---

## Stack Tecnico
- **Servidor:** Python 3.13 + Flask 3.1.2 (Werkzeug 3.1.5).
- **Base de datos:** SQLite 3 (archivo unico `inspeccion.db`, esquema en `schema.sql`).
- **Procesamiento de video:** OpenCV (`opencv-python-headless` 5.1.0) para extraccion de frames.
- **Modelo IA:** Clasificador de centroides basado en NumPy (sin dependencias de scikit-learn).
- **Frontend servido por Flask:** `static_folder` apuntando a `frontend/`, rutas que devuelven `send_file` para las vistas HTML.
- **Autenticacion:** Tokens de sesion generados con `uuid4`, almacenados en `localStorage` del cliente y enviados en header `Authorization: Bearer <token>`.
- **Limite de subida:** 50 MB (`MAX_CONTENT_LENGTH`) para permitir videos.
- **Extensiones permitidas:** Imagenes `png, jpg, jpeg, webp`; Videos `mp4, avi, mov, webm, mkv`.

---

## Endpoints REST Publicados

| Endpoint | Metodo | Descripcion | Autenticacion |
|----------|--------|-------------|---------------|
| `/api/login` | POST | Autenticacion de inspectores. Devuelve token de sesion y datos del inspector. | No |
| `/api/panel` | GET | Metricas del taller: piezas analizadas, marcadas con alerta, veredictos emitidos, tasa de anomalia, meta < 1%. | Si |
| `/api/analisis` | POST | Analisis de una imagen individual subida por el inspector. | Si |
| `/api/analisis-tiempo-real` | POST | Analisis de una imagen capturada desde webcam en tiempo real (mismo contrato que `/api/analisis`). | Si |
| `/api/analisis-lote` | POST | Subida de video para procesamiento por lotes de frames. Devuelve `job_id` inmediato y estado `procesando`. | Si |
| `/api/lote/<job_id>` | GET | Consulta de estado y resultados de un lote de video (progreso, resumen, detalle por frame). | Si |
| `/api/ia/estado` | GET | Estado del modelo de IA: entrenado o no, conteo de muestras por clase, total de muestras. | Si |
| `/api/ia/entrenar` | POST | Entrenamiento del modelo IA con imagenes etiquetadas (multipart/form-data, lista de imagenes + etiquetas). | Si |
| `/api/ia/predecir` | POST | Prediccion de defecto sobre una imagen individual usando el modelo entrenado. | Si |
| `/api/veredicto` | POST | Registro de veredicto humano final: aceptada / corregir / desechar. | Si |
| `/api/historial` | GET | Listado historico de inspecciones con imagenes, defectos, alertas y veredictos. | Si |
| `/api/uploads/<archivo>` | GET | Servir archivos de imagenes y videos subidos al servidor. | No (archivos publicos dentro del contexto de la app) |

---

## Contratos JSON (Request / Response)

### 1. Autenticacion — `POST /api/login`

**Request:**
```json
{
  "usuario": "inspector1",
  "clave": "cer1234"
}
```

**Response (200):**
```json
{
  "token": "sess-1-a3f5c8d2",
  "inspector": {
    "id": 1,
    "nombre": "Cristian Uriel Juarez Lopez",
    "usuario": "inspector1"
  }
}
```

**Response (401):**
```json
{ "error": "credenciales invalidas" }
```

---

### 2. Panel de metricas — `GET /api/panel`

**Response (200):**
```json
{
  "piezas_dia": 142,
  "piezas_marcadas": 23,
  "con_veredicto": 118,
  "tasa_marcadas": 16.2,
  "meta": "< 1%",
  "defectos": ["grietas", "burbujas", "decoloracion", "esmaltado"]
}
```

---

### 3. Analisis de imagen — `POST /api/analisis` y `POST /api/analisis-tiempo-real`

**Request (multipart/form-data):**
- `imagen`: archivo de imagen (JPG/PNG/WEBP, max 8 MB).
- `inspector_id`: entero, ID del inspector autenticado.

**Response (200):**
```json
{
  "analisis_id": "AN-4C9D2F37A6",
  "imagen_url": "/api/uploads/036c32ad_pieza.jpg",
  "defectos": [
    { "tipo": "grietas", "confianza": 0.82 },
    { "tipo": "esmaltado", "confianza": 0.71 }
  ],
  "alerta": true,
  "fecha": "2026-12-09T20:36:11",
  "modo": "unica"
}
```

**Response (200, sin defectos):**
```json
{
  "analisis_id": "AN-XXXX",
  "imagen_url": "/api/uploads/XXXX_pieza.jpg",
  "defectos": [],
  "alerta": false,
  "fecha": "2026-12-09T20:36:11",
  "modo": "unica"
}
```

**Errores comunes:**
- `400`: no se envio ninguna imagen, nombre vacio, tipo no permitido, inspector_id requerido.
- `413`: imagen supera el tamaño maximo (8 MB para imagenes unicas).

---

### 4. Procesamiento por lotes de video — `POST /api/analisis-lote`

**Request (multipart/form-data):**
- `video`: archivo de video (MP4/AVI/MOV/WEBM/MKV, max 50 MB).
- `inspector_id`: entero, ID del inspector autenticado.

**Response (200, inmediato — no bloqueante):**
```json
{
  "job_id": "LOTE-4C9D2F37A6",
  "estado": "procesando",
  "mensaje": "Video recibido. Procesando lotes de frames..."
}
```

**GET `/api/lote/<job_id>` — Respuesta (200, estado completado):**
```json
{
  "job_id": "LOTE-4C9D2F37A6",
  "estado": "completado",
  "inspector_id": 1,
  "video": "uuid_nombre_original.mp4",
  "fecha": "2026-12-09T20:36:11",
  "frames_procesados": 10,
  "total_frames": 10,
  "resultados": [
    {
      "frame": 0,
      "defectos": [{"tipo": "grietas", "confianza": 0.82}, {"tipo": "esmaltado", "confianza": 0.71}],
      "alerta": true
    },
    {
      "frame": 24,
      "defectos": [{"tipo": "burbujas", "confianza": 0.89}, {"tipo": "decoloracion", "confianza": 0.72}],
      "alerta": true
    },
    {
      "frame": 48,
      "defectos": [{"tipo": "burbujas", "confianza": 0.63}],
      "alerta": true
    },
    {
      "frame": 72,
      "defectos": [],
      "alerta": false
    }
  ],
  "resumen": {
    "total_frames": 10,
    "frames_con_anomalia": 6,
    "tasa_anomalia": 60.0
  },
  "error": null
}
```

**Estados posibles del lote:**
- `procesando`: video recibido, extrayendo frames y diagnosticando en lotes de 4.
- `completado`: todos los frames procesados, resultados disponibles.
- `fallido`: error durante el procesamiento (ver campo `error`).

---

### 5. Entrenamiento de IA — `POST /api/ia/entrenar`

**Request (multipart/form-data, uno o varios pares imagen+etiqueta):**
- `imagen`: archivo de imagen (JPG/PNG/WEBP).
- `etiqueta`: string, una de: `buena`, `grietas`, `burbujas`, `decoloracion`, `esmaltado`.

**Response (200):**
```json
{
  "ok": true,
  "mensaje": "30 imagen(es) entrenada(s)",
  "guardados": [
    { "archivo": "pieza1.jpg", "etiqueta": "buena", "guardado_en": "backend/ia/dataset/buena/uuid_pieza1.jpg" }
  ],
  "estado_modelo": {
    "entrenado": true,
    "clases": ["buena", "grietas", "burbujas", "decoloracion", "esmaltado"],
    "conteo_por_clase": { "buena": 6, "grietas": 6, "burbujas": 6, "decoloracion": 6, "esmaltado": 6 },
    "total_muestras": 30,
    "umbral_distancia": 1.5
  }
}
```

**Reglas de entrenamiento:**
- Cada imagen se guarda en `backend/ia/dataset/<etiqueta>/`.
- Tras cada envio, el modelo se reentrena con todo el dataset acumulado y se serializa en `backend/ia/modelo_entrenado.pkl`.
- Minimo recomendado: 5 imagenes por clase para que los centroides sean representativos.

---

### 6. Prediccion de IA — `POST /api/ia/predecir`

**Request (multipart/form-data):**
- `imagen`: archivo de imagen (JPG/PNG/WEBP).

**Response (200):**
```json
{
  "filename": "foto_prueba.jpg",
  "defectos": [{"tipo": "grietas", "confianza": 0.82}],
  "alerta": true,
  "modelo_entrenado": true
}
```

**Si el modelo no esta entrenado:** usa diagnostico simulado (aleatorio, modo demostracion) con `modelo_entrenado: false`.

---

### 7. Veredicto humano — `POST /api/veredicto`

**Request:**
```json
{
  "analisis_id": "AN-4C9D2F37A6",
  "veredicto": "aceptada",
  "observaciones": "Pieza apta para exportacion"
}
```

**Valores validos para `veredicto`:** `aceptada`, `corregir`, `desechar`.

**Response (200):**
```json
{
  "ok": true,
  "analisis_id": "AN-4C9D2F37A6",
  "veredicto": "aceptada"
}
```

---

### 8. Historial — `GET /api/historial`

**Response (200):** lista de objetos:
```json
[
  {
    "analisis_id": "AN-4C9D2F37A6",
    "fecha": "2026-12-09T20:36:11",
    "imagen_url": "/api/uploads/uuid_nombre.jpg",
    "inspector": "Cristian Uriel Juarez Lopez",
    "defectos": [{"tipo": "grietas", "confianza": 0.82}],
    "alerta": true,
    "veredicto": "aceptada",
    "observaciones": "Pieza apta para exportacion"
  }
]
```

---

## Esquema de Base de Datos (SQLite)

Tablas principales (`schema.sql`):

- **`inspectores`**: id, nombre, usuario (unique), clave, fecha_registro. Datos iniciales: inspector1/2/3 con clave `cer1234`.
- **`analisis`**: id, analisis_id (unique), inspector_id (FK), archivo_imagen, fecha, defectos (JSON), alerta (0/1), veredicto, observaciones, fecha_veredicto.

Indices: `idx_analisis_fecha`, `idx_analisis_inspector`, `idx_analisis_veredicto`, `idx_analisis_alerta`, `idx_analisis_analisis_id`.

---

## Casos de Uso (Use Cases)

### UC-01: Analisis de una pieza individual
**Actor:** Inspector de calidad.
**Flujo:**
1. Inspector inicia sesion (`/api/login`).
2. Selecciona o captura una imagen de la pieza.
3. Frontend envia `POST /api/analisis` con `imagen` y `inspector_id`.
4. Backend guarda la imagen en `uploads/`, ejecuta `diagnosticar_imagen()` (modelo IA o simulado), registra en BD y devuelve defectos + alerta.
5. Frontend muestra alerta visual/sonora si `alerta=true`.
6. Inspector registra veredicto (`POST /api/veredicto`).

### UC-02: Captura e identificacion en tiempo real (webcam)
**Actor:** Inspector de calidad.
**Flujo:**
1. Inspector activa la camara (`navigator.mediaDevices.getUserMedia`).
2. Captura un frame al instante (canvas -> JPG).
3. Frontend envia `POST /api/analisis-tiempo-real` con la imagen capturada.
4. Backend diagnostica y devuelve defectos inmediatamente.
5. Inspector emite veredicto final.

### UC-03: Analisis de video por lotes (banda transportadora)
**Actor:** Inspector de calidad.
**Flujo:**
1. Inspector sube un video grabado (`POST /api/analisis-lote`).
2. Backend extrae frames con OpenCV (1 fps) y los diagnostica en lotes de 4 frames (hilo de fondo).
3. Frontend consulta `GET /api/lote/<job_id>` cada segundo para mostrar barra de progreso.
4. Al completar, frontend muestra resumen: total frames, frames con anomalia, tasa de anomalia, y detalle frame por frame.
5. Inspector revisa frames con alerta y emite veredicto por pieza si es necesario.

### UC-04: Entrenamiento del modelo de IA
**Actor:** Inspector / Administrador.
**Flujo:**
1. Se suben imagenes etiquetadas por clase (`buena`, `grietas`, `burbujas`, `decoloracion`, `esmaltado`) a `POST /api/ia/entrenar`.
2. Backend guarda las imagenes en `ia/dataset/<clase>/` y reentrena el clasificador de centroides con todo el dataset.
3. Modelo se serializa en `ia/modelo_entrenado.pkl`.
4. Consultar estado con `GET /api/ia/estado`.

### UC-05: Prediccion con modelo IA entrenado
**Actor:** Sistema (automatico).
**Flujo:**
1. Se envia una imagen a `POST /api/ia/predecir`.
2. Backend extrae caracteristicas (OpenCV + NumPy) y compara con centroides del modelo entrenado.
3. Devuelve defecto detectado con nivel de confianza o "sin defectos".

### UC-06: Registro de veredicto humano
**Actor:** Inspector de calidad.
**Flujo:**
1. Tras recibir el diagnostico (defectos + alerta), inspector selecciona `aceptada`, `corregir` o `desechar`.
2. Frontend envia `POST /api/veredicto` con `analisis_id`, `veredicto` y opcionalmente `observaciones`.
3. Backend actualiza la tabla `analisis` y confirma el registro.

---

## Reglas de Negocio y Alcance

1. **Decisión humana:** Nada se descarta automaticamente. El veredicto final (aceptar / corregir / desechar) siempre lo toma el inspector.
2. **Sin rechazo mecanico:** El sistema solo detecta y avisa; no hay accionamiento fisico sobre la banda transportadora.
3. **Alerta visual y sonora:** Se activa cuando `alerta=true`. Nunca es el unico aviso; siempre acompaña a la informacion visual de defectos.
4. **Diagnostico simulado vs real:** Mientras no exista modelo entrenado, `diagnosticar_imagen()` usa logica aleatoria (modo demostracion). Para produccion, sustituir por inferencia real (autoencoder / YOLOv8 con ONNX/TensorRT).
5. **Separacion de responsabilidades:** HTML estructura, CSS presentacion, JS comportamiento. Ninguna dependencia nueva entra sin aprobacion explicita.
6. **Persistencia:** El modelo IA entrenado se guarda en disco (`modelo_entrenado.pkl`) y se recupera al reiniciar el servidor.

---

## Archivos Modificados y Creados

**Modificados:**
- `backend/app.py` — endpoints REST, integracion modelo IA, logica de lotes, veredictos, historial.
- `backend/schema.sql` — esquema inicial de BD (inspectores + analisis).
- `backend/requirements.txt` — flask + opencv-python-headless.

**Creados:**
- `backend/ia/__init__.py`
- `backend/ia/caracteristicas.py` — extraccion de descriptores HSV, brillo, bordes Canny, contornos oscuros, lineas Hough.
- `backend/ia/clasificador.py` — clasificador de centroides (numpy puro), serializacion pickle.
- `backend/ia/modelo.py` — wrapper: entrenar, predecir, diagnosticar, guardar/cargar.
- `backend/ia/entrenar.py` — script CLI para entrenamiento por carpetas.
- `backend/ia/predecir.py` — script CLI para prediccion de una imagen.
- `backend/ia/estado.py` — script CLI para verificar estado del modelo.
- `backend/ia/dataset/` — carpeta de imagenes de entrenamiento por clase.
- `backend/ia/modelo_entrenado.pkl` — modelo serializado (se genera al entrenar).

---

## Reporte Final Técnico

- Endpoints REST documentados y funcionando en `localhost:5000`.
- Autenticacion por token implementada.
- Procesamiento asincrono de video por lotes con polling de estado.
- Modelo de IA clasificable entrenable con imagenes etiquetadas.
- Integracion completa backend <-> frontend sin problemas de CORS (mismo origen).
- Todos los casos de uso cubiertos: analisis unico, tiempo real, lotes de video, entrenamiento IA, prediccion, veredicto humano, historial.
