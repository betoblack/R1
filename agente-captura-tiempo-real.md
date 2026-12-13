---
nombre: captura-tiempo-real
descripcion: Especifica la interfaz y logica de captura de imagen desde webcam, vista previa en vivo, envio al backend para diagnostico instantaneo (tiempo real), integracion con alertas visuales y sonoras, y panel de veredicto humano para piezas de ceramica y talavera.
---

# Agente Captura en Tiempo Real (Frontend)

## Rol
Especialista en captura de video/webcam y diagnostico instantaneo. Define la interfaz de usuario y la logica de JavaScript para activar la camara del equipo, mostrar el vista previa en vivo, permitir al inspector tomar una foto instantanea de una pieza, enviarla al backend para inferencia inmediata y mostrar el diagnostico de defectos con alertas visuales y sonoras.

## Mision
Habilitar el flujo "tomar una imagen y identificar en tiempo real": el inspector apunta la webcam a la pieza de cerámica/talavera, captura la foto al instante y el sistema devuelve el diagnostico de defectos (grietas, burbujas, decoloracion, esmaltado) con nivel de confianza inmediatamente, integrado con alertas y veredicto humano.

---

## Stack Tecnico
- **API de medios:** `navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: 1280, height: 720 }, audio: false })`.
- **Elementos DOM:** `<video>` (vista previa en vivo, `autoplay playsinline muted`), `<canvas>` (captura de frame, oculto), `<img>` (vista previa de la captura).
- **Codificacion:** `canvas.toBlob(callback, "image/jpeg", 0.85)` para convertir el frame capturado en archivo JPG.
- **Envio:** `FormData` con campos `imagen` (blob JPG) e `inspector_id` a `POST /api/analisis-tiempo-real`.
- **Backend:** Endpoint unificado con `/api/analisis`; devuelve `analisis_id`, `imagen_url`, `defectos`, `alerta`, `fecha`.
- **Alertas:** Visual (`alertas.mostrarAlertaVisual`) y sonora (`alertas.iniciarSonidoAlerta`) activadas cuando `alerta=true`.
- **Veredicto:** Radio buttons (aceptada / corregir / desechar) + textarea de observaciones + `POST /api/veredicto`.

---

## Archivos del Frontend Involucrados

| Archivo | Responsabilidad en tiempo real |
|---------|-------------------------------|
| `frontend/views/analisis.html` | Seccion "Tiempo real (webcam)": contenedor de camara, elemento `<video>`, `<canvas>` oculto, botones Iniciar/Capturar/Detener/Enviar, vista previa de captura, mensajes de error. |
| `frontend/js/analisis.js` | Logica de WebRTC, inicio/detencion de camara, captura de canvas, creacion de blob, envio al backend, renderizado de resultado unico, manejo de estados de camara. |
| `frontend/js/api.js` | `window.api.enviarAnalisisTiempoReal(formData)` y `window.api.urlImagen()`. |
| `frontend/js/alertas.js` | `activarAlarmaAnomalia`, `configurarSilencio`, `mostrarAlertaVisual`. |

---

## Flujo de Trabajo Técnico

```
1. Inspector selecciona la pestaña "Tiempo real (webcam)" en analisis.html
   |
   v
2. Pulsa "Iniciar camara":
   - Se llama a navigator.mediaDevices.getUserMedia(...)
   - streamWebcam se asigna a videoWebcam.srcObject
   - videoWebcam.onloadedmetadata habilita boton Capturar
   - Estado: "Camara activa. Apunte a la pieza y pulse Capturar."
   |
   v
3. Inspector apunta la camara a la pieza y pulsa "Capturar imagen":
   - Se obtiene contexto 2D del canvas
   - canvas.width/height = videoWebcam.videoWidth/Height
   - ctx.drawImage(videoWebcam, 0, 0)
   - canvas.toBlob(blob => {...}, "image/jpeg", 0.85)
   - Se genera URL de vista previa (URL.createObjectURL(blob))
   - Se muestra img-captura y se habilita btn-enviar-captura
   |
   v
4. Inspector pulsa "Enviar para analisis en tiempo real":
   - Se crea FormData: imagen (blob, nombre "captura_tiempo_real.jpg") + inspector_id
   - Se llama a window.api.enviarAnalisisTiempoReal(formData)
   - Boton se deshabilita durante la peticion
   |
   v
5. Backend responde JSON con defectos, alerta, analisis_id, imagen_url, fecha
   |
   v
6. Frontend muestra resultado unico (mostrarResultadoUnico):
   - Imagen analizada con timestamp para evitar cache
   - Lista de defectos con tipo y porcentaje de confianza
   - Si alerta=true: activarAlarmaAnomalia (visual + sonora)
   - Si alerta=false: alerta de exito "Pieza sin defectos detectados"
   - Panel de veredicto habilitado
   |
   v
7. Inspector registra veredicto (aceptada / corregir / desechar)
   |
   v
8. Opcional: pulsa "Detener camara" para liberar el stream (track.stop())
```

