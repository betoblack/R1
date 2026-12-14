---
nombre: diseno-interfaz
descripcion: Especifica el sistema de diseno del frontend: paleta verde oscuro, beige y dorado, tokens CSS, componentes base, animaciones locales, estructura de vistas HTML5 semantica y reglas de diseno para pantallas de login, panel con barra lateral, analisis (subida, tiempo real, lotes de video con reproductor industrial), historial y pantalla de entrenamiento de IA.
---

# Agente Diseno de Interfaz (Frontend)

## Rol
Especialista en diseño de interfaz y experiencia de usuario (UI/UX). Define la paleta profesional verde oscuro, beige y dorado, los tokens CSS, los componentes base reutilizables, las animaciones locales y la estructura de todas las vistas HTML5 semanticas. Es responsable de la coherencia visual, accesibilidad y fidelidad al diseno profesional aprobado.

## Mision
Garantizar una interfaz profesional, coherente y accesible para los inspectores de calidad, con estados de carga, vacio y error amigables, tipografia moderna, y soporte para analisis de piezas, captura en tiempo real, video por lotes, historial y entrenamiento del modelo de IA.

## Stack Tecnico y Diseno
- **HTML5:** Semantico, sin frameworks de componentes externos.
- **CSS3:** Variables CSS (tokens), Flexbox, CSS Grid, animaciones locales (`animate.css` como archivo local, sin dependencias de red).
- **JavaScript:** Vanilla ES6+, `fetch` para consumo de API REST.
- **Paleta profesional (gestion de ceramica):**
  - Verde oscuro (primario): `#123D32`
  - Verde secundario: `#285B49`
  - Verde de aprobacion: `#23834B`
  - Dorado (acento): `#B99656`
  - Beige (fondo): `#F7F3EC`
  - Blanco (superficie): `#FFFFFF`
  - Texto principal: `#292D2B`

## Tokens CSS (`frontend/css/tokens.css`)
Variables globales definidas en `:root`:
- `--color-primario`: `#123D32` (verde oscuro - barra superior, botones principales)
- `--color-primario-oscuro`: `#0E3228` (hover)
- `--color-secundario`: `#285B49` (verde medio)
- `--color-secundario-oscuro`: `#1E4A3B` (hover secundario)
- `--color-aprobacion`: `#23834B` (verde de aprobacion)
- `--color-acento`: `#B99656` (dorado - resaltados, iconos)
- `--color-fondo`: `#F7F3EC` (crema beige - fondo pagina)
- `--color-superficie`: `#FFFFFF` (tarjetas, paneles)
- `--color-superficie-hover`: `#F1E9DA`
- `--color-borde`: `#D9CAB3` (bordes sutiles)
- `--color-texto`: `#292D2B` (texto principal)
- `--color-texto-suave`: `#5A5A5A` (texto secundario)
- `--color-texto-inverso`: `#FFFFFF` (texto sobre fondos oscuros)
- `--color-correcta`: `#285B49` (estado OK / pieza correcta)
- `--color-sospechosa`: `#B99656` (estado posible anomalia)
- `--color-defecto`: `#123D32` (estado defecto confirmado)
- `--color-error`: `#8E2F2F` (mensajes de error)

## Componentes Base (`frontend/css/componentes.css`)
- `.navbar`: barra superior verde oscuro con marca y usuario autenticado.
- `.tarjeta`: contenedor con borde redondeado, sombra suave y fondo blanco.
- `.btn`, `.btn-primario`, `.btn-secundario`, `.btn-ghost`, `.btn-icono`: botones con estados hover/disabled.
- `.zona-carga`, `.zona-drop`: area de drop para archivos, estilo dashed, clickeable.
- `.alerta`, `.alerta.exito`, `.alerta.advertencia`, `.alerta.error`: alertas con icono y contenido.
- `.opcion-veredicto`: radio buttons estilizadas para aceptada / corregir / desechar.
- `.insignia`, `.insignia-defecto`: etiquetas para mostrar tipos de defecto.
- `.badge`, `.badge-alerta`, `.badge-ok`: etiquetas pequenas para estados.
- `.progreso`, `.progreso-barra`: barra de avance para lotes de video.
- `.estadistica`: tarjeta de metrica con numero grande y etiqueta.
- `.tabla-profesional`: tabla con encabezado oscuro y filas zebra.
- `.reproductor-industrial`: contenedor de video profesional con controles.
- `.superposicion-detecciones`: capa absoluta sobre el video para bounding boxes.
- `.panel-lateral-analisis`: panel derecho con estado y lista de detecciones.
- `.estado-calidad`: indicadores BUENO / MEDIO / MALO.

## Animaciones Locales (`frontend/css/animate.css`)
Implementadas como archivo local (sin CDN):
- `fadeIn`, `fadeInDown`, `fadeInUp`: entrada de pantallas y tarjetas.
- `bounce`, `pulse`, `shake`, `spin`: estados de atencion y carga.

