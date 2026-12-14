(function () {
  const rutasProtegidas = ["panel.html", "analisis.html", "historial.html", "entrenar-ia.html"];
  const rutaActual = window.location.pathname.split("/").pop();

  if (rutasProtegidas.includes(rutaActual) && !window.api.estaAutenticado()) {
    window.location.href = "index.html";
    return;
  }

  const btnCerrar = document.querySelector('a[href="index.html"]');
  if (btnCerrar) {
    btnCerrar.addEventListener("click", (e) => {
      e.preventDefault();
      window.api.cerrarSesion();
      window.location.href = "index.html";
    });
  }

  const nombreEl = document.getElementById("usuario-nombre");
  if (nombreEl && window.api.estaAutenticado()) {
    const insp = window.api.obtenerInspector();
    if (insp) nombreEl.textContent = insp.nombre;
  }
})();
