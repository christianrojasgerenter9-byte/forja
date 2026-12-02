
(function () {
  "use strict";

  if (window.FORJAYoga) return;
  const POSTURAS_YOGA = {
    perro_abajo: {
      nombre: "perro boca abajo",
      segundos: 30,
      video: "forja-yoga-perro-abajo.mp4",
      respiracion: "Inhala al alargar la espalda, exhala bajando talones con suavidad."
    },
    cobra: {
      nombre: "cobra suave",
      segundos: 25,
      video: "forja-yoga-cobra.mp4",
      respiracion: "Inhala abriendo el pecho sin forzar lumbar, exhala al bajar."
    }
  };
  function renderizarRutina(contenedor) {
    if (!contenedor) return;

    const tarjetas = Object.entries(POSTURAS_YOGA)
      .map(function ([clave, postura]) {
        return (
          "<div class=\"card\" style=\"margin-bottom:12px;\">" +
          "<strong>" + postura.nombre + "</strong> (" + postura.segundos + "s)<br>" +
          "<small>" + postura.respiracion + "</small><br>" +
          (postura.video ?
            "<div style=\"position:relative;width:100%;height:min(72vh,560px);margin:12px 0;border-radius:12px;overflow:hidden;background:#000;\">" +
            "<div style=\"position:absolute;inset:-30px;background:url('" + postura.video.replace(".mp4", ".jpg") + "') center/cover;filter:blur(22px) brightness(.4);\"></div>" +
            "<video src=\"" + postura.video + "\" poster=\"" + postura.video.replace(".mp4", ".jpg") + "\" muted loop playsinline controls preload=\"none\" style=\"position:relative;display:block;height:100%;width:100%;object-fit:contain;\"></video>" +
            "</div>" : "") +
          "<button type=\"button\" class=\"btn btn-molten\" data-postura=\"" + clave +
          "\">Iniciar</button>" +
          "</div>"
        );
      })
      .join("");

    contenedor.innerHTML =
      "<section id=\"forja-yoga-app\">" +
      tarjetas +
      "<div id=\"forja-yoga-timer\" class=\"card\" style=\"margin-top:12px;text-align:center;font-size:20px;display:none;\"></div>" +
      "</section>";

    contenedor.querySelectorAll("button[data-postura]").forEach(function (boton) {
      boton.addEventListener("click", function () {
        const clave = boton.getAttribute("data-postura");
        iniciarTemporizador(POSTURAS_YOGA[clave]);
      });
    });
  }
  let intervaloYoga = null;

  function iniciarTemporizador(postura) {
    const caja = document.getElementById("forja-yoga-timer");
    if (!postura || !caja) return;

    if (intervaloYoga) clearInterval(intervaloYoga);

    let restante = postura.segundos;
    caja.style.display = "block";
    caja.innerHTML = "<strong>" + postura.nombre + "</strong><br><span id=\"yoga-seg\" style=\"color:var(--orange);font-size:64px;font-weight:800;\">" + restante + "</span>s";

    intervaloYoga = setInterval(function () {
      restante -= 1;
      const span = document.getElementById("yoga-seg");
      if (span) span.textContent = String(restante);

      if (restante <= 0) {
        clearInterval(intervaloYoga);
        caja.innerHTML = "<strong>¡Listo!</strong> Completaste <strong>" + postura.nombre + "</strong>.";
      }
    }, 1000);
  }
  function montarModulo() {
    // Busca un contenedor existente o usa el body como respaldo seguro
    const destino = document.getElementById("vista-yoga") || document.body;
    renderizarRutina(destino);
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", montarModulo);
  } else {
    montarModulo();
  }
  window.FORJAYoga = {
    montar: renderizarRutina
  };
})();