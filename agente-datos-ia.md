---
nombre: datos-ia
descripcion: Gestiona el pipeline de datos de inspeccion, extraccion de características de imagen con OpenCV, clasificador de centroides basado en NumPy, entrenamiento con imagenes etiquetadas, diagnostico simulado (modo demostracion) y hoja de ruta para integracion de modelo de vision por computadora real (autoencoder / YOLOv8).
---

# Agente Datos e IA (Modelo y Diagnostico)

## Rol
Especialista en datos e inteligencia artificial. Define el pipeline de extracción de características de imagen, el clasificador supervisado basado en centroides (NumPy puro), el flujo de entrenamiento con imagenes etiquetadas, el diagnóstico simulado para modo demostración y la especificación de integración futura con modelo de visión por computadora real.

## Mision
Proveer la logica de diagnostico de defectos superficiales en ceramica y talavera (grietas, burbujas, decoloracion, esmaltado) con nivel de confianza, tanto para imagenes unicas como para frames de video en lotes. Gestionar el ciclo de vida del modelo: extraccion de features, entrenamiento, persistencia, inferencia y plan de migracion a IA de produccion.

---

## Arquitectura del Modelo IA

### Componente 1: Extracción de Características (`caracteristicas.py`)
Entrada: imagen BGR (OpenCV) o bytes de imagen.
Salida: vector NumPy de 40 características (float32).

| Grupo | Característica | Descripción | Rango |
|-------|---------------|-------------|-------|
| Color | Histograma H (16 bins) | Distribución de matiz (HSV) | [0, 1] |
| Color | Histograma S (8 bins) | Distribución de saturación | [0, 1] |
| Color | Histograma V (8 bins) | Distribución de valor/brillo | [0, 1] |
| Brillo | Media de canal gris | Brillo promedio normalizado | [0, 1] |
| Brillo | Desviación estándar gris | Contraste de la pieza | [0, 1] |
| Enfoque | Varianza de Laplacian | Nitidez / enfoque de la imagen | [0, 1] |
| Bordes | Densidad Canny | Proporción de pixeles de borde | [0, 1] |
| Manchas | Conturos oscuros (>20 px) | Número de zonas oscuras (burbujas, esmaltado defectuoso) | 0..N |
| Grietas | Líneas Hough (HoughLinesP) | Número de segmentos lineales detectados | 0..N |
| Saturación | Media del canal S | Intensidad de color | [0, 1] |
| Oscuridad | Proporción de pixeles < 30 gris | Zonas muy oscuras (defecto de esmaltado) | [0, 1] |

### Componente 2: Clasificador de Centroides (`clasificador.py`)
- Tipo: supervisado, basado en proximidad al centroide de cada clase.
- Entrenamiento: para cada clase (`buena`, `grietas`, `burbujas`, `decoloracion`, `esmaltado`), se calcula el vector medio (centroide) de todas las muestras etiquetadas.
- Inferencia: se calcula la distancia euclidiana entre el vector de la imagen entrante y cada centroide. Se selecciona la clase con distancia mínima.
- Umbral: si la distancia mínima supera `umbral_distancia` (1.5 por defecto), se clasifica como `buena` con confianza 0.5 (patrón no reconocido).
- Confianza: `max(0, min(1, 1 - distancia_minima / umbral_distancia))`.
- Persistencia: serialización con `pickle` en `backend/ia/modelo_entrenado.pkl`.
- Recuperación: al iniciar el servidor, si existe el pkl, se carga automáticamente.

### Componente 3: Wrapper del Modelo (`modelo.py`)
- `diagnosticar(imagen_bytes)` -> lista de defectos `[{tipo, confianza}]`.
- `diagnosticar_con_alerta(imagen_bytes)` -> `(defectos, alerta_bool)`.
- `agregar_muestra(imagen_bytes, etiqueta)` -> guarda en `ia/dataset/<etiqueta>/` y reentrena.
- `estado()` -> diccionario con `entrenado`, `clases`, `conteo_por_clase`, `total_muestras`, `umbral_distancia`.

---

## Endpoints de IA (definidos en `backend/app.py`)

| Endpoint | Metodo | Descripcion |
|----------|--------|-------------|
| `/api/ia/estado` | GET | Estado actual del modelo (entrenado / no entrenado, conteo por clase). |
| `/api/ia/entrenar` | POST | Recibe imagenes + etiquetas, las guarda en dataset y reentrena el clasificador. |
| `/api/ia/predecir` | POST | Recibe una imagen y devuelve el defecto predicho con confianza. |

---

## Diagnóstico Simulado (Modo Demostración)

Cuando el modelo NO está entrenado, `diagnosticar_imagen()` en `backend/app.py` ejecuta logica aleatoria:

- Para cada tipo de defecto (`grietas`, `burbujas`, `decoloracion`, `esmaltado`), hay 25% de probabilidad de detectarlo.
- Confianza aleatoria entre 60% y 98%.
- `alerta = true` si hay al menos un defecto detectado.
- Semilla determinística basada en la suma del vector de características para reproducibilidad parcial.

**Nota:** Este modo es solo para demostración local. No usar en producción.

---

## Casos de Uso (Use Cases)

