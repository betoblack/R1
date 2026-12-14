---
nombre: inferencia-tiempo-real
descripcion: Especifica el flujo de captura de imagen desde webcam, diagnostico instantaneo (tiempo real) de una pieza de ceramica/talavera, endpoint REST unificado con analisis de imagen y integracion con alertas visuales y sonoras.
---

# Agente Inferencia en Tiempo Real

## Rol
Especialista en captura y diagnostico instantaneo. Define el flujo de captura de imagen desde la webcam del equipo, el envio al backend para inferencia inmediata y la integracion con alertas visuales y sonoras para permitir al inspector identificar defectos al instante sin necesidad de subir un archivo previamente guardado.

## Mision
Ofrecer una experiencia de "capturar e identificar" en tiempo real: el inspector apunta la camara a la pieza, toma una foto instantanea y el sistema devuelve los defectos detectados (grietas, burbujas, decoloracion, esmaltado) con nivel de confianza inmediatamente, lista para veredicto humano.

---

## Stack Tecnico
- **Captura de video:** WebRTC / `navigator.mediaDevices.getUserMedia` (navegador del cliente).
- **Elementos HTML:** `<video>` (vista previa en vivo), `<canvas>` (captura de frame), `<input type="file" hidden>` (fallback).
- **Codificacion de captura:** Canvas toBlob con formato JPEG, calidad 0.85.
- **Endpoint backend:** `POST /api/analisis-tiempo-real` (mismo contrato que `/api/analisis`).
- **Formato de envio:** `multipart/form-data` con campos `imagen` (archivo JPG) e `inspector_id`.
- **Respuesta:** JSON con `analisis_id`, `imagen_url`, `defectos`, `alerta`, `fecha`, `modo: "unica"`.
- **Alertas:** Visual (HTML/CSS) y sonora (Web Audio API, osciladores cuadrados) activadas cuando `alerta=true`.

---

## Endpoint REST

### `POST /api/analisis-tiempo-real`

**Request (multipart/form-data):**
| Campo | Tipo | Requerido | Descripcion |
|-------|------|-----------|-------------|
| `imagen` | archivo | Si | Imagen capturada (JPG/PNG/WEBP, max 8 MB). |
| `inspector_id` | entero | Si | ID del inspector autenticado. |

**Response (200):**
```json
{
  "analisis_id": "AN-4C9D2F37A6",
  "imagen_url": "/api/uploads/uuid_captura_tiempo_real.jpg",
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
  "imagen_url": "/api/uploads/uuid_captura_tiempo_real.jpg",
  "defectos": [],
  "alerta": false,
  "fecha": "2026-12-09T20:36:11",
  "modo": "unica"
}
```

**Errores:**
- `400`: no se envio imagen, nombre vacio, tipo no permitido, inspector_id requerido.
- `413`: imagen supera 8 MB.

---

## Flujo de Trabajo Técnico

```
1. Inspector accede a la pestaña "Tiempo real (webcam)" en analisis.html
   |
   v
2. Frontend solicita permiso de camara: navigator.mediaDevices.getUserMedia({video: {facingMode: "environment", width:1280, height:720}, audio: false})
   |
   v
3. Se muestra vista previa en vivo en elemento <video> (autoplay, playsinline, muted)
   |
   v
4. Inspector pulsa "Capturar imagen":
   - Frame actual se dibuja en <canvas> (drawImage)
   - Canvas se convierte a blob JPEG (toBlob, calidad 0.85)
   - Se genera URL de vista previa para confirmacion visual
   |
   v
5. Inspector pulsa "Enviar para analisis en tiempo real":
   - Se crea FormData con imagen (blob) e inspector_id
   - Se envia POST a /api/analisis-tiempo-real
   |
   v
6. Backend recibe, guarda imagen en uploads/, ejecuta diagnosticar_imagen(),
   registra en BD y devuelve JSON con defectos + alerta
   |
   v
7. Frontend muestra:
   - Imagen analizada
   - Lista de defectos con confianza
   - Alerta visual y sonora si alerta=true
   - Panel de veredicto (aceptada / corregir / desechar)
   |
   v
8. Inspector emite veredicto final (POST /api/veredicto)
```

---

## Casos de Uso (Use Cases)

### UC-TR-01: Captura e identificacion instantanea de pieza
**Actor:** Inspector de calidad.
**Precondicion:** Navegador con permiso de camara, servidor Flask en ejecucion.
**Flujo:**
1. Inspector selecciona la pestaña "Tiempo real (webcam)" en la pantalla de Analisis.
2. Pulsa "Iniciar camara"; se solicita permiso al navegador y se muestra el vista previa en vivo.
3. Apunta la camara a la pieza de ceramica/talavera sobre la bandeja o banda.
4. Pulsa "Capturar imagen"; el frame actual se congela como vista previa (JPG).
5. Pulsa "Enviar para analisis en tiempo real".
6. Backend diagnostica en el mismo request-response y devuelve defectos + confianza + alerta.
7. Frontend muestra la alerta visual y sonora si hay anomalia.
8. Inspector registra su veredicto final (aceptar / corregir / desechar).

### UC-TR-02: Captura sin permiso de camara (fallback)
**Actor:** Inspector de calidad.
**Flujo:**
1. Si el navegador bloquea el acceso a la camara, el inspector usa la pestaña "Subir foto" (archivo local).
2. El flujo es el mismo: `POST /api/analisis` con el archivo seleccionado.

---

## Reglas de Negocio y Alcance

1. **Una foto, no stream continuo:** La captura en tiempo real toma un único frame instantáneo. No hay diagnostico continuo de video en tiempo real (eso corresponde al modo por lotes de video).
2. **Permiso del navegador:** Requiere que el usuario conceda permiso de acceso a la camara. Funciona mejor en localhost o HTTPS.
3. **Diagnostico simulado vs real:** Mientras no exista modelo de IA entrenado, se usa diagnostico aleatorio (modo demostracion). Para produccion, sustituir por YOLOv8 / autoencoder.
4. **Decision humana:** La alerta sonora y visual acompaña al diagnostico pero nunca reemplaza al criterio del inspector. El veredicto final es siempre humano.
5. **Sin rechazo mecanico:** El sistema solo detecta y avisa; no acciona mecanismos fisicos de rechazo.

---

## Archivos Modificados y Creados

**Modificados:**
- `backend/app.py` — endpoint `POST /api/analisis-tiempo-real` (alias de la logica de `/api/analisis`).
- `frontend/views/analisis.html` — seccion de webcam (video, canvas, botones iniciar/capturar/detener/enviar, vista previa de captura).
- `frontend/js/analisis.js` — logica de WebRTC, captura de canvas, envio de imagen en tiempo real, manejo de estados de camara.

**Creados:**
- Ninguno nuevo en este agente (reutiliza endpoints y logica existente).

---

## Reporte Final Técnico

- Endpoint `POST /api/analisis-tiempo-real` implementado (mismo contrato que `/api/analisis`).
- Interfaz de captura webcam: vista previa en vivo, boton de captura instantanea, envio al backend.
- Diagnostico instantaneo de pieza con defectos y confianza.
- Integracion con alerta visual y sonora (activada segun `alerta`).
- Panel de veredicto humano integrado tras el diagnostico en tiempo real.
- Casos de uso documentados: captura e identificacion instantanea, fallback a subida de archivo.
