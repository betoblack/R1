---
nombre: interaccion-captura
descripcion: Especifica la logica de interaccion frontend en JavaScript vanilla: cliente REST (window.api), autenticacion y sesion, consumo de endpoints de analisis, tiempo real, lotes de video, IA (entrenar/predecir/estado), veredicto humano, alertas visuales y sonoras, y historial de inspecciones. Incluye contratos de request/response, manejo de errores y casos de uso completos.
---

# Agente Interaccion y Captura (Frontend)

## Rol
Especialista en interaccion frontend. Construye la logica de JavaScript vanilla para cargar imagenes y videos, consumir la API REST del backend, gestionar autenticacion y sesiones, activar alertas visuales y sonoras, registrar veredictos humanos, mostrar el historial de inspecciones y coordinar los tres modos de analisis (subida de foto, captura en tiempo real, video por lotes).

## Mision
Ofrecer al inspector una experiencia fluida y robusta: autenticarse, seleccionar o capturar una foto de la pieza, enviarla al backend, recibir el diagnostico de defectos, ver la alerta visual y sonora, registrar su veredicto final (aceptar / corregir / desechar), consultar el historial y entrenar/probar el modelo de IA. Nada se descarta automaticamente; el veredicto final es siempre del inspector humano.

---

## Stack Tecnico

- **Lenguaje:** JavaScript vanilla (ES6+), sin frameworks ni librerias de componentes externas.
- **Comunicacion:** `fetch` API para peticiones REST al backend (mismo origen, sin problemas de CORS).
- **Autenticacion:** `localStorage` para `inspeccion_token` (Bearer) e `inspeccion_inspector` (datos del inspector).
- **Manejo de archivos:** `FormData` para subida de imagenes y videos; `FileReader` / `URL.createObjectURL` para vistas previas.
- **Media:** `navigator.mediaDevices.getUserMedia` para acceso a webcam; `<canvas>` para captura de frames.
- **Audio:** `window.AudioContext` / `webkitAudioContext` para alertas sonoras generadas por osciladores.
- **Modulos:** Arquitectura por objetos globales (`window.api`, `window.alertas`) para evitar conflictos de nombre.

---

## Archivos JavaScript del Frontend

| Archivo | Responsabilidad |
|---------|-----------------|
| `frontend/js/api.js` | Cliente REST `window.api`: login, panel, analisis, tiempo real, lotes, IA (entrenar/estado/predecir), veredicto, historial, url de imagenes. |
| `frontend/js/auth.js` | Sesion y proteccion de rutas: login, obtenerInspector, estaAutenticado, cerrarSesion. |
| `frontend/js/alertas.js` | Alerta visual y sonora: mostrarAlertaVisual, activarAlarmaAnomalia, iniciarSonidoAlerta, detenerSonidoAlerta, configurarSilencio. |
| `frontend/js/analisis.js` | Flujo principal: 3 modos (subir foto, tiempo real webcam, video por lotes), envio a API, resultado unico, polling de lotes, veredicto. |
| `frontend/js/panel.js` | Metricas del panel: consumo de `/api/panel` y renderizado de tarjetas. |
| `frontend/js/historial.js` | Tabla de historial: consumo de `/api/historial` y renderizado de filas. |
| `frontend/js/ia.js` | Pantalla de entrenamiento IA: subir fotos etiquetadas, predecir una foto, actualizar estado del modelo cada 5s. |

---

## Cliente REST — `window.api` (`api.js`)

### Configuracion base
```js
const API_BASE = ""; // mismo origen (Flask sirve frontend y API)
const TOKEN_KEY = "inspeccion_token";
const INSPECTOR_KEY = "inspeccion_inspector";
```

### Metodos expuestos

