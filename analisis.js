(function () {
  const zonaCarga = document.getElementById("zona-carga");
  const inputImagen = document.getElementById("input-imagen");
  const vistaPrevia = document.getElementById("vista-previa");
  const imgPrevia = document.getElementById("img-previa");
  const btnEnviar = document.getElementById("btn-enviar");
  const mensajeArchivo = document.getElementById("mensaje-archivo");
  const mensajeAnalisis = document.getElementById("mensaje-analisis");
  const panelResultado = document.getElementById("panel-resultado");
  const panelVeredicto = document.getElementById("panel-veredicto");
  const imgAnalizada = document.getElementById("img-analizada");
  const alertaSonora = document.getElementById("alerta-sonora");
  const listaDefectos = document.getElementById("lista-defectos");
  const inputAnalisisId = document.getElementById("input-analisis-id");
  const btnGuardarVeredicto = document.getElementById("btn-guardar-veredicto");
  const textareaObs = document.getElementById("observaciones");
  const mensajeVeredicto = document.getElementById("mensaje-veredicto");

  let archivoSeleccionado = null;
  const TAMANO_MAXIMO = 8 * 1024 * 1024;
  const TIPOS_PERMITIDOS = ["image/jpeg", "image/png", "image/webp"];

  const videoWebcam = document.getElementById("video-webcam");
  const canvasCaptura = document.getElementById("canvas-captura");
  const btnIniciarCamara = document.getElementById("btn-iniciar-camara");
  const btnCapturar = document.getElementById("btn-capturar");
  const btnDetenerCamara = document.getElementById("btn-detener-camara");
  const estadoCamara = document.getElementById("estado-camara");
  const mensajeCamara = document.getElementById("mensaje-camara");
  const vistaPreviaCaptura = document.getElementById("vista-previa-captura");
  const imgCaptura = document.getElementById("img-captura");
  const inputCapturaDatos = document.getElementById("input-captura-datos");
  const btnEnviarCaptura = document.getElementById("btn-enviar-captura");

  let streamWebcam = null;
  let capturaBlob = null;

  const inputVideo = document.getElementById("input-video");
  const btnEnviarVideo = document.getElementById("btn-enviar-video");
  const mensajeVideo = document.getElementById("mensaje-video");
  const progresoLote = document.getElementById("progreso-lote");
  const textoProgreso = document.getElementById("texto-progreso");
  const contadorFrames = document.getElementById("contador-frames");
  const barraProgreso = document.getElementById("barra-progreso");
  const resultadoLote = document.getElementById("resultado-lote");
  const resumenTexto = document.getElementById("resumen-texto");
  const listaFrames = document.getElementById("lista-frames");
  const zonaVideo = document.getElementById("zona-video");
  const btnSeleccionarVideo = document.getElementById("btn-seleccionar-video");

  let archivoVideo = null;
  let intervaloPolling = null;

  function mostrarMensaje(elemento, texto) {
    elemento.textContent = texto;
    elemento.style.display = "flex";
  }
  function ocultarMensaje(elemento) {
    elemento.style.display = "none";
  }
  function validarArchivo(file) {
    if (!TIPOS_PERMITIDOS.includes(file.type)) {
      return "Tipo de archivo no permitido. Use JPG, PNG o WEBP.";
    }
    if (file.size > TAMANO_MAXIMO) {
      return "La imagen es demasiado grande (máximo 8 MB).";
    }
    return null;
  }

  window.seleccionarModo = function (modo) {
    document.querySelectorAll(".modo-tab").forEach((m) => m.classList.remove("activo"));
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("activo"));
    document.getElementById("modo-" + modo).classList.add("activo");
    document.getElementById("tab-" + modo).classList.add("activo");

    ocultarResultado();
    ocultarMensaje(mensajeAnalisis);
    ocultarMensaje(mensajeArchivo);
    ocultarMensaje(mensajeCamara);
    ocultarMensaje(mensajeVideo);

    if (modo === "cargar") {
      btnEnviar.disabled = true;
      archivoSeleccionado = null;
      vistaPrevia.style.display = "none";
    } else if (modo === "tiempo-real") {
      btnCapturar.disabled = true;
      btnEnviarCaptura.disabled = true;
      capturaBlob = null;
      vistaPreviaCaptura.style.display = "none";
      if (streamWebcam) detenerCamara();
    } else if (modo === "lote") {
      btnEnviarVideo.disabled = true;
      archivoVideo = null;
      progresoLote.classList.add("oculto");
      resultadoLote.classList.add("oculto");
      listaFrames.innerHTML = "";
      if (intervaloPolling) clearInterval(intervaloPolling);
    }

    // Ocultar reproductor de video al cambiar de modo
    const contenedorReproductor = document.getElementById("contenedor-reproductor");
    const videoLote = document.getElementById("video-lote");
    if (contenedorReproductor) contenedorReproductor.classList.add("oculto");
    if (videoLote) {
      videoLote.pause();
      videoLote.src = "";
      videoLote.load();
    }
  };

  inputImagen.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const error = validarArchivo(file);
    if (error) {
      mostrarMensaje(mensajeArchivo, error);
      btnEnviar.disabled = true;
      archivoSeleccionado = null;
      vistaPrevia.style.display = "none";
      return;
    }
    ocultarMensaje(mensajeArchivo);
    archivoSeleccionado = file;
    const url = URL.createObjectURL(file);
    imgPrevia.src = url;
    vistaPrevia.style.display = "block";
    btnEnviar.disabled = false;
  });

  zonaCarga.addEventListener("click", () => inputImagen.click());
  zonaCarga.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      inputImagen.click();
    }
  });
  zonaCarga.addEventListener("dragover", (e) => {
    e.preventDefault();
    zonaCarga.classList.add("arrastrando");
  });
  zonaCarga.addEventListener("dragleave", () => {
    zonaCarga.classList.remove("arrastrando");
  });
  zonaCarga.addEventListener("drop", (e) => {
    e.preventDefault();
    zonaCarga.classList.remove("arrastrando");
    const files = e.dataTransfer.files;
    if (files.length) {
      inputImagen.files = files;
      const ev = new Event("change");
      inputImagen.dispatchEvent(ev);
    }
  });

  btnEnviar.addEventListener("click", async () => {
    if (!archivoSeleccionado) return;
    btnEnviar.disabled = true;
    btnEnviar.textContent = "Procesando...";
    ocultarMensaje(mensajeAnalisis);
    panelResultado.style.display = "none";
    panelVeredicto.style.display = "none";

    const inspector = window.api.obtenerInspector();
    if (!inspector) {
      mostrarMensaje(mensajeAnalisis, "Sesión no válida. Inicie sesión de nuevo.");
      btnEnviar.disabled = false;
      btnEnviar.textContent = "Enviar para análisis";
      return;
    }

    const formData = new FormData();
    formData.append("imagen", archivoSeleccionado);
    formData.append("inspector_id", inspector.id);

    try {
      const data = await window.api.enviarAnalisis(formData);
      mostrarResultadoUnico(data);
    } catch (err) {
      console.error(err);
      mostrarMensaje(
        mensajeAnalisis,
        err.status === 413
          ? "La imagen supera el tamaño permitido por el servidor."
          : "No se pudo analizar la pieza: " + err.message
      );
    } finally {
      btnEnviar.disabled = false;
      btnEnviar.textContent = "Enviar para análisis";
    }
  });

  btnIniciarCamara.addEventListener("click", async () => {
    try {
      btnIniciarCamara.disabled = true;
      btnIniciarCamara.textContent = "Iniciando...";
      estadoCamara.textContent = "Solicitando acceso a la cámara...";

      streamWebcam = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: 1280, height: 720 },
        audio: false,
      });
      videoWebcam.srcObject = streamWebcam;

      videoWebcam.onloadedmetadata = () => {
        btnIniciarCamara.textContent = "Cámara activa";
        btnIniciarCamara.disabled = true;
        btnCapturar.disabled = false;
        estadoCamara.textContent = "Cámara activa. Apunte a la pieza y pulse Capturar.";
        ocultarMensaje(mensajeCamara);
      };
    } catch (err) {
      console.error(err);
      btnIniciarCamara.disabled = false;
      btnIniciarCamara.textContent = "Iniciar cámara";
      mostrarMensaje(
        mensajeCamara,
        "No se pudo acceder a la cámara: " + err.message +
          " (Asegúrese de permitir el acceso y use HTTPS o localhost)."
      );
    }
  });

  btnCapturar.addEventListener("click", () => {
    if (!streamWebcam || !videoWebcam.videoWidth) return;
    const ctx = canvasCaptura.getContext("2d");
    canvasCaptura.width = videoWebcam.videoWidth;
    canvasCaptura.height = videoWebcam.videoHeight;
    ctx.drawImage(videoWebcam, 0, 0);

    canvasCaptura.toBlob((blob) => {
      capturaBlob = blob;
      const url = URL.createObjectURL(blob);
      imgCaptura.src = url;
      vistaPreviaCaptura.style.display = "block";
      btnEnviarCaptura.disabled = false;
      estadoCamara.textContent = "Imagen capturada. Pulse Enviar para analizar.";
    }, "image/jpeg", 0.85);
  });

  btnDetenerCamara.addEventListener("click", detenerCamara);

  function detenerCamara() {
    if (streamWebcam) {
      streamWebcam.getTracks().forEach((track) => track.stop());
      streamWebcam = null;
    }
    videoWebcam.srcObject = null;
    btnIniciarCamara.disabled = false;
    btnIniciarCamara.textContent = "Iniciar cámara";
    btnCapturar.disabled = true;
    btnEnviarCaptura.disabled = true;
    capturaBlob = null;
    vistaPreviaCaptura.style.display = "none";
    estadoCamara.textContent = "Cámara detenida.";
  }

  btnEnviarCaptura.addEventListener("click", async () => {
    if (!capturaBlob) return;
    btnEnviarCaptura.disabled = true;
    btnEnviarCaptura.textContent = "Analizando en tiempo real...";
    ocultarMensaje(mensajeAnalisis);
    panelResultado.style.display = "none";
    panelVeredicto.style.display = "none";

    const inspector = window.api.obtenerInspector();
    if (!inspector) {
      mostrarMensaje(mensajeAnalisis, "Sesión no válida. Inicie sesión de nuevo.");
      btnEnviarCaptura.disabled = false;
      btnEnviarCaptura.textContent = "Enviar para análisis en tiempo real";
      return;
    }

    const formData = new FormData();
    formData.append("imagen", capturaBlob, "captura_tiempo_real.jpg");
    formData.append("inspector_id", inspector.id);

    try {
      const data = await window.api.enviarAnalisisTiempoReal(formData);
      mostrarResultadoUnico(data);
    } catch (err) {
      console.error(err);
      mostrarMensaje(
        mensajeAnalisis,
        "No se pudo analizar la captura: " + err.message
      );
    } finally {
      btnEnviarCaptura.disabled = false;
      btnEnviarCaptura.textContent = "Enviar para análisis en tiempo real";
    }
  });

  function manejarSeleccionVideo(file) {
    console.log("[VIDEO] Archivo seleccionado:", file ? file.name : null, file ? file.size + " bytes" : null);
    if (!file) return;
    const ext = file.name.split(".").pop().toLowerCase();
    const permitidos = ["mp4", "avi", "mov", "webm", "mkv"];
    if (!permitidos.includes(ext)) {
      mostrarMensaje(
        mensajeVideo,
        "Tipo de video no permitido. Use MP4, AVI, MOV, WEBM o MKV."
      );
      btnEnviarVideo.disabled = true;
      archivoVideo = null;
      return;
    }
    ocultarMensaje(mensajeVideo);
    archivoVideo = file;
    btnEnviarVideo.disabled = false;
    btnEnviarVideo.textContent = "Video listo: " + file.name + " (" + Math.round(file.size / 1024) + " KB)";

    // Mostrar el video inmediatamente al seleccionarlo (no esperar al análisis)
    const videoLote = document.getElementById("video-lote");
    const contenedorReproductor = document.getElementById("contenedor-reproductor");
    const playOverlay = document.getElementById("play-overlay");
    if (videoLote && contenedorReproductor) {
      videoLote.src = URL.createObjectURL(file);
      videoLote.load();
      contenedorReproductor.classList.remove("oculto");
      videoLote.controls = true;
      playOverlay.style.display = "none";
    }
  }

  inputVideo.addEventListener("change", (e) => {
    manejarSeleccionVideo(e.target.files[0]);
  });

  zonaVideo.addEventListener("click", () => {
    inputVideo.click();
  });
  zonaVideo.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      inputVideo.click();
    }
  });

  btnSeleccionarVideo.addEventListener("click", () => {
    inputVideo.click();
  });

  btnEnviarVideo.addEventListener("click", async () => {
    if (!archivoVideo) return;
    btnEnviarVideo.disabled = true;
    btnEnviarVideo.textContent = "Enviando video...";
    ocultarMensaje(mensajeVideo);
    progresoLote.classList.add("oculto");
    resultadoLote.classList.add("oculto");
    listaFrames.innerHTML = "";

    const inspector = window.api.obtenerInspector();
    if (!inspector) {
      mostrarMensaje(mensajeVideo, "Sesión no válida. Inicie sesión de nuevo.");
      btnEnviarVideo.disabled = false;
      btnEnviarVideo.textContent = "Enviar video para procesar por lotes";
      return;
    }

    const formData = new FormData();
    formData.append("video", archivoVideo);
    formData.append("inspector_id", inspector.id);

    try {
      const data = await window.api.enviarVideoLote(formData);
      console.log("[VIDEO] Respuesta servidor:", data);
      if (data.job_id) {
        progresoLote.classList.remove("oculto");
        textoProgreso.textContent = "Procesando frames...";
        contadorFrames.textContent = "0 / 0";
        barraProgreso.style.width = "0%";
        iniciarPollingLote(data.job_id);
      }
    } catch (err) {
      console.error("[VIDEO] Error enviando video:", err);
      mostrarMensaje(
        mensajeVideo,
        "No se pudo enviar el video: " + err.message
      );
    } finally {
      btnEnviarVideo.disabled = false;
      btnEnviarVideo.textContent = "Enviar video para procesar por lotes";
    }
  });

  function iniciarPollingLote(jobId) {
    if (intervaloPolling) clearInterval(intervaloPolling);
    intervaloPolling = setInterval(async () => {
      try {
        const estado = await window.api.obtenerEstadoLote(jobId);
        contadorFrames.textContent =
          estado.frames_procesados + " / " + estado.total_frames;
        const pct = estado.total_frames
          ? Math.round((estado.frames_procesados / estado.total_frames) * 100)
          : 0;
        barraProgreso.style.width = pct + "%";
        textoProgreso.textContent = estado.estado === "procesando"
          ? "Procesando frames en lotes..."
          : estado.estado === "completado"
            ? "Procesamiento completado."
            : "El procesamiento falló.";

        if (estado.estado === "completado") {
          clearInterval(intervaloPolling);
          intervaloPolling = null;
          mostrarResultadoLote(estado);
        } else if (estado.estado === "fallido") {
          clearInterval(intervaloPolling);
          intervaloPolling = null;
          textoProgreso.textContent = "Error: " + (estado.error || "desconocido");
          mostrarMensaje(mensajeVideo, "El lote falló: " + (estado.error || "desconocido"));
        }
      } catch (err) {
        console.error(err);
      }
    }, 1000);
  }

  function mostrarResultadoLote(job) {
    progresoLote.classList.add("oculto");
    resultadoLote.classList.remove("oculto");

    const r = job.resumen || {};
    resumenTexto.innerHTML =
      "Frames analizados: <strong>" + (r.total_frames || 0) + "</strong> · " +
      "Con anomalía: <strong>" + (r.frames_con_anomalia || 0) + "</strong> · " +
      "Tasa de anomalía: <strong>" + (r.tasa_anomalia || 0) + "%</strong>";

    listaFrames.innerHTML = "";
    (job.resultados || []).forEach((fr) => {
      const item = document.createElement("div");
      item.className = "frame-item";
      const tieneAlerta = fr.alerta ? "badge-alerta" : "badge-ok";
      const textoAlerta = fr.alerta ? "ANOMALÍA" : "OK";
      item.innerHTML =
        '<div>' +
        '<span class="badge ' + tieneAlerta + '">' + textoAlerta + '</span>' +
        '<span style="margin-left: var(--espacio-2);">Frame #' + fr.frame + "</span>" +
        '</div>' +
        '<div class="frame-detalle">' +
        (fr.defectos && fr.defectos.length
          ? fr.defectos.map((d) => d.tipo + " " + Math.round(d.confianza * 100) + "%").join(" · ")
          : "Sin defectos") +
        "</div>";
      listaFrames.appendChild(item);
    });
  }

  function mostrarResultadoUnico(data) {
    inputAnalisisId.value = data.analisis_id;
    const nombreArchivo = data.imagen_url.split("/").pop();
    imgAnalizada.src = window.api.urlImagen(nombreArchivo) + "?t=" + Date.now();
    imgAnalizada.alt = "Pieza analizada - " + data.analisis_id;

    listaDefectos.innerHTML = "";
    if (data.defectos && data.defectos.length > 0) {
      data.defectos.forEach((d) => {
        const item = document.createElement("div");
        item.style.display = "flex";
        item.style.alignItems = "center";
        item.style.gap = "var(--espacio-2)";
        item.style.marginBottom = "var(--espacio-2)";
        item.innerHTML =
          '<span class="insignia insignia-defecto">' +
          d.tipo +
          '</span>' +
          '<span style="margin-left:auto; font-size: var(--tamano-pequeno); color: var(--color-texto-suave);">Confianza: ' +
          (d.confianza * 100).toFixed(0) +
          "%</span>";
        listaDefectos.appendChild(item);
      });
    } else {
      listaDefectos.innerHTML =
        '<p style="color: var(--color-correcta);"><strong>&#10004;</strong> No se detectaron defectos superficiales.</p>';
    }

    panelResultado.style.display = "block";

    // Indicador grande: PIEZA BIEN / PIEZA CON DEFECTOS
    const estadoGrande = document.getElementById("estado-calidad-grande");
    const iconoEstado = document.getElementById("icono-estado-calidad");
    const textoEstado = document.getElementById("texto-estado-calidad");
    if (data.alerta && data.defectos && data.defectos.length > 0) {
      estadoGrande.className = "estado-calidad-grande malo";
      estadoGrande.classList.remove("oculto");
      iconoEstado.textContent = "⚠️";
      textoEstado.textContent = "PIEZA CON DEFECTOS — REVISAR";
    } else {
      estadoGrande.className = "estado-calidad-grande bueno";
      estadoGrande.classList.remove("oculto");
      iconoEstado.textContent = "✅";
      textoEstado.textContent = "PIEZA BIEN — APROBADA";
    }

    if (data.alerta) {
      window.alertas.activarAlarmaAnomalia(
        alertaSonora,
        "El sistema ha detectado una posible anomalía en la pieza. Revise antes de emitir su veredicto.",
        "Posible anomalía detectada"
      );
      window.alertas.configurarSilencio("btn-silenciar", "control-sonido");
    } else {
      alertaSonora.style.display = "none";
      window.alertas.mostrarAlertaVisual(
        alertaSonora,
        "Sin indicios de anomalía superficial.",
        "exito",
        "Pieza sin defectos detectados"
      );
      alertaSonora.style.display = "block";
    }

    panelVeredicto.style.display = "block";
    btnGuardarVeredicto.disabled = false;
    textareaObs.value = "";
    ocultarMensaje(mensajeVeredicto);
  }

  function ocultarResultado() {
    panelResultado.style.display = "none";
    panelVeredicto.style.display = "none";
  }

  btnGuardarVeredicto.addEventListener("click", async () => {
    const seleccionado = document.querySelector('input[name="veredicto"]:checked');
    if (!seleccionado) {
      mostrarMensaje(mensajeVeredicto, "Seleccione un veredicto antes de guardar.");
      mensajeVeredicto.className = "alerta advertencia";
      return;
    }
    btnGuardarVeredicto.disabled = true;
    btnGuardarVeredicto.textContent = "Guardando...";
    ocultarMensaje(mensajeVeredicto);

    try {
      await window.api.guardarVeredicto(
        inputAnalisisId.value,
        seleccionado.value,
        textareaObs.value
      );
      mensajeVeredicto.className = "alerta exito";
      mensajeVeredicto.textContent =
        "Veredicto '" + seleccionado.value + "' registrado correctamente.";
      mostrarMensaje(mensajeVeredicto, "");
      window.alertas.detenerSonidoAlerta();
    } catch (err) {
      console.error(err);
      mensajeVeredicto.className = "alerta error";
      mensajeVeredicto.textContent = "No se pudo guardar el veredicto: " + err.message;
      mostrarMensaje(mensajeVeredicto, "");
    } finally {
      btnGuardarVeredicto.disabled = false;
      btnGuardarVeredicto.textContent = "Guardar veredicto";
    }
  });

  const btnRegresar = document.getElementById("btn-regresar");
  if (btnRegresar) {
    btnRegresar.addEventListener("click", () => {
      window.location.href = "index.html";
    });
  }
})();
