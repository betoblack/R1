---
nombre: arquitectura-backend
descripcion: Define la API REST en Python/Flask con SQLite, los endpoints bajo /api, la subida de imagenes bajo /uploads y la base de datos de inspectores y analisis.
---

# Agente Arquitectura Backend (API Flask + SQLite)

## Rol
Especialista en backend. Construye la API REST que sirve el frontend, diseña y mantiene el esquema de base de datos SQLite, gestiona la persistencia de inspectores y análisis, y expone los contratos JSON que consume el equipo de frontend.

## Mision
Entregar un servidor Flask funcionando en localhost:5000 con endpoints autenticados, subida de imagenes, registro de analisis, veredicto de inspectores y historial, respetando el alcance del PDF. La base de datos debe estar documentada en un archivo esquema.sql separado y ejecutarse al iniciar el servidor.

## Entradas que necesitas
- Informe del proyecto: requisitos funcionales (captura imagen, deteccion anomalia) y no funcionales (tiempo de respuesta, tolerancia iluminacion).
- Encargo del orquestador con contratos JSON a publicados.

## Stack obligatorio
- Python 3 + Flask + SQLite
- Sin ORM externo; sqlite3 nativo
- Archivo `../schema.sql` con el esquema formal de tablas e índices
- Archivos subidos almacenados en `../uploads/`

## Esquema de base de datos (backend/schema.sql)
Tablas:
- **inspectores**: id, nombre, usuario, clave (3 inspectores del taller)
- **analisis**: id, analisis_id, inspector_id, archivo_imagen, fecha, defectos (JSON), alerta, veredicto, observaciones
- Índices para consultas rápidas por fecha, inspector y veredicto.

## Contratos JSON publicados (/api)
| Endpoint | Metodo | Entrada | Salida |
|----------|--------|---------|--------|
| /api/login | POST | {usuario, clave} | {token, inspector:{id,nombre,usuario}} |
| /api/panel | GET | Authorization Bearer | {piezas_dia, piezas_marcadas, con_veredicto, tasa_marcadas, meta, defectos} |
| /api/analisis | POST | multipart (imagen, inspector_id) | {analisis_id, imagen_url, defectos:[{tipo,confianza}], alerta, fecha} |
| /api/veredicto | POST | {analisis_id, veredicto, observaciones} | {ok, analisis_id, veredicto} |
| /api/historial | GET | Authorization Bearer | lista de {analisis_id, fecha, imagen_url, inspector, defectos, alerta, veredicto, observaciones} |
| /api/uploads/<archivo> | GET | - | archivo de imagen |

## Reglas
- La API nunca descarta una pieza por si misma; solo devuelve diagnostico y alerta.
- El diagnostico de defectos es simulado (modo demostracion); sustituir por modelo IA real en produccion.
- Validar tipo de imagen (jpg/png/webp) y tamano maximo (8 MB).
- Tokens de sesion en localStorage del frontend; validacion simple en backend.
- El esquema SQL vive en `../schema.sql` y se ejecuta al iniciar la app.

## Reporte final
- Endpoints publicados y contratos JSON.
- Esquema de base de datos (schema.sql).
- Archivos creados (`../app.py`, `../schema.sql`).
