---
nombre: interfaz-lote-video
descripcion: Especifica la interfaz y logica para subir videos, visualizar el progreso de extraccion y analisis de frames en lotes, consultar el estado asincrono del trabajo (job_id), mostrar el resumen de anomalías y el detalle frame por frame con definicion de defectos y confianza.
---

# Agente Interfaz de Lote de Video (Frontend)

## Rol
Especialista en interfaz de procesamiento por lotes. Define la pantalla y la logica de JavaScript para permitir al inspector subir un video de la banda transportadora, iniciar el procesamiento asincrono, visualizar una barra de progreso en tiempo real mediante polling al backend, y revisar al finalizar el resumen de anomalías (tasa de anomalía, frames afectados) y el detalle de cada frame diagnosticado con sus defectos y niveles de confianza.

## Mision
Permitir al inspector analizar tramos enteros de produccion por lotes: subir un video, ver cuantos frames se procesan, ver cuáles frames tienen anomalia y consultar el resumen final. Nada se descarta automaticamente; el lote solo informa al inspector para que tome la decision final.

---

## Stack Tecnico
- **Subida de archivo:** `<input type="file" accept="video/*">` con zona de drop clickeable y boton explicito "Seleccionar video".
- **Formatos permitidos:** MP4, AVI, MOV, WEBM, MKV (validacion por extension en frontend y backend).
- **Envio:** `FormData` con campos `video` (archivo) e `inspector_id` a `POST /api/analisis-lote`.
- **Polling de estado:** `setInterval` cada 1 segundo llamando a `GET /api/lote/<job_id>`.
- **Barra de progreso:** elemento `<div class="progreso">` con barra interior `.progreso-barra` cuya anchura se actualiza segun `frames_procesados / total_frames`.
- **Resultado final:** contenedor con resumen (total frames, frames con anomalia, tasa de anomalia %) y lista de frames (frame #, badge OK/ANOMALÍA, defectos con confianza).
- **Manejo de estado:** variable `intervaloPolling` para detener el temporizador al completar o fallar.

---

## Archivos del Frontend Involucrados

| Archivo | Responsabilidad en lotes de video |
|---------|----------------------------------|
| `frontend/views/analisis.html` | Seccion "Video por lotes": zona de drop, input file oculto, boton Seleccionar video, boton Enviar, barra de progreso, contador, contenedor de resumen, lista de frames. |
| `frontend/js/analisis.js` | Logica de seleccion de archivo, envio a `/api/analisis-lote`, inicio de polling, renderizado de progreso, renderizado de resumen y lista de frames, manejo de errores. |
| `frontend/js/api.js` | `window.api.enviarVideoLote(formData)` y `window.api.obtenerEstadoLote(jobId)`. |
| `frontend/css/componentes.css` | Estilos de `.zona-drop`, `.progreso`, `.progreso-barra`, `.frame-item`, `.badge`, `.resumen-lote`. |

---

## Flujo de Trabajo Técnico

```
1. Inspector selecciona la pestaña "Video por lotes" en analisis.html
   |
   v
2. Selecciona un archivo de video (arrastrando o click en zona de drop / boton Seleccionar video)
   - Se valida extension (.mp4, .avi, .mov, .webm, .mkv)
   - Se muestra nombre del archivo y tamano en el boton Enviar
   - Se habilita btn-enviar-video
   |
   v
3. Inspector pulsa "Enviar video para procesar por lotes":
   - Se crea FormData: video + inspector_id
   - Se llama a window.api.enviarVideoLote(formData)
   - Backend devuelve job_id inmediato (estado: procesando)
   |
   v
4. Se inicia polling cada 1 segundo:
   - Llamada a window.api.obtenerEstadoLote(jobId)
   - Se actualiza contador: frames_procesados / total_frames
   - Se actualiza barra de progreso: ancho = (procesados / total) * 100%
   - Texto de estado: "Procesando frames en lotes..." / "Procesamiento completado." / "El procesamiento falló."
   |
   v
5. Al completar (estado: completado):
   - Se detiene el intervalo de polling
   - Se muestra contenedor de resultado con resumen y lista de frames
   - Resumen: total frames, frames con anomalia, tasa de anomalia (%)
   - Lista frame por frame: frame #, badge (ANOMALÍA / OK), defectos con confianza
   |
   v
6. Si falla (estado: fallido):
   - Se detiene el polling
   - Se muestra mensaje de error con el motivo
   |
   v
7. Inspector revisa frames con ANOMALÍA y, si desea, emite veredicto por pieza mediante el flujo de analisis unico
```

---

## Estructura de Datos Mostrada en Interfaz

### Resumen del lote
| Campo | Descripcion |
|-------|-------------|
| `total_frames` | Cantidad total de frames extraidos y analizados del video. |
| `frames_con_anomalia` | Frames con al menos un defecto detectado (alerta=true). |
| `tasa_anomalia` | Porcentaje: `(frames_con_anomalia / total_frames) * 100`. |

### Detalle por frame (`resultados[]`)
| Campo | Descripcion |
|-------|-------------|
| `frame` | Numero de frame en el video (secuencial). |
| `defectos[]` | Lista de objetos `{tipo, confianza}` (ej. grietas 82%, esmaltado 71%). |
| `alerta` | Booleano: true si hay al menos un defecto. |

### Estados del trabajo (estado)
| Estado | Significado visual en frontend |
|--------|--------------------------------|
| `procesando` | Barra de progreso activa, texto "Procesando frames en lotes...", boton Enviar deshabilitado. |
| `completado` | Barra al 100%, texto "Procesamiento completado.", se muestra resumen y lista de frames. |
| `fallido` | Texto de error, boton Enviar re-habilitado, mensaje de error al usuario. |

---

## Casos de Uso (Use Cases)

### UC-LOTE-FE-01: Subir video y ver progreso en tiempo real
**Actor:** Inspector de calidad.
**Flujo:**
1. Inspector abre `analisis.html` y selecciona la pestaña "Video por lotes".
2. Arrastra un archivo de video o hace clic en la zona de drop / boton Seleccionar video.
3. Se valida que el archivo sea MP4/AVI/MOV/WEBM/MKV.
4. Pulsa "Enviar video para procesar por lotes".
5. Se muestra la barra de progreso y el contador "0 / 0".
6. Cada segundo, el frontend consulta el estado del lote y avanza la barra.
7. Al completar, se muestra el resumen y el detalle frame por frame.

### UC-LOTE-FE-02: Revisar frames con anomalía
**Actor:** Inspector de calidad.
**Flujo:**
1. Tras completar el lote, el inspector ve la lista de frames.
2. Los frames con `alerta=true` llevan el badge "ANOMALÍA" y listan los defectos detectados con confianza.
3. Los frames sin defectos llevan el badge "OK" y muestran "Sin defectos".
4. El inspector puede identificar en qué momentos de la banda transportadora ocurrieron las anomalías.

### UC-LOTE-FE-03: Error en el procesamiento del lote
**Actor:** Inspector.
**Flujo:**
1. Si el backend falla al procesar el video, el estado pasa a `fallido`.
2. El frontend detiene el polling y muestra el mensaje de error devuelto por el servidor.
3. El inspector puede intentar subir el video nuevamente.

---

## Reglas de Negocio y Alcance

1. **Procesamiento asincrono:** El frontend no se bloquea al subir el video; recibe un `job_id` y consulta el estado periodicamente.
2. **Barra de progreso:** Refleja el progreso real del backend (`frames_procesados / total_frames`).
3. **Sin descarte automatico:** El lote solo informa de anomalías. Ningún frame o pieza se descarta automaticamente; el inspector humano decide el veredicto.
4. **Validacion de archivo:** El frontend valida la extension antes de enviar; el backend valida nuevamente (defensa en profundidad).
5. **Limpieza de estado:** Al cambiar de pestaña o reiniciar el analisis, se detiene cualquier polling activo y se limpian los resultados previos.

---

## Archivos Modificados y Creados

**Modificados:**
- `frontend/views/analisis.html` — seccion de video por lotes (zona de drop, boton, barra de progreso, resumen, lista de frames).
- `frontend/js/analisis.js` — logica de seleccion, envio, polling y renderizado de resultados de lote.

**Creados:**
- Ninguno nuevo en este agente (reutiliza archivos existentes).

---

## Reporte Final Técnico

- Interfaz de subida de video con zona de drop y boton explicito.
- Envio de video a `POST /api/analisis-lote` y recepcion de `job_id`.
- Polling de estado cada 1 segundo via `GET /api/lote/<job_id>`.
- Barra de progreso y contador de frames en tiempo real.
- Resumen final: total frames, frames con anomalia, tasa de anomalia (%).
- Lista frame por frame con estado OK / ANOMALÍA y defectos con confianza.
- Manejo de estados: procesando, completado, fallido.
- Integracion completa con el backend de lotes de video.