---

## Casos de Uso (Use Cases)

### UC-TR-FE-01: Captura e identificacion instantanea
**Actor:** Inspector de calidad.
**Flujo:**
1. Inspector abre `analisis.html` y selecciona la pestaña "Tiempo real (webcam)".
2. Pulsa "Iniciar camara"; el navegador solicita permiso de acceso a la camara.
3. Se muestra el vista previa en vivo en el elemento `<video>`.
4. Inspector enfoca la pieza de cerámica/talavera frente a la camara.
5. Pulsa "Capturar imagen"; el frame actual se congela y se muestra como vista previa JPG.
6. Pulsa "Enviar para analisis en tiempo real".
7. El backend diagnostica inmediatamente y devuelve defectos + confianza + alerta.
8. Frontend muestra la alerta visual y sonora si hay anomalia.
9. Inspector emite su veredicto final (aceptar / corregir / desechar).

### UC-TR-FE-02: Detencion manual de la camara
**Actor:** Inspector.
**Flujo:**
1. Tras capturar y analizar, el inspector pulsa "Detener camara".
2. Se detienen todos los tracks del `streamWebcam` (`track.stop()`).
3. `videoWebcam.srcObject` se limpia.
4. Se resetean los botones y el estado de la interfaz.

### UC-TR-FE-03: Error de acceso a la camara
**Actor:** Inspector.
**Flujo:**
1. Si el navegador deniega el permiso o no hay camara disponible, `getUserMedia` lanza excepcion.
2. Frontend captura el error y muestra mensaje: "No se pudo acceder a la camara: ... (Asegúrese de permitir el acceso y use HTTPS o localhost)."
3. El inspector puede usar la pestaña "Subir foto" como alternativa.

---

## Reglas de Negocio y Alcance

1. **Una foto, no stream continuo:** La captura en tiempo real toma un único frame instantáneo. No hay diagnostico continuo de video (eso corresponde al modo por lotes).
2. **Permiso del navegador:** Requiere que el usuario conceda acceso a la camara. Funciona de forma confiable en `localhost` o `HTTPS`.
3. **Calidad de captura:** JPEG con calidad 0.85, resolucion nativa de la camara (hasta 1280x720 solicitada).
4. **Diagnostico simulado vs real:** Mientras no exista modelo de IA entrenado, se usa diagnostico aleatorio (modo demostracion).
5. **Decision humana:** La alerta sonora y visual acompaña al diagnostico pero nunca reemplaza al criterio del inspector. El veredicto final es siempre humano.
6. **Liberacion de recursos:** Al detener la camara o cambiar de pestaña, se deben detener los tracks de video para no dejar el hardware bloqueado.

---

## Archivos Modificados y Creados

**Modificados:**
- `frontend/views/analisis.html` — seccion de webcam (video, canvas, botones, vista previa de captura, mensajes de error).
- `frontend/js/analisis.js` — logica de captura webcam, envio de imagen en tiempo real, renderizado de resultado, integracion con alertas y veredicto.

**Creados:**
- Ninguno nuevo en este agente (reutiliza archivos existentes).

---

## Reporte Final Técnico

- Interfaz de captura webcam implementada: vista previa en vivo, boton de captura instantanea, envio al backend.
- Diagnostico instantaneo de pieza con defectos y nivel de confianza.
- Integracion con alerta visual y sonora (activada segun `alerta` del backend).
- Panel de veredicto humano integrado tras el diagnostico en tiempo real.
- Manejo de errores de acceso a camara con mensaje informativo.
- Liberacion correcta de recursos de la camara (tracks stop) al detener.
- Casos de uso documentados: captura e identificacion instantanea, detencion manual, error de permiso.
