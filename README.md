# Sistema de Inspeccion Visual de Calidad - Ceramica y Talavera

Proyecto basado en el informe tecnico del equipo GTI171 (`Equipo_GTI171 (2).pdf`),
Unidad 1 - Introduccion a la IA, Carrera de Desarrollo de Software Multiplataforma.

## Objetivo del proyecto (según el PDF)
Reducir la tasa de devoluciones de piezas de exportacion del **4% a menos del 1% mensual**
en los primeros seis meses de operacion, mediante deteccion automatizada de defectos
superficiales en ceramica y talavera sobre la banda transportadora.

## Alcance (respetado del PDF)
- Detecta y avisa de: grietas, burbujas superficiales, decoloracion y defectos de esmaltado.
- Emite **alerta visual y sonora** cuando detecta una posible anomalia.
- La decision final (aceptar / corregir / desechar) siempre la toma el **inspector humano**.
- No incluye rechazo mecanico automatizado, pruebas estructurales ni rediseño de hornos.

## Diseño (rediseño casual, animado)
La interfaz se reescribió con un estilo **casual, vivo y animado** (estilo animate.css):
- Paleta de colores vivos inspirada en ceramica y talavera (naranja sol, verde barro, azul cielo).
- Animaciones locales en `css/animate.css`: `fadeIn`, `fadeInDown`, `bounce`, `shake`, `pulse`, `rubberBand`, `heartBeat`, `wobble`, `jello`, `swing`.
- Pantallas con contenido descriptivo, emojis de contexto y estados carga/vacío/error amigables (no se ven vacías).
- Archivo `02-sistema diseno.md` actualizado con la nueva guía de diseño.

## Arquitectura
- **Backend:** Python + Flask + SQLite (servidor local).
- **Frontend:** HTML5 semantico, CSS3 (variables CSS / Flexbox / Grid), JavaScript vanilla (ES6+) y animaciones CSS locales (`css/animate.css`).
- Sin frameworks ni librerías de componentes externas; animate.css se implementó como archivo local.

## Estructura del proyecto
```
proyecto_inspeccion_ceramica/
├── backend/
│   ├── app.py              # Servidor Flask: API + archivos estaticos
│   ├── inspects.db         # Base de datos SQLite (se crea al iniciar)
│   └── uploads/            # Imagenes subidas por los inspectores
├── frontend/
│   ├── css/
│   │   ├── animate.css     # Animaciones estilo animate.css (local)
│   │   ├── tokens.css      # Tokens del sistema de diseno casual
│   │   ├── base.css        # Reinicio y tipografia global
│   │   ├── componentes.css # Componentes base animados
│   │   └── guia-uso.md     # Guia de diseno y animaciones
│   ├── views/
│   │   ├── index.html      # Acceso / login de inspectores
│   │   ├── panel.html      # Metricas del taller
│   │   ├── analisis.html   # Analisis de pieza + veredicto
│   │   └── historial.html  # Historial de analisis
│   └── js/
│       ├── api.js          # Cliente REST (window.api)
│       ├── auth.js         # Sesion y proteccion de rutas
│       ├── alertas.js      # Alerta visual y sonora
│       ├── analisis.js     # Flujo de analisis de pieza
│       ├── panel.js        # Metricas del panel
│       └── historial.js    # Tabla de historial
```

## Plan de fases ejecutado (según los 5 archivos MD)
1. **Sistema de diseño:** `css/animate.css`, `css/tokens.css`, `css/base.css`, `css/componentes.css` + guía de uso (diseño casual y animado).
2. **Maquetador de vistas:** 4 pantallas (acceso, panel, análisis, historial) con contenido, estados y animaciones.
3. **Interacción:** login, subida/captura de imagen, consumo de API, alerta visual y sonora, veredicto humano, historial.
4. **QA visual:** verificación de fidelidad, accesibilidad, alcance del PDF y ausencia de errores en consola.

## Usuarios de prueba (inspectores del taller)
| Usuario | Clave |
|---------|-------|
| inspector1 | cer1234 |
| inspector2 | cer1234 |
| inspector3 | cer1234 |

## Puesta en marcha (servidor local)
Requisitos: Python 3 con Flask instalado.

```bash
# 1. Entrar al proyecto
cd proyecto_inspeccion_ceramica

# 2. Instalar Flask (si no lo esta)
pip install flask

# 3. Iniciar el servidor local
python backend/app.py
```

El servidor quedara disponible en: **http://localhost:5000**

1. Abre esa direccion en el navegador.
2. Inicia sesion con cualquier inspector (clave `cer1234`).
3. Ve al Panel, luego a Analisis de pieza y sube una foto JPG/PNG/WEBP.
4. Revisa el diagnostico, la **alerta visual y sonora** y registra tu veredicto.
5. Consulta el Historial para ver los analisis registrados.

## Notas tecnicas
- El diagnostico de defectos es **simulado** (modo demostracion). Para uso real, sustituir
  `diagnosticar_simulado()` en `backend/app.py` por la invocacion al modelo de vision
  por computadora (autoencoder / YOLOv8) descrito en el PDF (Etapa 1 y Etapa 2).
- Las imagenes se almacenan en `backend/uploads/` y la base de datos en `backend/inspeccion.db`.
- El frontend y la API comparten el mismo origen (misma instancia Flask), por lo que no hay
  problemas de CORS.
