const API_BASE = "";
const TOKEN_KEY = "inspeccion_token";
const INSPECTOR_KEY = "inspeccion_inspector";

function _headers(autorizado = false) {
  const h = { "Content-Type": "application/json" };
  if (autorizado) {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) h["Authorization"] = "Bearer " + token;
  }
  return h;
}

async function _gestionarRespuesta(res) {
  let cuerpo;
  const tipo = res.headers.get("content-type") || "";
  if (tipo.includes("application/json")) {
    cuerpo = await res.json();
  } else {
    const texto = await res.text();
    cuerpo = { error: texto || res.statusText };
  }
  if (!res.ok) {
    const err = new Error(cuerpo.error || "Error en la respuesta del servidor");
    err.status = res.status;
    err.detalle = cuerpo;
    throw err;
  }
  return cuerpo;
}

async function login(usuario, clave) {
  const res = await fetch(API_BASE + "/api/login", {
    method: "POST",
    headers: _headers(),
    body: JSON.stringify({ usuario, clave }),
  });
  const data = await _gestionarRespuesta(res);
  localStorage.setItem(TOKEN_KEY, data.token);
  localStorage.setItem(INSPECTOR_KEY, JSON.stringify(data.inspector));
  return data;
}

function obtenerInspector() {
  const raw = localStorage.getItem(INSPECTOR_KEY);
  return raw ? JSON.parse(raw) : null;
}

function estaAutenticado() {
  return !!localStorage.getItem(TOKEN_KEY) && !!obtenerInspector();
}

function cerrarSesion() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(INSPECTOR_KEY);
}

async function obtenerPanel() {
  const res = await fetch(API_BASE + "/api/panel", {
    method: "GET",
    headers: _headers(true),
  });
  return _gestionarRespuesta(res);
}

async function enviarAnalisis(formData) {
  const token = localStorage.getItem(TOKEN_KEY);
  const h = {};
  if (token) h["Authorization"] = "Bearer " + token;
  const res = await fetch(API_BASE + "/api/analisis", {
    method: "POST",
    headers: h,
    body: formData,
  });
  return _gestionarRespuesta(res);
}

async function enviarAnalisisTiempoReal(formData) {
  const token = localStorage.getItem(TOKEN_KEY);
  const h = {};
  if (token) h["Authorization"] = "Bearer " + token;
  const res = await fetch(API_BASE + "/api/analisis-tiempo-real", {
    method: "POST",
    headers: h,
    body: formData,
  });
  return _gestionarRespuesta(res);
}

async function enviarVideoLote(formData) {
  const token = localStorage.getItem(TOKEN_KEY);
  const h = {};
  if (token) h["Authorization"] = "Bearer " + token;
  const res = await fetch(API_BASE + "/api/analisis-lote", {
    method: "POST",
    headers: h,
    body: formData,
  });
  return _gestionarRespuesta(res);
}

async function obtenerEstadoLote(jobId) {
  const res = await fetch(API_BASE + "/api/lote/" + encodeURIComponent(jobId), {
    method: "GET",
    headers: _headers(true),
  });
  return _gestionarRespuesta(res);
}

async function obtenerIAEstado() {
  const res = await fetch(API_BASE + "/api/ia/estado", {
    method: "GET",
    headers: _headers(true),
  });
  return _gestionarRespuesta(res);
}

async function enviarIAEntrenar(formData) {
  const token = localStorage.getItem(TOKEN_KEY);
  const h = {};
  if (token) h["Authorization"] = "Bearer " + token;
  const res = await fetch(API_BASE + "/api/ia/entrenar", {
    method: "POST",
    headers: h,
    body: formData,
  });
  return _gestionarRespuesta(res);
}

async function enviarIAPredecir(formData) {
  const token = localStorage.getItem(TOKEN_KEY);
  const h = {};
  if (token) h["Authorization"] = "Bearer " + token;
  const res = await fetch(API_BASE + "/api/ia/predecir", {
    method: "POST",
    headers: h,
    body: formData,
  });
  return _gestionarRespuesta(res);
}

async function guardarVeredicto(analisisId, veredicto, observaciones) {
  const res = await fetch(API_BASE + "/api/veredicto", {
    method: "POST",
    headers: _headers(true),
    body: JSON.stringify({
      analisis_id: analisisId,
      veredicto: veredicto,
      observaciones: observaciones || "",
    }),
  });
  return _gestionarRespuesta(res);
}

async function obtenerHistorial() {
  const res = await fetch(API_BASE + "/api/historial", {
    method: "GET",
    headers: _headers(true),
  });
  return _gestionarRespuesta(res);
}

function urlImagen(nombreArchivo) {
  return API_BASE + "/api/uploads/" + encodeURIComponent(nombreArchivo);
}

window.api = {
  login,
  obtenerInspector,
  estaAutenticado,
  cerrarSesion,
  obtenerPanel,
  enviarAnalisis,
  enviarAnalisisTiempoReal,
  enviarVideoLote,
  obtenerEstadoLote,
  obtenerIAEstado,
  enviarIAEntrenar,
  enviarIAPredecir,
  guardarVeredicto,
  obtenerHistorial,
  urlImagen,
};
