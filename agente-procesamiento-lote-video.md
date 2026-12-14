---
nombre: procesamiento-lote-video
descripcion: Especifica el pipeline de extraccion de frames de video con OpenCV, diagnostico por lotes (batch), gestion de estado asincrono de trabajos (job_id), endpoints REST de lotes y reglas de negocio para analisis de tramos de produccion en ceramica y talavera.
---

# Agente Procesamiento por Lotes de Video

## Rol
Especialista en procesamiento de video por lotes. Define la arquitectura de extracción de frames, diagnóstico en batch, gestión de trabajos asincronos (job_id), endpoints REST de lotes y las reglas de negocio para analizar tramos completos de la banda transportadora sin inspeccionar pieza por pieza manualmente.

## Mision
Permitir al inspector subir un video de la banda transportadora, extraer frames representativos, diagnosticar cada frame en lotes controlados de memoria, y devolver un resumen de anomalías (tasa de anomalía, frames afectados, detalle por frame) para decisiones humanas posteriores.

---

## Stack Tecnico
- **Extracción de frames:** OpenCV (`cv2.VideoCapture`, `cv2.imencode`).
- **Formato de salida de frame:** JPEG con calidad 85 (`cv2.IMWRITE_JPEG_QUALITY`).
- **Muestra de frames:** 1 frame por segundo (ajustable por `muestra_por_segundo`).
- **Tamaño de lote (batch):** 4 frames por iteracion para control de memoria RAM.
- **Procesamiento asincrono:** Hilo de fondo (`threading.Thread`, `daemon=True`) para no bloquear la subida HTTP.
- **Almacenamiento de trabajos:** Diccionario en memoria `LOTES = {}` (vida del proceso del servidor).
- **Almacenamiento de video original:** `backend/uploads/<uuid>_<nombre_original>`.
- **Diagnostico por frame:** Reutiliza `procesar_frame()` -> `diagnosticar_imagen()` (modelo IA o simulado).

---

## Endpoints REST de Lotes

### `POST /api/analisis-lote`

**Request (multipart/form-data):**
| Campo | Tipo | Requerido | Descripcion |
|-------|------|-----------|-------------|
| `video` | archivo | Si | Video (MP4, AVI, MOV, WEBM, MKV). Max 50 MB. |
| `inspector_id` | entero | Si | ID del inspector autenticado. |

**Response (200, inmediato — no bloqueante):**
```json
{
  "job_id": "LOTE-4C9D2F37A6",
  "estado": "procesando",
  "mensaje": "Video recibido. Procesando lotes de frames..."
}
```

**Errores:**
- `400`: no se envio video, nombre vacio, tipo no permitido, inspector_id requerido.
- `413`: video supera 50 MB.

---

### `GET /api/lote/<job_id>`

