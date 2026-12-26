/* ============================================================
   FORJA — Convertidor libras ⇄ kilos
   Botón "Libras ⇄ kilos" dentro de cada tarjeta de ejercicio (clase .ex-conv)
   que abre una ventana con dos casillas:
   escribes en una y la otra se llena sola (en los dos sentidos).
   Incluye pesos de discos comunes y manda el resultado a la casilla
   de carga de ese ejercicio (en kg, o en ladrillos/botellas si esa
   tarjeta cuenta en esas unidades).
   Módulo autocontenido: no toca nada más de la app.
   ============================================================ */
(function () {
  'use strict';
  if (window.FORJAConvertidor) return;

  var LB_POR_KG = 2.2046226218;
  var DISCOS_LB = [2.5, 5, 10, 15, 25, 35, 45, 55, 65, 75, 95, 115, 135, 185, 225];
  var DISCOS_KG = [1.25, 2.5, 5, 10, 15, 20, 25];

  function num(v) {
    v = String(v == null ? '' : v).trim().replace(',', '.');
    if (v === '' || v === '.') return NaN;
    var n = parseFloat(v);
    return isFinite(n) ? n : NaN;
  }
  function fmt(n, dec) {
    if (!isFinite(n)) return '';
    var s = n.toFixed(dec == null ? 2 : dec);
    if (s.indexOf('.') >= 0) s = s.replace(/0+$/, '').replace(/\.$/, '');
    return s;
  }
  function redondea(n, paso) { return Math.round(n / paso) * paso; }
  function aKg(lb) { return lb / LB_POR_KG; }
  function aLb(kg) { return kg * LB_POR_KG; }

  var css = [
    '.cv-ov{position:fixed;inset:0;z-index:905;display:none;align-items:flex-end;justify-content:center;',
    'background:rgba(0,0,0,.66);padding:0}',
    '.cv-ov.open{display:flex}',
    '@media (min-width:761px){.cv-ov{align-items:center}}',
    '.cv-card{width:100%;max-width:460px;max-height:92vh;overflow:auto;box-sizing:border-box;',
    'background:var(--surface-solid,#151515);color:var(--text,#ECECEC);border:1px solid var(--line,#3F3F3F);',
    'border-radius:20px 20px 0 0;padding:18px 18px calc(env(safe-area-inset-bottom,0px) + 18px)}',
    '@media (min-width:761px){.cv-card{border-radius:20px}}',
    '.cv-top{display:flex;align-items:center;justify-content:space-between;margin-bottom:4px}',
    '.cv-top h3{margin:0;font-size:18px;letter-spacing:1px}',
    '.cv-x{background:none;border:0;color:var(--muted,#B4B4B4);font-size:26px;line-height:1;cursor:pointer;padding:2px 8px}',
    '.cv-sub{margin:0 0 14px;font-size:12.5px;color:var(--muted,#B4B4B4)}',
    '.cv-par{display:flex;align-items:flex-end;gap:8px}',
    '.cv-par label{flex:1;display:block;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:var(--muted,#B4B4B4)}',
    '.cv-par input{width:100%;box-sizing:border-box;margin-top:6px;padding:14px 12px;font-size:26px;font-weight:700;',
    'text-align:center;color:var(--text,#ECECEC);background:var(--field-bg,#121212);border:1px solid var(--line,#3F3F3F);',
    'border-radius:14px;outline:none}',
    '.cv-par input:focus{border-color:var(--orange,#CCCCCC);box-shadow:0 0 0 2px rgba(204,204,204,.2)}',
    '.cv-sw{flex:none;width:34px;height:34px;margin-bottom:14px;border-radius:50%;display:flex;align-items:center;',
    'justify-content:center;color:var(--orange,#CCCCCC);border:1px solid var(--line,#3F3F3F);font-size:16px}',
    '.cv-res{margin:12px 0 4px;padding:10px 12px;border-radius:12px;background:rgba(204,204,204,.08);',
    'border:1px solid rgba(204,204,204,.22);font-size:13.5px;min-height:20px;text-align:center}',
    '.cv-res b{color:var(--orange,#CCCCCC)}',
    '.cv-acc{display:flex;gap:8px;margin-top:10px}',
    '.cv-acc button{flex:1;padding:11px 8px;border-radius:12px;font-weight:700;font-size:13px;cursor:pointer;',
    'color:var(--text,#ECECEC);background:transparent;border:1px solid var(--line,#3F3F3F)}',
    '.cv-acc button.pri{background:var(--molten,linear-gradient(120deg,#6D6D6D,#9E9E9E));border-color:transparent;color:#fff}',
    '.cv-acc button[hidden]{display:none}',
    '.cv-h{margin:16px 0 7px;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:var(--muted,#B4B4B4)}',
    '.cv-chips{display:flex;flex-wrap:wrap;gap:7px}',
    '.cv-chips button{padding:8px 10px;border-radius:10px;cursor:pointer;font-size:12.5px;line-height:1.25;',
    'color:var(--text,#ECECEC);background:var(--field-bg,#121212);border:1px solid var(--line,#3F3F3F);text-align:center}',
    '.cv-chips button small{display:block;color:var(--muted,#B4B4B4);font-size:11px}',
    '.cv-chips button:active{border-color:var(--orange,#CCCCCC)}'
  ].join('');

  var estilo = document.createElement('style');
  estilo.textContent = css;
  document.head.appendChild(estilo);

  var ov = document.createElement('div');
  ov.className = 'cv-ov';
  ov.setAttribute('role', 'dialog');
  ov.setAttribute('aria-modal', 'true');
  ov.setAttribute('aria-label', 'Convertidor de libras y kilos');
  ov.setAttribute('aria-hidden', 'true');

  function chipsLb() {
    return DISCOS_LB.map(function (lb) {
      return '<button type="button" data-lb="' + lb + '">' + lb + ' lb<small>' + fmt(aKg(lb), 1) + ' kg</small></button>';
    }).join('');
  }
  function chipsKg() {
    return DISCOS_KG.map(function (kg) {
      return '<button type="button" data-kg="' + kg + '">' + kg + ' kg<small>' + fmt(aLb(kg), 1) + ' lb</small></button>';
    }).join('');
  }

  ov.innerHTML =
    '<div class="cv-card">' +
    '<div class="cv-top"><h3>Libras ⇄ Kilos</h3><button type="button" class="cv-x" id="cvX" aria-label="Cerrar">×</button></div>' +
    '<p class="cv-sub">Escribe en cualquiera de las dos casillas y la otra se llena sola.</p>' +
    '<div class="cv-par">' +
    '<label>Libras (lb)<input id="cvLb" type="text" inputmode="decimal" autocomplete="off" placeholder="0"></label>' +
    '<div class="cv-sw" aria-hidden="true">⇄</div>' +
    '<label>Kilos (kg)<input id="cvKg" type="text" inputmode="decimal" autocomplete="off" placeholder="0"></label>' +
    '</div>' +
    '<div class="cv-res" id="cvRes">Pon un peso para convertirlo.</div>' +
    '<div class="cv-acc">' +
    '<button type="button" id="cvLimpia">Borrar</button>' +
    '<button type="button" class="pri" id="cvUsa" hidden>Poner en la serie</button>' +
    '</div>' +
    '<div class="cv-h">Discos y barras en libras</div>' +
    '<div class="cv-chips" id="cvChipsLb">' + chipsLb() + '</div>' +
    '<div class="cv-h">Discos en kilos</div>' +
    '<div class="cv-chips" id="cvChipsKg">' + chipsKg() + '</div>' +
    '</div>';

  document.body.appendChild(ov);

  var inLb = ov.querySelector('#cvLb');
  var inKg = ov.querySelector('#cvKg');
  var res = ov.querySelector('#cvRes');
  var btnUsa = ov.querySelector('#cvUsa');
  var objetivo = null;      /* casilla de carga del ejercicio desde el que se abrió */
  var factor = 1;           /* kg por unidad de esa casilla (1 si cuenta en kg) */
  var unidadTxt = 'kg';

  /* al tocar el botón de una tarjeta, se liga a la casilla de carga de ese ejercicio */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.ex-conv');
    if (!b) return;
    var card = b.closest('.ex-card');
    var inp = card && card.querySelector('input[data-sp]');
    var eq = card && card.querySelector('input[data-cargak]');
    var f = eq ? num(eq.value) : 1;
    abrir({ input: inp, factor: isFinite(f) && f > 0 ? f : 1 });
  });

  function kgActual() { var n = num(inKg.value); return isFinite(n) && n >= 0 ? n : NaN; }

  function pinta() {
    var lb = num(inLb.value), kg = num(inKg.value);
    if (!isFinite(lb) && !isFinite(kg)) {
      res.innerHTML = 'Pon un peso para convertirlo.';
    } else {
      var k = isFinite(kg) ? kg : aKg(lb);
      var l = isFinite(lb) ? lb : aLb(kg);
      res.innerHTML = '<b>' + fmt(l, 2) + ' lb</b> = <b>' + fmt(k, 2) + ' kg</b>' +
        '<br><span style="color:var(--muted,#B4B4B4);font-size:12px">Para cargar: ≈ ' + fmt(redondea(k, 0.5), 1) +
        ' kg o ≈ ' + fmt(redondea(l, 1), 0) + ' lb</span>';
    }
    var libre = objetivo && document.body.contains(objetivo);
    var kgOk = isFinite(kgActual()) && kgActual() > 0;
    btnUsa.hidden = !(libre && kgOk);
    if (!btnUsa.hidden) {
      var val = kgActual() / factor;
      btnUsa.textContent = factor === 1
        ? 'Poner ' + fmt(val, 2) + ' kg en la serie'
        : 'Poner ' + fmt(val, 1) + ' ' + unidadTxt + ' en la serie';
    }
  }

  inLb.addEventListener('input', function () {
    var n = num(inLb.value);
    inKg.value = isFinite(n) ? fmt(aKg(n), 2) : '';
    pinta();
  });
  inKg.addEventListener('input', function () {
    var n = num(inKg.value);
    inLb.value = isFinite(n) ? fmt(aLb(n), 2) : '';
    pinta();
  });

  ov.querySelector('#cvChipsLb').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-lb]'); if (!b) return;
    inLb.value = b.dataset.lb; inLb.dispatchEvent(new Event('input'));
  });
  ov.querySelector('#cvChipsKg').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-kg]'); if (!b) return;
    inKg.value = b.dataset.kg; inKg.dispatchEvent(new Event('input'));
  });
  ov.querySelector('#cvLimpia').addEventListener('click', function () {
    inLb.value = ''; inKg.value = ''; pinta(); inLb.focus();
  });
  btnUsa.addEventListener('click', function () {
    var kg = kgActual();
    if (!isFinite(kg) || !objetivo || !document.body.contains(objetivo)) return;
    objetivo.value = fmt(kg / factor, factor === 1 ? 2 : 1);
    objetivo.dispatchEvent(new Event('input', { bubbles: true }));
    objetivo.dispatchEvent(new Event('change', { bubbles: true }));
    cerrar();
  });

  function abrir(op) {
    objetivo = (op && op.input) || null;
    factor = (op && op.factor) || 1;
    unidadTxt = 'kg';
    if (objetivo && factor !== 1) {
      var al = objetivo.getAttribute('aria-label') || '';
      var m = /^Carga en (.+)$/.exec(al);
      unidadTxt = m ? m[1] : 'unidades';
    }
    inLb.value = ''; inKg.value = '';
    /* si la casilla ya trae un peso, lo muestra en kg y en lb para ver la equivalencia */
    if (objetivo) {
      var v = num(objetivo.value);
      if (isFinite(v) && v > 0) { var kg0 = v * factor; inKg.value = fmt(kg0, 2); inLb.value = fmt(aLb(kg0), 2); }
    }
    ov.classList.add('open'); ov.setAttribute('aria-hidden', 'false');
    pinta();
    setTimeout(function () { inLb.focus(); }, 60);
  }
  function cerrar() { ov.classList.remove('open'); ov.setAttribute('aria-hidden', 'true'); }

  ov.querySelector('#cvX').addEventListener('click', cerrar);
  ov.addEventListener('click', function (e) { if (e.target === ov) cerrar(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && ov.classList.contains('open')) cerrar(); });

  window.FORJAConvertidor = { abrir: function () { abrir(); }, cerrar: cerrar, lbAKg: aKg, kgALb: aLb };
})();
