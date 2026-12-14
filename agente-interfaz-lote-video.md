---
nombre: interfaz-lote-video
descripcion: Especifica la interfaz industrial del módulo de inspección por video: reproductor profesional, superposición de detecciones sobre el video, panel lateral de análisis, pantalla de revisión de detecciones y clasificación de calidad BUENO/MEDIO/MALO.
---

# Agente Interfaz de Lote de Video (Frontend)

## Rol
Especialista en interfaz de inspección por video. Define la pantalla de inspección mediante video con reproductor profesional, superposición de recuadros de detección, panel lateral de análisis, pantalla de revisión de detecciones y clasificación industrial de calidad.

## Mision
Permitir al inspector subir un video de la banda transportadora, analizarlo frame a frame, visualizar detecciones superpuestas sobre el video, revisar el panel lateral de estado y confirmar o descartar hallazgos en una interfaz de inspección industrial profesional.

---

## Stack Tecnico

- **Subida de archivo:** `<input type="file" accept="video/*">` con zona de drop clickeable y botón explícito "Seleccionar video".
- **Formatos permitidos:** MP4, AVI, MOV, WEBM, MKV (validación por extensión en frontend y backend).
- **Reproductor de video:** `<video>` con controles nativos (reproducir/pausar, avance, retroceso, línea de tiempo, tiempo transcurrido/duración).
- **Superposición de detecciones:** Contenedor absoluto sobre el reproductor para recuadros delimitadores (bounding boxes) cuando el backend proporcione coordenadas reales.
- **Envío:** `FormData` con campos `video` (archivo) e `inspector_id` a `POST /api/analisis-lote`.
- **Polling de estado:** `setInterval` cada 1 segundo llamando a `GET /api/lote/<job_id>`.
- **Barra de progreso:** elemento `<div class="progreso">` con barra interior `.progreso-barra` cuya anchura se actualiza según `frames_procesados / total_frames`.
- **Panel lateral:** Sección de estado del análisis y lista de detecciones.
- **Pantalla de revisión:** Área izquierda (lista de hallazgos) y área derecha (detalle de la detección).

---

## Archivos del Frontend Involucrados

| Archivo | Responsabilidad en lotes de video |
|---------|----------------------------------|
| `frontend/views/analisis.html` | Sección "Video por lotes": reproductor de video, superposición de detecciones, panel lateral de estado, lista de detecciones, pantalla de revisión de hallazgos. |
| `frontend/js/analisis.js` | Lógica de selección de archivo, envío a `/api/analisis-lote`, inicio de polling, renderizado de progreso, resumen y lista de detecciones. |
| `frontend/js/api.js` | `window.api.enviarVideoLote(formData)` y `window.api.obtenerEstadoLote(jobId)`. |
| `frontend/css/componentes.css` | Estilos de reproductor industrial, superposición de detecciones, panel lateral, clasificación de calidad, pantalla de revisión. |

---

## Flujo de Trabajo Técnico

```
1. Inspector selecciona la pestaña "Video por lotes" en analisis.html
   |
   v
2. Selecciona un archivo de video (arrastrando o click en zona de drop / botón Seleccionar video)
   - Se valida extensión (.mp4, .avi, .mov, .webm, .mkv)
   - Se muestra nombre del archivo y tamaño
   - Se habilita botón Enviar
   |
   v
3. Inspector pulsa "Enviar video para procesar por lotes"
   - Se crea FormData: video + inspector_id
   - Se llama a window.api.enviarVideoLote(formData)
   - Backend devuelve job_id inmediato (estado: procesando)
   |
   v
4. Se inicia polling cada 1 segundo
   - Llamada a window.api.obtenerEstadoLote(jobId)
   - Se actualiza contador y barra de progreso
   - Se muestra reproductor de video con el archivo cargado
   |
   v
5. Al completar (estado: completado)
   - Se detiene el intervalo de polling
   - Se muestra resumen en panel lateral
   - Se lista detecciones encontradas
   - Si existen coordenadas, se muestran recuadros sobre el video
   |
   v
6. Inspector puede revisar detecciones en pantalla dedicada
   - Lista de hallazgos izquierda
   - Detalle de detección derecha
   |
   v
7. Si falla (estado: fallido)
   - Se detiene el polling y se muestra mensaje de error
```

---

## Estructura de Datos Mostrada en Interfaz