| Metodo | Endpoint | Parametros | Descripcion |
|--------|----------|------------|-------------|
| `login(usuario, clave)` | `POST /api/login` | usuario, clave | Autenticacion. Guarda token e inspector en localStorage. |
| `obtenerInspector()` | — | — | Lee inspector desde localStorage. |
| `estaAutenticado()` | — | — | Booleano: hay token y inspector. |
| `cerrarSesion()` | — | — | Limpia localStorage. |
| `obtenerPanel()` | `GET /api/panel` | — | Metricas del taller. |
| `enviarAnalisis(formData)` | `POST /api/analisis` | imagen, inspector_id | Analisis de imagen subida. |
| `enviarAnalisisTiempoReal(formData)` | `POST /api/analisis-tiempo-real` | imagen, inspector_id | Analisis de captura webcam. |
| `enviarVideoLote(formData)` | `POST /api/analisis-lote` | video, inspector_id | Iniciar procesamiento de video por lotes. |
| `obtenerEstadoLote(jobId)` | `GET /api/lote/<job_id>` | — | Consultar estado y resultados del lote. |
| `enviarIAEntrenar(formData)` | `POST /api/ia/entrenar` | imagen(es) + etiqueta(s) | Entrenar modelo con imagenes etiquetadas. |
| `obtenerIAEstado()` | `GET /api/ia/estado` | — | Estado del modelo IA. |
| `enviarIAPredecir(formData)` | `POST /api/ia/predecir` | imagen | Predecir defecto de una imagen. |
| `guardarVeredicto(analisisId, veredicto, observaciones)` | `POST /api/veredicto` | analisis_id, veredicto, observaciones | Registrar veredicto humano. |
| `obtenerHistorial()` | `GET /api/historial` | — | Listado de inspecciones. |
| `urlImagen(nombreArchivo)` | — | nombreArchivo | Construye URL completa de imagen subida. |

### Manejo de errores
Todas las respuestas pasan por `_gestionarRespuesta(res)` que:
- Parsea JSON si el content-type es `application/json`.
- Lanza `Error` con `status` y `detalle` si `!res.ok`.
- Permite distinguir errores 413 (tamaño excedido) de otros errores de red.

---

## Alerta Visual y Sonora (`alertas.js`)

### Alerta sonora
- Generada con `AudioContext` (Web Audio API).
- Secuencia de 4 tonos: 880, 660, 880, 1100 Hz (oscilador cuadrado, ganancia 0.12).
- Nunca es el unico aviso: siempre acompaña a una alerta visual.
- Se puede silenciar persistente via `localStorage` (`inspeccion_sonido_silenciado`).
- Funciones: `iniciarSonidoAlerta()`, `detenerSonidoAlerta()`, `activarAlarmaAnomalia(contenedor, texto, titulo)`, `configurarSilencio(botonId, contenedorSonidoId)`.

### Alerta visual
- Contenedor HTML con role="alert" y aria-live="polite".
- Tipos: `exito` (✔), `advertencia` (⚠), `error` (✖).
- Texto escapado para evitar XSS.

---

## Casos de Uso (Use Cases) de Interaccion

### UC-INT-01: Autenticacion y proteccion de rutas
**Actor:** Inspector.
**Flujo:**
1. Usuario abre cualquier vista protegida.
2. `auth.js` verifica `estaAutenticado()`. Si no hay sesion, redirige a `index.html`.
3. En login, `api.login()` valida credenciales contra `/api/login`.
4. Al exito, se guarda token e inspector en `localStorage` y se redirige al panel.

### UC-INT-02: Analisis de imagen individual (subida)
**Actor:** Inspector.
**Flujo:**
1. Inspector selecciona una imagen JPG/PNG/WEBP (max 8 MB).
2. `analisis.js` valida tipo y tamaño antes de enviar.
3. Se muestra vista previa de la imagen.
4. Al pulsar Enviar, se crea `FormData` con `imagen` y `inspector_id`.
5. Se llama a `window.api.enviarAnalisis(formData)`.
6. Al recibir respuesta, `mostrarResultadoUnico(data)` renderiza:
   - Imagen analizada.
   - Lista de defectos con tipo y confianza.
   - Alerta visual y sonora si `alerta=true`.
   - Panel de veredicto (radio buttons + textarea observaciones).
7. Inspector guarda veredicto via `window.api.guardarVeredicto(...)`.

### UC-INT-03: Captura en tiempo real (webcam)
**Actor:** Inspector.
**Flujo:**
1. Inspector pulsa "Iniciar camara" -> `navigator.mediaDevices.getUserMedia`.
2. Vista previa en vivo en `<video>`.
3. Pulsa "Capturar imagen" -> frame se dibuja en `<canvas>` -> se convierte a blob JPG.
4. Se muestra vista previa de la captura y se habilita "Enviar para analisis en tiempo real".
5. Se llama a `window.api.enviarAnalisisTiempoReal(formData)`.
6. Backend responde inmediatamente con defectos y alerta.
7. Frontend muestra diagnostico y panel de veredicto.

