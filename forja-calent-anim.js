/* ============================================================
   FORJA — Animaciones del calentamiento guiado
   Figura animada en SVG (sin videos, funciona sin conexión).
   Un movimiento por nombre de CALENT_GEN / CALENT_MUSC.
   API: window.FORJA_CALENT_ANIM.montar(el, nombre, {mini})
        window.FORJA_CALENT_ANIM.pausa(el, bool)
        window.FORJA_CALENT_ANIM.tiene(nombre)
        window.FORJA_CALENT_ANIM.svg(nombre, p)  (cuadro fijo, para pruebas)
   ============================================================ */
(function (root) {
  'use strict';
  var PI = Math.PI, D = PI / 180;
  var L = { neck: 4, head: 6.2, torso: 28, ua: 14, fa: 13, th: 19, sh: 19, foot: 5 };
  var SUELO = 112;

  function lerp(a, b, k) { return a + (b - a) * k; }
  function lp(A, B, k) { return [lerp(A[0], B[0], k), lerp(A[1], B[1], k)]; }
  function osc(p) { return 0.5 - 0.5 * Math.cos(2 * PI * p); }      /* 0 -> 1 -> 0 */
  function ease(x) { x = Math.max(0, Math.min(1, x)); return 0.5 - 0.5 * Math.cos(PI * x); }
  function seg(p, a, b) { return ease((p - a) / (b - a)); }        /* 0..1 entre a y b */
  function add(A, B) { return [A[0] + B[0], A[1] + B[1]]; }
  function dir(a) { return [Math.sin(a * D), Math.cos(a * D)]; }   /* ángulo desde "abajo", + hacia +x */
  function mul(v, k) { return [v[0] * k, v[1] * k]; }
  function r1(n) { return Math.round(n * 10) / 10; }

  /* Cinemática inversa de dos huesos: raíz R, objetivo T, largos a y b, lado del codo/rodilla s (+1/-1) */
  function ik(R, T, a, b, s) {
    var dx = T[0] - R[0], dy = T[1] - R[1], d = Math.sqrt(dx * dx + dy * dy) || 0.001;
    var max = a + b - 0.01;
    if (d > max) { T = [R[0] + dx / d * max, R[1] + dy / d * max]; d = max; dx = T[0] - R[0]; dy = T[1] - R[1]; }
    var x = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - x * x));
    var ux = dx / d, uy = dy / d, px = -uy, py = ux;
    return [[R[0] + ux * x + px * h * s, R[1] + uy * x + py * h * s], T];
  }
  function miembro(R, spec, a, b) {
    if (spec.e) return [spec.e, spec.h];
    if (spec.a != null) { var J = add(R, mul(dir(spec.a), a)); return [J, add(J, mul(dir(spec.f != null ? spec.f : spec.a), b))]; }
    return ik(R, spec.h, a, b, spec.b || 1);
  }

  /* ---------- Guías (flechas y trazos) ---------- */
  function arco(cx, cy, rx, ry, a0, a1, flecha) {
    var n = 18, d = '', i, a, x, y, px, py;
    for (i = 0; i <= n; i++) {
      a = (a0 + (a1 - a0) * i / n) * D; x = cx + rx * Math.cos(a); y = cy + ry * Math.sin(a);
      d += (i ? 'L' : 'M') + r1(x) + ' ' + r1(y);
      if (i === n - 1) { px = x; py = y; }
    }
    if (flecha !== false) {
      var ex = cx + rx * Math.cos(a1 * D), ey = cy + ry * Math.sin(a1 * D), vx = ex - px, vy = ey - py, m = Math.sqrt(vx * vx + vy * vy) || 1;
      vx /= m; vy /= m;
      d += 'M' + r1(ex - vx * 3 - vy * 2.2) + ' ' + r1(ey - vy * 3 + vx * 2.2) + 'L' + r1(ex) + ' ' + r1(ey) + 'L' + r1(ex - vx * 3 + vy * 2.2) + ' ' + r1(ey - vy * 3 - vx * 2.2);
    }
    return d;
  }
  function flecha(x0, y0, x1, y1, doble) {
    var vx = x1 - x0, vy = y1 - y0, m = Math.sqrt(vx * vx + vy * vy) || 1; vx /= m; vy /= m;
    function punta(x, y, sx, sy) { return 'M' + r1(x - sx * 3 - sy * 2.2) + ' ' + r1(y - sy * 3 + sx * 2.2) + 'L' + r1(x) + ' ' + r1(y) + 'L' + r1(x - sx * 3 + sy * 2.2) + ' ' + r1(y - sy * 3 - sx * 2.2); }
    return 'M' + r1(x0) + ' ' + r1(y0) + 'L' + r1(x1) + ' ' + r1(y1) + punta(x1, y1, vx, vy) + (doble ? punta(x0, y0, -vx, -vy) : '');
  }

  /* ---------- Poses base ---------- */
  function lado(o) { return Object.assign({ v: 's', P: [50, 74], t: 0, c: 0, legs: [{ h: [48, SUELO], b: -1 }, { h: [52, SUELO], b: -1 }] }, o); }
  function frente(o) { return Object.assign({ v: 'f', P: [50, 74], t: 0, c: 0, legs: [{ h: [44, SUELO], b: 1 }, { h: [56, SUELO], b: -1 }] }, o); }
  function brazosColgando(v) { return v === 'f' ? [{ a: -14, f: -8 }, { a: 14, f: 8 }] : [{ a: -6, f: 4 }, { a: 6, f: 12 }]; }

  /* ---------- Movimientos: función de la fase p (0..1) ---------- */
  var MOV = {
    marcha: {
      dur: 1500, f: function (p) {
        var q = p < 0.5 ? p * 2 : (p - 0.5) * 2, k = Math.sin(PI * q), cerca = p < 0.5;
        var arriba = [50 + 19 * k, lerp(SUELO, 93, k)];
        var leg0 = cerca ? { h: [48, SUELO], b: -1 } : { h: [arriba[0] - 2, arriba[1]], b: -1 };
        var leg1 = cerca ? { h: arriba, b: -1 } : { h: [52, SUELO], b: -1 };
        var adel = { a: 25 + 30 * k, f: 95 + 35 * k }, atras = { a: -10 - 25 * k, f: -5 - 15 * k }, neutro = { a: 6, f: 20 };
        var arm0 = cerca ? (k > 0.02 ? adel : neutro) : (k > 0.02 ? atras : neutro);
        var arm1 = cerca ? (k > 0.02 ? atras : neutro) : (k > 0.02 ? adel : neutro);
        return lado({ P: [50, 74 - 1.5 * k], legs: [leg0, leg1], arms: [arm0, arm1] });
      }
    },
    jacks: {
      dur: 2400, f: function (p) {
        var q = p < 0.5 ? p * 2 : (p - 0.5) * 2, k = Math.sin(PI * q), der = p < 0.5;
        var lev = Math.max(0, Math.sin(PI * Math.min(1, q * 2))) * (q < 0.5 ? 3 : 0);
        var paso = 13 * ease(Math.min(1, q * 2.2)) * (q < 0.5 ? 1 : 0) + (q >= 0.5 ? 13 * (1 - ease((q - 0.5) * 2.2)) : 0);
        var l0 = der ? [44, SUELO] : [44 - paso, SUELO - lev], l1 = der ? [56 + paso, SUELO - lev] : [56, SUELO];
        var ang = 20 + 150 * k;
        return frente({ P: [50, 74], legs: [{ h: l0, b: 1 }, { h: l1, b: -1 }], arms: [{ a: -ang, f: -ang + 8 }, { a: ang, f: ang - 8 }] });
      }
    },
    circBrazos: {
      dur: 1100, f: function (p) {
        var t = (performanceT() / 9000) % 1, r = 1.6 + 4 * osc(t), a = p * 2 * PI;
        var po = frente({});
        var g = 90 + (r * 2.2) * Math.sin(a);   /* brazos rectos; la mano dibuja el círculo */
        po.arms = [{ a: -g, f: -g }, { a: g, f: g }];
        po.guias = [arco(14.6, 48, 5.6, 5.6, -60, 250), arco(85.4, 48, 5.6, 5.6, 240, -70)];
        return po;
      }
    },
    abrazos: {
      dur: 2200, f: function (p) {
        var k = osc(p);
        var h0 = lp([17, 42], [65, 61], k), h1 = lp([83, 42], [35, 58], k);
        return frente({ arms: [{ h: h0, b: 1 }, { h: h1, b: -1 }], guias: [flecha(22, 30, 40, 30, true), flecha(60, 30, 78, 30, true)] });
      }
    },
    paredFlex: {
      dur: 2600, f: function (p) {
        var k = osc(p), phi = lerp(11, 20, k), A = [38, SUELO], u = dir(180 - phi);
        var P = add(A, mul(u, 38));
        return lado({ P: P, t: phi, legs: [{ h: [A[0] - 2, SUELO], b: -1 }, { h: A, b: -1 }], arms: [{ h: [80.5, 49], b: 1 }, { h: [80.5, 51], b: 1 }], pared: 82 });
      }
    },
    giros: {
      dur: 2600, f: function (p) {
        var r = Math.sin(2 * PI * p), sw = 9.5 * (0.45 + 0.55 * Math.cos(r * 60 * D));
        var po = frente({ sw: sw, hx: r * 2.5, so: [r * 2, 0] });
        po.arms = [{ h: [50 - 12 + r * 30, 88 - Math.abs(r) * 14], b: -1 }, { h: [50 + 12 + r * 30, 88 - Math.abs(r) * 14], b: 1 }];
        po.guias = [arco(50, 22, 16, 5, 200, 340), arco(50, 22, 16, 5, 340, 200)];
        return po;
      }
    },
    gatoVaca: {
      dur: 3200, f: function (p) {
        var k = Math.cos(2 * PI * p);   /* +1 redondea, -1 saca el pecho */
        var P = [44, 82], po = lado({ P: P, t: 45 - 5 * k, c: 6 * k, ht: 25 * k, legs: [{ h: [52, SUELO], b: -1 }, { h: [55, SUELO], b: -1 }] });
        po.arms = [{ h: [56, 88], b: 1 }, { h: [58, 89], b: 1 }];
        return po;
      }
    },
    remo: {
      dur: 2000, f: function (p) {
        var k = osc(p);
        var h = lp([75, 52], [50, 60], k);
        return lado({ arms: [{ h: [h[0] - 1.5, h[1] + 1], b: 1 }, { h: h, b: 1 }], c: -2 * k, guias: [flecha(80, 42, 62, 42, true)] });
      }
    },
    yt: {
      dur: 3000, f: function (p) {
        var k = osc(p), a = lerp(152, 92, k);
        return frente({ arms: [{ a: -a, f: -a }, { a: a, f: a }] });
      }
    },
    circHombros: {
      dur: 2400, f: function (p) {
        var th = p * 2 * PI, o = [-4 * Math.sin(th), -4 * Math.cos(th) - 1];
        var po = lado({ so: o });
        po.arms = [{ a: 4 + o[0] * 0.5, f: 8 }, { a: 12 + o[0] * 0.5, f: 16 }];
        po.guias = [arco(37, 45, 5, 5, 250, -60)];
        return po;
      }
    },
    pressAire: {
      dur: 1800, f: function (p) {
        var k = osc(p), a = lerp(55, 168, k), f = lerp(172, 182, k);
        return frente({ arms: [{ a: -a, f: -f }, { a: a, f: f }], guias: [flecha(91, 46, 91, 24, true)] });
      }
    },
    munecas: {
      dur: 3000, f: function (p) {
        var po = lado({}), S = [50, 47], a;
        if (p < 0.5) {
          a = p * 4 * 2 * PI;
          var c = [63, 60], h = [c[0] + 2.4 * Math.cos(a), c[1] + 2.4 * Math.sin(a)];
          po.arms = [{ h: [h[0] - 1, h[1] - 1], b: 1 }, { h: h, b: 1 }];
          po.guias = [arco(67, 60, 4.5, 4.5, -60, 250)];
        } else {
          a = (p - 0.5) * 2 * 2 * PI;
          var e = [S[0] + 1, S[1] + 14], h2 = [e[0] + 9 * Math.cos(a) + 3, e[1] + 9 * Math.sin(a) - 2];
          po.arms = [{ e: [e[0] - 1, e[1]], h: [h2[0] - 1, h2[1] - 1] }, { e: e, h: h2 }];
          po.guias = [arco(e[0] + 3, e[1] - 2, 13, 13, -60, 250)];
        }
        return po;
      }
    },
    curl: {
      dur: 1800, f: function (p) {
        var k = osc(p), a = lerp(8, 155, k);
        return lado({ arms: [{ a: 3, f: a - 4 }, { a: 3, f: a }], guias: [arco(55, 58, 12, 12, 70, -40)] });
      }
    },
    triceps: {
      dur: 2000, f: function (p) {
        var k = osc(p), f = lerp(180, 330, k);
        return lado({ arms: [{ a: 172, f: f - 6 }, { a: 168, f: f }] });
      }
    },
    sentadilla: {
      dur: 4200, f: function (p) {
        var d = p < 0.72 ? ease(p / 0.72) : 1 - ease((p - 0.72) / 0.28);
        var P = lp([50, 74], [37, 93], d);
        return lado({ P: P, t: 38 * d, legs: [{ h: [49, SUELO], b: -1 }, { h: [53, SUELO], b: -1 }], arms: [{ a: lerp(6, 92, d), f: lerp(10, 92, d) }, { a: lerp(8, 96, d), f: lerp(14, 96, d) }] });
      }
    },
    balanceo: {
      dur: 2000, f: function (p) {
        var a = lerp(-32, 52, osc(p)), H = [50, 74], f = add(H, mul(dir(a), 37.95));
        return lado({ legs: [{ h: [49, SUELO], b: -1 }, { h: f, b: -1 }], arms: [{ h: [31, 64], b: 1 }, { a: 15, f: 35 }], silla: 28 });
      }
    },
    zancada: {
      dur: 3600, f: function (p) {
        var cerca = p < 0.5, q = cerca ? p * 2 : (p - 0.5) * 2;
        var atras = q < 0.25 ? seg(q, 0, 0.25) : q < 0.75 ? 1 : 1 - seg(q, 0.75, 1);
        var baja = q < 0.25 ? 0 : q < 0.5 ? seg(q, 0.25, 0.5) : q < 0.75 ? 1 - seg(q, 0.5, 0.75) : 0;
        var lev = (q < 0.25 || q > 0.75) ? 3 * Math.sin(PI * (q < 0.25 ? q / 0.25 : (1 - q) / 0.25)) : 0;
        var fx = lerp(52, 24, atras), P = [lerp(50, 46, atras) - 2 * baja, 74 + 11 * baja];
        var quieto = { h: [53, SUELO], b: -1 }, mueve = { h: [fx, SUELO - lev], b: -1 };
        var po = lado({ P: P, legs: cerca ? [quieto, mueve] : [mueve, quieto] });
        po.arms = [{ h: [P[0] + 4, P[1] - 4], b: -1 }, { h: [P[0] + 4.5, P[1] - 3], b: -1 }];
        return po;
      }
    },
    cadera: {
      dur: 2600, f: function (p) {
        var th = p * 2 * PI, P = [50 + 6 * Math.cos(th), 74 + 1.5 * Math.sin(th)], t = Math.atan2(50 - P[0], 28) / D;
        var po = frente({ P: P, t: t });
        po.arms = 'cintura';
        po.guias = [arco(50, 76, 13, 4, 20, 330)];
        return po;
      }
    },
    rodillaCodo: {
      dur: 1900, f: function (p) {
        var cerca = p < 0.5, q = cerca ? p * 2 : (p - 0.5) * 2, k = Math.sin(PI * q);
        /* de frente: manos en la nuca, sube una rodilla al centro y baja el codo contrario */
        var sg = cerca ? 1 : -1, P = [50, 74 - k];
        var rodilla = [50 + sg * lerp(5.5, 2, k), lerp(93, 66, k)], pie = [rodilla[0] + sg * 1.5 * k, rodilla[1] + 19];
        var sube = { e: rodilla, h: pie }, base = { h: [50 - sg * 6, SUELO], b: sg };
        var po = frente({ P: P, t: 12 * k * sg, sw: 9.5 - 2 * k, legs: cerca ? [base, sube] : [sube, base] });
        po.arms = 'nucaF'; po.codo = { i: cerca ? 0 : 1, k: k, a: [rodilla[0] - sg * 3, rodilla[1] - 7] };
        return po;
      }
    },
    inclinacion: {
      dur: 3000, f: function (p) {
        var s = Math.sin(2 * PI * p), k = Math.abs(s), sg = s > 0 ? 1 : -1, t = -20 * s;
        var po = frente({ t: t });
        /* el brazo del lado contrario a la inclinación sube y pasa por encima de la cabeza */
        var arriba = { a: sg * lerp(14, 198, k), f: sg * lerp(18, 232, k) }, abajo = { a: -sg * 14 + t * 0.6, f: -sg * 8 + t * 0.6 };
        po.arms = sg > 0 ? [abajo, arriba] : [arriba, abajo];
        return po;
      }
    }
  };

  var NOMBRES = {
    'marcha en el lugar': 'marcha', 'jacks sin salto': 'jacks', 'circulos de brazos': 'circBrazos', 'abrazos abiertos': 'abrazos',
    'flexiones en la pared': 'paredFlex', 'giros de torso': 'giros', 'gato-vaca de pie': 'gatoVaca', 'remo sin peso': 'remo',
    'brazos en y y t': 'yt', 'circulos de hombros': 'circHombros', 'press al aire': 'pressAire', 'circulos de munecas y codos': 'munecas',
    'curl al aire': 'curl', 'triceps al aire': 'triceps', 'sentadilla lenta sin peso': 'sentadilla', 'balanceo de pierna': 'balanceo',
    'zancada atras alterna': 'zancada', 'circulos de cadera': 'cadera', 'rodilla al codo de pie': 'rodillaCodo', 'inclinaciones laterales': 'inclinacion'
  };
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim(); }
  function clave(nombre) { return NOMBRES[norm(nombre)] || null; }

  var t0 = Date.now();
  function performanceT() { return (root.performance && root.performance.now) ? root.performance.now() : Date.now() - t0; }

  /* ---------- Esqueleto a figuras ---------- */
  function esqueleto(po) {
    var front = po.v === 'f', t = po.t || 0;
    var P = po.P, u = [Math.sin(t * D), -Math.cos(t * D)], back = [-Math.cos(t * D), -Math.sin(t * D)];
    var N = add(P, mul(u, L.torso));
    var C = add(lp(P, N, 0.5), mul(back, po.c || 0));
    var tn = [N[0] - C[0], N[1] - C[1]], m = Math.sqrt(tn[0] * tn[0] + tn[1] * tn[1]) || 1; tn = [tn[0] / m, tn[1] / m];
    var ht = (po.ht || 0) * D, hd = [tn[0] * Math.cos(ht) - tn[1] * Math.sin(ht), tn[0] * Math.sin(ht) + tn[1] * Math.cos(ht)];
    var Hd = add(add(N, mul(hd, L.neck + L.head)), [po.hx || 0, 0]);
    var ax = [Math.cos(t * D), Math.sin(t * D)], sw = po.sw != null ? po.sw : (front ? 9.5 : 0), hw = front ? 5.5 : 0;
    var so = po.so || [0, 0], baseS = front ? add(N, mul(u, -2)) : add(N, mul(u, -1.5));
    var S = [add(add(baseS, mul(ax, -sw)), so), add(add(baseS, mul(ax, sw)), so)];
    var H = [add(P, [-hw, 0]), add(P, [hw, 0])];
    var arms = po.arms || brazosColgando(po.v);
    if (arms === 'nucaF') {
      arms = [0, 1].map(function (i) {
        var sd = i ? 1 : -1, h = add(Hd, [sd * 3.5, 1]), e = add(S[i], [sd * 11, -9]);
        if (po.codo && po.codo.i === i) e = lp(e, po.codo.a, po.codo.k);
        return { e: e, h: h };
      });
    }
    if (arms === 'cintura') arms = [{ h: [H[0][0] - 1.5, H[0][1] - 6], b: 1 }, { h: [H[1][0] + 1.5, H[1][1] - 6], b: -1 }];
    var A = [miembro(S[0], arms[0], L.ua, L.fa), miembro(S[1], arms[1], L.ua, L.fa)];
    var G = [miembro(H[0], po.legs[0], L.th, L.sh), miembro(H[1], po.legs[1], L.th, L.sh)];
    var F = G.map(function (g, i) {
      var k = g[0], an = g[1], d = [an[0] - k[0], an[1] - k[1]], mm = Math.sqrt(d[0] * d[0] + d[1] * d[1]) || 1; d = [d[0] / mm, d[1] / mm];
      if (front) return add(an, [i ? 3.2 : -3.2, 0.6]);
      var ft = add(an, mul([d[1], -d[0]], L.foot)); ft[1] = Math.min(ft[1], SUELO + 0.5); return ft;
    });
    return { front: front, P: P, N: N, C: C, Hd: Hd, S: S, H: H, A: A, G: G, F: F };
  }

  function pt(A) { return r1(A[0]) + ' ' + r1(A[1]); }
  function linea(a, b, c) { return 'M' + pt(a) + 'L' + pt(b) + (c ? 'L' + pt(c) : ''); }

  /* Devuelve la lista fija de figuras de un cuadro: [tipo, atributos] */
  function figuras(po, mini) {
    var e = esqueleto(po), out = [], tenue = e.front ? 1 : 0.42, gl = mini ? 5.2 : 4.6;
    out.push(['path', { d: 'M14 ' + (SUELO + 1.2) + 'L86 ' + (SUELO + 1.2), 'stroke-width': 1.4, opacity: 0.22 }]);
    if (po.pared) out.push(['path', { d: 'M' + po.pared + ' 18L' + po.pared + ' ' + (SUELO + 1.2), 'stroke-width': 2, opacity: 0.35 }]);
    if (po.silla) out.push(['path', { d: 'M' + po.silla + ' 62L' + po.silla + ' ' + (SUELO + 1.2) + 'M' + (po.silla - 7) + ' 88L' + (po.silla + 3) + ' 88L' + (po.silla + 3) + ' ' + (SUELO + 1.2), 'stroke-width': 2, opacity: 0.35 }]);
    if (!mini) (po.guias || []).forEach(function (g) { out.push(['path', { d: g, 'stroke-width': 1.3, opacity: 0.55, 'stroke-dasharray': '2.4 2.2', class: 'cf-guia' }]); });
    function brazo(i, op, halo) {
      var d = linea(e.S[i], e.A[i][0], e.A[i][1]);
      if (halo) out.push(['path', { d: d, 'stroke-width': gl + 2.6, class: 'cf-halo' }]);
      out.push(['path', { d: d, 'stroke-width': gl, opacity: op }]);
    }
    function pierna(i, op) { out.push(['path', { d: linea(e.H[i], e.G[i][0], e.G[i][1]) + 'L' + pt(e.F[i]), 'stroke-width': gl + 0.3, opacity: op }]); }
    if (e.front) {
      pierna(0, 1); pierna(1, 1);
      out.push(['path', { d: 'M' + pt(e.S[0]) + 'L' + pt(e.S[1]) + 'L' + pt(e.H[1]) + 'L' + pt(e.H[0]) + 'Z', 'stroke-width': gl, fill: 'currentColor', 'stroke-linejoin': 'round' }]);
      out.push(['path', { d: linea(e.N, e.Hd), 'stroke-width': 3.6 }]);
      out.push(['circle', { cx: r1(e.Hd[0]), cy: r1(e.Hd[1]), r: L.head, fill: 'currentColor', stroke: 'none' }]);
      brazo(0, 1, 1); brazo(1, 1, 1);
    } else {
      brazo(0, tenue); pierna(0, tenue);
      out.push(['path', { d: 'M' + pt(e.P) + 'Q' + pt(e.C) + ' ' + pt(e.N) + 'L' + pt(add(e.N, mul([e.Hd[0] - e.N[0], e.Hd[1] - e.N[1]], 0.4))), 'stroke-width': 8.5 }]);
      out.push(['circle', { cx: r1(e.Hd[0]), cy: r1(e.Hd[1]), r: L.head, fill: 'currentColor', stroke: 'none' }]);
      pierna(1, 1); brazo(1, 1, 1);
    }
    return out;
  }

  function attrs(o) { var s = ''; for (var k in o) s += ' ' + k + '="' + o[k] + '"'; return s; }
  var CAB = '<svg viewBox="8 14 84 104" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">';
  function svg(nombre, p, mini) {
    var k = clave(nombre); if (!k) return '';
    return CAB + figuras(MOV[k].f(p || 0), mini).map(function (f) { return '<' + f[0] + attrs(f[1]) + '/>'; }).join('') + '</svg>';
  }

  /* ---------- Animación en vivo (un solo ciclo para todas las figuras) ---------- */
  var vivas = [], corriendo = false, cuadro = 0;
  var reducido = false;
  try { reducido = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (x) { }

  function pintar(it, now) {
    var m = MOV[it.k], p = it.pausa || reducido ? it.pf : ((now - it.t0) % m.dur) / m.dur;
    it.pf = p;
    var fs = figuras(m.f(p), it.mini);
    if (fs.length !== it.els.length) { construir(it, fs); return; }
    for (var i = 0; i < fs.length; i++) { var a = fs[i][1], el = it.els[i]; for (var k in a) if (el.getAttribute(k) !== String(a[k])) el.setAttribute(k, a[k]); }
  }
  function construir(it, fs) {
    var ns = 'http://www.w3.org/2000/svg';
    it.svg.textContent = ''; it.els = fs.map(function (f) { var el = document.createElementNS(ns, f[0]); for (var k in f[1]) el.setAttribute(k, f[1][k]); it.svg.appendChild(el); return el; });
  }
  function ciclo() {
    cuadro++;
    var now = performanceT();
    vivas = vivas.filter(function (it) { return it.host.isConnected && it.host.__fca === it; });
    if (!vivas.length) { corriendo = false; return; }
    if (!document.hidden) vivas.forEach(function (it) {
      if (it.mini && (cuadro % 2)) return;
      if (it.mini && it.fuera) return;
      try { pintar(it, now); } catch (x) { }
    });
    root.requestAnimationFrame(ciclo);
  }
  function arrancar() { if (!corriendo && vivas.length) { corriendo = true; root.requestAnimationFrame(ciclo); } }

  var obs = null;
  function observar(it) {
    if (!('IntersectionObserver' in root)) return;
    if (!obs) obs = new IntersectionObserver(function (es) { es.forEach(function (en) { var x = en.target.__fca; if (x) x.fuera = !en.isIntersecting; }); });
    obs.observe(it.host);
  }

  function montar(host, nombre, op) {
    op = op || {};
    var k = clave(nombre);
    if (!host) return false;
    if (host.__fca && host.__fca.k === k && host.__fca.svg.isConnected) { arrancar(); return !!k; }
    host.textContent = ''; host.__fca = null;
    if (!k) return false;
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '8 14 84 104'); s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor');
    s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false');
    host.appendChild(s);
    var it = { host: host, svg: s, k: k, mini: !!op.mini, t0: performanceT() - (op.desfase || 0), pf: reducido ? 0.3 : 0, els: [], pausa: false };
    host.__fca = it;
    construir(it, figuras(MOV[k].f(it.pf), it.mini));
    vivas.push(it);
    if (it.mini) observar(it);
    arrancar();
    return true;
  }
  function pausa(host, v) {
    var it = host && host.__fca; if (!it) return;
    if (v && !it.pausa) { it.pausa = true; }
    else if (!v && it.pausa) { it.pausa = false; it.t0 = performanceT() - it.pf * MOV[it.k].dur; }
  }

  function quitar(host) { if (!host) return; host.__fca = null; host.textContent = ''; }
  root.FORJA_CALENT_ANIM = { montar: montar, pausa: pausa, quitar: quitar, tiene: function (n) { return !!clave(n); }, svg: svg, _MOV: MOV, _NOMBRES: NOMBRES };
})(typeof window !== 'undefined' ? window : globalThis);
