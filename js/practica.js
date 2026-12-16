// Práctica «Ley de Hooke» · simulaciencia.es
// Banco de laboratorio en SVG a una sola escala (2 px/mm), vista frontal ortográfica.
// El muelle es un oscilador amortiguado con límite elástico: soltar la carga lejos del
// equilibrio la hace bajar hasta el doble; si pasa el límite, el muelle queda deformado.
(function () {
  'use strict';

  // ===== Constantes de dibujo (las del boceto aprobado) =====
  var NS = 'http://www.w3.org/2000/svg', FAM = 'system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif';
  var W = 946, H = 692, APOYO = 552, CANTO = APOYO + 12, K = 2;
  var SX = 440, RUL = 478, RULW = 60, R0 = 80, RX = 584;
  var EX = RX + 56;                       // carril del ojo
  var CAJA = 168, PILA = CAJA - 56, PORTA_CAJA = CAJA + 52, YT = APOYO - 20;
  var OBJ_X = 352;                        // objeto misterioso sobre la mesa
  var LUPA = { x: 206, y: 232, r: 126 }, ZOOM = 5;
  var SUELO = APOYO - 20;                 // la base del soporte queda bajo la carga
  var G = 9.80, DISCOS = 9, M_EFECTIVA = 0.003;
  var DIST_LECTURA = 150, SEP_INDICE = 3; // mm: paralaje = (l − ojo) · 3 / 150
  var Y = function (l) { return R0 + l * K; };

  // ===== Utilidades =====
  function el(t, a, p) { var e = document.createElementNS(NS, t); for (var k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; }
  function txt(p, x, y, s, a) { var t = el('text', Object.assign({ x: x, y: y, 'font-family': FAM }, a || {}), p); t.textContent = s; return t; }
  function vaciar(g) { while (g.firstChild) g.removeChild(g.firstChild); }
  function coma(v, d) { var x = v.toFixed(d).replace('-', '−'); return i18n.lang === 'en' ? x : x.replace('.', ','); }
  var _t = i18n.t;
  function num(s) {
    if (s == null) return NaN;
    s = String(s).trim().replace(/\s/g, '').replace('−', '-').replace(',', '.');
    if (!/^-?\d*\.?\d+$/.test(s) && !/^-?\d+\.?$/.test(s)) return NaN;
    return parseFloat(s);
  }
  function decimales(s) { s = String(s).trim().replace('.', ','); var i = s.indexOf(','); return i < 0 ? 0 : s.length - i - 1; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  var $ = function (s) { return document.querySelector(s); };

  // ===== Estado =====
  var P = new URLSearchParams(location.search);
  var st = {
    nivel: P.get('nivel') === 'libre' ? 'libre' : 'guiada',
    curso: P.get('curso') === 'bach' ? 'bach' : 'eso',
    muelle: null
  };
  (function () {
    var m = (P.get('muelle') || '').toUpperCase();
    if (st.nivel === 'guiada') st.muelle = MUELLES.guiada[m] ? m : 'A';
    else st.muelle = MUELLES.libre[+m] ? String(+m) : '1';
  })();

  var estados = {};                       // estado de cada muelle usado (deformación)
  function datos() { return st.nivel === 'guiada' ? MUELLES.guiada[st.muelle] : MUELLES.libre[st.muelle]; }
  function nombreMuelle(id, nivel) { return (nivel || st.nivel) === 'guiada' ? _t('Muelle {id}', { id: id }) : _t('Muelle n.º {id}', { id: id }); }
  function em() {
    var id = st.nivel + ':' + st.muelle;
    if (!estados[id]) { var d = datos(); estados[id] = { l0p: d.l0, huella: null, deformado: false }; }
    return estados[id];
  }

  var fis;                                // estado mecánico del montaje
  function reiniciarFisica() {
    fis = {
      x: em().l0p, v: 0, carga: 'nada', n: 0, objEn: 'mesa', portaEn: 'caja',
      mano: null, anim: null, sujetar: 0, maxMov: null, mueve: false
    };
  }
  function masaCarga() { return fis.carga === 'porta' ? 10 + 10 * fis.n : fis.carga === 'obj' ? datos().obj : 0; }
  function largoCarga() { return fis.carga === 'obj' ? 39 : 64; } // mm del índice al fondo de la carga
  function xMax() { return (SUELO - R0) / K - largoCarga() - 1.5; }
  function xEq() { var d = datos(); return Math.min(em().l0p + masaCarga() * G / d.k, xMax()); }
  function amplitud() {
    if (fis.carga === 'nada' || fis.mano != null || fis.anim) return fis.anim ? 1 : 0;
    var M = masaCarga() / 1000 + M_EFECTIVA, w = Math.sqrt(datos().k / M);
    var dx = fis.x - xEq(), dv = fis.v / w;
    return Math.sqrt(dx * dx + dv * dv);
  }
  function quieto() { return fis.carga !== 'nada' && fis.mano == null && !fis.anim && amplitud() < 0.15; }

  // ===== Cuaderno (Guiada) =====
  var FILAS = [{ m: 0, t: 'l0' }, { m: 20 }, { m: 40 }, { m: 60 }, { m: 80 }, { m: 100 }, { m: 0, t: 'des' }];
  var cu;
  function reiniciarCuaderno() {
    cu = {
      l: FILAS.map(function () { return { v: '', ok: false }; }),
      dl: FILAS.map(function () { return { v: '', ok: false }; }),
      F: FILAS.map(function () { return { v: '', ok: false }; }),
      ojoBien: false, colgado: false, esperado: false,
      puntos: [], cursor: null, pendiente: null, rectaOk: false,
      ajuste: null, k: { v: '', ok: false }, uk: { v: '', ok: false }, compat: null, fiable: null,
      reto: { l: { v: '', ok: false }, dl: { v: '', ok: false }, F: { v: '', ok: false }, m: { v: '', ok: false } },
      tecnico: null, guionAbierto: true, guionTocado: false
    };
  }

  // ===== SVG: capas =====
  // Luz desde arriba a la izquierda. Cada objeto lleva su material (cromo, aluminio fundido,
  // hierro esmaltado, latón torneado, madera barnizada), su sombra de contacto sobre la encimera
  // y su sombra arrojada sobre la pared, que es lo que da la profundidad en una vista frontal.
  var svg = $('#svg');
  var defs = el('defs', {}, svg);
  function grad(id, horizontal, stops) {
    return '<linearGradient id="' + id + '" x1="0" y1="0" x2="' + (horizontal ? 1 : 0) + '" y2="' + (horizontal ? 0 : 1) + '">' +
      stops.map(function (s) { return '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"' + (s[2] != null ? ' stop-opacity="' + s[2] + '"' : '') + '/>'; }).join('') + '</linearGradient>';
  }
  var CROMO = [[0, '#56626c'], [.07, '#a9b3bb'], [.2, '#eef2f4'], [.3, '#ffffff'], [.4, '#c2cbd2'], [.5, '#87939d'], [.6, '#6b7781'], [.72, '#b4bdc5'], [.86, '#e6ebee'], [.95, '#a3adb6'], [1, '#5c6872']];
  var LATON = [[0, '#63490f'], [.08, '#a8832f'], [.2, '#e9cf80'], [.3, '#fff5c9'], [.4, '#e0bf62'], [.55, '#a9842e'], [.68, '#8f6c1f'], [.8, '#d2b25c'], [.92, '#b8943c'], [1, '#664c12']];
  var ACERO = [[0, '#454f57'], [.08, '#8a96a0'], [.2, '#dfe5e9'], [.29, '#ffffff'], [.4, '#b3bdc4'], [.54, '#77838d'], [.66, '#5f6b75'], [.8, '#b0bac1'], [.92, '#d9dfe3'], [1, '#48525a']];
  defs.innerHTML =
    grad('gPared', false, [[0, '#f4f6f8'], [.6, '#e8edf0'], [1, '#dbe2e7']]) +
    '<radialGradient id="gLuz" cx=".3" cy="-.25" r="1.05"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".7" stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="gVin" cx=".45" cy=".4" r=".8"><stop offset=".6" stop-color="#16222c" stop-opacity="0"/><stop offset="1" stop-color="#16222c" stop-opacity=".13"/></radialGradient>' +
    grad('gAzulejo', false, [[0, '#fbfcfd'], [.5, '#f1f4f6'], [1, '#e3e8ec']]) +
    grad('gEnc', false, [[0, '#f3f5f6'], [.5, '#dfe4e8'], [1, '#c3cbd2']]) +
    grad('gCanto', false, [[0, '#86939e'], [.12, '#5d6a75'], [.5, '#4a5661'], [.9, '#36414a'], [1, '#262f37']]) +
    grad('gMueble', false, [[0, '#cfd6dc'], [.2, '#d9dfe4'], [1, '#c2cad1']]) +
    grad('gCromo', true, CROMO) + grad('gCromoH', false, CROMO) +
    grad('gAlu', false, [[0, '#eef1f3'], [.1, '#d3d9de'], [.55, '#aab3bb'], [.9, '#838e98'], [1, '#69747e']]) +
    grad('gAluH', true, [[0, '#dfe4e8'], [.5, '#b3bcc4'], [1, '#8a959f']]) +
    grad('gHierro', false, [[0, '#566370'], [.1, '#3a4652'], [.6, '#28313a'], [1, '#151b20']]) +
    grad('gPomo', false, [[0, '#1b2228'], [.2, '#4d5964'], [.35, '#7a8690'], [.5, '#414c56'], [1, '#14191e']]) +
    grad('gLaton', true, LATON) + grad('gLatonV', false, LATON) +
    grad('gObj', true, ACERO) +
    grad('gHilo', true, [[0, '#39434b'], [.3, '#c9d1d7'], [.45, '#ffffff'], [.7, '#8a96a0'], [1, '#353f47']]) +
    grad('gRegla', true, [[0, '#ffffff'], [.05, '#fcfcf8'], [.8, '#f5f5ee'], [.94, '#eaebe2'], [1, '#cfd1c6']]) +
    grad('gReglaZ', true, [[0, '#ffffff'], [.04, '#fbfbf6'], [1, '#f1f1e8']]) +
    grad('gMadera', false, [[0, '#ecd0a2'], [.12, '#d9b47e'], [.7, '#c0935a'], [1, '#96693a']]) +
    grad('gIndice', false, [[0, '#e8665d'], [.35, '#c42a20'], [1, '#86170f']]) +
    '<linearGradient id="gBisel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".3" stop-color="#c3ccd3"/><stop offset=".5" stop-color="#eef1f3"/><stop offset=".75" stop-color="#8f9ba5"/><stop offset="1" stop-color="#5f6b75"/></linearGradient>' +
    '<radialGradient id="gCristal" cx=".5" cy=".5" r=".5"><stop offset=".82" stop-color="#14202b" stop-opacity="0"/><stop offset="1" stop-color="#14202b" stop-opacity=".2"/></radialGradient>' +
    '<filter id="fS" x="-50%" y="-400%" width="200%" height="900%"><feGaussianBlur stdDeviation="6"/></filter>' +
    '<filter id="fS2" x="-50%" y="-400%" width="200%" height="900%"><feGaussianBlur stdDeviation="1.6"/></filter>' +
    '<filter id="fHoja" x="-10%" y="-10%" width="125%" height="130%"><feDropShadow dx="2" dy="4" stdDeviation="3.5" flood-color="#1b2f40" flood-opacity=".22"/></filter>' +
    '<filter id="fMuro" filterUnits="userSpaceOnUse" x="0" y="0" width="' + W + '" height="' + APOYO + '"><feDropShadow dx="9" dy="11" stdDeviation="6" flood-color="#1c2b38" flood-opacity=".2"/></filter>' +
    '<filter id="fMuroM" filterUnits="userSpaceOnUse" x="' + (SX - 80) + '" y="36" width="150" height="' + (APOYO - 36) + '"><feDropShadow dx="8" dy="10" stdDeviation="5" flood-color="#1c2b38" flood-opacity=".2"/></filter>' +
    '<filter id="fLupa" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="3" dy="8" stdDeviation="9" flood-color="#1b2f40" flood-opacity=".3"/></filter>' +
    '<filter id="fMano" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="3" stdDeviation="4" flood-color="#1b2f40" flood-opacity=".28"/></filter>' +
    '<clipPath id="cL"><circle cx="' + LUPA.x + '" cy="' + LUPA.y + '" r="' + LUPA.r + '"/></clipPath>';
  var capa = {};
  ['fondo', 'cartel', 'regleta', 'caja', 'cajaCarga', 'objMesa', 'soporte', 'regla', 'placas', 'muelle', 'ojo', 'lupa', 'mano', 'fantasma'].forEach(function (n) { capa[n] = el('g', {}, svg); });
  ['cartel', 'regleta', 'soporte', 'regla'].forEach(function (n) { capa[n].setAttribute('filter', 'url(#fMuro)'); });

  // Sombra de contacto sobre la encimera: penumbra ancha y núcleo oscuro pegado al objeto
  function sombra(p, cx, w, op) {
    op = op == null ? .3 : op;
    el('ellipse', { cx: cx + 5, cy: APOYO + 6, rx: w / 2 + 6, ry: 6, fill: '#1f2e3a', opacity: op, filter: 'url(#fS)' }, p);
    el('ellipse', { cx: cx + 1, cy: APOYO + 1.2, rx: w / 2 * .96, ry: 1.9, fill: '#141d25', opacity: op * 1.5, filter: 'url(#fS2)' }, p);
  }
  // Placa grabada atornillada al mueble
  function placa(p, cx, s) {
    var w = s.length * 8.6 + 28, y = CANTO + 34;
    el('rect', { x: cx - w / 2 + 1, y: y + 2, width: w, height: 28, rx: 3, fill: '#1d2a35', opacity: .22, filter: 'url(#fS2)' }, p);
    el('rect', { x: cx - w / 2, y: y, width: w, height: 28, rx: 3, fill: '#f6f8f9', stroke: '#8f9ca7' }, p);
    el('rect', { x: cx - w / 2 + 1, y: y + 1, width: w - 2, height: 6, rx: 2, fill: '#fff' }, p);
    el('rect', { x: cx - w / 2 + 1, y: y + 22, width: w - 2, height: 5, rx: 2, fill: '#dfe5e9' }, p);
    [cx - w / 2 + 8, cx + w / 2 - 8].forEach(function (x) {
      el('circle', { cx: x, cy: y + 14, r: 2.6, fill: 'url(#gAlu)', stroke: '#6f7c87', 'stroke-width': .6 }, p);
      el('line', { x1: x - 1.6, y1: y + 14.9, x2: x + 1.6, y2: y + 13.1, stroke: '#4d5963', 'stroke-width': .8 }, p);
    });
    txt(p, cx, y + 19.5, s, { 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 600, fill: '#1e2b36' });
  }
  function trazo(p) { return p.map(function (q, i) { return (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join(' '); }
  // Anilla de alambre vista de frente (terminación de un muelle, armella)
  function anilla(g, x, y, r, w) {
    el('circle', { cx: x, cy: y, r: r, fill: 'none', stroke: '#27313a', 'stroke-width': w + 1.1 }, g);
    el('circle', { cx: x, cy: y, r: r, fill: 'none', stroke: '#8c98a2', 'stroke-width': w }, g);
    el('path', { d: 'M' + (x - r * .92) + ' ' + (y - r * .38) + ' A' + r + ' ' + r + ' 0 0 1 ' + (x + r * .1) + ' ' + (y - r), fill: 'none', stroke: '#f6f8f9', 'stroke-width': w * .42, 'stroke-linecap': 'round' }, g);
  }

  // Muelle: hélice de alambre de acero vista de frente. Primero la mitad trasera de cada espira,
  // en sombra; después la delantera, con el brillo donde le da la luz (centro-izquierda).
  function muelle(g, x, y1, y2, N, R, o) {
    o = o || {};
    var w = o.w || 2.4, M = 40, tot = N * M, def = o.def || 0, i;
    var f = function (t) { return def ? (1 - def) * t + def * (.5 * t + .5 * Math.pow(t, .5)) : t; };
    var del = [], tras = [], brillo = [], reflejo = [], a = null, b = null, c = null, e = null;
    for (i = 0; i <= tot; i++) {
      var th = 2 * Math.PI * i / M, cs = Math.cos(th), p = [x + R * cs, y1 + (y2 - y1) * f(i / tot)], frente = Math.sin(th) >= -0.02;
      if (frente) { if (!a) del.push(a = []); a.push(p); b = null; } else { if (!b) tras.push(b = []); b.push(p); a = null; }
      if (frente && cs > -.82 && cs < .12) { if (!c) brillo.push(c = []); c.push(p); } else c = null;
      if (frente && cs > .5 && cs < .86) { if (!e) reflejo.push(e = []); e.push(p); } else e = null;
    }
    // el hilo que sale hacia las anillas
    tras.forEach(function (t) { if (t.length > 1) el('path', { d: trazo(t), fill: 'none', stroke: '#2c363e', 'stroke-width': w + .6, 'stroke-linecap': 'round' }, g); });
    tras.forEach(function (t) { if (t.length > 1) el('path', { d: trazo(t), fill: 'none', stroke: '#66727c', 'stroke-width': Math.max(.8, w - .5), 'stroke-linecap': 'round' }, g); });
    el('path', { d: 'M' + (x + R) + ' ' + y1 + ' Q' + (x + R) + ' ' + (y1 - 5) + ' ' + (x + 2) + ' ' + (y1 - 5), fill: 'none', stroke: '#3a444d', 'stroke-width': w, 'stroke-linecap': 'round' }, g);
    el('path', { d: 'M' + (x + R) + ' ' + y2 + ' Q' + (x + R) + ' ' + (y2 + 4) + ' ' + (x + 2) + ' ' + (y2 + 3), fill: 'none', stroke: '#3a444d', 'stroke-width': w, 'stroke-linecap': 'round' }, g);
    anilla(g, x, y1 - 9.5, 5, w * .9);
    anilla(g, x, y2 + 7.5, 5, w * .9);
    del.forEach(function (t) { if (t.length > 1) el('path', { d: trazo(t), fill: 'none', stroke: '#2a343c', 'stroke-width': w + .9, 'stroke-linecap': 'round' }, g); });
    del.forEach(function (t) { if (t.length > 1) el('path', { d: trazo(t), fill: 'none', stroke: '#8e9aa4', 'stroke-width': w, 'stroke-linecap': 'round' }, g); });
    reflejo.forEach(function (t) { if (t.length > 1) el('path', { d: trazo(t), fill: 'none', stroke: '#c5ced5', 'stroke-width': w * .4, 'stroke-linecap': 'round' }, g); });
    brillo.forEach(function (t) { if (t.length > 1) el('path', { d: trazo(t), fill: 'none', stroke: '#fbfcfd', 'stroke-width': w * .46, 'stroke-linecap': 'round', transform: 'translate(0 -.35)' }, g); });
  }
  // Aspecto de cada muelle: más duro, alambre más grueso y espiras más anchas.
  function aspecto(d) { var t = clamp((d.k - 9) / 31, 0, 1); return { N: Math.round(19 - 6 * t), R: 6.5 + 3.5 * t, w: 1.7 + 1.5 * t }; }

  // Disco ranurado de latón torneado (10 g): canto con brillo arriba y sombra abajo;
  // la ranura queda hacia donde haya caído cada disco.
  var RANURA = [3, null, null, -11, null, 8, null, null, -4];
  function disco(g, x, y, i) {
    el('rect', { x: x - 28, y: y, width: 56, height: 4.4, rx: 1, fill: 'url(#gLaton)', stroke: '#5a4311', 'stroke-width': .6 }, g);
    el('line', { x1: x - 26.5, y1: y + .75, x2: x + 26.5, y2: y + .75, stroke: '#fff8d8', 'stroke-width': .7, opacity: .7 }, g);
    el('line', { x1: x - 27, y1: y + 3.8, x2: x + 27, y2: y + 3.8, stroke: '#3f2e08', 'stroke-width': .7, opacity: .45 }, g);
    var r = RANURA[(i || 0) % RANURA.length];
    if (r == null) return;
    el('rect', { x: x + r - 2.2, y: y + .5, width: 4.4, height: 3.4, fill: '#2b1f06', opacity: .72 }, g);
    el('line', { x1: x + r + 2.2, y1: y + .6, x2: x + r + 2.2, y2: y + 3.8, stroke: '#ffeeb0', 'stroke-width': .5, opacity: .8 }, g);
  }
  function gancho(g, d) {
    el('path', { d: d, fill: 'none', stroke: '#4f3b0c', 'stroke-width': 3.6, 'stroke-linecap': 'round' }, g);
    el('path', { d: d, fill: 'none', stroke: '#cfae58', 'stroke-width': 2.4, 'stroke-linecap': 'round' }, g);
    el('path', { d: d, fill: 'none', stroke: '#fff3c4', 'stroke-width': .8, 'stroke-linecap': 'round', transform: 'translate(-.6 -.3)' }, g);
  }
  // Portapesas de latón (10 g) con n discos de 10 g. (x,y) = punto del que cuelga.
  function portapesas(g, x, y, n) {
    gancho(g, 'M' + x + ' ' + (y + 15) + ' Q' + (x + 6.5) + ' ' + (y + 14) + ' ' + (x + 6.5) + ' ' + (y + 8) + ' Q' + (x + 6.5) + ' ' + (y + 1.5) + ' ' + x + ' ' + (y + 1) + ' Q' + (x - 3) + ' ' + (y + 1) + ' ' + (x - 4.5) + ' ' + (y + 3.5));
    el('rect', { x: x - 2.6, y: y + 14, width: 5.2, height: 104, rx: 1, fill: 'url(#gLaton)', stroke: '#5a4311', 'stroke-width': .6 }, g);
    el('rect', { x: x - 3.6, y: y + 14, width: 7.2, height: 3, rx: 1, fill: 'url(#gLaton)', stroke: '#5a4311', 'stroke-width': .5 }, g);
    // platillo: disco grueso con bisel
    el('rect', { x: x - 5.5, y: y + 114.5, width: 11, height: 4, rx: 1, fill: 'url(#gLaton)', stroke: '#5a4311', 'stroke-width': .5 }, g);
    el('rect', { x: x - 29, y: y + 118, width: 58, height: 7, rx: 1.8, fill: 'url(#gLaton)', stroke: '#4f3b0c', 'stroke-width': .8 }, g);
    el('line', { x1: x - 27, y1: y + 119.1, x2: x + 27, y2: y + 119.1, stroke: '#fff8d8', 'stroke-width': 1, opacity: .75 }, g);
    el('line', { x1: x - 28, y1: y + 123.6, x2: x + 28, y2: y + 123.6, stroke: '#3f2e08', 'stroke-width': 1.2, opacity: .4 }, g);
    for (var i = 0; i < n; i++) disco(g, x, y + 118 - 4.4 * (i + 1), i);
    if (n) el('rect', { x: x - 28, y: y + 118 - 4.4 * n - 2.5, width: 56, height: 2.5, fill: '#1d1503', opacity: 0 }, g);
  }
  // Objeto misterioso: cilindro de acero torneado de 20 mm × 30 mm con armella y etiqueta «?».
  function objeto(g, x, y) {
    anilla(g, x, y + 8, 5, 2.2);
    el('rect', { x: x - 2.2, y: y + 12.5, width: 4.4, height: 4, fill: 'url(#gObj)', stroke: '#3f4950', 'stroke-width': .5 }, g);
    el('rect', { x: x - 20, y: y + 16, width: 40, height: 60, rx: 2.6, fill: 'url(#gObj)', stroke: '#363f46', 'stroke-width': .9 }, g);
    // chaflanes y ranura torneada
    el('rect', { x: x - 19.4, y: y + 16.5, width: 38.8, height: 3.2, rx: 1.6, fill: '#fff', opacity: .5 }, g);
    el('line', { x1: x - 19.6, y1: y + 20, x2: x + 19.6, y2: y + 20, stroke: '#2b343b', 'stroke-width': .6, opacity: .55 }, g);
    el('rect', { x: x - 19.4, y: y + 72.2, width: 38.8, height: 3.4, rx: 1.6, fill: '#11181d', opacity: .32 }, g);
    el('line', { x1: x - 19.6, y1: y + 72, x2: x + 19.6, y2: y + 72, stroke: '#fff', 'stroke-width': .5, opacity: .5 }, g);
    el('line', { x1: x - 19.8, y1: y + 28, x2: x + 19.8, y2: y + 28, stroke: '#20282e', 'stroke-width': .9, opacity: .6 }, g);
    el('line', { x1: x - 19.8, y1: y + 29, x2: x + 19.8, y2: y + 29, stroke: '#fff', 'stroke-width': .6, opacity: .6 }, g);
    for (var i = 0; i < 9; i++) el('line', { x1: x - 19.5, y1: y + 33 + i * 4.3, x2: x + 19.5, y2: y + 33 + i * 4.3, stroke: i % 2 ? '#fff' : '#1b2228', 'stroke-width': .4, opacity: .1 }, g);
    el('rect', { x: x - 9.6, y: y + 21, width: 1.6, height: 50, fill: '#fff', opacity: .55 }, g);
    // etiqueta de cartulina atada con hilo (a la izquierda, para no tapar la regla)
    el('path', { d: 'M' + (x - 4) + ' ' + (y + 10) + ' Q' + (x - 15) + ' ' + (y + 18) + ' ' + (x - 23) + ' ' + (y + 35), fill: 'none', stroke: '#7d7867', 'stroke-width': .9 }, g);
    var tg = el('g', { transform: 'rotate(9 ' + (x - 30) + ' ' + (y + 44) + ')' }, g);
    el('path', { d: 'M' + (x - 20) + ' ' + (y + 35) + ' h-19 v21 h19 l4.5 -10.5 z', fill: '#f6efd9', stroke: '#b9ae88', 'stroke-width': .8, filter: 'url(#fHoja)' }, tg);
    el('path', { d: 'M' + (x - 38.4) + ' ' + (y + 35.6) + ' h17.8', stroke: '#fff', 'stroke-width': .8, opacity: .8 }, tg);
    el('circle', { cx: x - 20, cy: y + 45.5, r: 2.4, fill: '#e3d9b8', stroke: '#a59a74', 'stroke-width': .6 }, tg);
    el('circle', { cx: x - 20, cy: y + 45.5, r: 1, fill: '#5d5848' }, tg);
    txt(tg, x - 30.5, y + 51, '?', { 'text-anchor': 'middle', 'font-size': 16, 'font-weight': 700, fill: '#14202b' });
  }
  // Nuez doble de aluminio fundido con su tornillo de apriete moleteado
  function nuez(g, cx, cy, w, h) {
    var x = cx - w / 2, y = cy - h / 2;
    el('rect', { x: x, y: y, width: w, height: h, rx: 5, fill: 'url(#gAlu)', stroke: '#55616b' }, g);
    el('rect', { x: x, y: y, width: w, height: h, rx: 5, fill: 'url(#gAluH)', opacity: .35 }, g);
    el('path', { d: 'M' + (x + 5) + ' ' + (y + 1.6) + ' H' + (x + w - 5), stroke: '#fff', 'stroke-width': 1.6, 'stroke-linecap': 'round', opacity: .9 }, g);
    el('path', { d: 'M' + (x + 1.6) + ' ' + (y + 5) + ' V' + (y + h - 5), stroke: '#fff', 'stroke-width': 1.2, 'stroke-linecap': 'round', opacity: .55 }, g);
    el('path', { d: 'M' + (x + 5) + ' ' + (y + h - 1.6) + ' H' + (x + w - 5), stroke: '#3b464f', 'stroke-width': 1.6, 'stroke-linecap': 'round', opacity: .45 }, g);
    // cabeza del segundo tornillo, de frente
    el('circle', { cx: cx - w / 2 + 11, cy: cy, r: 5.2, fill: 'url(#gPomo)', stroke: '#12171b', 'stroke-width': .7 }, g);
    el('circle', { cx: cx - w / 2 + 11, cy: cy, r: 2.1, fill: '#0e1215' }, g);
    el('path', { d: 'M' + (cx - w / 2 + 7.4) + ' ' + (cy - 2.4) + ' A5 5 0 0 1 ' + (cx - w / 2 + 12) + ' ' + (cy - 4.8), fill: 'none', stroke: '#aab4bd', 'stroke-width': .9, 'stroke-linecap': 'round' }, g);
    // tornillo lateral: vástago roscado y pomo moleteado
    el('rect', { x: cx + w / 2, y: cy - 4.5, width: 15, height: 9, fill: 'url(#gCromoH)', stroke: '#4d5963', 'stroke-width': .7 }, g);
    for (var i = 0; i < 5; i++) el('line', { x1: cx + w / 2 + 2 + i * 2.8, y1: cy - 4.2, x2: cx + w / 2 + 3 + i * 2.8, y2: cy + 4.2, stroke: '#3d4852', 'stroke-width': .6, opacity: .7 }, g);
    el('rect', { x: cx + w / 2 + 14, y: cy - 12.5, width: 10.5, height: 25, rx: 3.2, fill: 'url(#gPomo)', stroke: '#0e1215', 'stroke-width': .8 }, g);
    for (i = 0; i < 7; i++) el('line', { x1: cx + w / 2 + 15, y1: cy - 9.6 + i * 3.2, x2: cx + w / 2 + 23.5, y2: cy - 9.6 + i * 3.2, stroke: '#000', 'stroke-width': .7, opacity: .45 }, g);
  }

  // ===== Dibujo estático =====
  function dibujarFondo() {
    var s = capa.fondo; vaciar(s);
    // pared pintada, con un frente de azulejo sobre la encimera
    el('rect', { x: 0, y: 0, width: W, height: APOYO, fill: 'url(#gPared)' }, s);
    var yz = APOYO - 112, x, f;
    el('rect', { x: 0, y: yz, width: W, height: 112, fill: 'url(#gAzulejo)' }, s);
    for (f = 0; f < 2; f++) for (x = -70 + (f ? 70 : 0); x < W; x += 140) {
      el('rect', { x: x + 1, y: yz + 56 * f + 1, width: 138, height: 54, fill: '#fff', opacity: .28 }, s);
      el('line', { x1: x, y1: yz + 56 * f, x2: x, y2: yz + 56 * f + 56, stroke: '#c6ced5', 'stroke-width': 1 }, s);
      el('line', { x1: x + 1.2, y1: yz + 56 * f, x2: x + 1.2, y2: yz + 56 * f + 56, stroke: '#fff', 'stroke-width': 1, opacity: .8 }, s);
    }
    [0, 56].forEach(function (d) { el('line', { x1: 0, y1: yz + d, x2: W, y2: yz + d, stroke: '#c6ced5' }, s); el('line', { x1: 0, y1: yz + d + 1.2, x2: W, y2: yz + d + 1.2, stroke: '#fff', opacity: .8 }, s); });
    el('rect', { x: 0, y: 0, width: W, height: APOYO, fill: 'url(#gLuz)' }, s);
    el('rect', { x: 0, y: 0, width: W, height: APOYO, fill: 'url(#gVin)' }, s);
    // junta de silicona y oscurecimiento del encuentro pared-encimera
    el('rect', { x: 0, y: APOYO - 16, width: W, height: 16, fill: '#1d2a35', opacity: .07 }, s);
    el('rect', { x: 0, y: APOYO - 3, width: W, height: 3, fill: '#f4f6f7' }, s);
    el('line', { x1: 0, y1: APOYO - 3, x2: W, y2: APOYO - 3, stroke: '#b9c2c9', 'stroke-width': .8 }, s);
    // encimera de resina: tablero visto casi de canto y frente redondeado
    el('rect', { x: 0, y: APOYO, width: W, height: 12, fill: 'url(#gEnc)' }, s);
    el('rect', { x: 0, y: CANTO, width: W, height: 18, fill: 'url(#gCanto)' }, s);
    el('line', { x1: 0, y1: CANTO + .6, x2: W, y2: CANTO + .6, stroke: '#b4bec6', 'stroke-width': 1.2 }, s);
    el('line', { x1: 0, y1: CANTO + 4, x2: W, y2: CANTO + 4, stroke: '#fff', 'stroke-width': 1.4, opacity: .13 }, s);
    // mueble: puertas con su holgura y la sombra del vuelo de la encimera
    el('rect', { x: 0, y: CANTO + 18, width: W, height: H - CANTO - 18, fill: 'url(#gMueble)' }, s);
    el('rect', { x: 0, y: CANTO + 18, width: W, height: 16, fill: 'url(#gCanto)', opacity: .28 }, s);
    el('rect', { x: 0, y: CANTO + 18, width: W, height: 5, fill: '#10181f', opacity: .32 }, s);
    [322, 482, 722].forEach(function (x) {
      el('rect', { x: x - 1.5, y: CANTO + 23, width: 3, height: H, fill: '#5d6973' }, s);
      el('line', { x1: x - 2.2, y1: CANTO + 24, x2: x - 2.2, y2: H, stroke: '#a5afb8' }, s);
      el('line', { x1: x + 2.2, y1: CANTO + 24, x2: x + 2.2, y2: H, stroke: '#eef2f4' }, s);
    });
    // sombras de contacto sobre la encimera
    sombra(s, CAJA, 222, .26); sombra(s, RX, 286, .36);
    // barra de escala real
    var bx = 768, by = CANTO + 48;
    el('path', { d: 'M' + bx + ' ' + (by - 5) + ' L' + bx + ' ' + (by + 5) + ' M' + bx + ' ' + by + ' L' + (bx + 80) + ' ' + by + ' M' + (bx + 80) + ' ' + (by - 5) + ' L' + (bx + 80) + ' ' + (by + 5), stroke: '#2a3742', 'stroke-width': 1.5, fill: 'none' }, s);
    txt(s, bx + 90, by + 5, '4 cm', { 'font-size': 15, fill: '#2a3742' });
    txt(s, bx + 40, by + 30, _t('Escala real'), { 'font-size': 15, 'text-anchor': 'middle', fill: '#2a3742' });

    // Cartel de g plastificado, sujeto con cinta
    var c = capa.cartel; vaciar(c);
    var cx = 712, cy = 44, w = 216, h = 78, g = el('g', { transform: 'rotate(.7 ' + (cx + w / 2) + ' ' + (cy + h / 2) + ')' }, c);
    el('rect', { x: cx, y: cy, width: w, height: h, rx: 2, fill: '#fdfdfb' }, g); el('rect', { x: cx + .5, y: cy + .5, width: w - 1, height: h - 1, rx: 2, fill: 'none', stroke: '#d5dad4' }, g);
    el('path', { d: 'M' + (cx + w * .42) + ' ' + (cy + 1) + ' L' + (cx + w * .62) + ' ' + (cy + 1) + ' L' + (cx + w * .3) + ' ' + (cy + h - 1) + ' L' + (cx + w * .1) + ' ' + (cy + h - 1) + ' Z', fill: '#fff', opacity: .7 }, g);
    el('path', { d: 'M' + (cx + w * .7) + ' ' + (cy + 1) + ' L' + (cx + w * .76) + ' ' + (cy + 1) + ' L' + (cx + w * .44) + ' ' + (cy + h - 1) + ' L' + (cx + w * .38) + ' ' + (cy + h - 1) + ' Z', fill: '#fff', opacity: .5 }, g);
    el('rect', { x: cx, y: cy + h - 4, width: w, height: 4, fill: '#1d2a35', opacity: .05 }, g);
    [[cx + 26, -7], [cx + w - 26, 6]].forEach(function (q) {
      el('rect', { x: q[0] - 19, y: cy - 7, width: 38, height: 15, fill: '#ece4c2', opacity: .82, stroke: '#d3c99f', 'stroke-width': .6, transform: 'rotate(' + q[1] + ' ' + q[0] + ' ' + cy + ')' }, g);
      el('rect', { x: q[0] - 19, y: cy - 7, width: 38, height: 4, fill: '#fff', opacity: .35, transform: 'rotate(' + q[1] + ' ' + q[0] + ' ' + cy + ')' }, g);
    });
    txt(g, cx + 16, cy + 31, _t('EN ESTE LABORATORIO'), { 'font-size': 15, 'font-weight': 700, 'letter-spacing': 1, fill: '#14202b' });
    el('line', { x1: cx + 16, y1: cy + 40, x2: cx + w - 16, y2: cy + 40, stroke: '#14202b', 'stroke-width': 1.4 }, g);
    txt(g, cx + 16, cy + 63, _t('g = 9,80 m/s²'), { 'font-size': 17, 'font-weight': 650, fill: '#14202b' });

    // Caja de pesas: taco de haya barnizada con una varilla para ensartar los discos
    var cj = capa.caja; vaciar(cj);
    var x0 = CAJA - 108, x1 = CAJA + 108;
    el('rect', { x: x0, y: YT, width: 216, height: 20, rx: 3, fill: 'url(#gMadera)', stroke: '#74502a' }, cj);
    for (var k = 0; k < 6; k++) el('path', { d: 'M' + (x0 + 12) + ' ' + (YT + 4 + k * 2.7) + ' C' + (x0 + 70) + ' ' + (YT + 2 + k * 2.9 + (k % 2 ? 2.4 : -1.2)) + ' ' + (x0 + 140) + ' ' + (YT + 5 + k * 2.5 + (k % 3 ? -1.6 : 1.8)) + ' ' + (x1 - 12) + ' ' + (YT + 3.4 + k * 2.8), fill: 'none', stroke: '#7c5226', 'stroke-width': .7, opacity: .26 }, cj);
    [x0, x1 - 11].forEach(function (x) { el('rect', { x: x + .5, y: YT + .5, width: 10.5, height: 19, rx: 2.5, fill: '#7a5128', opacity: .28 }, cj); });
    el('line', { x1: x0 + 3, y1: YT + 1.3, x2: x1 - 3, y2: YT + 1.3, stroke: '#fff6dc', 'stroke-width': 1.5, opacity: .8, 'stroke-linecap': 'round' }, cj);
    el('line', { x1: x0 + 3, y1: YT + 18.6, x2: x1 - 3, y2: YT + 18.6, stroke: '#4d3215', 'stroke-width': 1.4, opacity: .4, 'stroke-linecap': 'round' }, cj);
    // chapa de latón atornillada
    el('rect', { x: CAJA - 34, y: YT + 5, width: 68, height: 10, rx: 1.5, fill: 'url(#gLatonV)', stroke: '#5a4311', 'stroke-width': .6 }, cj);
    [CAJA - 29, CAJA + 29].forEach(function (x) { el('circle', { cx: x, cy: YT + 10, r: 1.7, fill: '#8a6c22', stroke: '#4f3b0c', 'stroke-width': .5 }, cj); });
    // varilla de acero y arandela de asiento
    el('rect', { x: PILA - 1.7, y: YT - 60, width: 3.4, height: 60, rx: 1.7, fill: 'url(#gHilo)', stroke: '#39434b', 'stroke-width': .5 }, cj);
    el('rect', { x: PILA - 9, y: YT - 3, width: 18, height: 3, rx: 1, fill: 'url(#gCromo)', stroke: '#4d5963', 'stroke-width': .5 }, cj);
    el('rect', { x: PORTA_CAJA - 31, y: YT - 3, width: 62, height: 3, rx: 1.2, fill: '#3b4a41', stroke: '#26312b', 'stroke-width': .5 }, cj);

    // Soporte: base de hierro esmaltado, varilla cromada, nueces y brazo
    var sp = capa.soporte; vaciar(sp);
    var bx2 = RX - 140, bw = 280, by2 = APOYO - 20;
    [bx2 + 16, bx2 + bw - 34].forEach(function (x) { el('rect', { x: x, y: APOYO - 3.5, width: 18, height: 3.5, rx: 1, fill: '#0c1013' }, sp); });
    el('path', { d: 'M' + (bx2 + 5) + ' ' + (APOYO - 2.5) + ' L' + bx2 + ' ' + (APOYO - 7) + ' L' + (bx2 + 3) + ' ' + (by2 + 3) + ' Q' + (bx2 + 4) + ' ' + by2 + ' ' + (bx2 + 9) + ' ' + by2 + ' L' + (bx2 + bw - 9) + ' ' + by2 + ' Q' + (bx2 + bw - 4) + ' ' + by2 + ' ' + (bx2 + bw - 3) + ' ' + (by2 + 3) + ' L' + (bx2 + bw) + ' ' + (APOYO - 7) + ' L' + (bx2 + bw - 5) + ' ' + (APOYO - 2.5) + ' Z', fill: 'url(#gHierro)', stroke: '#0f1418' }, sp);
    el('path', { d: 'M' + (bx2 + 9) + ' ' + (by2 + 1.5) + ' H' + (bx2 + bw - 9), stroke: '#a9b5bf', 'stroke-width': 1.3, 'stroke-linecap': 'round', opacity: .85 }, sp);
    el('path', { d: 'M' + (bx2 + 14) + ' ' + (by2 + 5.5) + ' H' + (bx2 + bw * .46), stroke: '#fff', 'stroke-width': 2.2, 'stroke-linecap': 'round', opacity: .1 }, sp);
    el('path', { d: 'M' + (bx2 + 3) + ' ' + (APOYO - 6.5) + ' H' + (bx2 + bw - 3), stroke: '#000', 'stroke-width': 1, opacity: .35 }, sp);
    // varilla (sigue por encima del encuadre) y su tuerca
    el('rect', { x: RX - 12, y: -4, width: 24, height: by2 - 2, fill: 'url(#gCromo)', stroke: '#4d5963', 'stroke-width': .9 }, sp);
    el('rect', { x: RX - 12, y: by2 - 26, width: 24, height: 18, fill: '#10181f', opacity: .16 }, sp);
    el('path', { d: 'M' + (RX - 21) + ' ' + by2 + ' V' + (by2 - 10) + ' H' + (RX + 21) + ' V' + by2 + ' Z', fill: 'url(#gCromo)', stroke: '#434e57', 'stroke-width': .8 }, sp);
    [RX - 9, RX + 9].forEach(function (x) { el('line', { x1: x, y1: by2 - 10, x2: x, y2: by2, stroke: '#3d4852', 'stroke-width': .7, opacity: .6 }, sp); });
    el('line', { x1: RX - 20, y1: by2 - 9, x2: RX + 20, y2: by2 - 9, stroke: '#fff', 'stroke-width': 1, opacity: .8 }, sp);
    // brazo cromado con el gancho del muelle
    el('rect', { x: 420, y: 32, width: RX - 12 - 420 + 8, height: 14, rx: 7, fill: 'url(#gCromoH)', stroke: '#4d5963', 'stroke-width': .9 }, sp);
    el('ellipse', { cx: 425, cy: 37, rx: 2.2, ry: 3, fill: '#fff', opacity: .7 }, sp);
    el('path', { d: 'M' + SX + ' 45 V50.5', stroke: '#27313a', 'stroke-width': 4.2, 'stroke-linecap': 'round' }, sp);
    el('path', { d: 'M' + SX + ' 45 V50.5', stroke: '#9aa5ae', 'stroke-width': 2.6, 'stroke-linecap': 'round' }, sp);
    el('rect', { x: RX - 12, y: 58, width: 24, height: 7, fill: '#10181f', opacity: .2 }, sp);
    nuez(sp, RX, 39, 48, 38);
    // pinza que sujeta la regla
    el('rect', { x: RUL + RULW - 3, y: 315, width: RX - 12 - (RUL + RULW) + 8, height: 12, fill: 'url(#gCromoH)', stroke: '#4d5963', 'stroke-width': .8 }, sp);
    el('rect', { x: RUL + RULW - 6, y: 309, width: 7, height: 24, rx: 1.5, fill: 'url(#gAlu)', stroke: '#55616b', 'stroke-width': .8 }, sp);
    el('rect', { x: RX - 12, y: 338, width: 24, height: 7, fill: '#10181f', opacity: .2 }, sp);
    nuez(sp, RX, 321, 44, 34);
  }

  function dibujarRegla() {
    var g = capa.regla; vaciar(g);
    var yt = R0 - 22, yb = Y(210) + 16;
    // regla de acero esmaltado: cara, bisel izquierdo y canto derecho en sombra
    el('rect', { x: RUL, y: yt, width: RULW + 2.5, height: yb - yt, rx: 2.5, fill: '#9ea596', stroke: '#6f766a', 'stroke-width': .8 }, g);
    el('rect', { x: RUL, y: yt, width: RULW, height: yb - yt, rx: 2, fill: 'url(#gRegla)', stroke: '#8a9186', 'stroke-width': .8 }, g);
    el('line', { x1: RUL + 1.2, y1: yt + 2, x2: RUL + 1.2, y2: yb - 2, stroke: '#fff', 'stroke-width': 1.4 }, g);
    el('line', { x1: RUL + 2, y1: yt + 1.2, x2: RUL + RULW - 2, y2: yt + 1.2, stroke: '#fff', 'stroke-width': 1.2 }, g);
    for (var v = 0; v <= 210; v++) {
      var y = Y(v), len = v % 10 === 0 ? 20 : v % 5 === 0 ? 14 : 8;
      el('line', { x1: RUL, y1: y, x2: RUL + len, y2: y, stroke: '#14202b', 'stroke-width': v % 10 === 0 ? 1.5 : .9 }, g);
      if (v % 10 === 0) txt(g, RUL + RULW - 6, y + 5.2, String(v), { 'font-size': 15, 'font-weight': 600, fill: '#14202b', 'text-anchor': 'end', 'letter-spacing': -.4 });
    }
    txt(g, RUL + RULW - 6, yt + 15, 'mm', { 'font-size': 15, fill: '#3a4855', 'text-anchor': 'end' });
    // remaches
    [[RUL + 13, yt + 9], [RUL + 13, yb - 7], [RUL + RULW - 13, yb - 7]].forEach(function (q) {
      el('circle', { cx: q[0], cy: q[1], r: 3, fill: 'url(#gAlu)', stroke: '#5f6c77', 'stroke-width': .7 }, g);
      el('path', { d: 'M' + (q[0] - 1.8) + ' ' + (q[1] - .8) + ' A2 2 0 0 1 ' + (q[0] + .6) + ' ' + (q[1] - 1.9), fill: 'none', stroke: '#fff', 'stroke-width': .8, 'stroke-linecap': 'round' }, g);
    });
    // pegatina que marca l0 (la pone el técnico con el muelle recién colgado)
    var yl = Y(datos().l0), px = RUL + RULW;
    el('path', { d: 'M' + (px - 9) + ' ' + (yl + 1.5) + ' L' + (px + 3) + ' ' + (yl - 8.5) + ' L' + (px + 32) + ' ' + (yl - 8) + ' L' + (px + 32) + ' ' + (yl + 12) + ' L' + (px + 3) + ' ' + (yl + 11.5) + ' Z', fill: '#1d2a35', opacity: .22, filter: 'url(#fS2)' }, g);
    el('path', { d: 'M' + (px - 10) + ' ' + yl + ' L' + (px + 2) + ' ' + (yl - 10) + ' L' + (px + 30) + ' ' + (yl - 10) + ' L' + (px + 30) + ' ' + (yl + 10) + ' L' + (px + 2) + ' ' + (yl + 10) + ' Z', fill: '#ffd65c', stroke: '#b88a00', 'stroke-width': .8 }, g);
    el('path', { d: 'M' + (px + 2.5) + ' ' + (yl - 9.2) + ' H' + (px + 29.4), stroke: '#fff3bf', 'stroke-width': 1.2 }, g);
    el('path', { d: 'M' + (px + 24) + ' ' + (yl + 10) + ' L' + (px + 30) + ' ' + (yl + 4) + ' L' + (px + 30) + ' ' + (yl + 10) + ' Z', fill: '#e2b52f' }, g);
    txt(g, px + 16, yl + 5, 'l₀', { 'font-size': 15, 'font-weight': 700, fill: '#14202b', 'text-anchor': 'middle' });
    var pl = capa.placas; vaciar(pl);
    placa(pl, CAJA, _t('Caja de pesas · 10 g'));
    placa(pl, 604, _t('Regla · división 1 mm'));
    placa(pl, 398, nombreMuelle(st.muelle));
  }

  // Regleta de muelles en la pared. En Libre es funcional: se toca un muelle para colgarlo.
  var regletaIds = [];
  function dibujarRegleta() {
    var g = capa.regleta; vaciar(g);
    var y = 214;
    if (st.nivel === 'guiada') regletaIds = Object.keys(MUELLES.guiada).filter(function (k) { return k !== st.muelle; });
    else { var n = +st.muelle; regletaIds = [1, 2, 3].map(function (i) { return String((n - 1 + i) % 30 + 1); }); }
    // listón de haya atornillado a la pared, con alcayatas de latón
    el('rect', { x: 738, y: y - 9, width: 172, height: 16, rx: 2.5, fill: 'url(#gMadera)', stroke: '#74502a', 'stroke-width': .9 }, g);
    el('path', { d: 'M746 ' + (y - 3.5) + ' C790 ' + (y - 6) + ' 850 ' + (y - 1) + ' 902 ' + (y - 4) + ' M746 ' + (y + 2) + ' C800 ' + y + ' 860 ' + (y + 4) + ' 902 ' + (y + 1.5), fill: 'none', stroke: '#7c5226', 'stroke-width': .7, opacity: .3 }, g);
    el('line', { x1: 741, y1: y - 7.6, x2: 907, y2: y - 7.6, stroke: '#fff6dc', 'stroke-width': 1.3, opacity: .8 }, g);
    el('line', { x1: 741, y1: y + 5.7, x2: 907, y2: y + 5.7, stroke: '#4d3215', 'stroke-width': 1.2, opacity: .4 }, g);
    [746, 902].forEach(function (x) {
      el('circle', { cx: x, cy: y - 1, r: 3.2, fill: 'url(#gAlu)', stroke: '#55616b', 'stroke-width': .7 }, g);
      el('path', { d: 'M' + (x - 2) + ' ' + (y + 1) + ' L' + (x + 2) + ' ' + (y - 3) + ' M' + (x - 2) + ' ' + (y - 3) + ' L' + (x + 2) + ' ' + (y + 1), stroke: '#3d4852', 'stroke-width': .8 }, g);
    });
    regletaIds.forEach(function (id, i) {
      var x = 770 + 54 * i, d = st.nivel === 'guiada' ? MUELLES.guiada[id] : MUELLES.libre[id], a = aspecto(d), len = d.l0 * 2 - 10;
      var gg = el('g', { 'data-regleta': id }, g);
      if (st.nivel === 'libre') { gg.setAttribute('class', 'tocable'); gg.style.cursor = 'pointer'; }
      el('rect', { x: x - 26, y: y + 8, width: 52, height: len + 84, fill: 'transparent' }, gg);
      el('circle', { cx: x, cy: y + 1, r: 2.6, fill: 'url(#gLaton)', stroke: '#5a4311', 'stroke-width': .5 }, gg);
      gancho(gg, 'M' + x + ' ' + (y + 2) + ' V' + (y + 11) + ' Q' + x + ' ' + (y + 16.5) + ' ' + (x + 4.5) + ' ' + (y + 16) + ' Q' + (x + 7.5) + ' ' + (y + 15) + ' ' + (x + 7) + ' ' + (y + 12));
      muelle(gg, x, y + 24, y + 24 + len, a.N, a.R, { w: a.w });
      // etiqueta redonda con canto metálico, atada con hilo
      var ty = y + 62 + len;
      el('path', { d: 'M' + x + ' ' + (y + 36 + len) + ' Q' + (x + 3) + ' ' + (y + 43 + len) + ' ' + x + ' ' + (ty - 10), fill: 'none', stroke: '#7d7867', 'stroke-width': 1 }, gg);
      el('circle', { cx: x, cy: ty, r: 14, fill: 'url(#gBisel)', stroke: '#55616b', 'stroke-width': .7 }, gg);
      el('circle', { cx: x, cy: ty, r: 11.8, fill: '#fcfcf8', stroke: '#aab4bd', 'stroke-width': .6 }, gg);
      el('circle', { cx: x, cy: ty - 9.6, r: 1.5, fill: '#39434b' }, gg);
      txt(gg, x, ty + 6.2, id, { 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700, fill: '#14202b' });
    });
    txt(g, 824, y - 20, st.nivel === 'libre' ? _t('Toca uno para colgarlo') : _t('Muelles de práctica'), { 'text-anchor': 'middle', 'font-size': 15, fill: '#3a4855' });
  }

  // ===== Dibujo dinámico =====
  var arrastre = null;                    // lo que se lleva con el puntero
  function objetoDisponible() { return st.nivel === 'libre' || pasoActual() >= 8; }

  function dibujarDinamico() {
    var d = datos(), e = em(), a = aspecto(d);
    // Caja: discos que quedan y portapesas si descansa en ella
    var cc = capa.cajaCarga; vaciar(cc);
    var enCaja = DISCOS - fis.n - (arrastre && arrastre.tipo === 'disco' ? 1 : 0);
    for (var i = 0; i < enCaja; i++) disco(cc, PILA, YT - 3 - 4.4 * (i + 1), i + 3);
    if (enCaja) txt(cc, PILA, YT - 68, enCaja + ' · 10 g', { 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 600, fill: '#1e2b36' });
    if (fis.portaEn === 'caja') {
      var hx = PORTA_CAJA, by = YT - 3;
      portapesas(cc, hx, by - 125, fis.n);
      txt(cc, hx + 13, by - 56, fis.n ? (10 + 10 * fis.n) + ' g' : '10 g', { 'font-size': 15, 'font-weight': 600, fill: '#1e2b36' });
    }
    // Objeto misterioso sobre la mesa
    var om = capa.objMesa; vaciar(om);
    if (objetoDisponible() && fis.objEn === 'mesa') { sombra(om, OBJ_X, 44, .3); objeto(om, OBJ_X, APOYO - 76); }

    // Muelle, índice y carga
    var g = capa.muelle; vaciar(g);
    var yi = Y(fis.x);
    if (e.huella != null && st.nivel === 'guiada') {
      var yh = Y(e.huella);
      el('line', { x1: SX - 34, y1: yh, x2: RUL + 22, y2: yh, stroke: '#6b4200', 'stroke-width': 1.4, 'stroke-dasharray': '5 4' }, g);
      txt(g, SX - 30, yh + 21, _t('Hasta aquí bajó'), { 'font-size': 15, 'font-weight': 600, fill: '#6b4200', 'text-anchor': 'end' });
      txt(g, SX - 30, yh + 40, _t('al soltarla'), { 'font-size': 15, 'font-weight': 600, fill: '#6b4200', 'text-anchor': 'end' });
    }
    var def = e.deformado ? clamp((e.l0p - d.l0) / 12, .35, 1) : 0;
    var gm0 = el('g', { filter: 'url(#fMuroM)' }, g);
    muelle(gm0, SX, 66, yi - 8, a.N, a.R, { w: a.w, def: def });
    // índice: lámina de acero pintada de rojo, sujeta a la anilla inferior
    el('path', { d: 'M' + (SX - 10) + ' ' + (yi - 1.9) + ' L' + (RUL - 6) + ' ' + (yi - 1.9) + ' L' + (RUL + 4) + ' ' + yi + ' L' + (RUL - 6) + ' ' + (yi + 1.9) + ' L' + (SX - 10) + ' ' + (yi + 1.9) + ' Z', fill: 'url(#gIndice)', stroke: '#6d120c', 'stroke-width': .5 }, gm0);
    el('rect', { x: SX - 5, y: yi - 3.4, width: 10, height: 6.8, rx: 1.4, fill: 'url(#gAlu)', stroke: '#434e57', 'stroke-width': .7 }, gm0);
    el('circle', { cx: SX, cy: yi, r: 1.3, fill: '#20282e' }, gm0);
    if (fis.carga === 'porta') portapesas(gm0, SX, yi + 3, fis.n);
    else if (fis.carga === 'obj') objeto(gm0, SX, yi + 3);
    if (fis.carga !== 'nada') {
      var zona = el('rect', { x: SX - 34, y: yi, width: 68, height: largoCarga() * K + 6, fill: 'transparent' }, g);
      zona.style.cursor = 'pointer';
    }

    // Mano que sostiene la carga: cuánto peso nota
    var mn = capa.mano; vaciar(mn);
    if (fis.mano != null && fis.carga !== 'nada') {
      var peso = masaCarga() / 1000 * G, fm = (peso - d.k * (fis.x - e.l0p) / 1000) / peso;
      var mx = 147, my = 388;
      var gm = el('g', { filter: 'url(#fMano)' }, mn);
      el('rect', { x: mx, y: my, width: 118, height: 50, rx: 8, fill: '#fff', stroke: '#c9d3db' }, gm);
      txt(gm, mx + 10, my + 20, _t('Tu mano nota'), { 'font-size': 15, 'font-weight': 600, fill: '#1e2b36' });
      el('rect', { x: mx + 10, y: my + 30, width: 98, height: 9, rx: 4.5, fill: '#edf1f4', stroke: '#c9d3db' }, gm);
      el('rect', { x: mx + 10, y: my + 30, width: 98 * clamp(fm, 0, 1), height: 9, rx: 4.5, fill: fm > .08 ? '#005a80' : '#17663f' }, gm);
    }

    // Ojo y vista ampliada
    dibujarOjo();
    dibujarFantasma();
    actualizarChip();
  }

  function dibujarOjo() {
    var g = capa.ojo; vaciar(g);
    var yo = Y(st.ojo), yi = Y(fis.x), xc = RUL + 13, hz = LUPA.r / ZOOM;
    el('line', { x1: EX + 6, y1: R0, x2: EX + 6, y2: Y(210), stroke: '#8a99a6', 'stroke-width': 1.2, 'stroke-dasharray': '2 5' }, g);
    el('line', { x1: RUL + RULW + 34, y1: yo, x2: EX - 17, y2: yo, stroke: '#14202b', 'stroke-width': 1.4, 'stroke-dasharray': '6 4' }, g);
    var o = el('g', { id: 'ojo', tabindex: 0, role: 'slider', 'aria-label': _t('Altura del ojo'), 'aria-valuemin': 0, 'aria-valuemax': 210, 'aria-valuenow': st.ojo.toFixed(1), 'aria-valuetext': _t('Ojo a {v} mm de la regla', { v: coma(st.ojo, 1) }) }, g);
    o.style.cursor = 'ns-resize';
    el('rect', { x: EX - 17, y: yo - 18, width: 46, height: 36, rx: 18, fill: '#fff', stroke: '#005a80', 'stroke-width': 2 }, o);
    el('path', { d: 'M' + (EX - 9) + ' ' + yo + ' Q' + (EX + 6) + ' ' + (yo - 12) + ' ' + (EX + 21) + ' ' + yo + ' Q' + (EX + 6) + ' ' + (yo + 12) + ' ' + (EX - 9) + ' ' + yo + ' Z', fill: '#fff', stroke: '#14202b', 'stroke-width': 1.7 }, o);
    el('circle', { cx: EX + 5, cy: yo, r: 5, fill: '#14202b' }, o); el('circle', { cx: EX + 3.4, cy: yo - 1.6, r: 1.4, fill: '#fff' }, o);
    el('path', { d: 'M' + EX + ' ' + (yo - 25) + ' l6 -7 l6 7 M' + EX + ' ' + (yo + 25) + ' l6 7 l6 -7', fill: 'none', stroke: '#005a80', 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, o);
    el('rect', { x: EX - 24, y: yo - 38, width: 60, height: 76, fill: 'transparent' }, o);
    if (ojoFoco) el('rect', { x: EX - 21, y: yo - 22, width: 54, height: 44, rx: 22, fill: 'none', stroke: '#005a80', 'stroke-width': 3, 'stroke-dasharray': '4 3' }, o);
    var fx = xc - hz, fy = yo - hz;
    el('rect', { x: fx, y: fy, width: 2 * hz, height: 2 * hz, rx: 3, fill: 'none', stroke: '#2a3742', 'stroke-width': 1.3 }, g);
    el('line', { x1: fx, y1: fy, x2: LUPA.x + LUPA.r * Math.cos(-.5), y2: LUPA.y + LUPA.r * Math.sin(-.5), stroke: '#2a3742', 'stroke-width': 1 }, g);
    el('line', { x1: fx, y1: fy + 2 * hz, x2: LUPA.x + LUPA.r * Math.cos(.5), y2: LUPA.y + LUPA.r * Math.sin(.5), stroke: '#2a3742', 'stroke-width': 1 }, g);

    var L = capa.lupa; vaciar(L);
    // aro torneado de aluminio
    el('circle', { cx: LUPA.x, cy: LUPA.y, r: LUPA.r + 9, fill: 'url(#gBisel)', stroke: '#55616b', 'stroke-width': .8, filter: 'url(#fLupa)' }, L);
    el('circle', { cx: LUPA.x, cy: LUPA.y, r: LUPA.r + 5.5, fill: 'none', stroke: '#fff', 'stroke-width': 1, opacity: .7 }, L);
    var c = el('g', { 'clip-path': 'url(#cL)' }, L);
    var X = function (x) { return LUPA.x + (x - xc) * ZOOM; }, YY = function (y) { return LUPA.y + (y - yo) * ZOOM; };
    el('rect', { x: LUPA.x - LUPA.r, y: LUPA.y - LUPA.r, width: 2 * LUPA.r, height: 2 * LUPA.r, fill: '#e9eef2' }, c);
    el('rect', { x: X(RUL), y: LUPA.y - LUPA.r, width: 2 * LUPA.r, height: 2 * LUPA.r, fill: 'url(#gReglaZ)' }, c);
    el('line', { x1: X(RUL) + 4, y1: LUPA.y - LUPA.r, x2: X(RUL) + 4, y2: LUPA.y + LUPA.r, stroke: '#fff', 'stroke-width': 5 }, c);
    el('line', { x1: X(RUL), y1: LUPA.y - LUPA.r, x2: X(RUL), y2: LUPA.y + LUPA.r, stroke: '#8c9690', 'stroke-width': 2 }, c);
    for (var v = Math.floor(st.ojo - 14); v <= Math.ceil(st.ojo + 14); v++) {
      if (v < 0 || v > 210) continue;
      var y = YY(Y(v)), len = (v % 10 === 0 ? 20 : v % 5 === 0 ? 14 : 8) * ZOOM;
      el('line', { x1: X(RUL), y1: y + (v % 10 === 0 ? 2.8 : 2), x2: X(RUL) + len, y2: y + (v % 10 === 0 ? 2.8 : 2), stroke: '#fff', 'stroke-width': 1.2 }, c);
      el('line', { x1: X(RUL), y1: y, x2: X(RUL) + len, y2: y, stroke: '#14202b', 'stroke-width': v % 10 === 0 ? 4.2 : 2.8 }, c);
      if (v % 10 === 0) txt(c, X(RUL) + len + 10, y + 12, String(v), { 'font-size': 34, 'font-weight': 650, fill: '#14202b', 'letter-spacing': -1 });
    }
    // Índice tal como se ve desde el ojo: está 3 mm por delante de la regla (paralaje)
    var yy = YY(Y(lecturaAparente())), tip = X(RUL + 4);
    var xl = LUPA.x - LUPA.r;
    el('path', { d: 'M' + xl + ' ' + (yy + 5) + ' L' + (tip - 38) + ' ' + (yy + 5) + ' L' + (tip + 9) + ' ' + (yy + 14) + ' L' + (tip - 38) + ' ' + (yy + 23) + ' L' + xl + ' ' + (yy + 23) + ' Z', fill: '#1f2e3a', opacity: .22, filter: 'url(#fS2)' }, c);
    el('path', { d: 'M' + xl + ' ' + (yy - 9) + ' L' + (tip - 46) + ' ' + (yy - 9) + ' L' + tip + ' ' + yy + ' L' + (tip - 46) + ' ' + (yy + 9) + ' L' + xl + ' ' + (yy + 9) + ' Z', fill: 'url(#gIndice)', stroke: '#6d120c', 'stroke-width': 1.2, 'stroke-linejoin': 'round' }, c);
    el('path', { d: 'M' + xl + ' ' + (yy - 6.2) + ' L' + (tip - 47) + ' ' + (yy - 6.2) + ' L' + (tip - 14) + ' ' + (yy - .4), fill: 'none', stroke: '#f6a39c', 'stroke-width': 1.5, 'stroke-linecap': 'round' }, c);
    el('path', { d: 'M' + xl + ' ' + (yy + 6.6) + ' L' + (tip - 47) + ' ' + (yy + 6.6), stroke: '#5c0d08', 'stroke-width': 1.4, opacity: .6 }, c);
    el('line', { x1: LUPA.x - LUPA.r, y1: LUPA.y, x2: LUPA.x + LUPA.r, y2: LUPA.y, stroke: '#14202b', 'stroke-width': 1, opacity: .38, 'stroke-dasharray': '3 5' }, c);
    el('path', { d: 'M' + (LUPA.x + LUPA.r) + ' ' + LUPA.y + ' l-30 0 M' + (LUPA.x + LUPA.r - 34) + ' ' + LUPA.y + ' l10 -5.5 l0 11 z', stroke: '#14202b', 'stroke-width': 2.2, fill: '#14202b' }, c);
    el('circle', { cx: LUPA.x, cy: LUPA.y, r: LUPA.r, fill: 'url(#gCristal)' }, L);
    el('circle', { cx: LUPA.x, cy: LUPA.y, r: LUPA.r + .6, fill: 'none', stroke: '#3a4650', 'stroke-width': 1.8 }, L);
    el('path', { d: 'M' + (LUPA.x - LUPA.r * .78) + ' ' + (LUPA.y - LUPA.r * .5) + ' A' + (LUPA.r - 9) + ' ' + (LUPA.r - 9) + ' 0 0 1 ' + (LUPA.x - LUPA.r * .2) + ' ' + (LUPA.y - LUPA.r + 12), fill: 'none', stroke: '#fff', 'stroke-width': 3.5, opacity: .8, 'stroke-linecap': 'round' }, L);
    el('path', { d: 'M' + (LUPA.x + LUPA.r * .62) + ' ' + (LUPA.y + LUPA.r * .68) + ' A' + (LUPA.r - 9) + ' ' + (LUPA.r - 9) + ' 0 0 1 ' + (LUPA.x + LUPA.r * .36) + ' ' + (LUPA.y + LUPA.r * .85), fill: 'none', stroke: '#fff', 'stroke-width': 2, opacity: .5, 'stroke-linecap': 'round' }, L);
    txt(L, LUPA.x, LUPA.y - LUPA.r - 18, _t('VISTA AMPLIADA ×5'), { 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700, 'letter-spacing': 1.5, fill: '#14202b' });
  }
  function lecturaAparente() { return fis.x + (fis.x - st.ojo) * SEP_INDICE / DIST_LECTURA; }

  function dibujarFantasma() {
    var g = capa.fantasma; vaciar(g);
    if (!arrastre || arrastre.enganchado || arrastre.tipo === 'ojo' || !arrastre.p) return;
    var p = arrastre.p;
    if (arrastre.tipo === 'disco') { disco(g, p.x, p.y - 2, 1); }
    else if (arrastre.tipo === 'porta') portapesas(g, p.x, p.y, fis.n);
    else if (arrastre.tipo === 'obj') objeto(g, p.x, p.y);
    // gancho de destino
    if (arrastre.tipo !== 'disco' && fis.carga === 'nada') {
      var yi = Y(fis.x) + 3, cerca = Math.hypot(p.x - SX, p.y - yi) < 60;
      el('circle', { cx: SX, cy: yi, r: cerca ? 13 : 10, fill: 'none', stroke: '#005a80', 'stroke-width': 2, 'stroke-dasharray': '3 3', opacity: cerca ? 1 : .6 }, g);
    }
  }

  var chip = $('#chip');
  function actualizarChip() {
    var t = '', mal = false, e = em();
    if (st.nivel === 'guiada') {
      if (e.deformado && fis.carga === 'nada') { t = _t('⚠ El índice no vuelve a l₀'); mal = true; }
      else if (e.deformado) { t = _t('⚠ Ha pasado su límite elástico'); mal = true; }
      else if (fis.carga !== 'nada' && fis.mano == null && !fis.anim && amplitud() >= 0.15) { t = _t('⚠ Oscila: espera o sujétalo'); mal = true; }
      else if (Math.abs(st.ojo - fis.x) < 2) t = _t('✓ Ojo a la altura del índice');
    }
    if (chip.textContent !== t || chip.classList.contains('mal') !== mal) { chip.textContent = t; chip.classList.toggle('mal', mal); }
    chip.hidden = !t;
  }

  // ===== Física =====
  function paso(dt) {
    var d = datos(), e = em();
    if (fis.anim) {
      var a = fis.anim, t = clamp((performance.now() - a.t0) / a.dur, 0, 1), s = t * t * (3 - 2 * t);
      fis.x = a.de + (a.a - a.de) * s; fis.v = 0;
      if (t >= 1) { fis.anim = null; if (a.fin) a.fin(); }
      plastico(); return true;
    }
    if (fis.carga === 'nada') { var cambia = Math.abs(fis.x - e.l0p) > 1e-3; fis.x = e.l0p; fis.v = 0; return cambia; }
    if (fis.mano != null) {
      fis.x = clamp(fis.mano, e.l0p - 3, xMax()); fis.v = 0;
      plastico(); return true;
    }
    var M = masaCarga() / 1000 + M_EFECTIVA, peso = masaCarga() / 1000 * G;
    var gam = fis.sujetar > 0 ? 30 : 1.6;
    if (fis.sujetar > 0) fis.sujetar -= dt;
    var n = 24, h = dt / n, vm = fis.v / 1000;
    for (var i = 0; i < n; i++) {
      var F = peso - d.k * (fis.x - e.l0p) / 1000;
      vm += (F / M - gam * vm) * h;
      fis.x += vm * h * 1000;
      if (fis.x > xMax()) { fis.x = xMax(); if (vm > 0) vm = 0; }
      if (fis.x < e.l0p - 4) { fis.x = e.l0p - 4; if (vm < 0) vm = 0; }   // espiras juntas: no se comprime más
      plastico();
      if (fis.maxMov == null || fis.x > fis.maxMov) fis.maxMov = fis.x;
    }
    fis.v = vm * 1000;
    if (amplitud() < 0.01) { fis.x = xEq(); fis.v = 0; return false; }
    return true;
  }
  function plastico() {
    var d = datos(), e = em();
    if (fis.x - e.l0p > d.lim) {
      e.l0p = fis.x - d.lim;
      if (!e.deformado) { e.deformado = true; alDeformarse(); }
      e.huella = Math.max(e.huella || 0, fis.x);
    }
    if (e.deformado) e.huella = Math.max(e.huella || 0, fis.x);
  }
  function alDeformarse() {
    if (st.nivel !== 'guiada') return;
    setTimeout(function () {
      var e = em();
      tecnico('mal', _t('El muelle ha bajado hasta {v} mm y ha pasado su límite elástico: ya no volverá a l₀ y sus medidas no valen. Pide un muelle nuevo.', { v: coma(e.huella, 0) }));
      anunciar(_t('El muelle se ha deformado: ha pasado su límite elástico.'));
      pintarCuaderno();
    }, 900);
  }

  // Soltar: la carga queda en reposo donde la deja la mano.
  function soltarMano() { fis.mano = null; fis.v = 0; fis.maxMov = fis.x; despertar(); }
  function moverSuave(a, fin) { fis.mano = null; fis.anim = { de: fis.x, a: a, t0: performance.now(), dur: 650 + Math.abs(a - fis.x) * 6, fin: fin }; despertar(); }

  // ===== Acciones con botón: solo para el teclado (aparecen al recibir el foco) =====
  function colgarPortaSuave() {
    if (fis.carga !== 'nada' || fis.portaEn !== 'caja') return;
    fis.carga = 'porta'; fis.portaEn = 'muelle'; fis.x = em().l0p;
    moverSuave(xEq(), function () { cu && (cu.colgado = true); pintarTodo(); });
    pintarTodo(); anunciar(_t('Portapesas colgado con suavidad.'));
  }
  function masPesa() {
    if (fis.carga === 'nada') return colgarPortaSuave();
    if (fis.carga !== 'porta' || fis.n >= DISCOS) return;
    fis.n++; moverSuave(xEq(), pintarTodo); pintarTodo();
    anunciar(_t('Pesa añadida. Cuelgan {m} g.', { m: masaCarga() }));
  }
  function menosPesa() {
    if (fis.carga !== 'porta') return;
    if (fis.n > 0) { fis.n--; moverSuave(xEq(), pintarTodo); anunciar(_t('Pesa quitada. Cuelgan {m} g.', { m: masaCarga() })); }
    else { moverSuave(em().l0p, function () { fis.carga = 'nada'; fis.portaEn = 'caja'; pintarTodo(); }); anunciar(_t('Portapesas descolgado.')); }
    pintarTodo();
  }
  function objetoBoton() {
    if (fis.carga === 'obj') { moverSuave(em().l0p, function () { fis.carga = 'nada'; fis.objEn = 'mesa'; pintarTodo(); }); anunciar(_t('Objeto descolgado.')); }
    else if (fis.carga === 'nada') { fis.carga = 'obj'; fis.objEn = 'muelle'; fis.x = em().l0p; moverSuave(xEq(), pintarTodo); anunciar(_t('Objeto misterioso colgado con suavidad.')); }
    pintarTodo();
  }
  function sujetar() { if (fis.carga !== 'nada') { fis.sujetar = .5; despertar(); anunciar(_t('Frenas la carga con la mano hasta que deja de oscilar.')); } }

  // ===== Mandos =====
  var mandos = $('#mandos');
  function pintarMandos() {
    var h = '';
    var mas = fis.carga === 'nada' ? (fis.portaEn === 'caja' ? _t('Colgar portapesas') : '') : _t('+ Pesa');
    var g1 = '<div class="mandos" data-cx="168"><button class="bot" id="m-mas"' + (fis.carga === 'obj' || (fis.carga === 'porta' && fis.n >= DISCOS) ? ' disabled' : '') + '>' + mas + '</button>' +
      '<button class="bot" id="m-menos"' + (fis.carga !== 'porta' ? ' disabled' : '') + '>' + (fis.carga === 'porta' && fis.n === 0 ? _t('Descolgar') : _t('− Pesa')) + '</button></div>';
    var g2 = '<div class="mandos" data-cx="398"><button class="bot" id="m-sujetar"' + (fis.carga === 'nada' ? ' disabled' : '') + '>' + _t('Sujetar') + '</button></div>';
    var g3 = objetoDisponible() ? '<div class="mandos" data-cx="604"><button class="bot" id="m-obj"' + (fis.carga === 'porta' ? ' disabled' : '') + '>' + (fis.carga === 'obj' ? _t('Descolgar objeto') : _t('Colgar objeto ?')) + '</button></div>' : '';
    h = g1 + g2 + g3;
    if (mandos.innerHTML !== h) {
      var foco = document.activeElement && document.activeElement.id;
      mandos.innerHTML = h;
      $('#m-mas').onclick = masPesa; $('#m-menos').onclick = menosPesa; $('#m-sujetar').onclick = sujetar;
      if ($('#m-obj')) $('#m-obj').onclick = objetoBoton;
      if (foco && document.getElementById(foco)) document.getElementById(foco).focus();
      colocarMandos();
    }
  }
  function colocarMandos() {
    // En pantallas estrechas el banco se encuadra en lo esencial (caja, lupa, muelle, regla y ojo)
    var estrecho = window.matchMedia('(max-width:900px)').matches, vb = estrecho ? '56 0 632 692' : '0 0 946 692';
    if (svg.getAttribute('viewBox') !== vb) svg.setAttribute('viewBox', vb);
    if (estrecho) { mandos.querySelectorAll('.mandos').forEach(function (m) { m.style.left = m.style.top = ''; }); return; }
    var r = svg.getBoundingClientRect(), b = $('#banco').getBoundingClientRect();
    var s = Math.min(r.width / W, r.height / H), ox = r.left - b.left + (r.width - W * s) / 2, oy = r.top - b.top + (r.height - H * s) / 2;
    mandos.querySelectorAll('.mandos').forEach(function (m) {
      m.style.left = (ox + (+m.dataset.cx) * s) + 'px';
      m.style.top = (oy + (CANTO + 70) * s) + 'px';
    });
  }

  // ===== Puntero sobre el banco =====
  function punto(ev) { var p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); }
  svg.addEventListener('pointerdown', function (ev) {
    var p = punto(ev), yo = Y(st.ojo), yi = Y(fis.x);
    var t = ev.target.closest && ev.target.closest('[data-regleta]');
    if (t && st.nivel === 'libre') { cambiarMuelle(t.getAttribute('data-regleta')); return; }
    if (Math.abs(p.x - (EX + 6)) < 32 && Math.abs(p.y - yo) < 40) { arrastre = { tipo: 'ojo', dy: p.y - yo }; }
    else if (fis.carga === 'porta' && fis.n > 0 && !fis.anim && Math.abs(p.x - SX) < 32 && p.y > yi + 121 - 4.4 * fis.n - 5 && p.y < yi + 121.5) {
      // se coge el disco de arriba: el muelle, con menos carga, sube y oscila
      fis.n--; arrastre = { tipo: 'disco', p: p, recien: true }; pintarMandos();
    }
    else if (fis.portaEn === 'caja' && fis.n > 0 && Math.abs(p.x - PORTA_CAJA) < 32 && p.y > YT - 10 - 4.4 * fis.n - 5 && p.y < YT - 10) {
      fis.n--; arrastre = { tipo: 'disco', p: p }; pintarMandos();
    }
    else if (fis.carga !== 'nada' && !fis.anim && p.x > SX - 36 && p.x < SX + 36 && p.y > yi - 6 && p.y < yi + largoCarga() * K + 8) {
      arrastre = { tipo: 'carga', y0: p.y, x0: p.x, x: fis.x, enganchado: true, p: p };
      fis.mano = fis.x;
    }
    else if (fis.n < DISCOS && Math.abs(p.x - PILA) < 34 && p.y > YT - 12 - 4.4 * (DISCOS - fis.n) - 16 && p.y < APOYO) {
      if (fis.carga === 'obj') { tecnicoBanco(_t('Quita antes el objeto: las pesas van en el portapesas.')); return; }
      arrastre = { tipo: 'disco', p: p };
    }
    else if (fis.portaEn === 'caja' && Math.abs(p.x - PORTA_CAJA) < 32 && p.y > YT - 132 && p.y < APOYO) {
      if (fis.carga === 'obj') { tecnicoBanco(_t('Descuelga antes el objeto misterioso.')); return; }
      arrastre = { tipo: 'porta', p: p }; fis.portaEn = 'mano';
    }
    else if (objetoDisponible() && fis.objEn === 'mesa' && Math.abs(p.x - OBJ_X) < 30 && p.y > APOYO - 80 && p.y < APOYO) {
      if (fis.carga === 'porta') { tecnicoBanco(_t('Descuelga antes el portapesas para colgar el objeto.')); return; }
      arrastre = { tipo: 'obj', p: p }; fis.objEn = 'mano';
    }
    if (arrastre) { svg.setPointerCapture(ev.pointerId); ev.preventDefault(); despertar(); }
  });
  svg.addEventListener('pointermove', function (ev) {
    if (!arrastre) return;
    var p = punto(ev); arrastre.p = p;
    if (arrastre.tipo === 'ojo') { st.ojo = clamp((p.y - arrastre.dy - R0) / K, 0, 210); despertar(); return; }
    if (arrastre.enganchado) {
      // la mano lleva la carga en vertical; si se aparta mucho a un lado, la descuelga
      if (Math.abs(p.x - SX) > 60 && fis.x - em().l0p < 8) {
        var tipo = fis.carga === 'obj' ? 'obj' : 'porta';
        fis.carga = 'nada'; fis.mano = null;
        if (tipo === 'obj') fis.objEn = 'mano'; else fis.portaEn = 'mano';
        arrastre = { tipo: tipo, p: p }; pintarTodo(); despertar(); return;
      }
      if (Math.abs(p.y - arrastre.y0) > 2.5) arrastre.movido = true;
      // la mano sube y baja la carga; si se aparta a un lado, ya no estira el muelle
      if (arrastre.movido && Math.abs(p.x - SX) <= 30) fis.mano = arrastre.x + (p.y - arrastre.y0) / K;
      despertar(); return;
    }
    // ¿llega al gancho o al portapesas?
    var yi = Y(fis.x) + 3;
    if ((arrastre.tipo === 'porta' || arrastre.tipo === 'obj') && fis.carga === 'nada' && Math.hypot(p.x - SX, p.y - yi) < 22) {
      fis.carga = arrastre.tipo; if (arrastre.tipo === 'porta') fis.portaEn = 'muelle'; else fis.objEn = 'muelle';
      fis.x = em().l0p; fis.mano = fis.x;
      arrastre = { tipo: 'carga', y0: p.y, x0: p.x, x: fis.x, enganchado: true, p: p, movido: true };
      if (cu) cu.colgado = true;
      pintarTodo();
    } else if (arrastre.tipo === 'disco' && arrastre.recien) {
      // recién cogido del portapesas: no vuelve a engancharse hasta que se aleja
      if (Math.hypot(p.x - SX, p.y - (yi + 118)) > 60) arrastre.recien = false;
    } else if (arrastre.tipo === 'disco' && fis.carga === 'porta' && fis.n < DISCOS && Math.abs(p.x - SX) < 34 && Math.abs(p.y - (yi + 118 - 4.4 * fis.n)) < 26) {
      var x = fis.x; fis.n++; fis.mano = x;
      arrastre = { tipo: 'carga', y0: p.y, x0: p.x, x: x, enganchado: true, p: p, movido: true };
      pintarTodo();
    }
    despertar();
  });
  function finArrastre(ev) {
    if (!arrastre) return;
    var a = arrastre, p = a.p || (ev && punto(ev)); arrastre = null;
    if (a.tipo === 'carga') {
      // tocar la carga sin moverla es sujetarla: la mano la frena hasta que queda quieta
      if (a.movido) soltarMano(); else { fis.mano = null; fis.sujetar = .6; despertar(); }
    }
    else if (a.tipo === 'disco') {
      if (fis.portaEn === 'caja' && p && Math.abs(p.x - PORTA_CAJA) < 40 && p.y > YT - 140 && p.y < APOYO && fis.n < DISCOS) fis.n++;
    }
    else if (a.tipo === 'porta') fis.portaEn = 'caja';
    else if (a.tipo === 'obj') fis.objEn = 'mesa';
    pintarTodo(); despertar();
  }
  svg.addEventListener('pointerup', finArrastre);
  svg.addEventListener('pointercancel', finArrastre);

  // Ojo con el teclado
  var ojoFoco = false;
  svg.addEventListener('keydown', function (ev) {
    if (!ev.target.closest || !ev.target.closest('#ojo')) return;
    var dv = ev.shiftKey ? 5 : 0.5;
    if (ev.key === 'ArrowUp') st.ojo = clamp(st.ojo - dv, 0, 210);
    else if (ev.key === 'ArrowDown') st.ojo = clamp(st.ojo + dv, 0, 210);
    else return;
    ev.preventDefault(); despertar();
    setTimeout(function () { var o = document.getElementById('ojo'); if (o) o.focus(); }, 0);
  });
  svg.addEventListener('focusin', function (ev) { if (ev.target.id === 'ojo') { ojoFoco = true; despertar(); } });
  svg.addEventListener('focusout', function (ev) { if (ev.target.id === 'ojo') { ojoFoco = false; despertar(); } });

  // ===== Bucle =====
  var despierto = false, tPrev = 0;
  function despertar() { if (!despierto) { despierto = true; tPrev = performance.now(); requestAnimationFrame(bucle); } }
  function bucle(t) {
    var dt = Math.min(.05, (t - tPrev) / 1000); tPrev = t;
    var mueve = paso(dt);
    var foco = document.activeElement && document.activeElement.id === 'ojo';
    dibujarDinamico();
    if (foco) { var o = document.getElementById('ojo'); if (o) o.focus({ preventScroll: true }); }
    if (mueve || arrastre || fis.anim || fis.mano != null) requestAnimationFrame(bucle);
    else { despierto = false; pintarMandos(); revisarPaso(); }
  }
  var firma = '';
  function revisarPaso() {
    if (st.nivel !== 'guiada' || !cu) return;
    if (cu.colgado && !cu.esperado && fis.carga === 'porta' && quieto()) cu.esperado = true;
    var f = pasoActual() + '|' + em().deformado + '|' + fis.carga;
    if (f !== firma) { firma = f; pintarCuaderno(); }
  }

  // ===== Técnico (Guiada) =====
  function tecnico(tipo, s) { if (!cu) return; cu.tecnico = { tipo: tipo, s: s }; }
  function tecnicoBanco(s) { if (st.nivel === 'guiada') { tecnico('info', s); pintarCuaderno(); } anunciar(s); }
  var vivo = $('#vivo');
  function anunciar(s) { vivo.textContent = ''; setTimeout(function () { vivo.textContent = s; }, 30); }

  function lVerdadera(m) { return em().l0p + m * G / datos().k; }
  function comprobarL(i) {
    var c = cu.l[i], f = FILAS[i], v = num(c.v);
    c.ok = false; c.rara = false;
    if (c.v === '') return;
    if (isNaN(v)) return tecnico('mal', _t('Escribe solo el número, en milímetros (por ejemplo, 70,5).'));
    if (Math.abs(v * 2 - Math.round(v * 2)) > 1e-6) return tecnico('mal', _t('Con una regla de 1 mm se aprecia, como mucho, medio milímetro: termina en ,0 o en ,5.'));
    var e = em();
    if (e.deformado && f.t !== 'des') { c.rara = true; return tecnico('mal', _t('Este muelle está deformado: sus medidas ya no valen. Pide un muelle nuevo.')); }
    var cargaOk = f.m === 0 ? fis.carga === 'nada' : (fis.carga === 'porta' && masaCarga() === f.m);
    if (!cargaOk) {
      var ahora = fis.carga === 'nada' ? _t('no cuelga nada') : fis.carga === 'obj' ? _t('cuelga el objeto misterioso') : _t('cuelgan {m} g', { m: masaCarga() });
      c.rara = true;
      return tecnico('mal', _t('Esta fila es de {f}, pero ahora {ahora}.', { f: f.m ? f.m + ' g' : _t('sin carga'), ahora: ahora }) + (f.m ? ' ' + _t('Recuerda que el portapesas cuenta: 10 g.') : ''));
    }
    if (fis.anim || fis.mano != null || amplitud() >= 0.15) { c.rara = true; return tecnico('mal', _t('El índice aún se mueve: espera a que deje de oscilar, o tócalo para frenarlo con la mano, y vuelve a leer.')); }
    var real = lVerdadera(f.m), ojo = st.ojo - fis.x, ap = lecturaAparente();
    if (Math.abs(v - real) <= 0.75) {
      c.ok = true;
      if (Math.abs(ojo) < 2) cu.ojoBien = true;
      if (f.t === 'des' && e.deformado) { c.rara = true; return tecnico('mal', _t('Bien leído, pero no vuelve a l₀ ({v} mm): el muelle se ha deformado. Pide un muelle nuevo y repite.', { v: coma(datos().l0, 1) })); }
      if (f.t === 'des') return tecnico('bien', _t('Vuelve a l₀: el muelle no se ha deformado. Todas tus medidas valen.'));
      if (Math.abs(ojo) >= 2) return tecnico('bien', _t(ojo < 0 ? 'Válida, aunque tenías el ojo {v} mm más alto que el índice. Ponlo a su altura para no arrastrar paralaje.' : 'Válida, aunque tenías el ojo {v} mm más bajo que el índice. Ponlo a su altura para no arrastrar paralaje.', { v: coma(Math.abs(ojo), 0) }));
      var a = Math.floor(real), b = a + 1;
      return tecnico('bien', _t('Válida: entre {a} y {b} valen {a}, {a},5 o {b}.', { a: a, b: b }));
    }
    c.rara = true;
    if (Math.abs(ojo) >= 2 && Math.abs(v - ap) < Math.abs(v - real)) return tecnico('mal', _t(ojo < 0 ? 'Has leído con el ojo más alto que el índice: desde ahí se ve otra raya (paralaje). Mueve el ojo hasta su altura.' : 'Has leído con el ojo más bajo que el índice: desde ahí se ve otra raya (paralaje). Mueve el ojo hasta su altura.'));
    return tecnico('mal', _t('No coincide con lo que marca el índice. Mira la vista ampliada con el ojo a la altura del índice.'));
  }
  function lDe(i) { return cu.l[i].ok ? num(cu.l[i].v) : NaN; }
  function dlDe(i) { return cu.dl[i].ok ? num(cu.dl[i].v) : NaN; }
  function FDe(i) { return cu.F[i].ok ? num(cu.F[i].v) : NaN; }
  function comprobarDl(i) {
    var c = cu.dl[i], v = num(c.v); c.ok = false; c.rara = false;
    if (c.v === '') return;
    if (!cu.l[0].ok || !cu.l[i].ok) { c.rara = true; return tecnico('mal', _t('Primero apunta l₀ y l de esta fila.')); }
    if (isNaN(v)) { c.rara = true; return tecnico('mal', _t('Escribe solo el número, en milímetros.')); }
    var bien = lDe(i) - lDe(0);
    if (Math.abs(v - bien) < 0.06) { c.ok = true; return tecnico('bien', _t('Δl correcto: {v} mm.', { v: coma(bien, 1) })); }
    c.rara = true;
    if (Math.abs(v - lDe(i)) < 0.06) return tecnico('mal', _t('Eso es la posición l, no el alargamiento. Δl = l − l₀.'));
    return tecnico('mal', _t('Revisa la resta: Δl = l − l₀ = {a} − {b}.', { a: cu.l[i].v, b: cu.l[0].v }));
  }
  function comprobarF(i) {
    var c = cu.F[i], v = num(c.v), m = FILAS[i].m; c.ok = false; c.rara = false;
    if (c.v === '') return;
    if (isNaN(v)) { c.rara = true; return tecnico('mal', _t('Escribe solo el número, en newtons.')); }
    var bien = m / 1000 * G;
    if (Math.abs(v - bien) < 0.0006) {
      if (decimales(c.v) < 3) { c.rara = true; return tecnico('mal', _t('El valor es bueno, pero la masa se conoce con ± 0,1 g: escribe tres decimales ({v}).', { v: coma(bien, 3) })); }
      c.ok = true; return tecnico('bien', _t('F = m · g = {m} kg · 9,80 m/s² = {F} N.', { m: coma(m / 1000, 3), F: coma(bien, 3) }));
    }
    c.rara = true;
    if (Math.abs(v - m * G) < 0.6) return tecnico('mal', _t('Has usado la masa en gramos. Pásala a kilogramos: {g} g = {kg} kg.', { g: m, kg: coma(m / 1000, 3) }));
    if (Math.abs(v - m / 1000) < 0.0006) return tecnico('mal', _t('Eso es la masa en kilogramos. La fuerza es el peso: F = m · g.'));
    if (Math.abs(v - m / 100 * G) < 0.006 || Math.abs(v - m / 10 * G) < 0.06) return tecnico('mal', _t('Revisa el paso de gramos a kilogramos: 1 kg = 1000 g.'));
    return tecnico('mal', _t('Revisa la cuenta: F = m · g, con m en kilogramos.'));
  }

  // ===== Pasos del guion (Guiada) =====
  function filasMedidas() { for (var i = 1; i <= 5; i++) if (!cu.l[i].ok) return false; return true; }
  function calculosHechos() { for (var i = 1; i <= 5; i++) if (!cu.dl[i].ok || !cu.F[i].ok) return false; return true; }
  function graficaHecha() { return st.curso === 'eso' ? (cu.puntos.length === 5 && cu.puntos.every(function (q) { return q.ok; }) && cu.rectaOk) : !!cu.ajuste; }
  function kHecha() { return cu.k.ok && (st.curso === 'eso' ? cu.fiable === 0 : (cu.uk.ok && cu.compat === true)); }
  function pasoActual() {
    if (st.nivel !== 'guiada' || !cu) return 9;
    var h = [cu.l[0].ok, cu.colgado, cu.esperado, cu.ojoBien && cu.l.slice(1, 6).some(function (c) { return c.ok; }), filasMedidas(), cu.l[6].ok && !em().deformado, calculosHechos() && graficaHecha(), kHecha()];
    for (var i = 0; i < 8; i++) if (!h[i]) return i;
    return 8;
  }
  var PASOS = [
    ['Anotar la posición inicial l₀', 'Lee dónde está el índice sin carga y escríbelo en la primera fila.'],
    ['Colgar el portapesas con suavidad', 'Arrástralo al gancho y, sin soltarlo, bájalo despacio hasta que el muelle lo sostenga. ¿Por qué? Si lo sueltas de golpe, baja el doble.'],
    ['Esperar a que deje de oscilar', 'Si tarda, tócalo para frenarlo con la mano. ¿Por qué? Mientras oscila, el índice no está quieto y no se puede leer.'],
    ['Leer la posición con el ojo a la altura del índice', '¿Por qué? Desde arriba o desde abajo leerías otra raya.'],
    ['Añadir pesas de 20 en 20 g, hasta 100 g', 'Arrastra cada disco de la caja al portapesas y acompáñalo con la mano. El portapesas cuenta: 10 g.'],
    ['Descargar y comprobar que vuelve a l₀', 'Quita los discos de uno en uno, sube el portapesas y apártalo del gancho. ¿Por qué? Si no vuelve, se ha deformado y las medidas no valen.'],
    ['Calcular F y Δl y dibujar la gráfica', 'F = m · g con m en kilogramos; Δl = l − l₀.'],
    ['Hallar k con la pendiente', 'k = F / Δl, con Δl en metros. Reto final: pesar el objeto misterioso.']
  ];
  function pasosBach() {
    var p = PASOS.slice();
    p[6] = ['Calcular F y Δl y representar la gráfica', 'Con sus barras de incertidumbre; después, ajuste por mínimos cuadrados.'];
    p[7] = ['Hallar k ± u(k) con la pendiente', 'Y decidir si la ordenada en el origen es compatible con cero. Reto final: el objeto misterioso.'];
    return p;
  }

  // ===== Columna derecha =====
  var col = $('#col');
  function pintarTodo() { pintarMandos(); pintarCuaderno(); dibujarDinamico(); }

  function htmlGuion() {
    var pasos = st.curso === 'bach' ? pasosBach() : PASOS;
    if (st.nivel === 'libre') {
      return '<section class="hoja libre" id="hoja-guion"><div class="cab"><h2>' + _t('Práctica libre') + '</h2><span class="nota">' + nombreMuelle(st.muelle) + '</span></div>' +
        '<div class="obj">' + _t('<b>Objetivo:</b> hallar la constante elástica k de tu muelle y decir cuánto te fías del resultado.') + '</div>' +
        '<ol class="proc">' + pasos.map(function (p, i) { return '<li><i>' + (i + 1) + '</i>' + _t(p[0]) + '</li>'; }).join('') + '</ol></section>' +
        '<section class="hoja crece" id="hoja-cuaderno"><div class="cab"><h2>' + _t('Tu hoja') + '</h2><span class="nota">' + _t('Aquí no se corrige') + '</span></div><div class="scroll">' +
        '<p class="obj">' + _t('Apunta tus medidas y cálculos en el guion en papel. Lo corrige tu profesor o profesora con la clave de los muelles.') + '</p>' +
        '<p class="obj">' + _t('<b>Cómo se maneja:</b> todo se arrastra, como en el laboratorio. Lleva el portapesas al gancho y bájalo con la mano; añade o quita discos de uno en uno; toca la carga para frenarla.') + '</p>' +
        '<p class="obj">' + _t('<b>Para comparar:</b> toca un muelle de la regleta para colgarlo en su lugar y pon la misma carga. ¿Cuál se estira más? ¿Cuál tiene la k mayor?') + '</p>' +
        '<p class="obj">' + _t('<b>Objeto misterioso:</b> cuando tengas k, cuélgalo y halla su masa usando el muelle como dinamómetro.') + '</p>' +
        '<p class="obj">' + _t('<b>Cuidado:</b> si sueltas la carga de golpe, el muelle baja el doble y puede pasar su límite elástico. Si se deforma, pide otro igual con ↺.') + '</p>' +
        '<p class="obj">' + _t('Datos del laboratorio: discos y portapesas de 10,0 ± 0,1 g; regla de 1 mm; g = 9,80 m/s².') + '</p></div></section>';
    }
    var a = pasoActual();
    if (a >= 6 && !cu.guionTocado) cu.guionAbierto = false;
    var cab = '<button class="cab" id="b-guion" aria-expanded="' + cu.guionAbierto + '"><h2>' + _t('Guion de la práctica') + '</h2><span class="nota"' + (a >= 8 ? ' style="color:var(--bien);font-weight:650"' : '') + '>' + (a >= 8 ? _t('✓ 8 de 8') : _t('Paso {n} de 8', { n: a + 1 })) + ' ' + (cu.guionAbierto ? '▴' : '▾') + '</span></button>';
    if (!cu.guionAbierto) return '<section class="hoja cerrada" id="hoja-guion">' + cab + '</section>';
    return '<section class="hoja" id="hoja-guion">' + cab +
      '<div class="obj">' + _t('<b>Objetivo:</b> hallar la constante elástica k del muelle.') + '</div>' +
      '<ol class="proc">' + pasos.map(function (p, i) {
        return i < a ? '<li class="hecho"><i>✓</i>' + _t(p[0]) + '</li>' : i === a ? '<li class="ahora"><i>' + (i + 1) + '</i><div><b>' + _t(p[0]) + '</b><span>' + _t(p[1]) + '</span></div></li>' : '<li><i>' + (i + 1) + '</i>' + _t(p[0]) + '</li>';
      }).join('') + '</ol></section>';
  }

  function caja(id, c, ancha) {
    var cls = 'caja' + (c.ok ? ' hecha' : c.rara ? ' rara' : '') + (ancha ? ' ancha' : '');
    return '<input class="' + cls + '" id="' + id + '" value="' + c.v.replace(/"/g, '') + '" inputmode="decimal" autocomplete="off" aria-label="' + id + '">';
  }
  function htmlCuaderno() {
    var bach = st.curso === 'bach';
    var h = '<section class="hoja crece" id="hoja-cuaderno"><div class="cab"><h2>' + _t('Cuaderno') + '</h2><span class="nota">' + (pasoActual() >= 6 ? nombreMuelle(st.muelle) + ' · ' + _t('g = 9,80 m/s²') : _t('Tú escribes; el técnico revisa')) + '</span></div>';
    if (cu.tecnico) h += '<p class="tecnico ' + (cu.tecnico.tipo === 'bien' ? '' : cu.tecnico.tipo) + '" role="status">' + cu.tecnico.s + '</p>';
    h += '<div class="scroll" id="cu-scroll"><table class="cu"><tr><th>m<small>g</small></th><th>l<small>' + (bach ? 'mm' : '± 0,5 mm') + '</small></th><th>Δl = l − l₀<small>' + (bach ? 'mm' : '± 1 mm') + '</small></th><th>F = m · g<small>N</small></th></tr>';
    if (bach) h += '<tr class="inc"><td>± 0,1</td><td>± 0,5</td><td>± 0,7</td><td>± 0,001</td></tr>';
    FILAS.forEach(function (f, i) {
      var etiqueta = f.t === 'des' ? '0 <span class="nota">' + _t('al final') + '</span>' : f.m;
      if (f.t === 'l0') h += '<tr><td>' + etiqueta + '</td><td>' + caja('l-' + i, cu.l[i]) + '</td><td class="nota">l₀</td><td></td></tr>';
      else if (f.t === 'des') h += '<tr><td>' + etiqueta + '</td><td>' + caja('l-' + i, cu.l[i]) + '</td><td class="nota" colspan="2">' + _t('¿vuelve a l₀?') + '</td></tr>';
      else h += '<tr><td>' + etiqueta + '</td><td>' + caja('l-' + i, cu.l[i]) + '</td><td>' + caja('dl-' + i, cu.dl[i]) + '</td><td>' + caja('F-' + i, cu.F[i]) + '</td></tr>';
    });
    h += '</table>';
    if (calculosHechos()) h += htmlGrafica();
    if (calculosHechos() && graficaHecha()) h += htmlK();
    if (kHecha()) h += htmlReto();
    h += '</div><div class="pie"><span class="nota">' + _t('El portapesas cuenta: 10 g') + '</span>' +
      (em().deformado ? '<button class="bot lleno" id="b-nuevo">' + _t('↺ Muelle nuevo') + '</button>' : '<button class="bot" id="b-csv">' + _t('⤓ Exportar CSV') + '</button>') + '</div></section>';
    return h;
  }

  // ----- Gráfica -----
  var GR = { w: 352, h: 236, ml: 46, mb: 40, mt: 12, mr: 12 };
  function rangos() {
    var mx = 0; for (var i = 1; i <= 5; i++) mx = Math.max(mx, dlDe(i));
    var xm = Math.ceil((mx + 4) / 10) * 10;
    return { xm: xm, ym: 1.2, dx: xm <= 60 ? 2 : 5, dy: 0.05 };
  }
  function gx(v, R) { return GR.ml + v / R.xm * (GR.w - GR.ml - GR.mr); }
  function gy(v, R) { return GR.h - GR.mb - v / R.ym * (GR.h - GR.mb - GR.mt); }
  function datosGrafica() { var d = []; for (var i = 1; i <= 5; i++) d.push({ x: dlDe(i), y: FDe(i) }); return d; }
  function pendienteOrigen(d) { var sxy = 0, sxx = 0; d.forEach(function (q) { sxy += q.x * q.y; sxx += q.x * q.x; }); return sxy / sxx; }
  function minimosCuadrados(d) {
    var n = d.length, sx = 0, sy = 0, sxx = 0, sxy = 0;
    d.forEach(function (q) { sx += q.x; sy += q.y; sxx += q.x * q.x; sxy += q.x * q.y; });
    var D = n * sxx - sx * sx, b = (n * sxy - sx * sy) / D, a = (sy - b * sx) / n, s2 = 0;
    d.forEach(function (q) { var r = q.y - a - b * q.x; s2 += r * r; });
    s2 /= (n - 2);
    // la incertidumbre de Δl (± 0,7 mm) pasa a F a través de la pendiente: se suma a la dispersión
    var sEf = Math.sqrt(s2 + Math.pow(b * 0.7, 2) / 3);
    return { a: a, b: b, ub: sEf * Math.sqrt(n / D), ua: sEf * Math.sqrt(sxx / D) };
  }
  function htmlGrafica() {
    var bach = st.curso === 'bach', R = rangos(), h = '<div class="sub">' + _t('Gráfica F–Δl') + '</div><div class="graf' + (cu.grafGrande ? ' grande' : '') + '" id="graf"><button class="bot amp" id="b-ampliar">' + (cu.grafGrande ? _t('✕ Cerrar') : _t('⤢ Ampliar')) + '</button>';
    h += '<svg viewBox="0 0 ' + GR.w + ' ' + GR.h + '" id="graf-svg" tabindex="0" role="application" aria-label="' + _t('Papel milimetrado de la gráfica F frente a Δl') + '">' + svgGrafica(R) + '</svg>';
    if (!bach) {
      var nxt = cu.puntos.length;
      if (nxt < 5) h += '<p class="ayuda">' + _t('Toca el papel para colocar el punto de <b>{m} g</b> (Δl = {dl} mm; F = {F} N). Con el teclado: flechas y Intro.', { m: FILAS[nxt + 1].m, dl: cu.dl[nxt + 1].v, F: cu.F[nxt + 1].v }) + '</p>';
      else if (!cu.rectaOk) h += '<p class="ayuda">' + _t('Gira la recta desde su extremo (o con las flechas) hasta que pase lo más cerca posible de todos los puntos.') + '</p><div class="linea-k"><button class="bot" id="b-recta">' + _t('Comprobar la recta') + '</button></div>';
    } else if (!cu.ajuste) h += '<div class="linea-k"><button class="bot" id="b-ajuste">' + _t('Ajustar por mínimos cuadrados') + '</button></div>';
    h += '</div>';
    return h;
  }
  function svgGrafica(R) {
    var s = '', bach = st.curso === 'bach', x0 = gx(0, R), x1 = gx(R.xm, R), y0 = gy(0, R), y1 = gy(R.ym, R);
    s += '<rect x=".5" y=".5" width="' + (GR.w - 1) + '" height="' + (GR.h - 1) + '" rx="8" fill="#fff" stroke="#d9e1e7"/>';
    if (!bach) s += '<rect x="' + x0 + '" y="' + y1 + '" width="' + (x1 - x0) + '" height="' + (y0 - y1) + '" fill="#fffaf2"/>';
    var col1 = bach ? '#eef2f5' : '#f6d9bd', col2 = bach ? '#dde4ea' : '#e7a978';
    var v;
    for (v = 0; v <= R.xm + 1e-9; v += R.dx) { var mayor = Math.abs(v / 10 - Math.round(v / 10)) < 1e-6; if (!bach || mayor) s += '<line x1="' + gx(v, R) + '" y1="' + y0 + '" x2="' + gx(v, R) + '" y2="' + y1 + '" stroke="' + (mayor ? col2 : col1) + '" stroke-width="' + (mayor ? 1 : .6) + '"/>'; }
    for (v = 0; v <= R.ym + 1e-9; v += R.dy) { var my = Math.abs(v / .2 - Math.round(v / .2)) < 1e-6; if (!bach || my) s += '<line x1="' + x0 + '" y1="' + gy(v, R) + '" x2="' + x1 + '" y2="' + gy(v, R) + '" stroke="' + (my ? col2 : col1) + '" stroke-width="' + (my ? 1 : .6) + '"/>'; }
    for (v = 0; v <= R.xm; v += (R.xm > 60 ? 20 : 10)) s += '<text x="' + gx(v, R) + '" y="' + (y0 + 17) + '" text-anchor="middle" font-size="15" fill="#3a4855">' + v + '</text>';
    for (v = 0; v <= R.ym + 1e-9; v += .4) s += '<text x="' + (x0 - 7) + '" y="' + (gy(v, R) + 5) + '" text-anchor="end" font-size="15" fill="#3a4855">' + (v ? coma(v, 1) : '0') + '</text>';
    s += '<path d="M' + x0 + ' ' + y1 + ' L' + x0 + ' ' + y0 + ' L' + x1 + ' ' + y0 + '" fill="none" stroke="#14202b" stroke-width="1.3"/>';
    s += '<text x="' + ((x0 + x1) / 2) + '" y="' + (GR.h - 5) + '" text-anchor="middle" font-size="15" font-weight="650" fill="#14202b">' + _t('Δl (mm)') + '</text>';
    s += '<text x="' + (x0 + 8) + '" y="' + (GR.mt + 14) + '" font-size="15" font-weight="650" fill="#14202b">F (N)</text>';
    if (bach) {
      var d = datosGrafica();
      if (cu.ajuste) { var A = cu.ajuste, xe = R.xm * .96; s += '<line x1="' + gx(0, R) + '" y1="' + gy(A.a, R) + '" x2="' + gx(xe, R) + '" y2="' + gy(A.a + A.b * xe, R) + '" stroke="#14305c" stroke-width="2"/>'; }
      d.forEach(function (q) {
        var xa = gx(q.x - .7, R), xb = gx(q.x + .7, R), yy = gy(q.y, R);
        s += '<path d="M' + xa + ' ' + yy + ' L' + xb + ' ' + yy + ' M' + xa + ' ' + (yy - 5) + ' l0 10 M' + xb + ' ' + (yy - 5) + ' l0 10" stroke="#14202b" stroke-width="1.5" fill="none"/>';
        s += '<circle cx="' + gx(q.x, R) + '" cy="' + yy + '" r="4.5" fill="#b3261e" stroke="#fff" stroke-width="1.6"/>';
      });
      if (cu.ajuste) s += '<text x="' + (x1 - 4) + '" y="' + (y0 - 12) + '" text-anchor="end" font-size="15" font-weight="650" fill="#14305c">' + _t('pendiente = {v} N/m', { v: coma(cu.ajuste.b * 1000, 1) }) + '</text>';
    } else {
      if (cu.puntos.length === 5) {
        var pend = cu.pendiente == null ? pendienteOrigen(datosGrafica()) * (0.82) : cu.pendiente;
        if (cu.pendiente == null) cu.pendiente = pend;
        var xe2 = R.xm * .96, ye = pend * xe2;
        if (ye > R.ym * .96) { ye = R.ym * .96; xe2 = ye / pend; }
        s += '<line x1="' + x0 + '" y1="' + y0 + '" x2="' + gx(xe2, R) + '" y2="' + gy(ye, R) + '" stroke="#14305c" stroke-width="2"/>';
        if (!cu.rectaOk) s += '<circle id="asa" cx="' + gx(xe2, R) + '" cy="' + gy(ye, R) + '" r="9" fill="#fff" stroke="#005a80" stroke-width="2.5" style="cursor:pointer"/>';
      }
      cu.puntos.forEach(function (q) {
        var px = gx(q.x, R), py = gy(q.y, R);
        s += '<path d="M' + (px - 5) + ' ' + (py - 5) + ' L' + (px + 5) + ' ' + (py + 5) + ' M' + (px - 5) + ' ' + (py + 5) + ' L' + (px + 5) + ' ' + (py - 5) + '" stroke="' + (q.ok ? '#b3261e' : '#8a5200') + '" stroke-width="2.2"/>';
      });
      if (cu.cursor && cu.puntos.length < 5) { var cx = gx(cu.cursor.x, R), cyy = gy(cu.cursor.y, R); s += '<circle cx="' + cx + '" cy="' + cyy + '" r="7" fill="none" stroke="#005a80" stroke-width="2" stroke-dasharray="3 2"/>'; }
    }
    return s;
  }
  function puntoGrafica(ev, R) {
    var g = $('#graf-svg'), r = g.getBoundingClientRect(), sx = GR.w / r.width;
    var x = (ev.clientX - r.left) * sx, y = (ev.clientY - r.top) * sx;
    var vx = (x - GR.ml) / (GR.w - GR.ml - GR.mr) * R.xm, vy = (GR.h - GR.mb - y) / (GR.h - GR.mb - GR.mt) * R.ym;
    return { x: vx, y: vy };
  }
  function colocarPunto(q, R) {
    var i = cu.puntos.length; if (i >= 5) return;
    q = { x: Math.round(q.x / (R.dx / 2)) * (R.dx / 2), y: Math.round(q.y / (R.dy / 2)) * (R.dy / 2) };
    var obj = datosGrafica()[i];
    q.ok = Math.abs(q.x - obj.x) <= R.dx && Math.abs(q.y - obj.y) <= R.dy;
    if (q.ok) { q.x = obj.x; q.y = obj.y; cu.puntos.push(q); tecnico('bien', _t('Punto de {m} g bien colocado.', { m: FILAS[i + 1].m })); }
    else tecnico('mal', _t('Ese punto no está en ({dl} mm; {F} N). Mira bien las cuadrículas de cada eje y vuelve a tocar.', { dl: cu.dl[i + 1].v, F: cu.F[i + 1].v }));
    pintarCuaderno();
  }
  function enlazarGrafica() {
    var g = $('#graf-svg'); if (!g) return;
    var R = rangos();
    var giro = false;
    g.addEventListener('pointerdown', function (ev) {
      if (st.curso === 'bach') return;
      if (cu.puntos.length < 5) { colocarPunto(puntoGrafica(ev, R), R); return; }
      if (!cu.rectaOk) { giro = true; g.setPointerCapture(ev.pointerId); moverAsa(ev); }
    });
    g.addEventListener('pointermove', function (ev) { if (giro) moverAsa(ev); });
    g.addEventListener('pointerup', function () { if (giro) { giro = false; pintarCuaderno(); } });
    function moverAsa(ev) {
      var q = puntoGrafica(ev, R); if (q.x < R.xm * .1) return;
      cu.pendiente = clamp(q.y / q.x, 0.002, 0.2);
      g.innerHTML = svgGrafica(R);
    }
    g.addEventListener('keydown', function (ev) {
      if (st.curso === 'bach') return;
      var k = ev.key;
      if (cu.puntos.length < 5) {
        if (!cu.cursor) cu.cursor = { x: 0, y: 0 };
        if (k === 'ArrowRight') cu.cursor.x = clamp(cu.cursor.x + R.dx / 2, 0, R.xm);
        else if (k === 'ArrowLeft') cu.cursor.x = clamp(cu.cursor.x - R.dx / 2, 0, R.xm);
        else if (k === 'ArrowUp') cu.cursor.y = clamp(cu.cursor.y + R.dy / 2, 0, R.ym);
        else if (k === 'ArrowDown') cu.cursor.y = clamp(cu.cursor.y - R.dy / 2, 0, R.ym);
        else if (k === 'Enter' || k === ' ') { colocarPunto(cu.cursor, R); ev.preventDefault(); setTimeout(function () { var n = $('#graf-svg'); if (n) n.focus(); }, 0); return; }
        else return;
        ev.preventDefault(); g.innerHTML = svgGrafica(R); return;
      }
      if (!cu.rectaOk && (k === 'ArrowUp' || k === 'ArrowDown')) {
        cu.pendiente *= k === 'ArrowUp' ? 1.01 : 1 / 1.01; ev.preventDefault(); g.innerHTML = svgGrafica(R);
      }
    });
  }
  function comprobarRecta() {
    var buena = pendienteOrigen(datosGrafica()), err = Math.abs(cu.pendiente / buena - 1);
    if (err <= 0.04) { cu.rectaOk = true; tecnico('bien', _t('Buena recta: pasa por el origen y deja los puntos repartidos a los dos lados. Ahora saca k de su pendiente.')); }
    else tecnico('mal', _t(cu.pendiente > buena ? 'La recta va por encima de la mayoría de los puntos. Gírala un poco hacia abajo.' : 'La recta va por debajo de la mayoría de los puntos. Gírala un poco hacia arriba.'));
    pintarCuaderno();
  }

  // ----- k -----
  function htmlK() {
    var bach = st.curso === 'bach', h = '<div class="sub">' + _t('Constante elástica') + '</div>';
    if (bach) {
      var A = cu.ajuste;
      h += '<p class="obj" style="padding-top:0">' + _t('Ajuste: pendiente = {b} ± {ub} N/mm; ordenada = {a} ± {ua} N.', { b: coma(A.b, 5), ub: coma(A.ub, 5), a: coma(A.a, 4), ua: coma(A.ua, 4) }) + '</p>';
      h += '<div class="linea-k"><label for="k-v">k =</label>' + caja('k-v', cu.k) + '<label for="k-u">±</label>' + caja('k-u', cu.uk) + '<span>N/m</span></div>';
      h += '<p class="obj">' + _t('¿La ordenada en el origen es compatible con cero?') + '</p><div class="opciones" role="radiogroup">' +
        ['Sí: cero cabe dentro de su incertidumbre', 'No: hay una fuerza que no se ha tenido en cuenta'].map(function (s, i) { s = _t(s);
          var marc = cu.compat === (i === 0), cls = cu.compat == null || !marc ? '' : (i === 0) === compatible() ? 'bien' : 'mal';
          return '<label class="' + cls + '"><input type="radio" name="compat" value="' + i + '"' + (marc ? ' checked' : '') + '>' + s + '</label>';
        }).join('') + '</div>';
    } else {
      h += '<p class="obj" style="padding-top:0">' + _t('Lee un punto de la recta lejos del origen y divide: k = F / Δl, con Δl en metros.') + '</p>';
      h += '<div class="linea-k"><label for="k-v">k =</label>' + caja('k-v', cu.k) + '<span>N/m</span></div>';
      if (cu.k.ok) {
        h += '<p class="obj">' + _t('¿Qué medida es la menos fiable?') + '</p><div class="opciones" role="radiogroup">' +
          ['La de 20 g: su Δl es el más pequeño y 1 mm de error pesa más', 'La de 60 g: está en medio de la recta', 'La de 100 g: es la que más estira el muelle'].map(function (s, i) { s = _t(s);
            var cls = cu.fiable === i ? (i === 0 ? 'bien' : 'mal') : '';
            return '<label class="' + cls + '"><input type="radio" name="fiable" value="' + i + '"' + (cu.fiable === i ? ' checked' : '') + '>' + s + '</label>';
          }).join('') + '</div>';
      }
    }
    if (kHecha()) {
      var d1 = dlDe(1), d5 = dlDe(5), u = bach ? .7 : 1;
      h += '<div class="res"><b>k = ' + (bach ? cu.k.v + ' ± ' + cu.uk.v : cu.k.v) + ' N/m</b></div>';
      h += '<div class="fia">' + _t('<b>¿Cuánto te fías?</b> Δl lleva un {a}&nbsp;% de incertidumbre con 20 g y un {b}&nbsp;% con 100 g.', { a: Math.round(u / d1 * 100), b: Math.round(u / d5 * 100) }) + ' ' + (bach ? _t('La ordenada es compatible con cero: la recta pasa por el origen.') : _t('Por eso la recta se fía más de los puntos con más carga.')) + '</div>';
    }
    return h;
  }
  function compatible() { var A = cu.ajuste; return Math.abs(A.a) <= 2 * A.ua; }
  function kRecta() { return st.curso === 'bach' ? cu.ajuste.b * 1000 : cu.pendiente * 1000; }
  function comprobarK() {
    var c = cu.k, v = num(c.v), bien = kRecta(); c.ok = false; c.rara = false;
    if (c.v === '') return;
    if (isNaN(v)) { c.rara = true; return tecnico('mal', _t('Escribe solo el número, en N/m.')); }
    var tol = st.curso === 'bach' ? 0.006 : 0.03;
    if (Math.abs(v / bien - 1) <= tol) {
      if (st.curso === 'bach' && decimales(c.v) !== 1 && bien < 100) { c.rara = true; return tecnico('mal', _t('Redondea k a la misma cifra decimal que su incertidumbre (una cifra decimal).')); }
      c.ok = true; return tecnico('bien', _t('k correcta: {v} N/m.', { v: coma(bien, 1) }) + (st.curso === 'eso' ? ' ' + _t('Ahora piensa qué medida es la menos fiable.') : ''));
    }
    c.rara = true;
    if (Math.abs(v / (bien / 1000) - 1) <= 0.05) return tecnico('mal', _t('Has dejado Δl en milímetros: k sale en N/mm. Pásalo a N/m (1 m = 1000 mm).'));
    if (Math.abs(v * bien / 1000 - 1) <= 0.08 || Math.abs(v * bien - 1) <= 0.08) return tecnico('mal', _t('Has dividido al revés: k = F / Δl.'));
    return tecnico('mal', _t(st.curso === 'bach' ? 'No sale la pendiente de tu recta (la del ajuste).' : 'No sale la pendiente de tu recta (elige un punto lejos del origen).'));
  }
  function comprobarUk() {
    var c = cu.uk, v = num(c.v), bien = cu.ajuste.ub * 1000; c.ok = false; c.rara = false;
    if (c.v === '') return;
    if (isNaN(v) || v <= 0) { c.rara = true; return tecnico('mal', _t('La incertidumbre es un número positivo, en N/m.')); }
    var cifras = String(c.v).replace(/^[0,.]+/, '').replace(/[,.]/, '').length;
    var redond = Math.max(0.1, +bien.toPrecision(1));
    if (Math.abs(v - redond) < 1e-6 || Math.abs(v - Math.max(0.1, +bien.toPrecision(2))) < 1e-6 || (v >= bien * .7 && v <= bien * 1.6 && cifras <= 2)) { c.ok = true; return tecnico('bien', _t('u(k) = {u} N/m: k se conoce con un {p} % de incertidumbre.', { u: coma(redond, decimales(String(redond))), p: coma(redond / kRecta() * 100, 1) })); }
    c.rara = true;
    if (Math.abs(v / (bien / 1000) - 1) < .5) return tecnico('mal', _t('Pasa también la incertidumbre de la pendiente a N/m.'));
    return tecnico('mal', _t('Usa la incertidumbre de la pendiente del ajuste, en N/m, con una o dos cifras significativas.'));
  }

  // ----- Reto: objeto misterioso -----
  function htmlReto() {
    var r = cu.reto, h = '<div class="sub">' + _t('Reto: objeto misterioso') + '</div>';
    h += '<p class="obj" style="padding-top:0">' + _t('Cuelga el objeto con suavidad y usa el muelle como dinamómetro para hallar su masa.') + '</p>';
    h += '<table class="cu"><tr><th>l<small>mm</small></th><th>Δl<small>mm</small></th><th>F = k · Δl<small>N</small></th><th>m = F / g<small>g</small></th></tr>' +
      '<tr><td>' + caja('r-l', r.l) + '</td><td>' + caja('r-dl', r.dl) + '</td><td>' + caja('r-F', r.F) + '</td><td>' + caja('r-m', r.m) + '</td></tr></table>';
    if (r.m.ok) {
      var real = datos().obj, mv = num(r.m.v), dif = Math.abs(mv - real) / real * 100;
      h += '<div class="res"><b>m = ' + r.m.v + ' g</b> · ' + _t('la balanza del técnico marca {v} g (te desvías un {d} %)', { v: coma(real, 1), d: coma(dif, 1) }) + '</div>';
    }
    return h;
  }
  function comprobarReto(campo) {
    var r = cu.reto, c = r[campo], v = num(c.v); c.ok = false; c.rara = false;
    if (c.v === '') return;
    if (isNaN(v)) { c.rara = true; return tecnico('mal', _t('Escribe solo el número.')); }
    var k = num(cu.k.v);
    if (campo === 'l') {
      if (fis.carga !== 'obj') { c.rara = true; return tecnico('mal', _t('Cuelga primero el objeto misterioso: arrástralo al gancho y acompáñalo.')); }
      if (em().deformado) { c.rara = true; return tecnico('mal', _t('El muelle está deformado: pide un muelle nuevo.')); }
      if (fis.anim || fis.mano != null || amplitud() >= .15) { c.rara = true; return tecnico('mal', _t('Espera a que deje de oscilar.')); }
      if (Math.abs(v * 2 - Math.round(v * 2)) > 1e-6) { c.rara = true; return tecnico('mal', _t('Termina en ,0 o en ,5: es lo que aprecia la regla.')); }
      if (Math.abs(v - fis.x) <= .75) { c.ok = true; return tecnico('bien', _t('Lectura válida.')); }
      c.rara = true; return tecnico('mal', _t('No coincide con el índice: mira la vista ampliada con el ojo a su altura.'));
    }
    if (campo === 'dl') { if (!r.l.ok) return; var b = num(r.l.v) - lDe(0); if (Math.abs(v - b) < .06) { c.ok = true; return tecnico('bien', _t('Δl correcto.')); } c.rara = true; return tecnico('mal', _t('Δl = l − l₀, con tu l₀ de la primera fila.')); }
    if (campo === 'F') {
      if (!r.dl.ok) return; var bf = k * num(r.dl.v) / 1000;
      if (Math.abs(v / bf - 1) < .01) { c.ok = true; return tecnico('bien', _t('F = k · Δl = {v} N.', { v: coma(bf, 3) })); }
      c.rara = true; if (Math.abs(v / (k * num(r.dl.v)) - 1) < .01) return tecnico('mal', _t('Pasa Δl a metros antes de multiplicar.')); return tecnico('mal', _t('F = k · Δl, con tu k y Δl en metros.'));
    }
    if (campo === 'm') {
      if (!r.F.ok) return; var bm = num(r.F.v) / G * 1000;
      if (Math.abs(v / bm - 1) < .01) { c.ok = true; return tecnico('bien', _t('Muy bien: has usado el muelle como dinamómetro.')); }
      c.rara = true; if (Math.abs(v / (bm / 1000) - 1) < .01) return tecnico('mal', _t('Eso está en kilogramos: pásalo a gramos.')); return tecnico('mal', _t('m = F / g.'));
    }
  }

  // ----- Pintar y enlazar -----
  function pintarCuaderno() {
    if (st.nivel === 'guiada' && cu) {
      if (cu.colgado && !cu.esperado && fis.carga === 'porta' && quieto()) cu.esperado = true;
    }
    var activo = document.activeElement, idFoco = activo && activo.id, selIni = activo && activo.selectionStart;
    var aMedias = activo && activo.classList && activo.classList.contains('caja') ? activo.value : null;
    var sc = $('#cu-scroll'), top = sc ? sc.scrollTop : 0;
    col.innerHTML = st.nivel === 'guiada' ? htmlGuion() + htmlCuaderno() : htmlGuion();
    var sc2 = $('#cu-scroll'); if (sc2) sc2.scrollTop = top;
    // Si el guion tiene que desplazarse (pantallas bajas), que se vea el paso actual
    var hg = $('#hoja-guion'), ah = hg && hg.querySelector('li.ahora');
    if (ah && hg.scrollHeight > hg.clientHeight + 1) hg.scrollTop = Math.max(0, ah.offsetTop - hg.offsetTop - 50);
    if (st.nivel !== 'guiada') return;
    var bg = $('#b-guion'); if (bg) bg.onclick = function () { cu.guionAbierto = !cu.guionAbierto; cu.guionTocado = true; pintarCuaderno(); };
    col.querySelectorAll('input.caja').forEach(function (inp) {
      inp.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); confirmar(inp); } });
      inp.addEventListener('change', function () { confirmar(inp); });
    });
    col.querySelectorAll('input[name=fiable]').forEach(function (r) { r.onchange = function () { cu.fiable = +r.value; tecnico(cu.fiable === 0 ? 'bien' : 'mal', _t(cu.fiable === 0 ? 'Eso es: con 20 g, ± 1 mm es mucho comparado con Δl. Con más carga, el mismo error pesa menos.' : 'Piensa en el error relativo: ± 1 mm frente a un Δl pequeño o grande.')); pintarTodo(); }; });
    col.querySelectorAll('input[name=compat]').forEach(function (r) { r.onchange = function () { cu.compat = r.value === '0'; var ok = cu.compat === compatible(); if (!ok) cu.compat = null; tecnico(ok ? 'bien' : 'mal', _t(ok ? (compatible() ? 'Correcto: |ordenada| < 2 · u(ordenada); la recta pasa por el origen, como dice la ley de Hooke.' : 'Correcto: la ordenada no es compatible con cero.') : 'Compara la ordenada con su incertidumbre: ¿cabe el cero dentro de ± 2 u?')); pintarTodo(); }; });
    var b;
    if ((b = $('#b-recta'))) b.onclick = comprobarRecta;
    if ((b = $('#b-ajuste'))) b.onclick = function () { cu.ajuste = minimosCuadrados(datosGrafica()); tecnico('info', _t('La recta de mínimos cuadrados no tiene por qué pasar por el origen: mira su ordenada.')); pintarCuaderno(); };
    if ((b = $('#b-csv'))) b.onclick = exportarCSV;
    if ((b = $('#b-ampliar'))) b.onclick = function () { cu.grafGrande = !cu.grafGrande; pintarCuaderno(); var n = $('#b-ampliar'); if (n) n.focus(); };
    if ((b = $('#b-nuevo'))) b.onclick = muelleNuevo;
    enlazarGrafica();
    if (idFoco && document.getElementById(idFoco)) {
      var n = document.getElementById(idFoco); n.focus({ preventScroll: true });
      if (aMedias != null && n.value !== aMedias && !n.classList.contains('hecha')) n.value = aMedias;
      if (selIni != null && n.setSelectionRange) try { n.setSelectionRange(selIni, selIni); } catch (e) { }
    }
  }
  function confirmar(inp) {
    var id = inp.id, v = inp.value.trim(), p = id.split('-'), antes;
    if (p[0] === 'l') { antes = cu.l[+p[1]]; if (antes.v === v && (antes.ok || antes.rara)) return; antes.v = v; comprobarL(+p[1]); }
    else if (p[0] === 'dl') { antes = cu.dl[+p[1]]; if (antes.v === v && (antes.ok || antes.rara)) return; antes.v = v; comprobarDl(+p[1]); }
    else if (p[0] === 'F') { antes = cu.F[+p[1]]; if (antes.v === v && (antes.ok || antes.rara)) return; antes.v = v; comprobarF(+p[1]); }
    else if (id === 'k-v') { cu.k.v = v; comprobarK(); }
    else if (id === 'k-u') { cu.uk.v = v; comprobarUk(); }
    else if (p[0] === 'r') { cu.reto[p[1]].v = v; comprobarReto(p[1]); }
    if (cu.tecnico) anunciar(cu.tecnico.s);
    // al aceptar, pasa a la siguiente casilla vacía
    var ok = inp.id && ((p[0] === 'l' && cu.l[+p[1]].ok) || (p[0] === 'dl' && cu.dl[+p[1]].ok) || (p[0] === 'F' && cu.F[+p[1]].ok));
    pintarCuaderno();
    if (ok) { var orden = []; FILAS.forEach(function (f, i) { orden.push('l-' + i); if (!f.t) orden.push('dl-' + i, 'F-' + i); }); var j = orden.indexOf(id); for (var q = j + 1; q < orden.length; q++) { var n = document.getElementById(orden[q]); if (n && !n.value) { if (orden[q][0] !== 'l') n.focus({ preventScroll: true }); break; } } }
    pintarMandos(); dibujarDinamico();
  }
  function exportarCSV() {
    var filas = [[_t('m (g)'), _t('l (mm)'), _t('Δl (mm)'), _t('F (N)')]];
    FILAS.forEach(function (f, i) { filas.push([f.t === 'des' ? _t('0 (al final)') : f.m, cu.l[i].v, f.t ? '' : cu.dl[i].v, f.t ? '' : cu.F[i].v]); });
    if (cu.k.v) filas.push([], [_t('k (N/m)'), cu.k.v, st.curso === 'bach' ? _t('u(k) (N/m)') : '', st.curso === 'bach' ? cu.uk.v : '']);
    var csv = '﻿' + filas.map(function (r) { return r.map(function (c) { return '"' + String(c == null ? '' : c) + '"'; }).join(';'); }).join('\r\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = 'hooke-' + st.muelle.toLowerCase() + '.csv'; document.body.appendChild(a); a.click(); a.remove();
  }
  function muelleNuevo() {
    var id = st.nivel + ':' + st.muelle; delete estados[id];
    fis.carga = 'nada'; fis.portaEn = 'caja'; fis.objEn = 'mesa'; fis.n = 0; fis.x = em().l0p; fis.v = 0; fis.anim = null; fis.mano = null;
    // las medidas aceptadas con el muelle sano siguen valiendo para otro igual; la de descarga, no
    cu.l[6] = { v: '', ok: false };
    tecnico('info', _t('Muelle nuevo, igual que el anterior. Las pesas están otra vez en la caja. Esta vez acompaña la carga con la mano.'));
    pintarTodo(); despertar(); anunciar(_t('Muelle nuevo colgado.'));
  }

  // ===== Cabecera =====
  function pintarCabecera() {
    document.querySelectorAll('#nivel button').forEach(function (b) { b.classList.toggle('on', b.dataset.v === st.nivel); b.setAttribute('aria-pressed', b.dataset.v === st.nivel); });
    document.querySelectorAll('#curso button').forEach(function (b) { b.classList.toggle('on', b.dataset.v === st.curso); b.setAttribute('aria-pressed', b.dataset.v === st.curso); });
    var s = $('#muelle'), ids = st.nivel === 'guiada' ? Object.keys(MUELLES.guiada) : Object.keys(MUELLES.libre);
    s.innerHTML = ids.map(function (id) { return '<option value="' + id + '"' + (id === st.muelle ? ' selected' : '') + '>' + nombreMuelle(id) + '</option>'; }).join('');
    var u = new URL(location.href); u.search = '';
    u.searchParams.set('nivel', st.nivel); u.searchParams.set('curso', st.curso); u.searchParams.set('muelle', st.muelle);
    if (i18n.lang !== 'es') u.searchParams.set('lang', i18n.lang);
    $('#enlace-clase').value = u.toString();
    try { history.replaceState(null, '', '?' + u.searchParams.toString()); } catch (e) { }
  }
  function empezar(limpiarEstados) {
    if (limpiarEstados) estados = {};
    reiniciarFisica();
    st.ojo = em().l0p + 9;              // el ojo empieza un poco bajo: hay que colocarlo
    reiniciarCuaderno();
    dibujarRegla(); dibujarRegleta(); pintarCabecera(); pintarTodo(); despertar();
  }
  function cambiarMuelle(id) {
    st.muelle = id;
    reiniciarFisica(); reiniciarCuaderno(); st.ojo = em().l0p + 9;
    dibujarRegla(); dibujarRegleta(); pintarCabecera(); pintarTodo(); despertar();
    anunciar(_t('Colgado: {n}.', { n: nombreMuelle(id) }));
  }
  document.querySelectorAll('#nivel button').forEach(function (b) {
    b.onclick = function () { if (st.nivel === b.dataset.v) return; st.nivel = b.dataset.v; st.muelle = st.nivel === 'guiada' ? 'A' : '1'; empezar(false); };
  });
  document.querySelectorAll('#curso button').forEach(function (b) {
    b.onclick = function () { if (st.curso === b.dataset.v) return; st.curso = b.dataset.v; reiniciarCuaderno(); pintarCabecera(); pintarTodo(); };
  });
  $('#muelle').onchange = function () { cambiarMuelle(this.value); };
  $('#b-reiniciar').onclick = function () { empezar(true); anunciar(_t('Práctica reiniciada.')); };
  $('#b-pantalla').onclick = function () { if (document.fullscreenElement) document.exitFullscreen(); else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen(); };
  $('#b-ajustes').onclick = function () { var p = $('#pop-ajustes'); p.hidden = !p.hidden; this.setAttribute('aria-expanded', !p.hidden); };
  $('#b-copiar').onclick = function () {
    var i = $('#enlace-clase'), b = this;
    (navigator.clipboard ? navigator.clipboard.writeText(i.value) : Promise.reject()).catch(function () { i.select(); document.execCommand('copy'); });
    b.textContent = _t('✓ Copiado'); setTimeout(function () { b.textContent = _t('Copiar enlace'); }, 1600);
  };
  document.addEventListener('click', function (ev) { var p = $('#pop-ajustes'); if (!p.hidden && !ev.target.closest('.menu-ajustes')) { p.hidden = true; $('#b-ajustes').setAttribute('aria-expanded', 'false'); } });
  document.querySelectorAll('.pestanas button').forEach(function (b) {
    b.onclick = function () { document.body.dataset.p = b.dataset.p; document.querySelectorAll('.pestanas button').forEach(function (x) { x.classList.toggle('on', x === b); }); colocarMandos(); };
  });
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && cu && cu.grafGrande) { cu.grafGrande = false; pintarCuaderno(); } });
  document.body.dataset.p = 'banco';
  window.addEventListener('resize', colocarMandos);
  if (window.ResizeObserver) new ResizeObserver(colocarMandos).observe($('#banco'));

  dibujarFondo();
  empezar(true);
})();