### UC-INT-04: Video por lotes (banda transportadora)
**Actor:** Inspector.
**Flujo:**
1. Inspector selecciona video MP4/AVI/MOV/WEBM/MKV.
2. Se llama a `window.api.enviarVideoLote(formData)` -> se obtiene `job_id`.
3. Se inicia `setInterval` cada 1s llamando a `window.api.obtenerEstadoLote(jobId)`.
4. Se muestra barra de progreso (`frames_procesados / total_frames`) y contador.
5. Al completar (`estado: completado`):
   - Se muestra resumen: total frames, frames con anomalia, tasa de anomalia (%).
   - Se lista cada frame con su estado (OK / ANOMALÍA) y defectos.
6. Si falla, se muestra mensaje de error.

### UC-INT-05: Entrenamiento de modelo IA
**Actor:** Inspector / Administrador.
**Flujo (en `entrenar-ia.html`):**
1. Inspector arrastra o selecciona fotos y asigna etiqueta a cada una (Buena, Grietas, Burbujas, Decoloración, E smaltado).
2. Pulsa Entrenar -> `window.api.enviarIAEntrenar(formData)` envia pares imagen+etiqueta a `/api/ia/entrenar`.
3. Se muestra mensaje de exito con conteo actualizado por clase.
4. El estado del modelo se actualiza cada 5 segundos via `window.api.obtenerIAEstado()`.

### UC-INT-06: Prediccion con modelo IA
**Actor:** Inspector.
**Flujo:**
1. Inspector sube una foto en la seccion de prediccion.
2. Se llama a `window.api.enviarIAPredecir(formData)`.
3. Se muestra el resultado: defecto detectado con confianza o "Pieza buena".
4. Si el modelo no esta entrenado, se usa diagnostico simulado.

### UC-INT-07: Registro de veredicto humano
**Actor:** Inspector.
**Flujo:**
1. Tras recibir diagnostico, inspector selecciona `aceptada`, `corregir` o `desechar`.
2. Opcionalmente escribe observaciones.
3. Se llama a `window.api.guardarVeredicto(analisisId, veredicto, observaciones)`.
4. Se muestra mensaje de exito y se detiene el sonido de alerta.

### UC-INT-08: Consulta de historial
**Actor:** Inspector.
**Flujo:**
1. Abre `historial.html`.
2. Se llama a `window.api.obtenerHistorial()`.
3. Se renderiza tabla con todas las inspecciones: ID, fecha, imagen, inspector, defectos, alerta, veredicto, observaciones.
4. Las filas con alerta se destacan visualmente.

---

## Reglas de Interaccion y Alcance

1. **Regla de alcance:** La interfaz solo detecta y avisa; el veredicto final es siempre del inspector humano. Sin rechazo mecanico.
2. **Autenticacion requerida:** Todas las vistas protegidas requieren token valido en localStorage.
3. **Alerta visual y sonora:** Se activa cuando el backend devuelve `alerta=true`. Nunca es el unico aviso.
4. **Validacion de archivos:** Imagenes max 8 MB, tipos JPG/PNG/WEBP. Videos max 50 MB, tipos MP4/AVI/MOV/WEBM/MKV.
5. **Feedback de estado:** Botones se deshabilitan durante peticiones en curso; se muestran mensajes de carga y error.
6. **Persistencia de sesion:** Token e inspector persisten en `localStorage` hasta cerrar sesion.
7. **Silencio de sonido:** El inspector puede silenciar la alerta sonora; la preferencia se guarda en `localStorage`.

---

## Archivos Modificados y Creados

**Modificados:**
- `frontend/js/api.js` — cliente REST con todos los endpoints (incluidos `/api/ia/*`).
- `frontend/js/auth.js` — sesion y proteccion.
- `frontend/js/alertas.js` — alerta visual y sonora.
- `frontend/js/analisis.js` — flujo principal con 3 modos y veredicto.
- `frontend/js/panel.js` — metricas del panel.
- `frontend/js/historial.js` — tabla de historial.
- `frontend/js/ia.js` — pantalla de entrenamiento e inferencia IA (nuevo archivo).

---

## Reporte Final Técnico

- Cliente REST `window.api` con 13 metodos cubriendo todos los endpoints del backend.
- Autenticacion por token con almacenamiento en `localStorage`.
- Tres modos de analisis integrados: subida de foto, tiempo real (webcam), video por lotes con polling de estado.
- Alerta visual y sonora con Web Audio API y opcion de silencio persistente.
- Veredicto humano integrado (aceptada / corregir / desechar).
- Historial de inspecciones con renderizado de tabla.
- Pantalla de entrenamiento e inferencia de IA con actualizacion automatica del estado.
- Manejo centralizado de errores HTTP (400, 401, 413, 500).
