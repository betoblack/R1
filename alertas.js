let audioActivo = null;
let sonidoSilenciado = false;

function iniciarSonidoAlerta() {
  if (sonidoSilenciado) return;
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    audioActivo = ctx;
    const ahora = ctx.currentTime;
    const freqs = [880, 660, 880, 1100];
    freqs.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gan = ctx.createGain();
      osc.type = "square";
      osc.frequency.setValueAtTime(f, ahora + i * 0.18);
      gan.gain.setValueAtTime(0.12, ahora + i * 0.18);
      gan.gain.exponentialRampToValueAtTime(0.001, ahora + i * 0.18 + 0.16);
      osc.connect(gan);
      gan.connect(ctx.destination);
      osc.start(ahora + i * 0.18);
      osc.stop(ahora + i * 0.18 + 0.16);
    });
  } catch (e) {
    console.warn("No se pudo reproducir sonido de alerta:", e);
  }
}

function detenerSonidoAlerta() {
  try {
    if (audioActivo) audioActivo.close();
  } catch (e) {}
  audioActivo = null;
}

function mostrarAlertaVisual(contenedor, texto, tipo = "advertencia", titulo) {
  contenedor.innerHTML = "";
  const alerta = document.createElement("div");
  alerta.className = "alerta " + tipo;
  alerta.setAttribute("role", "alert");
  alerta.setAttribute("aria-live", "polite");

  const iconoMap = {
    exito: "&#10004;",
    advertencia: "&#9888;",
    error: "&#10006;",
  };
  alerta.innerHTML =
    '<span class="alerta-icono" aria-hidden="true">' +
    (iconoMap[tipo] || "!") +
    '</span>' +
    '<div class="alerta-contenido">' +
    (titulo ? "<h4>" + escapeHtml(titulo) + "</h4>" : "") +
    "<p>" + escapeHtml(texto) + "</p>" +
    "</div>";

  contenedor.appendChild(alerta);
  contenedor.style.display = "block";
  return alerta;
}

function ocultarAlertaVisual(contenedor) {
  contenedor.style.display = "none";
  contenedor.innerHTML = "";
}

function activarAlarmaAnomalia(contenedor, texto, titulo) {
  mostrarAlertaVisual(contenedor, texto, "advertencia", titulo);
  iniciarSonidoAlerta();
}

function configurarSilencio(botonId, contenedorSonidoId) {
  const btn = document.getElementById(botonId);
  const contenedor = document.getElementById(contenedorSonidoId);
  if (!btn || !contenedor) return;

  sonidoSilenciado = localStorage.getItem("inspeccion_sonido_silenciado") === "1";
  if (sonidoSilenciado) {
    contenedor.style.display = "none";
    detenerSonidoAlerta();
  } else {
    contenedor.style.display = "inline-flex";
  }

  btn.addEventListener("click", () => {
    sonidoSilenciado = !sonidoSilenciado;
    localStorage.setItem("inspeccion_sonido_silenciado", sonidoSilenciado ? "1" : "0");
    detenerSonidoAlerta();
    if (sonidoSilenciado) {
      contenedor.style.display = "none";
      btn.textContent = "Activar sonido";
    } else {
      contenedor.style.display = "inline-flex";
      btn.textContent = "Silenciar";
    }
  });
}

function escapeHtml(texto) {
  const div = document.createElement("div");
  div.textContent = texto;
  return div.innerHTML;
}

window.alertas = {
  mostrarAlertaVisual,
  ocultarAlertaVisual,
  activarAlarmaAnomalia,
  configurarSilencio,
  iniciarSonidoAlerta,
  detenerSonidoAlerta,
};
