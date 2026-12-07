// ============================================================
//  Ruleta del organizador de los Aullame Awards 2027.
//  Pantalla antes del cierre. La primera → (o Espacio/Enter/clic) la
//  hace girar; siempre frena en GANADOR. La siguiente → pasa al cierre.
//  La dibuja dentro de <div data-aulruleta> (escenario de 1920×1080).
// ============================================================
(function () {
  var NOMBRES = ["Gino", "Carlitos", "Neus", "Chorb", "Nacho", "Traver"];
  var GANADOR = "Gino";
  var DUR = 9000; // ms de giro
  var ORO = "#e8c874", TURQ = "#2fd0c4", CREMA = "#ece7db", GRIS = "#8fa09e";
  var N = NOMBRES.length, SEG = 360 / N, R = 380;

  var en = false;     // estamos en la pantalla de la ruleta
  var estado = 0;     // 0 quieta, 1 girando, 2 terminó
  var ang = 0;        // rotación actual (grados, sentido horario)
  var cont = null;    // contenedor dibujado
  var ctx = null;

  function sonido() {
    try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === "suspended") ctx.resume(); } catch (e) { ctx = null; }
    return ctx;
  }
  function tic() {
    var c = sonido(); if (!c) return;
    var o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
    o.type = "triangle"; o.frequency.value = 1900;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 0.06);
  }
  function campana() {
    var c = sonido(); if (!c) return;
    [523.25, 659.25, 783.99, 1046.5].forEach(function (f, k) {
      var o = c.createOscillator(), g = c.createGain(), t = c.currentTime + k * 0.11;
      o.type = "sine"; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.14, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.4);
      o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 2.5);
    });
  }

  function miembro(nombre) {
    var M = window.AULLAME_MIEMBROS || {};
    for (var k in M) if (M[k] && String(M[k].nombre || "").toLowerCase() === nombre.toLowerCase()) return M[k];
    return null;
  }

  function polar(a, r) { var t = (a - 90) * Math.PI / 180; return [r * Math.cos(t), r * Math.sin(t)]; }

  function svgRueda() {
    var h = '<svg viewBox="-430 -430 860 860" width="780" height="780" style="overflow: visible; display: block;">';
    h += '<defs>' +
      '<radialGradient id="aulrA" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="scale(380)"><stop offset="0" stop-color="#16302f"/><stop offset="1" stop-color="#0b1a1c"/></radialGradient>' +
      '<radialGradient id="aulrB" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="scale(380)"><stop offset="0" stop-color="#101d20"/><stop offset="1" stop-color="#070f11"/></radialGradient>' +
      '<radialGradient id="aulrG" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="scale(380)"><stop offset="0" stop-color="#5a4718"/><stop offset="1" stop-color="#2a2008"/></radialGradient>' +
      '</defs>';
    // halo
    h += '<circle r="420" fill="none" stroke="rgba(232,200,116,.08)" stroke-width="30"/>';
    h += '<g data-rueda="1" style="transform: rotate(' + ang + 'deg); transform-origin: 0 0;">';
    for (var i = 0; i < N; i++) {
      var a0 = i * SEG, a1 = a0 + SEG, p0 = polar(a0, R), p1 = polar(a1, R);
      h += '<path data-seg="' + i + '" d="M0 0 L' + p0[0] + ' ' + p0[1] + ' A' + R + ' ' + R + ' 0 0 1 ' + p1[0] + ' ' + p1[1] + ' Z" fill="url(#aulr' + (i % 2 ? 'B' : 'A') + ')" stroke="rgba(232,200,116,.55)" stroke-width="2" style="transition: fill .6s;"/>';
      var am = a0 + SEG / 2;
      var izq = am > 180, rot = izq ? am + 90 : am - 90;
      h += '<g transform="rotate(' + rot + ')"><text data-txt="' + i + '" x="' + (izq ? -232 : 232) + '" y="0" text-anchor="middle" dominant-baseline="central" style="font-family: var(--font-heading); font-size: 50px; fill: ' + CREMA + '; letter-spacing: .01em; transition: fill .6s;">' + NOMBRES[i] + '</text></g>';
    }
    h += '</g>';
    // aro con luces
    h += '<circle r="' + (R + 4) + '" fill="none" stroke="' + ORO + '" stroke-width="7"/>';
    h += '<circle r="' + (R + 26) + '" fill="none" stroke="rgba(232,200,116,.45)" stroke-width="2"/>';
    for (var j = 0; j < 36; j++) { var q = polar(j * 10, R + 15); h += '<circle data-luz="' + (j % 2) + '" cx="' + q[0] + '" cy="' + q[1] + '" r="5" fill="' + ORO + '" opacity=".9"/>'; }
    // centro
    h += '<circle r="92" fill="#0a1315" stroke="' + ORO + '" stroke-width="4"/>';
    h += '<circle r="78" fill="none" stroke="rgba(232,200,116,.35)" stroke-width="1.5"/>';
    h += '<text x="0" y="-18" text-anchor="middle" style="font-size: 15px; letter-spacing: .34em; fill: ' + TURQ + '; text-transform: uppercase;">III Ed.</text>';
    h += '<text x="0" y="22" text-anchor="middle" style="font-family: var(--font-heading); font-size: 50px; fill: ' + ORO + ';">2027</text>';
    // puntero (arriba)
    h += '<g style="filter: drop-shadow(0 6px 10px rgba(0,0,0,.6));"><path d="M-30 -440 L30 -440 L0 -364 Z" fill="' + ORO + '" stroke="#fff3cf" stroke-width="2"/><circle cx="0" cy="-436" r="9" fill="#0a1315" stroke="' + ORO + '" stroke-width="3"/></g>';
    h += '</svg>';
    return h;
  }

  function dibujar(el) {
    cont = el;
    el.innerHTML =
      '<div style="position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; gap: 110px; padding: 0 120px 40px;">' +
        '<div data-rwrap="1" style="flex: none; animation: aw-up .9s both;">' + svgRueda() + '</div>' +
        '<div style="flex: 0 1 680px; display: flex; flex-direction: column; gap: 22px;">' +
          '<div style="font-size: 24px; letter-spacing: .42em; text-transform: uppercase; color: ' + TURQ + '; animation: aw-up .8s .1s both;">Aullame Awards · III Edición</div>' +
          '<h2 style="font-family: var(--font-heading); font-weight: 400; font-size: 84px; line-height: 1; margin: 0; animation: aw-up .8s .2s both;">¿Quién organiza la próxima?</h2>' +
          '<div style="width: 360px; height: 1px; background: ' + ORO + '; opacity: .7; animation: aw-up .8s .3s both;"></div>' +
          '<div data-rinfo="1" style="min-height: 420px; display: flex; flex-direction: column; gap: 18px;"></div>' +
        '</div>' +
      '</div>';
    pintarInfo();
    pintarRueda();
  }

  function pintarInfo() {
    if (!cont) return;
    var box = cont.querySelector("[data-rinfo]"); if (!box) return;
    if (estado === 0) {
      box.innerHTML = '<p style="font-size: 34px; line-height: 1.45; color: ' + GRIS + '; margin: 0; animation: aw-up .8s .4s both;">Seis candidatos, una sola ruleta.<br>Que decida el destino.</p>' +
        '<div style="margin-top: 30px; font-size: 22px; letter-spacing: .3em; text-transform: uppercase; color: ' + ORO + '; animation: aulr-lat 1.6s ease-in-out infinite;">→ Girar la ruleta</div>';
    } else if (estado === 1) {
      box.innerHTML = '<p style="font-size: 34px; line-height: 1.45; color: ' + GRIS + '; margin: 0;">Girando…</p>';
    } else {
      var m = miembro(GANADOR) || {}, foto = m.foto || "";
      box.innerHTML =
        '<div style="font-size: 26px; letter-spacing: .42em; text-transform: uppercase; color: ' + ORO + '; animation: aw-up .7s both;">Organizador 2027</div>' +
        '<div style="display: flex; align-items: center; gap: 36px;">' +
          (foto ? '<div style="flex: none; width: 230px; height: 230px; border: 1px solid ' + ORO + '; padding: 10px; background: #0a1315; box-shadow: 0 0 70px rgba(233, 200, 116, .25); animation: aulr-pop .9s .1s both;"><img src="' + foto + '" style="width: 100%; height: 100%; object-fit: cover; object-position: 50% 22%; display: block;"></div>' : '') +
          '<div style="display: flex; flex-direction: column; gap: 10px;">' +
            '<div style="font-family: var(--font-heading); font-size: 150px; line-height: .95; color: ' + CREMA + '; animation: aulr-pop .9s .2s both;">' + GANADOR + '</div>' +
            (m.apodo ? '<div style="font-size: 30px; letter-spacing: .2em; text-transform: uppercase; color: ' + ORO + '; animation: aw-up .8s .45s both;">' + m.apodo + '</div>' : '') +
          '</div>' +
        '</div>' +
        '<p style="font-size: 30px; line-height: 1.45; color: ' + GRIS + '; margin: 10px 0 0; animation: aw-up .8s .7s both;">La ruleta habló. Los Aullame Awards 2027 quedan en sus manos.</p>';
    }
  }

  function pintarRueda() {
    if (!cont) return;
    var g = cont.querySelector("[data-rueda]"); if (g) g.style.transform = "rotate(" + ang + "deg)";
    var gi = NOMBRES.indexOf(GANADOR);
    var seg = cont.querySelector('[data-seg="' + gi + '"]'), txt = cont.querySelector('[data-txt="' + gi + '"]');
    if (seg) seg.setAttribute("fill", estado === 2 ? "url(#aulrG)" : "url(#aulr" + (gi % 2 ? "B" : "A") + ")");
    if (txt) txt.style.fill = estado === 2 ? "#fff3cf" : CREMA;
    var luces = cont.querySelectorAll("[data-luz]");
    for (var i = 0; i < luces.length; i++) luces[i].setAttribute("opacity", ".9");
  }

  function luces(t) {
    if (!cont) return;
    var on = Math.floor(t / 90) % 2, L = cont.querySelectorAll("[data-luz]");
    for (var i = 0; i < L.length; i++) L[i].setAttribute("opacity", String(L[i].getAttribute("data-luz")) === String(on) ? "1" : ".25");
  }

  function destello() {
    var stage = cont; if (!stage) return;
    var d = document.createElement("div");
    d.style.cssText = "position: absolute; inset: 0; pointer-events: none; overflow: hidden;";
    var cols = [ORO, "#fff3cf", TURQ, CREMA];
    for (var i = 0; i < 90; i++) {
      var p = document.createElement("i"), x = 5 + Math.random() * 90, dl = Math.random() * 0.6, du = 2.6 + Math.random() * 2;
      p.style.cssText = "position: absolute; top: -30px; left: " + x + "%; width: " + (8 + Math.random() * 10) + "px; height: " + (14 + Math.random() * 14) + "px; background: " + cols[i % cols.length] + "; opacity: .9; animation: aulr-caer " + du + "s " + dl + "s cubic-bezier(.3,.6,.5,1) both; --rx: " + (Math.random() * 900 - 450) + "deg;";
      d.appendChild(p);
    }
    stage.appendChild(d);
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 6000);
  }

  function girar() {
    if (estado !== 0) return;
    sonido();
    estado = 1; pintarInfo();
    var gi = NOMBRES.indexOf(GANADOR);
    var jit = (Math.random() * 2 - 1) * SEG * 0.3; // que no caiga siempre en el centro exacto
    var objetivo = ((-(gi * SEG + SEG / 2 + jit)) % 360 + 360) % 360;
    var desde = ang, base = desde - (desde % 360);
    var hasta = base + 360 * 7 + objetivo; if (hasta - desde < 360 * 6) hasta += 360;
    var t0 = performance.now(), ultimoSeg = Math.floor(desde / SEG), fin = false;
    function ease(x) { return 1 - Math.pow(1 - x, 4.2); }
    function terminar() {
      if (fin) return; fin = true;
      ang = hasta % 360; estado = 2;
      pintarRueda(); pintarInfo(); campana(); destello();
      setTimeout(function () { if (en && window.__aullameTocarDe) window.__aullameTocarDe(GANADOR); }, 250);
    }
    (function paso(now) {
      if (fin) return;
      var x = Math.min(1, (now - t0) / DUR);
      ang = desde + (hasta - desde) * ease(x);
      var g = cont && cont.querySelector("[data-rueda]"); if (g) g.style.transform = "rotate(" + ang + "deg)";
      var s = Math.floor(ang / SEG); if (s !== ultimoSeg) { ultimoSeg = s; tic(); }
      luces(now - t0);
      if (x < 1) requestAnimationFrame(paso); else terminar();
    })(t0);
    setTimeout(terminar, DUR + 1500); // por si la pestaña no anima
  }

  // teclas: mientras no terminó, avanzar = girar (no pasa de pantalla)
  window.addEventListener("keydown", function (e) {
    if (!en || estado === 2) return;
    if (e.key === "ArrowRight" || e.key === " " || e.key === "Enter") {
      e.preventDefault(); e.stopImmediatePropagation();
      if (estado === 0) girar();
    }
  }, true);
  window.addEventListener("click", function (e) {
    if (!en || estado === 2) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (estado === 0) girar();
  }, true);

  var css = document.createElement("style");
  css.textContent =
    "@keyframes aulr-lat{0%,100%{opacity:.45;transform:translateX(0)}50%{opacity:1;transform:translateX(10px)}}" +
    "@keyframes aulr-pop{0%{opacity:0;transform:scale(.6)}60%{opacity:1;transform:scale(1.06)}100%{opacity:1;transform:scale(1)}}" +
    "@keyframes aulr-caer{0%{transform:translateY(0) rotate(0)}100%{transform:translateY(1200px) rotate(var(--rx))}}";
  (document.head || document.documentElement).appendChild(css);

  window.__aullameRuleta = {
    paso: function (esRuleta) {
      if (esRuleta && !en) { estado = 0; ang = 0; cont = null; }
      en = esRuleta;
    },
    tick: function () {
      if (!en) return;
      var el = document.querySelector("[data-aulruleta]");
      if (el && (el !== cont || !el.firstChild)) dibujar(el);
    },
    estado: function () { return { en: en, estado: estado, ang: ang }; },
    girar: girar,
  };
})();