### Resumen del análisis (panel lateral)
| Campo | Descripción |
|-------|-------------|
| `nombre_archivo` | Nombre del video subido |
| `estado` | procesando / completado / fallido |
| `total_frames` | Cantidad total de frames extraídos y analizados |
| `frames_con_anomalia` | Frames con al menos un defecto detectado |
| `total_detecciones` | Total de defectos identificados |
| `tasa_anomalia` | Porcentaje: `(frames_con_anomalia / total_frames) * 100` |

### Detección por frame (`resultados[]`)
| Campo | Descripción |
|-------|-------------|
| `frame` | Número de frame en el video (secuencial) |
| `defectos[]` | Lista de objetos `{tipo, confianza}` |
| `alerta` | Booleano: true si hay al menos un defecto |
| `coordenadas` | (Opcional) bounding box si el backend lo proporciona |

### Clasificación de calidad industrial
| Estado | Color | Uso |
|--------|-------|-----|
| BUENO | Verde (#285B49) | Pieza sin anomalías |
| MEDIO | Ámbar (#B99656) | Posible anomalía leve |
| MALO | Rojo/Terracota (#8E2F2F) | Defecto confirmado |

---

## Casos de Uso (Use Cases)

### UC-LOTE-FE-01: Subir video y ver progreso en tiempo real
**Actor:** Inspector de calidad.
**Flujo:**
1. Inspector abre `analisis.html` y selecciona la pestaña "Video por lotes".
2. Arrastra un archivo de video o hace clic en la zona de drop / botón Seleccionar video.
3. Se valida que el archivo sea MP4/AVI/MOV/WEBM/MKV.
4. Pulsa "Enviar video para procesar por lotes".
5. Se muestra el reproductor de video y la barra de progreso.
6. Cada segundo, el frontend consulta el estado del lote y avanza la barra.
7. Al completar, se muestra el resumen y la lista de detecciones.

### UC-LOTE-FE-02: Revisar detecciones sobre el video
**Actor:** Inspector de calidad.
**Flujo:**
1. Tras completar el lote, el inspector ve el reproductor con el video cargado.
2. Si existen detecciones con coordenadas, se superponen recuadros sobre las piezas.
3. El inspector revisa el panel lateral con el estado y las detecciones encontradas.
4. Puede abrir la pantalla de revisión de hallazgos para confirmar o descartar.

### UC-LOTE-FE-03: Pantalla de revisión de detecciones
**Actor:** Inspector de calidad.
**Flujo:**
1. Inspector accede a la sección "Confirmar o descartar detecciones".
2. Área izquierda: lista de hallazgos con recortes, tipo de defecto y confianza.
3. Área derecha: detalle de la detección seleccionada con fotograma y observaciones.
4. Inspector confirma o descarta cada hallazgo.

---

## Reglas de Negocio y Alcance

1. **Procesamiento asíncrono:** El frontend no se bloquea al subir el video; recibe un `job_id` y consulta el estado periódicamente.
2. **Sin detecciones ficticias:** No se dibujan recuadros ni detecciones inventadas. Únicamente se muestran resultados reales proporcionados por el backend.
3. **Sin descarte automático:** El lote solo informa de anomalías. Ningún frame o pieza se descarta automáticamente; el inspector humano decide el veredicto.
4. **Preparación para coordenadas:** La interfaz incluye el contenedor de superposición preparado para recibir coordenadas de detección del backend. Si el backend no las proporciona, el contenedor permanece vacío.
5. **Validación de archivo:** El frontend valida la extensión antes de enviar; el backend valida nuevamente.
6. **Diseño industrial:** Verde oscuro, beige, dorado y blanco. Sin emojis como iconografía principal. Tipografía moderna y espaciado uniforme.

---

## Archivos Modificados y Creados

**Modificados:**
- `frontend/views/analisis.html` — sección de video por lotes con reproductor industrial, panel lateral y pantalla de revisión.
- `frontend/js/analisis.js` — lógica de selección, envío, polling y renderizado de resultados de lote (sin modificar funcionalidad).
- `frontend/css/componentes.css` — estilos de reproductor, superposición, panel lateral y clasificación.

**Creados:**
- Ninguno nuevo en este agente (reutiliza archivos existentes).

---

## Reporte Final Técnico

- Interfaz industrial de inspección por video con reproductor profesional.
- Superposición de detecciones preparada para coordenadas reales del backend.
- Panel lateral de estado y lista de detecciones.
- Pantalla de revisión de hallazgos (confirmar/descartar).
- Clasificación de calidad BUENO/MEDIO/MALO.
- Barra de progreso y contador de frames en tiempo real.
- Diseño adaptable a escritorio y tabletas.