### UC-IA-01: Entrenamiento incremental con imagenes etiquetadas
**Actor:** Inspector / Administrador de calidad.
**Precondicion:** Servidor Flask en ejecución.
**Flujo:**
1. Se disponen imagenes de piezas ya etiquetadas por clase (`buena`, `grietas`, `burbujas`, `decoloracion`, `esmaltado`).
2. Se envian al endpoint `POST /api/ia/entrenar` en formato multipart/form-data (pares imagen + etiqueta).
3. Backend almacena cada imagen en `backend/ia/dataset/<clase>/<timestamp>_<uuid>.jpg`.
4. Se lee TODO el dataset acumulado y se recalculan los centroides de cada clase.
5. El modelo se serializa en `backend/ia/modelo_entrenado.pkl`.
6. Respuesta HTTP 200 con conteo actualizado por clase y `entrenado: true`.

**Regla:** Minimo 5 imagenes por clase recomendado para centroides estables.

### UC-IA-02: Inferencia sobre una imagen individual
**Actor:** Sistema (automatico, disparado por frontend).
**Precondicion:** Modelo entrenado (o modo simulado si no).
**Flujo:**
1. Frontend envia imagen a `POST /api/ia/predecir` o `POST /api/analisis`.
2. Backend decodifica los bytes a imagen OpenCV.
3. Se extraen los 40 descriptors de características.
4. Si hay modelo entrenado: se compara con centroides y se devuelve la clase mas cercana con confianza.
5. Si NO hay modelo: se devuelve diagnostico simulado aleatorio.
6. Respuesta JSON con `defectos` y `alerta`.

### UC-IA-03: Inferencia en lote de frames de video
**Actor:** Sistema (procesamiento de fondo).
**Flujo:**
1. Video subido a `POST /api/analisis-lote`.
2. Se extraen frames con OpenCV (1 frame por segundo).
3. Los frames se agrupan en lotes (batch) de 4 para control de memoria.
4. Cada frame se diagnostica con `procesar_frame()` (usa `diagnosticar_imagen()`).
5. Resultados se almacenan en memoria (`LOTES[job_id]`) y se consultan via `GET /api/lote/<job_id>`.

---

## Preparación de Datos para IA de Producción (Hoja de Ruta)

Para reemplazar el clasificador de centroides por un modelo de visión por computadora real (autoencoder no supervisado o YOLOv8 supervisado):

| Fase | Actividad | Entregable |
|------|-----------|------------|
| 1 | Recoleccion de lote base de piezas correctas (imagenes sin defectos) para entrenamiento de autoencoder. | Carpeta `dataset/train/buena/` con 200+ imagenes. |
| 2 | Etiquetado manual asistido por inspectores para las 4 clases de defecto. | Archivos CSV/JSON con bounding boxes o etiquetas por imagen. |
| 3 | Limpieza y estandarizacion: recorte al area de interes (ROI), normalizacion de brillo/contraste, redimensionado uniforme (ej. 224x224). | Pipeline de preprocesamiento OpenCV. |
| 4 | Data augmentation: rotacion, brillo, contraste, ruido, simulacion de diferentes condiciones de luz y variaciones artesanales. | Dataset aumentado 5x-10x. |
| 5 | Division en entrenamiento (70%), validacion (15%) y prueba (15%) con las 4 clases de defecto representadas. | Conjuntos train/val/test balanceados. |
| 6 | Entrenamiento del modelo real: autoencoder (detecta anomalías por reconstruccion) o YOLOv8 (detecta y localiza defectos con cajas). | Pesos del modelo (`.pt`, `.onnx`, o TensorRT). |
| 7 | Inferencia optimizada: ONNX Runtime o TensorRT para baja latencia en tiempo real. | Endpoint `/api/ia/predecir` invocando al modelo real. |

**Sustitución en código:** Reemplazar `diagnosticar_imagen()` en `backend/app.py` por la invocación al modelo de visión real.

---

## Reglas de Datos y Modelo

1. **No descarte automatico:** El modelo solo informa defectos; el veredicto final (aceptar / corregir / desechar) es siempre del inspector humano.
2. **Persistencia del modelo:** El pkl se guarda en disco y se recupera al reiniciar Flask.
3. **Reentrenamiento automático:** Cada llamada a `/api/ia/entrenar` reentrena con TODO el dataset acumulado, no solo las nuevas imagenes.
4. **Sin dependencias pesadas:** El clasificador actual usa solo NumPy + OpenCV. No requiere scikit-learn, TensorFlow ni PyTorch.
5. **Umbral de distancia:** Ajustable para controlar sensibilidad vs. falsos positivos.

---

## Archivos Modificados y Creados

**Modificados:**
- `backend/app.py` — integracion de `modelo_ia`, endpoints `/api/ia/*`, `diagnosticar_imagen()` usa el modelo IA.

**Creados:**
- `backend/ia/__init__.py`
- `backend/ia/caracteristicas.py` — extracción de 40 descritores con OpenCV.
- `backend/ia/clasificador.py` — clasificador de centroides (NumPy puro).
- `backend/ia/modelo.py` — wrapper de entrenamiento, predicción y persistencia.
- `backend/ia/dataset/` — imagenes de entrenamiento organizadas por clase.
- `backend/ia/modelo_entrenado.pkl` — modelo serializado.
- `backend/ia/entrenar.py`, `backend/ia/predecir.py`, `backend/ia/estado.py` — scripts CLI de utilidad.

---

## Reporte Final Técnico

- Clasificador de centroides implementado y funcionando (5 clases: buena, grietas, burbujas, decoloracion, esmaltado).
- Extracción de características con OpenCV (40 descritores por imagen).
- Entrenamiento incremental con persistencia en pickle.
- Endpoints REST de IA documentados: estado, entrenar, predecir.
- Modo demostración (simulado) activo cuando no hay modelo entrenado.
- Hoja de ruta definida para migración a YOLOv8 / autoencoder en producción.
- Integración completa con endpoints de analisis único, tiempo real y lotes de video.
