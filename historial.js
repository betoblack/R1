(function () {
  const tabla = document.getElementById("tabla-historial");
  const mensaje = document.getElementById("mensaje-historial");

  async function cargarHistorial() {
    try {
      const data = await window.api.obtenerHistorial();
      tabla.innerHTML = "";
      if (!data || data.length === 0) {
        tabla.innerHTML = '<tr><td colspan="6" style="padding: var(--espacio-4); text-align:center; color: var(--color-texto-suave);">No hay análisis registrados.</td></tr>';
        return;
      }
      data.forEach((item) => {
        const fila = document.createElement("tr");
        const defectos = (item.defectos || []).map((d) => d.tipo).join(", ") || "Ninguno";
        const veredicto = item.veredicto || "Pendiente";
        fila.innerHTML =
          '<td style="padding: var(--espacio-2); font-family: monospace;">' + item.analisis_id + '</td>' +
          '<td style="padding: var(--espacio-2);">' + item.fecha + '</td>' +
          '<td style="padding: var(--espacio-2);">' + item.inspector + '</td>' +
          '<td style="padding: var(--espacio-2);">' + defectos + '</td>' +
          '<td style="padding: var(--espacio-2);">' + (item.alerta ? "SÍ" : "No") + '</td>' +
          '<td style="padding: var(--espacio-2); font-weight:600;">' + veredicto + '</td>';
        tabla.appendChild(fila);
      });
    } catch (err) {
      mensaje.textContent = err.message;
      mensaje.style.display = "flex";
      tabla.innerHTML = '<tr><td colspan="6" style="padding: var(--espacio-4); text-align:center; color: var(--color-texto-suave);">Error al cargar historial.</td></tr>';
    }
  }

  cargarHistorial();
})();