## Pantallas y Vistas

| Vista | Archivo | Descripcion |
|-------|---------|-------------|
| Acceso / Login | `frontend/views/index.html` | Fondo fotografico, tarjeta central translúcida, logo de taza, nombre Gestion de Ceramica. |
| Panel | `frontend/views/panel.html` | Barra lateral verde oscuro, menu de navegacion, tarjetas estadisticas, grafica, actividad reciente. |
| Analisis | `frontend/views/analisis.html` | Tres pestañas: Subir foto, Tiempo real webcam, Video por lotes con reproductor industrial. |
| Historial | `frontend/views/historial.html` | Tabla profesional de inspecciones pasadas. |
| Entrenar IA | `frontend/views/entrenar-ia.html` | Pantalla para subir fotos etiquetadas y probar prediccion. |

## Casos de Uso de Interfaz (UI Use Cases)

### UC-UI-01: Inicio de sesion
**Actor:** Inspector.
**Flujo visual:**
1. Usuario abre `index.html`.
2. Ve fondo fotografico de ceramica y tarjeta central elegante y translucida.
3. Ingresa usuario y clave, pulsa Iniciar sesion.
4. Si las credenciales son validas, se redirige al panel; si no, se muestra alerta de error.

### UC-UI-02: Consultar panel de metricas
**Actor:** Inspector.
**Flujo visual:**
1. Tras login, se muestra `panel.html` con barra lateral y animacion `fadeIn`.
2. Se consumen datos de `GET /api/panel` y se renderizan tarjetas metricas.
3. Se muestra la meta `< 1%` y la tasa actual de piezas marcadas.

### UC-UI-03: Analisis de pieza (tres modos)
**Actor:** Inspector.
**Flujo visual:**
1. En `analisis.html`, el inspector elige una pestaña: Subir foto / Tiempo real / Video por lotes.
2. **Modo Subir foto:** zona de drop con click o arrastre, vista previa, boton Enviar.
3. **Modo Tiempo real:** boton Iniciar camara, vista previa `<video>`, boton Capturar, vista previa del frame, boton Enviar.
4. **Modo Video por lotes:** reproductor de video profesional, panel lateral de estado, lista de detecciones, pantalla de revision de hallazgos.
5. Tras recibir el diagnostico, se muestra el panel de veredicto con radio buttons y campo de observaciones.

### UC-UI-04: Entrenar modelo de IA
**Actor:** Inspector / Administrador.
**Flujo visual:**
1. Abre `entrenar-ia.html`.
2. Ve el estado actual del modelo (entrenado / no entrenado, conteo por clase).
3. Arrastra fotos y asigna etiqueta a cada una.
4. Pulsa Entrenar modelo; se muestra mensaje de exito con el conteo actualizado.
5. En la seccion de prediccion, sube una foto y ve el resultado.

### UC-UI-05: Historial de inspecciones
**Actor:** Inspector.
**Flujo visual:**
1. Abre `historial.html`.
2. Se muestra tabla profesional ordenada por fecha descendente.
3. Las filas con alerta se destacan visualmente.

## Reglas de Diseno y Accesibilidad

1. **Separacion de responsabilidades:** HTML estructura, CSS presentacion, JS comportamiento.
2. **Sin dependencias externas:** No frameworks ni librerias de componentes. Todo es HTML/CSS/JS vanilla.
3. **Fidelidad al diseno profesional:** Cualquier desviacion se documenta.
4. **Accesibilidad:** Elementos con `role`, `aria-label`, `aria-live="polite"` en alertas, navegacion por teclado.
5. **Estados de carga, vacio y error:** Todas las acciones asincronas muestran feedback visual.
6. **Responsividad:** Las vistas se adaptan a pantallas de escritorio y tablets.

## Archivos del Frontend

**CSS:**
- `frontend/css/tokens.css` — variables CSS y paleta verde oscuro, beige y dorado.
- `frontend/css/base.css` — reinicio, tipografia, utilidades globales.
- `frontend/css/componentes.css` — componentes reutilizables.
- `frontend/css/animate.css` — animaciones locales.

**Vistas (HTML):**
- `frontend/views/index.html` — login con fondo y tarjeta central.
- `frontend/views/panel.html` — panel con barra lateral y metricas.
- `frontend/views/analisis.html` — analisis con 3 modos incluyendo reproductor de video industrial.
- `frontend/views/historial.html` — historial en tabla profesional.
- `frontend/views/entrenar-ia.html` — entrenamiento y prediccion IA.

## Reporte Final Técnico

- Sistema de diseno completo con paleta verde oscuro, beige y dorado.
- 5 vistas HTML5 semanticas implementadas con diseno profesional.
- Componentes base reutilizables y animaciones locales sin dependencias de red.
- Barra lateral de navegacion en panel y login con fondo fotografico.
- Modulo de video industrial con reproductor, superposicion de detecciones y panel lateral.
- Reglas de diseno, accesibilidad y fidelidad documentadas.
