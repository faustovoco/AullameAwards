// Edit "shitpost" que corre en la ceremonia entre el 3-2-1 y el ganador de El Cooked.
// window.__aullameEdit.iniciar(fotos, alTerminar) · detener() · activo()
// Mientras corre: los clics no hacen nada y las teclas de avanzar/retroceder se ignoran
// (para no saltearlo sin querer). Escape lo saltea.
// Al final: blanco + Flashbang → pasa al ganador → "Fahh" mientras se va el blanco.
(function () {
  if (window.__aullameEdit) return;
  var audio = new Audio("/presentacion/cooked.mp3");
  audio.preload = "auto";

  var GOLPES = [0.25,0.51,0.82,1.29,1.73,2.11,2.41,2.81,3.09,3.33,3.84,4.12,4.84,5.45,5.71,6.31,7.06,7.46,8.49,9.03,9.25,9.55,10.01,10.23,10.55,11.66,12.16,12.72,15.59,16.36,17.14,18.09,18.8,19.17,19.57,19.86,20.33,20.97,21.78,22.57,22.85,23.3,23.54,23.81,24.62,25.17,25.43,26.02,26.75,27.12,27.52,27.95,28.51,28.74,29.02,29.4,30.08,30.48,30.84,31.2,31.48,31.89,32.27,32.58,32.86,33.41,33.77,34.37,34.65,35.05,35.27,35.52,35.89,36.17,36.43,36.66,37.07,37.49,37.91,38.17];
  var EVENTOS = (function () { var out = [{ t: 0, corte: true }], ult = 0; GOLPES.forEach(function (t) { var c = t - ult >= 0.5; out.push({ t: t, corte: c }); if (c) ult = t; }); return out; })();
  var NCORTES = EVENTOS.filter(function (e) { return e.corte; }).length;
  var FIN = 38.5;
  var MEMES = ["IT CAN'T BE", "BRO 💀", "COOKED", "IS THAT HIM?", "COOKED MODE", "-1000 AURA", "RATIO", "HE'S COOKED", "IT'S SO OVER", "BRO IS COOKED", "SKILL ISSUE", "L + RATIO", "NO WAY 💀", "WELL DONE 🥩", "NOT EVEN THE RUSSIANS", "LITERALLY HIM", "WHO IS THAT?", "HERE IT COMES", "WTF", "EMOTIONAL DAMAGE", "CERTIFIED COOKED", "SCREEN TIME: YES", "WHO IS BRO? 💀", "BRO WHO??", "WHO IS THIS GUY 🤨", "WHO IS BRO 😭"];
  var WHO = ["who is bro? 💀", "who is bro 😭", "bro who??", "who is this guy 🤨", "who is bro??", "WHO IS BRO 💀", "nah who is bro"];
  var EMOJIS = ["💀", "😂", "🔥", "🤡", "😭", "🗿", "📱", "🍳", "👀", "💯"];
  var rnd = function (a, b) { return a + Math.random() * (b - a); };
  var pick = function (a) { return a[Math.floor(Math.random() * a.length)]; };
  var el = function (cls, css, html) { var d = document.createElement("div"); d.className = cls; Object.assign(d.style, css || {}); d.innerHTML = html || ""; return d; };

  var css = document.createElement("style");
  css.textContent =
    "#aul-edit{position:fixed;inset:0;z-index:2147483000;background:#000;overflow:hidden;cursor:none;font-family:Impact,'Anton','Arial Black',sans-serif}" +
    "#aul-edit .st{position:absolute;left:50%;top:50%;width:1920px;height:1080px;overflow:hidden;background:#000}" +
    "#aul-edit .cam{position:absolute;inset:0}" +
    "#aul-edit .ly{position:absolute;inset:0;display:flex;align-items:center;justify-content:center}" +
    "#aul-edit .foto{position:absolute;background-size:cover;background-position:center 30%}" +
    "#aul-edit .meme{position:absolute;left:0;right:0;text-align:center;color:#fff;font-size:150px;line-height:1;-webkit-text-stroke:7px #000;paint-order:stroke fill;text-transform:uppercase;letter-spacing:2px;z-index:5}" +
    "#aul-edit .emoji{position:absolute;font-size:150px;z-index:6}" +
    "#aul-edit .ruido{position:absolute;inset:0;z-index:20;pointer-events:none;opacity:.22;mix-blend-mode:overlay;background-image:repeating-radial-gradient(circle at 17% 32%,#fff 0 1px,transparent 1px 3px),repeating-radial-gradient(circle at 71% 64%,#000 0 1px,transparent 1px 4px)}" +
    "#aul-edit .vin{position:absolute;inset:0;z-index:21;pointer-events:none;background:radial-gradient(ellipse at center,transparent 45%,rgba(0,0,0,.75) 100%)}" +
    "#aul-edit .circulo{position:absolute;border:14px solid #ff1a1a;border-radius:50%;z-index:7;box-shadow:0 0 30px #ff1a1a}" +
    "#aul-edit .who{position:absolute;z-index:9;padding:14px 34px 18px;background:#fff;color:#000;border-radius:22px;font-family:'Arial Black',Arial,sans-serif;font-weight:900;font-size:78px;line-height:1.05;white-space:nowrap;box-shadow:0 8px 0 rgba(0,0,0,.35)}" +
    "#aul-edit svg.rojo{position:absolute;inset:0;width:1920px;height:1080px;z-index:8;overflow:visible;filter:drop-shadow(0 0 2px #000) drop-shadow(0 0 3px #000) drop-shadow(0 0 14px rgba(255,26,26,.7))}" +
    "#aul-flash{position:fixed;inset:0;background:#fff;z-index:2147483001;opacity:0;pointer-events:none}";
  document.head.appendChild(css);

  var fotos = [""], root = null, st = null, cam = null, flashEl = null, raf = 0, ev = -1, corte = -1, temblor = 0, ultima = -1, fin = null, on = false, reloj = 0, t0 = 0, tick = 0;

  function filtro() { return "saturate(" + rnd(5, 9).toFixed(1) + ") contrast(" + rnd(2, 3.2).toFixed(1) + ") brightness(" + rnd(1, 1.3).toFixed(2) + ") hue-rotate(" + (Math.random() < .35 ? Math.round(rnd(0, 360)) : 0) + "deg)"; }
  function bgi(src) { return 'url("' + src + '")'; }
  function fotoFull(src, extra) { return el("foto", Object.assign({ inset: "0", backgroundImage: bgi(src), filter: filtro() }, extra || {})); }
  function meme(txt, top) { return el("meme", { top: top + "px", transform: "rotate(" + rnd(-6, 6) + "deg)" }, txt); }

  // círculo rojo "dibujado a mano" (+ flecha) alrededor de una cara
  var NS = "http://www.w3.org/2000/svg";
  function trazo(svg, d, ms, delay, ancho) {
    var p = document.createElementNS(NS, "path");
    p.setAttribute("d", d); p.setAttribute("fill", "none"); p.setAttribute("stroke", "#ff1a1a");
    p.setAttribute("stroke-width", ancho || 18); p.setAttribute("stroke-linecap", "round"); p.setAttribute("stroke-linejoin", "round");
    p.setAttribute("pathLength", "1"); p.style.strokeDasharray = "1"; p.style.strokeDashoffset = "1";
    svg.appendChild(p);
    p.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: ms, delay: delay || 0, easing: "ease-out", fill: "forwards" });
  }
  function circuloRojo(s, cx, cy, rx, ry, conFlecha) {
    var svg = s.querySelector("svg.rojo");
    if (!svg) { svg = document.createElementNS(NS, "svg"); svg.setAttribute("class", "rojo"); svg.setAttribute("viewBox", "0 0 1920 1080"); s.append(svg); }
    // elipse imperfecta: arranca arriba a la derecha y se pasa un poco (como a mano)
    var pts = [], a0 = rnd(-1.9, -1.2), vuelta = Math.PI * 2 + rnd(0.35, 0.7), n = 34, rot = rnd(-0.25, 0.25);
    for (var k = 0; k <= n; k++) {
      var a = a0 + vuelta * k / n, w = 1 + Math.sin(a * 3 + rot * 7) * 0.05 + (k / n) * 0.09;
      var x = Math.cos(a) * rx * w, y = Math.sin(a) * ry * w;
      pts.push((cx + x * Math.cos(rot) - y * Math.sin(rot)).toFixed(1) + " " + (cy + x * Math.sin(rot) + y * Math.cos(rot)).toFixed(1));
    }
    trazo(svg, "M" + pts.join(" L"), 230);
    if (conFlecha) {
      var lado = cx > 960 ? -1 : 1, ex = cx + lado * (rx + 40), ey = cy + ry * 0.55;
      var sx = ex + lado * rnd(330, 430), sy = ey + rnd(200, 300);
      trazo(svg, "M" + sx + " " + sy + " Q" + (sx + ex) / 2 + " " + (ey - 20) + " " + ex + " " + ey, 170, 170, 20);
      var ang = Math.atan2(ey - (ey - 20), ex - (sx + ex) / 2), L = 60;
      var h1 = (ex - L * Math.cos(ang - 0.5)) + " " + (ey - L * Math.sin(ang - 0.5)), h2 = (ex - L * Math.cos(ang + 0.5)) + " " + (ey - L * Math.sin(ang + 0.5));
      trazo(svg, "M" + h1 + " L" + ex + " " + ey + " L" + h2, 90, 330, 20);
      return { x: sx, y: sy };
    }
  }
  function who(s, x, y, txt, delay) {
    var b = el("who", { left: x + "px", top: y + "px", transform: "translate(-50%,-50%) rotate(" + rnd(-4, 4) + "deg)", opacity: 0 }, txt || pick(WHO));
    s.append(b);
    b.animate([{ opacity: 0, transform: b.style.transform + " scale(1.6)" }, { opacity: 1, transform: b.style.transform + " scale(1)" }], { duration: 160, delay: delay || 0, fill: "forwards" });
  }

  var ESCENAS = [
    // WHO IS BRO: foto entera, zoom lento, círculo en la cara + flecha + cartel
    function (s) {
      var f = fotoFull(pick(fotos)); s.append(f);
      f.animate([{ transform: "scale(1)" }, { transform: "scale(1.12)" }], { duration: 1400, fill: "forwards" });
      var cx = rnd(860, 1060), cy = rnd(400, 470), p = circuloRojo(s, cx, cy, rnd(250, 300), rnd(290, 340), true);
      who(s, Math.max(380, Math.min(1540, p.x)), Math.min(960, p.y + 70), null, 320);
    },
    // WHO IS BRO: grilla de todos y uno marcado
    function (s) {
      s.style.background = "#000";
      var L = fotos.slice(0, 8), k0 = Math.floor(Math.random() * L.length);
      L.forEach(function (src, k) { s.append(el("foto", { left: (k % 4) * 480 + "px", top: Math.floor(k / 4) * 540 + "px", width: "480px", height: "540px", backgroundImage: bgi(src), filter: k === k0 ? "saturate(1.8) contrast(1.25) brightness(1.1)" : "grayscale(1) brightness(.55)" })); });
      var cx = (k0 % 4) * 480 + 240, cy = Math.floor(k0 / 4) * 540 + 230;
      circuloRojo(s, cx, cy, 170, 200);
      who(s, Math.max(330, Math.min(1590, cx)), cy > 540 ? cy - 300 : cy + 300, null, 230);
    },
    // varios círculos sobre la misma foto
    function (s) {
      s.append(fotoFull(pick(fotos)));
      circuloRojo(s, rnd(820, 1100), rnd(400, 470), 260, 310);
      var t1 = setTimeout(function () { circuloRojo(s, rnd(300, 600), rnd(650, 850), 150, 120); }, 180);
      var t2 = setTimeout(function () { circuloRojo(s, rnd(1350, 1650), rnd(600, 850), 140, 130); }, 330);
      who(s, 960, 120, pick(["WHO IS BRO?? 💀", "BRO WHO??", "who is bro 😭"]), 120);
    },

    function (s) { var f = fotoFull(pick(fotos)); s.append(f); f.animate([{ transform: "scale(1.7) rotate(-4deg)" }, { transform: "scale(1.05) rotate(1deg)" }], { duration: 260, easing: "cubic-bezier(.2,1.6,.4,1)", fill: "forwards" }); if (Math.random() < .6) s.append(meme(pick(MEMES), Math.random() < .5 ? 60 : 850)); },
    function (s) { fotos.slice(0, 8).forEach(function (src, k) { var f = el("foto", { left: (k % 4) * 480 + "px", top: Math.floor(k / 4) * 540 + "px", width: "480px", height: "540px", backgroundImage: bgi(src), filter: filtro() }); s.append(f); f.animate([{ opacity: 0, transform: "scale(1.4)" }, { opacity: 1, transform: "scale(1)" }], { duration: 160, delay: k * 45, fill: "backwards" }); }); s.append(meme("WHO IS THAT?", 440)); },
    function (s) { s.append(fotoFull(pick(fotos))); var c = el("circulo", { left: rnd(560, 960) + "px", top: rnd(160, 420) + "px", width: "380px", height: "380px" }); s.append(c); c.animate([{ transform: "scale(3)", opacity: 0 }, { transform: "scale(1)", opacity: 1 }], { duration: 220, fill: "forwards" }); s.append(meme(pick(["RIGHT HERE 👇", "DID YOU SEE IT?", "IT'S HIM", "LOOK"]), 860)); },
    function (s) { var f = el("foto", { left: "460px", top: "40px", width: "1000px", height: "1000px", borderRadius: "50%", backgroundImage: bgi(pick(fotos)) }); s.style.background = "#ff00d4"; s.append(f); f.animate([{ transform: "rotate(0) scale(.6)", filter: "saturate(8) hue-rotate(0deg)" }, { transform: "rotate(720deg) scale(1.15)", filter: "saturate(8) hue-rotate(360deg)" }], { duration: 750, fill: "forwards" }); },
    function (s) { var f = fotoFull(pick(fotos), { backgroundSize: "260%", backgroundPosition: rnd(35, 65) + "% 28%" }); s.append(f); f.animate([{ transform: "scale(1)" }, { transform: "scale(1.35)" }], { duration: 700, fill: "forwards" }); s.append(meme(pick(["👁️👄👁️", "DON'T LOOK AT ME LIKE THAT", "SUS"]), 830)); },
    function (s) { s.append(fotoFull(pick(fotos))); for (var k = 0; k < 14; k++) { var e = el("emoji", { left: rnd(0, 1800) + "px", top: "-200px" }, pick(EMOJIS)); s.append(e); e.animate([{ transform: "translateY(0) rotate(0)" }, { transform: "translateY(" + rnd(1200, 1500) + "px) rotate(" + rnd(-360, 360) + "deg)" }], { duration: rnd(600, 1100), delay: rnd(0, 250), fill: "forwards" }); } },
    function (s) { s.append(el("foto", { left: 0, top: 0, width: "960px", height: "1080px", backgroundImage: bgi(pick(fotos)), filter: filtro() })); s.append(el("foto", { left: "960px", top: 0, width: "960px", height: "1080px", backgroundImage: bgi(pick(fotos)), filter: filtro(), transform: "scaleX(-1)" })); s.append(meme("VS", 440)); },
    function (s) { s.style.background = pick(["#ff1a1a", "#00ff3c", "#1a3cff", "#ffe600", "#000"]); s.append(meme(pick(MEMES), 420)); s.lastChild.style.fontSize = "210px"; },
    function (s) { s.style.background = "#111"; var src = pick(fotos); for (var k = 0; k < 24; k++) s.append(el("foto", { left: (k % 6) * 320 + "px", top: Math.floor(k / 6) * 270 + "px", width: "320px", height: "270px", backgroundImage: bgi(src), filter: filtro() })); s.append(meme(pick(["X24 COOKED", "COOKED MULTIVERSE"]), 450)); },
  ];

  function fit() { if (!st) return; var s = Math.min(innerWidth / 1920, innerHeight / 1080); st.style.transform = "translate(-50%,-50%) scale(" + s + ")"; }
  function sacudon() {
    temblor = 1;
    var s = cam.firstChild; if (s) s.animate([{ transform: "scale(1.12)" }, { transform: "scale(1)" }], { duration: 180, easing: "ease-out" });
    if (Math.random() < .3) flashEl.animate([{ opacity: .5 }, { opacity: 0 }], { duration: 120 });
  }
  function escena(i) {
    var s = el("ly"); cam.innerHTML = ""; cam.append(s);
    var k; do { k = Math.floor(Math.random() * ESCENAS.length); } while (k === ultima); ultima = k;
    if (i === 0 || i === NCORTES - 1) k = 4;
    ESCENAS[k](s);
    temblor = 1;
    if (Math.random() < .45) flashEl.animate([{ opacity: .85 }, { opacity: 0 }], { duration: 180 });
  }
  function loop() {
    if (!on) return;
    var t = ahora();
    while (ev + 1 < EVENTOS.length && t >= EVENTOS[ev + 1].t) { ev++; if (EVENTOS[ev].corte) { corte++; escena(corte); } else sacudon(); }
    temblor *= 0.9;
    var a = 6 + temblor * 30;
    cam.style.transform = "translate(" + rnd(-a, a) + "px," + rnd(-a, a) + "px) rotate(" + rnd(-temblor, temblor) * 1.5 + "deg) scale(" + (1 + temblor * .05) + ")";
    cam.style.filter = "drop-shadow(" + (6 + temblor * 14) + "px 0 0 rgba(255,0,0,.55)) drop-shadow(-" + (6 + temblor * 14) + "px 0 0 rgba(0,160,255,.55))";
    if (termino()) return terminar();
    raf = requestAnimationFrame(loop);
  }
  // Si el navegador no deja sonar el audio, el edit sigue con un reloj propio (sin sonido) y no se traba.
  function ahora() { return reloj ? (performance.now() - t0) / 1000 : audio.currentTime; }
  function termino() { return ahora() >= FIN - 0.1 || (!reloj && audio.ended); }
  // Fin natural: flash blanco, se saca el overlay debajo del flash y se pasa al ganador.
  // Final: pantalla en blanco fija con el Flashbang; cuando termina, pasa al ganador (que queda
  // detrás del blanco) y suena el "Fahh" mientras el blanco se va.
  var flashbang = new Audio("/presentacion/flashbang.mp3"), fahh = new Audio("/presentacion/fahh.mp3");
  flashbang.preload = fahh.preload = "auto";
  var blanco = 0, blancoT = 0;
  function terminar() {
    var cb = fin; limpiar();
    blanco = 1;
    flashEl.getAnimations().forEach(function (a) { a.cancel(); });
    flashEl.style.opacity = 1; flashEl.style.pointerEvents = "auto";
    addEventListener("keydown", tecla, true);
    var listo = false;
    var revelar = function () {
      if (listo) return; listo = true; clearTimeout(blancoT);
      blanco = 0; removeEventListener("keydown", tecla, true);
      flashEl.style.pointerEvents = "none";
      fahh.currentTime = 0; fahh.volume = 1; fahh.play().catch(function () {});
      if (cb) cb();
      var an = flashEl.animate([{ opacity: 1 }, { opacity: 1, offset: .15 }, { opacity: 0 }], { duration: 2200, easing: "ease-in", fill: "forwards" });
      var apagar = function () { flashEl.style.opacity = 0; an.cancel(); };
      an.onfinish = apagar;
      setTimeout(apagar, 2600); // por si la animación no corre
    };
    flashbang.currentTime = 0; flashbang.volume = 1;
    flashbang.onended = revelar;
    flashbang.play().catch(function () {});
    blancoT = setTimeout(revelar, 5200); // por si el audio no suena
    saltarBlanco = revelar;
  }
  var saltarBlanco = null;
  function limpiar() {
    on = false; fin = null; cancelAnimationFrame(raf); clearInterval(tick);
    audio.pause();
    if (root) { root.remove(); root = st = cam = null; }
    removeEventListener("keydown", tecla, true);
    removeEventListener("resize", fit);
  }
  function tecla(e) {
    if (!on && !blanco) return;
    e.stopImmediatePropagation(); e.preventDefault();
    if (e.key === "Escape") { if (on) terminar(); else if (saltarBlanco) { flashbang.pause(); saltarBlanco(); } }
  }
  function frenar(e) { e.stopPropagation(); e.preventDefault(); }
  // Si el audio se frena (el navegador lo pausa o no lo deja sonar), el edit sigue con reloj propio.
  var ultT = -1, ultCambio = 0;
  function vigilar() {
    if (!on) return;
    if (termino()) return terminar();
    if (reloj) return;
    var t = audio.currentTime, now = performance.now();
    if (t !== ultT) { ultT = t; ultCambio = now; return; }
    if (now - ultCambio > 1000) { reloj = 1; t0 = now - t * 1000; }
  }

  // Lluvia shitpost para el ganador (en vez del confeti): emojis y palabras que caen girando,
  // más una explosión de emojis desde el centro.
  var LL_EMOJIS = ["💀", "😂", "🔥", "🤡", "😭", "🗿", "🍳", "👀", "💯", "🥩", "🫡", "😵‍💫", "🤣", "☠️", "🧑‍🍳", "🍗"];
  var LL_PALABRAS = ["COOKED", "HE'S COOKED", "BRO 💀", "IT'S SO OVER", "WELL DONE", "-1000 AURA", "SKILL ISSUE", "L + RATIO", "NO WAY", "COOKED", "WTF", "EMOTIONAL DAMAGE", "CERTIFIED COOKED", "RATIO", "GG", "F"];
  var COLORES = ["#fff", "#ffe600", "#ff3b3b", "#00ff6a", "#2fd0c4", "#ff4fd8"];
  var llCss = document.createElement("style");
  llCss.textContent = "#aul-lluvia{position:fixed;inset:0;z-index:2147481000;pointer-events:none;overflow:hidden}" +
    "#aul-lluvia .e{position:absolute;top:0;left:0;will-change:transform;line-height:1;white-space:nowrap}" +
    "#aul-lluvia .w{font-family:Impact,'Anton','Arial Black',sans-serif;text-transform:uppercase;-webkit-text-stroke:3px #000;paint-order:stroke fill;letter-spacing:1px}";
  document.head.appendChild(llCss);
  window.__aullameLluvia = function () {
    var viejo = document.getElementById("aul-lluvia"); if (viejo) viejo.remove();
    var box = el(""); box.id = "aul-lluvia"; document.body.appendChild(box);
    var W = innerWidth, Hh = innerHeight, k = Math.min(W / 1920, Hh / 1080) || 1;
    var cae = function (txt, palabra, delay) {
      var d = el(palabra ? "e w" : "e", { fontSize: (palabra ? rnd(44, 96) : rnd(60, 130)) * k + "px", color: palabra ? pick(COLORES) : "" }, txt);
      box.append(d);
      var x = rnd(-0.05, 0.95) * W, giro = rnd(-720, 720), dx = rnd(-160, 160) * k, dur = rnd(2600, 4600);
      d.animate([
        { transform: "translate(" + x + "px," + (-200 * k) + "px) rotate(0deg) scale(" + rnd(.8, 1.2) + ")" },
        { transform: "translate(" + (x + dx) + "px," + (Hh + 200 * k) + "px) rotate(" + giro + "deg) scale(" + rnd(.8, 1.3) + ")" },
      ], { duration: dur, delay: delay, easing: "cubic-bezier(.35,.05,.6,1)", fill: "both" });
    };
    for (var i = 0; i < 70; i++) cae(pick(LL_EMOJIS), false, rnd(0, 4200));
    for (var j = 0; j < 26; j++) cae(pick(LL_PALABRAS), true, rnd(150, 4400));
    // explosión inicial desde el centro
    for (var b = 0; b < 26; b++) {
      var e = el("e", { fontSize: rnd(70, 140) * k + "px" }, pick(LL_EMOJIS)); box.append(e);
      var ang = rnd(0, Math.PI * 2), r = rnd(380, 900) * k, cx = W / 2, cy = Hh / 2;
      e.animate([
        { transform: "translate(" + cx + "px," + cy + "px) rotate(0deg) scale(.2)", opacity: 1 },
        { transform: "translate(" + (cx + Math.cos(ang) * r) + "px," + (cy + Math.sin(ang) * r) + "px) rotate(" + rnd(-540, 540) + "deg) scale(1.2)", opacity: 1, offset: .75 },
        { transform: "translate(" + (cx + Math.cos(ang) * r * 1.15) + "px," + (cy + Math.sin(ang) * r * 1.15 + 200 * k) + "px) rotate(" + rnd(-720, 720) + "deg) scale(.9)", opacity: 0 },
      ], { duration: rnd(1300, 2000), easing: "cubic-bezier(.15,.8,.3,1)", fill: "both" });
    }
    setTimeout(function () { box.remove(); }, 9500);
  };

  window.__aullameEdit = {
    precargar: function (f) { (f || []).forEach(function (src) { if (src) { var i = new Image(); i.src = src; } }); },
    // solo para probar una escena quieta (no se usa en la ceremonia)
    muestra: function (f, k) {
      fotos = (f && f.length) ? f.slice() : [""];
      var r = document.getElementById("aul-muestra"); if (r) r.remove();
      r = el(""); r.id = "aul-edit"; r.setAttribute("id", "aul-edit"); r.dataset.muestra = "1";
      var s2 = el("st"), c2 = el("cam"); s2.append(c2); r.append(s2); document.body.appendChild(r);
      var sc = Math.min(innerWidth / 1920, innerHeight / 1080); s2.style.transform = "translate(-50%,-50%) scale(" + sc + ")";
      var ly = el("ly"); c2.append(ly); ESCENAS[k](ly);
      return function () { r.remove(); };
    },
    iniciar: function (f, alTerminar) {
      if (on) return;
      fotos = (f && f.length) ? f.slice() : [""];
      if (!flashEl) { flashEl = el(""); flashEl.id = "aul-flash"; document.body.appendChild(flashEl); ["click", "mousedown", "mouseup", "pointerdown", "pointerup", "contextmenu", "wheel"].forEach(function (t) { flashEl.addEventListener(t, frenar); }); }
      root = el(""); root.id = "aul-edit";
      st = el("st"); cam = el("cam");
      st.append(cam, el("ruido"), el("vin"));
      root.append(st);
      ["click", "mousedown", "mouseup", "pointerdown", "pointerup", "contextmenu", "wheel"].forEach(function (t) { root.addEventListener(t, frenar); });
      document.body.appendChild(root);
      addEventListener("resize", fit); fit();
      addEventListener("keydown", tecla, true);
      ev = -1; corte = -1; temblor = 0; ultima = -1; fin = alTerminar || null; on = true;
      audio.currentTime = 0; audio.volume = 1;
      reloj = 0;
      audio.play().catch(function () { if (on) { reloj = 1; t0 = performance.now(); } });
      ultT = -1; ultCambio = performance.now();
      tick = setInterval(vigilar, 200);
      raf = requestAnimationFrame(loop);
    },
    detener: function () { if (on) limpiar(); if (blanco) { blanco = 0; clearTimeout(blancoT); flashbang.pause(); removeEventListener("keydown", tecla, true); flashEl.style.pointerEvents = "none"; flashEl.style.opacity = 0; } },
    activo: function () { return on || !!blanco; },
    estado: function () { return { on: on, blanco: blanco, reloj: reloj, t: ahora(), ultT: ultT, desde: performance.now() - ultCambio }; },
    audio: audio,
  };
})();
