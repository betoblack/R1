(function () {
  const estadoTexto = document.getElementById("estado-texto");
  const estadoDetalle = document.getElementById("estado-detalle");

  const zonaDrop = document.getElementById("zona-drop");
  const inputFotos = document.getElementById("input-fotos");
  const mensajeDrop = document.getElementById("mensaje-drop");
  const listaArchivos = document.getElementById("lista-archivos");
  const itemsArchivos = document.getElementById("items-archivos");
  const btnEntrenar = document.getElementById("btn-entrenar");
  const resultadoEntrenamiento = document.getElementById("resultado-entrenamiento");

  let archivosSeleccionados = [];

  const ETIQUETAS = [
    { valor: "buena", nombre: "Buena (sin defectos)", clase: "badge-buena" },
    { valor: "grietas", nombre: "Grietas", clase: "badge-grietas" },
    { valor: "burbujas", nombre: "Burbujas", clase: "badge-burbujas" },
    { valor: "decoloracion", nombre: "Decoloración", clase: "badge-decoloracion" },
    { valor: "esmaltado", nombre: "Defecto de esmaltado", clase: "badge-esmaltado" },
  ];

  function mostrarMensaje(elemento, texto, tipo = "error") {
    elemento.textContent = texto;
    elemento.className = "alerta " + tipo;
    elemento.style.display = "flex";
  }
  function ocultarMensaje(elemento) {
    elemento.style.display = "none";
  }

  function actualizarEstadoModelo() {
    fetch("/api/ia/estado", { method: "GET" })
      .then((r) => r.json())
      .then((datos) => {
        const entrenado = datos.entrenado;
        const total = datos.total_muestras || 0;
        estadoTexto.textContent = entrenado
          ? "Modelo entrenado (" + total + " muestra(s))"
          : "Modelo NO entrenado (suba fotos para empezar)";
        estadoTexto.style.color = entrenado ? "var(--color-exito)" : "var(--color-texto-suave)";

        let html = "<strong>Conteo por clase:</strong><br>";
        const conteo = datos.conteo_por_clase || {};
        ETIQUETAS.forEach((e) => {
          const c = conteo[e.valor] || 0;
          html +=
            '<span class="badge-clase ' + e.clase + '">' +
            e.nombre + ": " + c + "</span>";
        });
        estadoDetalle.innerHTML = html;
      })
      .catch(() => {
        estadoTexto.textContent = "No se pudo conectar al servidor";
        estadoTexto.style.color = "var(--color-texto-suave)";
      });
  }

  function renderListaArchivos() {
    if (archivosSeleccionados.length === 0) {
      listaArchivos.style.display = "none";
      btnEntrenar.disabled = true;
      return;
    }
    listaArchivos.style.display = "block";
    btnEntrenar.disabled = false;
    itemsArchivos.innerHTML = "";

    archivosSeleccionados.forEach((item, index) => {
      const etiquetaObj = ETIQUETAS.find((e) => e.valor === item.etiqueta);
      const fila = document.createElement("div");
      fila.style.display = "flex";
      fila.style.alignItems = "center";
      fila.style.justifyContent = "space-between";
      fila.style.padding = "var(--espacio-2)";
      fila.style.borderBottom = "1px solid var(--color-borde)";
      fila.style.fontSize = "var(--tamano-pequeno)";
      fila.innerHTML =
        '<span title="' + item.file.name + '">' + item.file.name + "</span>" +
        '<select style="margin-left: var(--espacio-2); padding: 2px 6px; font-size: var(--tamano-pequeno);">' +
        ETIQUETAS.map((e) =>
          '<option value="' + e.valor + '" ' +
          (e.valor === item.etiqueta ? "selected" : "") + ">" +
          e.nombre + "</option>"
        ).join("") +
        '</select>' +
        '<button type="button" class="btn btn-ghost btn-icono" style="padding: var(--espacio-1);" title="Eliminar">✕</button>';

      const select = fila.querySelector("select");
      select.addEventListener("change", () => {
        archivosSeleccionados[index].etiqueta = select.value;
      });

      const btnEliminar = fila.querySelector("button");
      btnEliminar.addEventListener("click", () => {
        archivosSeleccionados.splice(index, 1);
        renderListaArchivos();
      });

      itemsArchivos.appendChild(fila);
    });
  }

  zonaDrop.addEventListener("click", () => inputFotos.click());
  zonaDrop.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      inputFotos.click();
    }
  });
  zonaDrop.addEventListener("dragover", (e) => {
    e.preventDefault();
    zonaDrop.classList.add("arrastrando");
  });
  zonaDrop.addEventListener("dragleave", () => {
    zonaDrop.classList.remove("arrastrando");
  });
  zonaDrop.addEventListener("drop", (e) => {
    e.preventDefault();
    zonaDrop.classList.remove("arrastrando");
    agregarArchivos(e.dataTransfer.files);
  });

  inputFotos.addEventListener("change", (e) => {
    agregarArchivos(e.target.files);
    inputFotos.value = "";
  });

  function agregarArchivos(files) {
    const validos = ["image/jpeg", "image/png", "image/webp"];
    let nuevos = 0;
    for (const file of files) {
      if (!validos.includes(file.type)) {
        mostrarMensaje(mensajeDrop, "Tipo no permitido: " + file.name);
        continue;
      }
      archivosSeleccionados.push({ file, etiqueta: "buena" });
      nuevos++;
    }
    if (nuevos > 0) {
      ocultarMensaje(mensajeDrop);
      renderListaArchivos();
    }
  }

  btnEntrenar.addEventListener("click", async () => {
    if (archivosSeleccionados.length === 0) return;
    btnEntrenar.disabled = true;
    btnEntrenar.textContent = "Entrenando...";
    resultadoEntrenamiento.innerHTML = "";

    const formData = new FormData();
    for (const item of archivosSeleccionados) {
      formData.append("imagen", item.file);
      formData.append("etiqueta", item.etiqueta);
    }

    try {
      const resp = await fetch("/api/ia/entrenar", {
        method: "POST",
        body: formData,
      });
      const datos = await resp.json();
      if (resp.status === 200) {
        resultadoEntrenamiento.innerHTML =
          '<div class="alerta exito">' +
          "<strong>✅ " + datos.mensaje + "</strong><br>" +
          "Total muestras: " + datos.estado_modelo.total_muestras +
          "</div>";
        archivosSeleccionados = [];
        renderListaArchivos();
        actualizarEstadoModelo();
      } else {
        resultadoEntrenamiento.innerHTML =
          '<div class="alerta error">Error: ' + (datos.error || "desconocido") + "</div>";
      }
    } catch (err) {
      resultadoEntrenamiento.innerHTML =
        '<div class="alerta error">Error de conexión: ' + err.message + "</div>";
    } finally {
      btnEntrenar.disabled = false;
      btnEntrenar.textContent = "Entrenar modelo con estas fotos";
    }
  });

  const zonaPred = document.getElementById("zona-pred");
  const inputPred = document.getElementById("input-pred");
  const mensajePred = document.getElementById("mensaje-pred");
  const btnPredecir = document.getElementById("btn-predecir");
  const resultadoPred = document.getElementById("resultado-pred");
  const resultadoTexto = document.getElementById("resultado-texto");
  const alertaResultado = document.getElementById("alerta-resultado");
  const vistaPreviaPred = document.getElementById("vista-previa-pred");

  let archivoPred = null;

  zonaPred.addEventListener("click", () => inputPred.click());
  zonaPred.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      inputPred.click();
    }
  });
  zonaPred.addEventListener("dragover", (e) => {
    e.preventDefault();
    zonaPred.classList.add("arrastrando");
  });
  zonaPred.addEventListener("dragleave", () => {
    zonaPred.classList.remove("arrastrando");
  });
  zonaPred.addEventListener("drop", (e) => {
    e.preventDefault();
    zonaPred.classList.remove("arrastrando");
    if (e.dataTransfer.files.length) {
      seleccionarArchivoPred(e.dataTransfer.files[0]);
    }
  });

  inputPred.addEventListener("change", (e) => {
    if (e.target.files.length) {
      seleccionarArchivoPred(e.target.files[0]);
      inputPred.value = "";
    }
  });

  function seleccionarArchivoPred(file) {
    const validos = ["image/jpeg", "image/png", "image/webp"];
    if (!validos.includes(file.type)) {
      mostrarMensaje(mensajePred, "Tipo de archivo no permitido.");
      btnPredecir.disabled = true;
      archivoPred = null;
      vistaPreviaPred.style.display = "none";
      return;
    }
    archivoPred = file;
    ocultarMensaje(mensajePred);
    btnPredecir.disabled = false;

    const url = URL.createObjectURL(file);
    vistaPreviaPred.src = url;
    vistaPreviaPred.style.display = "block";
    resultadoPred.style.display = "none";
  }

  btnPredecir.addEventListener("click", async () => {
    if (!archivoPred) return;
    btnPredecir.disabled = true;
    btnPredecir.textContent = "Prediciendo...";
    resultadoPred.style.display = "none";

    const formData = new FormData();
    formData.append("imagen", archivoPred);

    try {
      const resp = await fetch("/api/ia/predecir", {
        method: "POST",
        body: formData,
      });
      const datos = await resp.json();
      if (resp.status === 200) {
        resultadoPred.style.display = "block";
        const defectos = datos.defectos || [];
        const alerta = datos.alerta;

        if (alerta && defectos.length > 0) {
          resultadoTexto.textContent =
            "Defecto(s) detectado(s): " +
            defectos.map((d) => d.tipo + " (" + Math.round(d.confianza * 100) + "%)").join(", ");
          alertaResultado.innerHTML =
            '<div class="alerta-pred alerta"><strong>⚠️ ANOMALÍA DETECTADA</strong></div>';
        } else {
          resultadoTexto.textContent = "Pieza buena: sin defectos detectados.";
          alertaResultado.innerHTML =
            '<div class="alerta-pred ok"><strong>✅ PIEZA BUENA</strong></div>';
        }
      } else {
        alertaResultado.innerHTML =
          '<div class="alerta-pred alerta">Error: ' + (datos.error || "desconocido") + "</div>";
        resultadoPred.style.display = "block";
      }
    } catch (err) {
      alertaResultado.innerHTML =
        '<div class="alerta-pred alerta">Error de conexión: ' + err.message + "</div>";
      resultadoPred.style.display = "block";
    } finally {
      btnPredecir.disabled = false;
      btnPredecir.textContent = "Predecir defecto";
    }
  });

  actualizarEstadoModelo();
  setInterval(actualizarEstadoModelo, 5000);
})();
