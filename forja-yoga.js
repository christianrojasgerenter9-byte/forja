
(function () {
  "use strict";

  if (window.FORJAYoga) return;

  // ── 1. Las posturas ──────────────────────────────────────────────
  // Cada postura tiene: nombre, segundos, emoji (se ve si no hay video),
  // video (opcional) y una indicación de respiración.
  // Para agregar el video de una postura nueva, solo pon su archivo en "video".
  const POSTURAS_YOGA = {
    sentado: {
      nombre: "postura fácil",
      segundos: 40,
      emoji: "🧘",
      respiracion: "Sentado con piernas cruzadas y espalda larga. Inhala 4 tiempos, exhala 6."
    },
    gato_vaca: {
      nombre: "gato-vaca",
      segundos: 40,
      emoji: "🐈",
      respiracion: "En cuatro apoyos: inhala bajando el abdomen y mirando al frente, exhala redondeando la espalda."
    },
    perro_abajo: {
      nombre: "perro boca abajo",
      segundos: 30,
      emoji: "🐕",
      video: "forja-yoga-perro-abajo.mp4",
      respiracion: "Inhala al alargar la espalda, exhala bajando talones con suavidad."
    },
    cobra: {
      nombre: "cobra suave",
      segundos: 25,
      emoji: "🐍",
      video: "forja-yoga-cobra.mp4",
      respiracion: "Inhala abriendo el pecho sin forzar lumbar, exhala al bajar."
    },
    nino: {
      nombre: "postura del niño",
      segundos: 40,
      emoji: "🙇",
      respiracion: "Glúteos a los talones y brazos al frente. Respira hacia la espalda baja."
    },
    guerrero: {
      nombre: "guerrero II",
      segundos: 30,
      emoji: "⚔️",
      respiracion: "Rodilla de enfrente sobre el tobillo, brazos largos. Respira firme; a la mitad cambia de lado."
    },
    torsion: {
      nombre: "torsión sentado",
      segundos: 30,
      emoji: "🌀",
      respiracion: "Inhala creciendo, exhala girando desde el pecho. A la mitad cambia de lado."
    },
    savasana: {
      nombre: "relajación final",
      segundos: 60,
      emoji: "😌",
      respiracion: "Boca arriba, brazos sueltos. Deja que la respiración vaya sola."
    }
  };

  // ── 2. La rutina: el orden en que se hacen las posturas ──────────
  const RUTINA = {
    nombre: "Despertar",
    descripcion: "Movilidad suave para empezar el día o soltar el cuerpo después de entrenar.",
    pasos: ["sentado", "gato_vaca", "perro_abajo", "cobra", "nino", "guerrero", "torsion", "savasana"]
  };

  const DESCANSO = 5; // segundos para cambiar de postura

  // ── 3. Estilos (solo para Yoga; todos empiezan con "yg-") ────────
  function ponerEstilos() {
    if (document.getElementById("yg-estilos")) return;
    const css =
      ".yg-head{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}" +
      ".yg-meta{color:var(--muted);font-size:13px;margin-top:4px}" +
      ".yg-player{text-align:center}" +
      ".yg-media{position:relative;width:100%;height:min(60vh,480px);margin:12px 0;border-radius:12px;overflow:hidden;background:#000;display:flex;align-items:center;justify-content:center}" +
      ".yg-media .yg-blur{position:absolute;inset:-30px;background-position:center;background-size:cover;filter:blur(22px) brightness(.4)}" +
      ".yg-media video{position:relative;display:block;height:100%;width:100%;object-fit:contain}" +
      ".yg-emoji{font-size:110px;line-height:1}" +
      ".yg-fase{color:var(--muted);font-size:12px;letter-spacing:.12em;text-transform:uppercase}" +
      ".yg-nombre{font-size:22px;font-weight:800;text-transform:capitalize;margin:4px 0}" +
      ".yg-seg{color:var(--orange);font-size:64px;font-weight:800;line-height:1}" +
      ".yg-barra{height:6px;border-radius:6px;background:var(--line);overflow:hidden;margin:14px 0 6px}" +
      ".yg-barra i{display:block;height:100%;width:0;background:var(--orange);transition:width .4s}" +
      ".yg-botones{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:12px}" +
      ".yg-lista{display:grid;gap:8px;margin-top:12px}" +
      ".yg-item{display:flex;align-items:center;gap:12px;padding:10px 12px;border:1px solid var(--line);border-radius:12px;cursor:pointer;transition:opacity .3s,filter .3s,border-color .3s}" +
      ".yg-item b{text-transform:capitalize}" +
      ".yg-item small{color:var(--muted)}" +
      ".yg-item .yg-ic{font-size:26px;width:34px;text-align:center}" +
      ".yg-item .yg-t{margin-left:auto;color:var(--muted);font-size:13px;white-space:nowrap}" +
      // Modo enfoque, igual que en las rutinas: se ilumina solo la postura actual
      ".yg-corriendo .yg-item{opacity:.35;filter:grayscale(.7)}" +
      ".yg-corriendo .yg-item.yg-actual{opacity:1;filter:none;border-color:var(--orange);box-shadow:var(--glow)}" +
      ".yg-item.yg-hecha .yg-t::before{content:'✓ ';color:var(--orange)}";
    const tag = document.createElement("style");
    tag.id = "yg-estilos";
    tag.textContent = css;
    document.head.appendChild(tag);
  }

  // ── 4. Estado de la rutina ──────────────────────────────────────
  let indice = 0;          // qué postura va
  let restante = 0;        // segundos que faltan
  let fase = "lista";      // "lista" | "prepara" | "postura" | "fin"
  let pausado = false;
  let intervaloYoga = null;
  let raiz = null;         // el <section> de Yoga

  function totalSegundos() {
    return RUTINA.pasos.reduce(function (s, k) { return s + POSTURAS_YOGA[k].segundos; }, 0);
  }

  function portada(video) { return video.replace(".mp4", ".jpg"); }

  // ── 5. Dibujar la pantalla ──────────────────────────────────────
  function renderizarRutina(contenedor) {
    if (!contenedor) return;
    // Si la rutina ya está dibujada aquí, no la borres (así no se corta si va corriendo)
    if (raiz && contenedor.contains(raiz)) return;
    ponerEstilos();

    const minutos = Math.round((totalSegundos() + DESCANSO * (RUTINA.pasos.length - 1)) / 60);

    const lista = RUTINA.pasos.map(function (clave, i) {
      const p = POSTURAS_YOGA[clave];
      return (
        "<div class=\"yg-item\" data-i=\"" + i + "\">" +
        "<span class=\"yg-ic\">" + p.emoji + "</span>" +
        "<span><b>" + (i + 1) + ". " + p.nombre + "</b><br><small>" + p.respiracion + "</small></span>" +
        "<span class=\"yg-t\">" + p.segundos + "s</span>" +
        "</div>"
      );
    }).join("");

    contenedor.innerHTML =
      "<section id=\"forja-yoga-app\">" +
        "<div class=\"card\" style=\"margin-bottom:12px;\">" +
          "<div class=\"yg-head\">" +
            "<div><strong style=\"font-size:20px;\">🧘 Rutina " + RUTINA.nombre + "</strong>" +
            "<div class=\"yg-meta\">" + RUTINA.pasos.length + " posturas · ~" + minutos + " min</div></div>" +
            "<button type=\"button\" class=\"btn btn-molten\" data-yg=\"empezar\">Empezar rutina</button>" +
          "</div>" +
          "<p class=\"yg-meta\" style=\"margin:8px 0 0;\">" + RUTINA.descripcion + "</p>" +
        "</div>" +
        "<div id=\"yg-player\" class=\"card yg-player\" style=\"margin-bottom:12px;display:none;\"></div>" +
        "<div class=\"card\"><strong>Posturas</strong>" +
          "<div class=\"yg-meta\">Toca una para empezar desde ahí.</div>" +
          "<div class=\"yg-lista\">" + lista + "</div>" +
        "</div>" +
      "</section>";

    raiz = contenedor.querySelector("#forja-yoga-app");

    // Un solo "escuchador" para todos los botones (delegación de eventos)
    raiz.addEventListener("click", function (e) {
      const boton = e.target.closest("[data-yg]");
      const item = e.target.closest(".yg-item");
      if (boton) {
        const accion = boton.getAttribute("data-yg");
        if (accion === "empezar") empezar(0);
        if (accion === "pausa") pausar();
        if (accion === "saltar") siguiente();
        if (accion === "salir") detener();
      } else if (item) {
        empezar(Number(item.getAttribute("data-i")));
      }
    });
  }

  // Dibuja la postura que toca en el reproductor
  function pintarPlayer() {
    const player = raiz && raiz.querySelector("#yg-player");
    if (!player) return;
    player.style.display = "block";

    if (fase === "fin") {
      player.innerHTML =
        "<div class=\"yg-emoji\" style=\"margin:10px 0;\">🏆</div>" +
        "<div class=\"yg-nombre\">¡Rutina completada!</div>" +
        "<div class=\"yg-meta\">Terminaste " + RUTINA.pasos.length + " posturas. Buen trabajo.</div>" +
        "<div class=\"yg-botones\">" +
          "<button type=\"button\" class=\"btn btn-molten\" data-yg=\"empezar\">Repetir</button>" +
          "<button type=\"button\" class=\"btn btn-ghost\" data-yg=\"salir\">Cerrar</button>" +
        "</div>";
      return;
    }

    const p = POSTURAS_YOGA[RUTINA.pasos[indice]];
    const media = p.video
      ? "<div class=\"yg-blur\" style=\"background-image:url('" + portada(p.video) + "')\"></div>" +
        "<video src=\"" + p.video + "\" poster=\"" + portada(p.video) + "\" muted loop playsinline autoplay></video>"
      : "<span class=\"yg-emoji\">" + p.emoji + "</span>";

    player.innerHTML =
      "<div class=\"yg-fase\">" + (fase === "prepara" ? "Prepárate · sigue" : "Postura " + (indice + 1) + " de " + RUTINA.pasos.length) + "</div>" +
      "<div class=\"yg-nombre\">" + p.nombre + "</div>" +
      "<div class=\"yg-media\">" + media + "</div>" +
      "<div class=\"yg-seg\" id=\"yg-seg\">" + restante + "</div>" +
      "<div class=\"yg-meta\" style=\"margin-top:8px;\">" + p.respiracion + "</div>" +
      "<div class=\"yg-barra\"><i id=\"yg-barra\" style=\"width:" + progreso() + "%\"></i></div>" +
      "<div class=\"yg-botones\">" +
        "<button type=\"button\" class=\"btn btn-ghost\" data-yg=\"pausa\">" + (pausado ? "▶ Seguir" : "⏸ Pausa") + "</button>" +
        "<button type=\"button\" class=\"btn btn-ghost\" data-yg=\"saltar\">⏭ Saltar</button>" +
        "<button type=\"button\" class=\"btn btn-ghost\" data-yg=\"salir\">✕ Salir</button>" +
      "</div>";

    const v = player.querySelector("video");
    if (v) { const pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); }
  }

  // Ilumina en la lista la postura actual y marca las hechas
  function pintarLista() {
    if (!raiz) return;
    const caja = raiz.querySelector(".yg-lista");
    caja.classList.toggle("yg-corriendo", fase === "prepara" || fase === "postura");
    caja.querySelectorAll(".yg-item").forEach(function (el, i) {
      el.classList.toggle("yg-actual", i === indice && fase !== "fin");
      el.classList.toggle("yg-hecha", i < indice || fase === "fin");
    });
  }

  // Qué porcentaje de la rutina llevas
  function progreso() {
    const p = POSTURAS_YOGA[RUTINA.pasos[indice]];
    const hecho = fase === "postura" ? (p.segundos - restante) / p.segundos : 0;
    return Math.round(((indice + hecho) / RUTINA.pasos.length) * 100);
  }

  // ── 6. El temporizador ──────────────────────────────────────────
  function empezar(desde) {
    indice = desde || 0;
    pausado = false;
    // La primera postura arranca con unos segundos para acomodarte
    fase = "prepara";
    restante = DESCANSO;
    arrancarReloj();
    pintarPlayer();
    pintarLista();
    const player = raiz.querySelector("#yg-player");
    if (player && player.scrollIntoView) player.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function arrancarReloj() {
    if (intervaloYoga) clearInterval(intervaloYoga);
    intervaloYoga = setInterval(tic, 1000);
  }

  function tic() {
    if (pausado) return;
    restante -= 1;
    if (restante > 0) {
      const seg = document.getElementById("yg-seg");
      if (seg) seg.textContent = String(restante);
      const barra = document.getElementById("yg-barra");
      if (barra) barra.style.width = progreso() + "%";
      return;
    }
    // Se acabó el tiempo: de "prepara" pasa a la postura, de la postura a la siguiente
    if (fase === "prepara") {
      fase = "postura";
      restante = POSTURAS_YOGA[RUTINA.pasos[indice]].segundos;
      avisar();
      pintarPlayer();
    } else {
      siguiente();
    }
  }

  function siguiente() {
    avisar();
    if (indice >= RUTINA.pasos.length - 1) {
      terminar();
      return;
    }
    indice += 1;
    fase = "prepara";
    restante = DESCANSO;
    pausado = false;
    pintarPlayer();
    pintarLista();
  }

  function pausar() {
    pausado = !pausado;
    const v = raiz.querySelector("#yg-player video");
    if (v) { if (pausado) v.pause(); else v.play().catch(function () {}); }
    const b = raiz.querySelector("[data-yg=\"pausa\"]");
    if (b) b.textContent = pausado ? "▶ Seguir" : "⏸ Pausa";
  }

  function terminar() {
    clearInterval(intervaloYoga);
    intervaloYoga = null;
    fase = "fin";
    pintarPlayer();
    pintarLista();
  }

  function detener() {
    clearInterval(intervaloYoga);
    intervaloYoga = null;
    fase = "lista";
    indice = 0;
    const player = raiz.querySelector("#yg-player");
    if (player) { player.style.display = "none"; player.innerHTML = ""; }
    pintarLista();
  }

  // Vibra el celular al cambiar de postura (si se puede)
  function avisar() {
    try { if (navigator.vibrate) navigator.vibrate(200); } catch (e) {}
  }

  // ── 7. Montar ───────────────────────────────────────────────────
  function montarModulo() {
    const destino = document.getElementById("vista-yoga");
    if (destino) renderizarRutina(destino);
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
