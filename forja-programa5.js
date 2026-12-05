/*
 * FORJA · Programa de 5 días (Empuje · Tirón · Pierna · Torso · Pierna + core)
 * Módulo aislado y OPCIONAL (solo PRO, entorno Gimnasio):
 *  - No cambia el split clásico ni el diseño. Es un interruptor en "Tu semana".
 *  - Apagado = la app queda exactamente igual que antes.
 *  - Reutiliza los grupos que ya existen (pecho, hombro, brazo, espalda, pierna, abs),
 *    así que racha, calendario, muñeco, registro de series y drop set siguen funcionando.
 *  - Guarda solo la clave "forja_prog5" en localStorage.
 * Se carga al final de index.html, después de forja-box.js:
 *   <script src="forja-programa5.js"></script>
 */
(function () {
  "use strict";
  if (window.FORJAPrograma5 || !document.getElementById("weekList")) return;

  var LS = "forja_prog5";

  /* ---------- Ejercicios (mismo formato que ROUTINES: n, s, r, max) ---------- */
  function E(n, s, r, max) { return { n: n, s: s, r: r, max: max }; }

  /* Variantes por grupo. "dow": 1=lun ... 5=vie. "def" = lo que se ve si eliges ese grupo otro día. */
  var VAR = {
    pecho: {
      def: { label: "Pecho", ex: [
        E("Press de banca con barra", 4, "6-8", "10"),
        E("Press inclinado con mancuernas", 4, "8-10", "12"),
        E("Aperturas en peck deck", 3, "12-15", "20")
      ] },
      4: { label: "Pecho", ex: [
        E("Press inclinado con barra", 3, "8-10", "12"),
        E("Aperturas con mancuernas en banco inclinado", 3, "12", "15"),
        E("Cruce de poleas", 3, "12-15", "20")
      ] }
    },
    hombro: {
      def: { label: "Hombro + tríceps", ex: [
        E("Press militar con mancuernas", 3, "8-10", "12"),
        E("Elevaciones laterales", 4, "12-15", "20"),
        E("Extensión de tríceps en polea", 3, "10-12", "15"),
        E("Extensión de tríceps en polea sobre la cabeza (cuerda)", 3, "10-12", "15")
      ] }
    },
    espalda: {
      def: { label: "Espalda", ex: [
        E("Dominadas", 4, "6-10", "12"),
        E("Remo con barra", 4, "8-10", "12"),
        E("Jalón al pecho en polea", 3, "10-12", "15"),
        E("Remo en polea baja", 3, "10-12", "15"),
        E("Face pull en polea", 3, "15", "20")
      ] },
      4: { label: "Espalda", ex: [
        E("Jalón al pecho agarre ancho", 3, "10-12", "15"),
        E("Remo en polea baja", 3, "10-12", "15"),
        E("Pullover con mancuerna", 3, "12-15", "18")
      ] }
    },
    brazo: {
      def: { label: "Brazo", ex: [
        E("Curl de bíceps con mancuernas", 4, "8-10", "12"),
        E("Curl martillo con mancuernas", 3, "10", "12"),
        E("Extensión de tríceps en polea", 4, "10", "12"),
        E("Curl sentado alternado", 3, "10 c/brazo", "12"),
        E("Curl concentrado con mancuerna", 3, "10 c/brazo", "12"),
        E("Extensión de tríceps en polea sobre la cabeza (cuerda)", 3, "10-12", "15")
      ] }
    },
    pierna: {
      def: { label: "Pierna (cuádriceps)", ex: [
        E("Sentadilla con barra", 4, "6-8", "10"),
        E("Prensa de pierna", 4, "10-12", "15"),
        E("Zancadas con mancuernas", 3, "10 c/pierna", "15"),
        E("Extensión de cuádriceps", 3, "12-15", "20"),
        E("Elevación de pantorrilla", 4, "15", "20")
      ] },
      5: { label: "Pierna (femoral y glúteo)", ex: [
        E("Peso muerto rumano", 4, "8-10", "12"),
        E("Puente de glúteo con barra (hip thrust)", 4, "10-12", "15"),
        E("Curl femoral acostado en máquina", 3, "10-12", "15"),
        E("Abductores en máquina (hip abductor)", 3, "12-15", "20"),
        E("Elevación de pantorrilla de pie", 3, "15", "20")
      ] }
    },
    abs: {
      def: { label: "Core", ex: [
        E("Elevación de piernas colgado", 3, "12", "18"),
        E("Crunch en polea alta", 3, "12", "15"),
        E("Plancha (plank)", 3, "45 seg", "90 seg")
      ] }
    }
  };

  /* Split del programa (0=domingo). Máx. 2 grupos por día, como el selector de la app. */
  var P5_DAYS = { 1: ["pecho", "hombro"], 2: ["espalda", "brazo"], 3: ["pierna"], 4: ["pecho", "espalda"], 5: ["pierna", "abs"], 6: [], 0: [] };

  function cuenta(dow) {
    return (P5_DAYS[dow] || []).reduce(function (a, g) { return a + pick(g, dow).ex.length; }, 0);
  }
  function pick(g, dow) { var v = VAR[g]; return v[dow] || v.def; }

  var P5_WEEK = [
    ["LUN", "Empuje", cuenta(1) + " ejercicios"],
    ["MAR", "Tirón", cuenta(2) + " ejercicios"],
    ["MIÉ", "Pierna A", cuenta(3) + " ejercicios"],
    ["JUE", "Torso", cuenta(4) + " ejercicios"],
    ["VIE", "Pierna B + core", cuenta(5) + " ejercicios"],
    ["SÁB", "Descanso", "Recuperación"],
    ["DOM", "Descanso", "Recuperación"]
  ];

  /* ---------- Estado ---------- */
  function lee() { try { return localStorage.getItem(LS) === "1"; } catch (e) { return false; } }
  function guarda(v) { try { localStorage.setItem(LS, v ? "1" : "0"); } catch (e) { } }
  var quiere = lee();

  function esPro() { try { return plan === "pro"; } catch (e) { return false; } }
  function activo() { return quiere && esPro(); }
  function esGym() { try { return mode === "gym"; } catch (e) { return false; } }

  /* Copia del split y la semana originales para poder volver exactamente a lo de antes */
  var ORIG_DAYS = null, ORIG_WEEK = null;
  function respalda() {
    if (ORIG_DAYS) return;
    try {
      ORIG_DAYS = {}; Object.keys(DAY_GROUPS).forEach(function (k) { ORIG_DAYS[k] = DAY_GROUPS[k].slice(); });
      ORIG_WEEK = WEEK.map(function (r) { return r.slice(); });
    } catch (e) { ORIG_DAYS = null; ORIG_WEEK = null; }
  }
  function aplicaSplit() {
    try {
      respalda();
      if (!ORIG_DAYS) return;
      if (activo()) {
        Object.keys(P5_DAYS).forEach(function (k) { DAY_GROUPS[k] = P5_DAYS[k].slice(); });
        P5_WEEK.forEach(function (r, i) { WEEK[i] = r.slice(); });
      } else {
        Object.keys(ORIG_DAYS).forEach(function (k) { DAY_GROUPS[k] = ORIG_DAYS[k].slice(); });
        ORIG_WEEK.forEach(function (r, i) { WEEK[i] = r.slice(); });
      }
    } catch (e) { }
  }

  /* ---------- Rutinas: solo reemplaza cuando lo que devuelve la app es el juego base de gimnasio ---------- */
  function esBase(r) {
    try { return r === ROUTINES || r === GYM_VOL || r === GYM_DEF; } catch (e) { return false; }
  }
  var cache = { base: null, dow: -1, out: null };
  function dowHoy() { try { return fechaDeKey(hoyKey()).getDay(); } catch (e) { return new Date().getDay(); } }

  function conVariantes(base) {
    var dow = dowHoy();
    if (cache.base === base && cache.dow === dow && cache.out) return cache.out;
    var out = {};
    Object.keys(base).forEach(function (k) { out[k] = base[k]; });
    Object.keys(VAR).forEach(function (g) { if (out[g]) out[g] = pick(g, dow); });
    cache = { base: base, dow: dow, out: out };
    return out;
  }

  if (typeof getRoutines === "function") {
    var prevGet = getRoutines;
    getRoutines = function () {
      var r = prevGet.apply(this, arguments);
      try { if (activo() && esGym() && esBase(r)) return conVariantes(r); } catch (e) { }
      return r;
    };
  }

  /* ---------- Interruptor en "Tu semana" ---------- */
  function refresca() {
    aplicaSplit();
    try { setGruposHoy(null); } catch (e) { }
    try {
      var R = getRoutines();
      if (!R[currentMuscle]) currentMuscle = Object.keys(R)[0];
      sincronizarSeleccion();
    } catch (e) { }
    try { renderMuscleTabs(); } catch (e) { }
    try { renderExercises(); } catch (e) { }
    try { fillProgSelects(); } catch (e) { }
    try { renderHome(); } catch (e) { }
  }

  /* Estilo mínimo: en la tira de 7 días no se cortan las palabras a la mitad (solo con el programa activo) */
  try {
    var st = document.createElement("style");
    st.textContent = "#weekList.p5 .week-chip .g{overflow-wrap:normal;word-break:normal;hyphens:none;font-size:9px}";
    document.head.appendChild(st);
  } catch (e) { }

  function pintaUI() {
    var wl = document.getElementById("weekList");
    if (!wl) return;
    try { wl.classList.toggle("p5", activo()); } catch (e) { }
    var box = document.getElementById("prog5Box");
    if (!box) {
      box = document.createElement("div");
      box.id = "prog5Box";
      box.style.cssText = "margin-top:14px";
      wl.insertAdjacentElement("afterend", box);
    }
    box.style.display = "";
    if (!esPro()) {
      box.innerHTML = '<div style="font-size:12px;opacity:.7;line-height:1.5">Programa de 5 días (Empuje, Tirón, Pierna): disponible en modo PRO.</div>';
      return;
    }
    var on = activo();
    box.innerHTML =
      '<div class="hoy-chips" style="margin-top:0">' +
      '<button type="button" class="hoy-chip' + (on ? "" : " on") + '" data-p5="0">Split clásico</button>' +
      '<button type="button" class="hoy-chip' + (on ? " on" : "") + '" data-p5="1">5 días · Empuje, Tirón, Pierna</button>' +
      "</div>" +
      '<div style="font-size:12px;opacity:.7;margin-top:8px;line-height:1.5">' +
      (on ? "Lun empuje · Mar tirón · Mié pierna A · Jue torso · Vie pierna B + core. Sáb y dom descanso." : "Cambia al programa de 5 días de gimnasio (PRO).") +
      (on && !esGym() ? " Los ejercicios del programa aplican en el entorno Gimnasio." : "") +
      "</div>";
    Array.prototype.forEach.call(box.querySelectorAll("[data-p5]"), function (b) {
      b.onclick = function () {
        var nuevo = b.getAttribute("data-p5") === "1";
        if (nuevo === quiere) return;
        quiere = nuevo; guarda(quiere); refresca();
      };
    });
  }

  if (typeof renderHome === "function") {
    var prevHome = renderHome;
    renderHome = function () {
      aplicaSplit();
      var r = prevHome.apply(this, arguments);
      try { pintaUI(); } catch (e) { }
      return r;
    };
  }

  window.FORJAPrograma5 = {
    activo: activo,
    dias: P5_DAYS,
    semana: P5_WEEK,
    activar: function (v) { quiere = !!v; guarda(quiere); refresca(); }
  };

  /* Primer pintado: si ya estaba activado, deja el split y la pantalla coherentes */
  try { if (quiere) refresca(); else pintaUI(); } catch (e) { }
})();