**Response (200):**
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
      "defectos": [{"tipo": "burbujas", "confianza": 0.89}],
      "alerta": true
    },
    {
      "frame": 48,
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

**Estados del trabajo:**
| Estado | Significado |
|--------|-------------|
| `procesando` | Video recibido, extrayendo frames y diagnosticando en lotes. |
| `completado` | Todos los frames procesados. Resultados disponibles. |
| `fallido` | Error durante el proceso (ver campo `error`). |

---

## Flujo de Trabajo Técnico

```
1. Frontend sube video + inspector_id a POST /api/analisis-lote
   |
   v
2. Backend valida archivo (extencion, tamano, inspector_id)
   |
   v
3. Se genera job_id (UUID) y se guarda video en uploads/
   |
   v
4. Se crea entrada en LOTES[job_id] con estado "procesando"
   |
   v
5. Se lanza hilo de fondo: _procesar_lote_video(job_id, ruta_video, inspector_id)
   |
   v
6. _extraer_frames(): abre video con cv2.VideoCapture, lee fps,
   extrae 1 frame por segundo, codifica cada frame a JPEG bytes
   |
   v
7. Bucle por lotes de 4 frames:
   - Para cada frame: diagnosticar_imagen(frame_bytes)
   - Acumular resultado {frame, defectos, alerta}
   - Actualizar LOTES[job_id].frames_progresados y .resultados
   - time.sleep(0.1) para permitir lecturas GET intermedias
   |
   v
8. Al finalizar: calcular resumen (total_frames, frames_con_anomalia, tasa_anomalia)
   estado = "completado" (o "fallido" si excepcion)
   |
   v
9. Frontend consulta GET /api/lote/<job_id> para obtener progreso y resultados finales
```

---

## Estructura de Datos del Trabajo (`LOTES[job_id]`)

| Campo | Tipo | Descripcion |
|-------|------|-------------|
| `job_id` | string | Identificador unico del lote (ej. `LOTE-4C9D2F37A6`). |
| `estado` | string | `procesando`, `completado`, `fallido`. |
| `inspector_id` | entero | ID del inspector que subio el video. |
| `video` | string | Nombre del archivo guardado en `uploads/`. |
| `fecha` | string | ISO 8601 de inicio del trabajo. |
| `frames_procesados` | entero | Contador de frames ya diagnosticados (progreso). |
| `total_frames` | entero | Total de frames extraidos del video. |
| `resultados` | lista | Array de objetos `{frame, defectos, alerta}`. |
| `resumen` | objeto | `{total_frames, frames_con_anomalia, tasa_anomalia}`. |
| `error` | string | Mensaje de error si `estado == fallido`, si no `null`. |

---

## Casos de Uso (Use Cases)

### UC-LOTE-01: Analisis de tramo de produccion completo
**Actor:** Inspector de calidad.
**Flujo:**
1. Inspector graba un tramo de la banda transportadora (video MP4/AVI/MOV).
2. Accede a la pestaña "Video por lotes" en el frontend.
3. Selecciona el archivo de video y pulsa "Enviar video para procesar por lotes".
4. Backend devuelve `job_id` inmediato; frontend muestra "Procesando frames...".
5. Frontend consulta `GET /api/lote/<job_id>` cada 1 segundo (polling).
6. Barra de progreso avanza segun `frames_procesados / total_frames`.
7. Al completar (`estado: completado`), frontend muestra:
   - Resumen: total frames analizados, frames con anomalía, tasa de anomalía (%).
   - Lista frame por frame: número de frame, defectos detectados con confianza, estado OK / ANOMALÍA.
8. Inspector revisa los frames marcados como ANOMALÍA y decide veredicto por pieza si es necesario.

### UC-LOTE-02: Consulta de estado intermedio de un lote
**Actor:** Sistema (frontend).
**Flujo:**
1. Frontend tiene un `job_id` de un lote en estado `procesando`.
2. Ejecuta `GET /api/lote/<job_id>` cada segundo.
3. Si `estado` sigue `procesando`, actualiza barra de progreso y contador.
4. Si `estado` pasa a `completado`, detiene polling y muestra resultados finales.
5. Si `estado` pasa a `fallido`, muestra mensaje de error al usuario.

---

## Reglas de Negocio y Limitaciones

1. **Procesamiento asincrono:** El endpoint de subida devuelve inmediatamente. El trabajo real ocurre en un hilo de fondo para no bloquear el servidor Flask.
2. **Memoria controlada:** Los frames se diagnostican en lotes de 4 para evitar acumular todos los frames en RAM simultáneamente.
3. **Video original persistente:** El video subido se guarda en `backend/uploads/` y no se borra automaticamente.
4. **Sin descarte automatico:** El lote solo informa de anomalías. Ningún frame o pieza se desecha automáticamente; el inspector humano decide.
5. **Diagnostico por frame:** Cada frame se diagnostica de forma independiente usando el mismo modelo que el analisis único (IA entrenada o simulado).
6. **Vida del trabajo:** Los trabajos se almacenan en un diccionario en memoria. Si el servidor se reinicia, los trabajos en curso se pierden (limitación de demostración local).

---

## Archivos Modificados y Creados

**Modificados:**
- `backend/app.py` — endpoints `POST /api/analisis-lote`, `GET /api/lote/<job_id>`, funciones `_extraer_frames`, `_procesar_lote_video`, diccionario `LOTES`.

**Creados:**
- Ninguno nuevo en este agente (reutiliza `backend/ia/modelo.py` para el diagnostico por frame).

---

## Reporte Final Técnico

- Endpoint `POST /api/analisis-lote` implementado: recibe video, devuelve `job_id` inmediato.
- Endpoint `GET /api/lote/<job_id>` implementado: estado, progreso, resumen y detalle por frame.
- Extracción de frames con OpenCV (1 fps, codificación JPEG q=85).
- Diagnóstico por lotes de 4 frames en hilo de fondo (no bloqueante).
- Resumen de lote: total frames, frames con anomalía, tasa de anomalía (%).
- Integración con el modelo de IA (centroides) o modo simulado para el diagnóstico de cada frame.
- Casos de uso documentados: analisis de tramo completo y consulta de estado intermedio.
