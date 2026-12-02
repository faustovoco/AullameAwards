// Presentación Aullame Awards: portada → "¿Qué pasó este año?" → recap Enero…Noviembre
// → "Que empiece la premiación" (abre la ceremonia de premios).
// Animaciones con GSAP. Clic en la mitad derecha avanza, en la izquierda vuelve.
import "./presentacion.css";
import { gsap } from "gsap";
import { SplitText } from "gsap/SplitText";
import { loadContent, fechaTexto } from "../content.js";
import { initTrophy } from "../trophy.js";
import { currentEdition } from "../migrate.js";
import { lanzarCeremonia } from "../lanzar-ceremonia.js";
import { MESES, datosMes } from "./recap.js";
import { crearVisor } from "./visor.js";
import { crearMusica } from "./musica.js";

gsap.registerPlugin(SplitText);

const W = 1920, H = 1080;
const rnd = gsap.utils.random;

const h = (tag, cls, html) => {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (html != null) el.innerHTML = html;
  return el;
};
const pad2 = (n) => String(n).padStart(2, "0");

// ---------- piezas visuales ----------
const ICONOS = {
  Foto: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2"><rect x="3" y="6" width="18" height="14" rx="2"/><circle cx="12" cy="13" r="3.6"/><path d="M8 6l1.6-2.2h4.8L16 6"/></svg>',
  Video: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 9.2v5.6l4.8-2.8z" fill="currentColor"/></svg>',
  YouTube: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2"><rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="M10 9.3v5.4l4.6-2.7z" fill="currentColor"/></svg>',
};
const AYUDA = { Foto: "tu foto acá", Video: "tu video acá", YouTube: "pegá un link de YouTube" };

function placeholder(etiqueta, ayuda) {
  return h("div", "pz-ph", `${ICONOS[etiqueta] || ICONOS.Foto}<span>${etiqueta}</span><small>${ayuda || AYUDA[etiqueta] || ""}</small>`);
}

const etiquetaVacio = (slot) => slot.youtube ? "YouTube" : slot.prefer === "video" ? "Video" : "Foto";

function mediaEl(item, slot) {
  const m = h("div", "pz-media");
  if (!item) {
    m.append(placeholder(etiquetaVacio(slot)));
  } else if (item.tipo === "foto") {
    const img = new Image(); img.alt = ""; img.decoding = "async"; img.dataset.src = item.v || item.t;
    m.append(img);
  } else if (item.tipo === "video") {
    const v = document.createElement("video");
    v.muted = true; v.loop = true; v.playsInline = true; v.preload = "none";
    v.dataset.src = item.video; if (item.t) v.poster = item.t;
    m.append(v);
  } else if (item.tipo === "youtube") {
    m.dataset.yt = item.id;
    const thumb = new Image(); thumb.alt = ""; thumb.dataset.src = `https://i.ytimg.com/vi/${item.id}/hqdefault.jpg`;
    m.append(thumb);
  } else {
    m.append(placeholder(etiquetaVacio(slot)));
  }
  return m;
}

function slotEl(slot, item) {
  const style = slot.style || "frame";
  const el = h("div", `pz-slot pz-slot--${style}`);
  Object.assign(el.style, { left: slot.x + "px", top: slot.y + "px", width: slot.w + "px", height: slot.h + "px", zIndex: slot.z ?? 5 });
  el.dataset.r = slot.r || 0;
  el.append(mediaEl(item, slot));
  if (style === "polaroid") el.append(h("div", "pz-caption", item ? "" : "…"));
  if (item && style !== "bleed") {
    el.classList.add("pz-clic");
    el._item = item;
    if (item.tipo === "video" || item.tipo === "youtube") {
      el.append(h("div", "pz-sonido", "🔊"));
      el.addEventListener("mouseenter", () => sonido(el, true));
      el.addEventListener("mouseleave", () => sonido(el, false));
    }
  }
  gsap.set(el, { rotation: slot.r || 0 });
  return el;
}

// sonido mientras el mouse está encima de un video (al salir, vuelve a mudo)
const musica = crearMusica("/presentacion/musica.mp3");
function sonido(tile, on) {
  // la canción de fondo se pausa mientras suena el video, y después sigue donde estaba
  if (on) musica.pausar("hover"); else musica.reanudar("hover");
  const v = tile.querySelector(".pz-media > video");
  if (v) {
    if (on) { v.volume = 1; v.muted = false; }
    else v.muted = true;
  }
  const f = tile.querySelector(".pz-media iframe");
  if (f && f.contentWindow) {
    f.contentWindow.postMessage(JSON.stringify({ event: "command", func: on ? "unMute" : "mute", args: [] }), "*");
    if (on) f.contentWindow.postMessage(JSON.stringify({ event: "command", func: "setVolume", args: [100] }), "*");
  }
}

// ---------- pantallas ----------
function splitChars(el) {
  return SplitText.create(el, { type: "lines,chars", mask: "lines", linesClass: "pz-line" }).chars;
}

function slidePortada(content) {
  const ed = currentEdition(content) || {};
  const el = h("div", "pz-slide pz-cover");
  el.innerHTML = `
    <div class="pz-cover__rays"></div>
    <div class="pz-cover__halo"></div>
    <div class="pz-cover__3d"><canvas></canvas></div>
    <div class="pz-cover__text">
      <h1 class="pz-cover__title">Aullame Awards</h1>
      <div class="pz-rule pz-cover__rule"></div>
      <div class="pz-cover__date">${[ed.edicion, ed.ceremonyDate ? fechaTexto(ed.ceremonyDate) : content.event.currentYear].filter(Boolean).join("  ·  ")}</div>
    </div>`;
  const q = (s) => el.querySelector(s);
  let chars, loops = [], trofeo = null;
  return {
    el, tipo: "portada",
    preparar() {
      chars = splitChars(q(".pz-cover__title"));
      // el mismo trofeo 3D del inicio del sitio (lobo dorado girando)
      trofeo = initTrophy(q(".pz-cover__3d canvas"));
    },
    enter() {
      loops.forEach((t) => t.kill());
      trofeo && trofeo.start();
      loops = [
        gsap.to(q(".pz-cover__halo"), { scale: 1.08, opacity: .7, duration: 4.5, ease: "sine.inOut", repeat: -1, yoyo: true }),
        gsap.to(q(".pz-cover__rays"), { opacity: .55, duration: 3.2, ease: "sine.inOut", repeat: -1, yoyo: true }),
      ];
      return gsap.timeline()
        .fromTo(q(".pz-cover__rays"), { autoAlpha: 0, scaleY: .6 }, { autoAlpha: 1, scaleY: 1, duration: 2.8, ease: "expo.out" }, 0)
        .fromTo(q(".pz-cover__halo"), { scale: .35, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 2.6, ease: "expo.out" }, 0)
        .fromTo(q(".pz-cover__3d"), { autoAlpha: 0, scale: 1.18, y: 90, filter: "blur(22px) brightness(2)" },
          { autoAlpha: 1, scale: 1, y: 0, filter: "blur(0px) brightness(1)", duration: 3, ease: "expo.out" }, .1)
        .fromTo(chars, { yPercent: 120 }, { yPercent: 0, duration: 1.3, ease: "expo.out", stagger: .045 }, 1.1)
        .fromTo(q(".pz-cover__title"), { letterSpacing: ".34em" }, { letterSpacing: ".1em", duration: 2.4, ease: "expo.out" }, 1.1)
        .fromTo(q(".pz-cover__rule"), { scaleX: 0 }, { scaleX: 1, duration: 1.5, ease: "expo.inOut" }, 1.8)
        .fromTo(q(".pz-cover__date"), { autoAlpha: 0, letterSpacing: "1em", filter: "blur(10px)" },
          { autoAlpha: 1, letterSpacing: ".5em", filter: "blur(0px)", duration: 1.8, ease: "expo.out" }, 2.1);
    },
    exit() {
      return gsap.timeline({ onComplete: () => { loops.forEach((t) => t.kill()); trofeo && trofeo.stop(); } })
        .to(chars, { yPercent: -120, duration: .5, ease: "power3.in", stagger: .02 }, 0)
        .to([q(".pz-cover__date"), q(".pz-cover__rule")], { autoAlpha: 0, duration: .45 }, 0)
        .to(q(".pz-cover__3d"), { scale: 1.3, autoAlpha: 0, filter: "blur(18px)", duration: .9, ease: "power2.in" }, .05)
        .to([q(".pz-cover__halo"), q(".pz-cover__rays")], { autoAlpha: 0, duration: .8, ease: "power2.in" }, .05);
    },
  };
}

function slideFrase({ kicker, linea1, linea2, sub, extra, cta, logo }) {
  const el = h("div", "pz-slide pz-statement");
  el.innerHTML = `
    ${logo ? '<img src="/presentacion/logo-lobo.webp" alt="" style="width:150px;margin-bottom:4px" class="pz-f-logo" />' : ""}
    <div class="pz-kicker">${kicker}</div>
    <h2 class="pz-statement__big"><span class="pz-f-l1" style="display:block">${linea1}</span><em class="pz-gold pz-f-l2" style="display:block">${linea2}</em></h2>
    <div class="pz-rule" style="width:420px"></div>
    <div class="pz-statement__sub">${sub}</div>
    ${extra || ""}
    ${cta ? `<div class="pz-cta">${cta}</div>` : ""}`;
  const q = (s) => el.querySelector(s);
  let c1, c2, pulse;
  return {
    el, tipo: "frase",
    preparar() { c1 = splitChars(q(".pz-f-l1")); c2 = splitChars(q(".pz-f-l2")); },
    enter() {
      pulse?.kill();
      const tl = gsap.timeline()
        .fromTo(q(".pz-kicker"), { autoAlpha: 0, letterSpacing: ".9em" }, { autoAlpha: 1, letterSpacing: ".42em", duration: 1.6, ease: "expo.out" }, 0)
        .fromTo(c1, { yPercent: 115 }, { yPercent: 0, duration: 1.2, ease: "expo.out", stagger: .035 }, .15)
        .fromTo(c2, { yPercent: 115 }, { yPercent: 0, duration: 1.3, ease: "expo.out", stagger: .04 }, .45)
        .fromTo(q(".pz-rule"), { scaleX: 0 }, { scaleX: 1, duration: 1.4, ease: "expo.inOut" }, .8)
        .fromTo(q(".pz-statement__sub"), { autoAlpha: 0, y: 20, filter: "blur(6px)" }, { autoAlpha: 1, y: 0, filter: "blur(0px)", duration: 1.2, ease: "power3.out" }, 1.1);
      if (q(".pz-f-logo")) tl.fromTo(q(".pz-f-logo"), { autoAlpha: 0, scale: .8, filter: "blur(10px)" }, { autoAlpha: 1, scale: 1, filter: "blur(0px)", duration: 1.6, ease: "expo.out" }, 0);
      const meses = el.querySelectorAll(".pz-months-preview span");
      if (meses.length) tl.fromTo(meses, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: .7, ease: "power3.out", stagger: .07 }, 1.4);
      if (q(".pz-cta")) {
        tl.fromTo(q(".pz-cta"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 1 }, 2.2);
        tl.add(() => { pulse = gsap.to(q(".pz-cta"), { opacity: .35, duration: 1.4, ease: "sine.inOut", repeat: -1, yoyo: true }); });
      }
      return tl;
    },
    exit() {
      pulse?.kill();
      return gsap.timeline()
        .to([...c1, ...c2], { yPercent: -115, duration: .5, ease: "power3.in", stagger: .012 }, 0)
        .to(el.querySelectorAll(".pz-kicker, .pz-rule, .pz-statement__sub, .pz-months-preview, .pz-cta, .pz-f-logo"),
          { autoAlpha: 0, y: -16, duration: .45, ease: "power2.in" }, 0);
    },
  };
}

function slideMes(m, total) {
  const L = m.layout;
  const el = h("div", "pz-slide pz-month");
  el.dataset.mes = m.mes;

  // número fantasma gigante detrás del título
  const ghost = h("div", "pz-ghost", pad2(m.num));
  const gx = L.title.align === "right" ? L.title.x + L.title.w - 560 : L.title.align === "center" ? L.title.x + L.title.w / 2 - 300 : L.title.x - 60;
  Object.assign(ghost.style, { left: gx + "px", top: (L.title.y - 230) + "px" });
  el.append(ghost);

  // collage (la tira de cine lleva su propio contenedor que se desliza)
  let cont = el, strip = null;
  if (L.strip) {
    strip = h("div", "pz-stripwrap");
    Object.assign(strip.style, { position: "absolute", inset: "0", zIndex: 3 });
    const band = h("div", "pz-strip");
    Object.assign(band.style, { top: L.strip.y + "px", height: L.strip.h + "px" });
    strip.append(band);
    el.append(strip);
    cont = strip;
  }
  const slots = L.slots.map((s, i) => { const se = slotEl(s, m.items[i]); cont.append(se); return se; });

  const t = h("div", `pz-mtitle pz-mtitle--${L.title.align}`);
  Object.assign(t.style, { left: L.title.x + "px", top: L.title.y + "px", width: L.title.w + "px" });
  t.innerHTML = `
    <div class="pz-kicker">2026 · ${pad2(m.num)} / ${pad2(total)}</div>
    <h2 class="pz-mes pz-gold">${m.nombre}</h2>
    ${m.titulo ? `<p class="pz-titulo">${m.titulo}</p>` : ""}
    <div class="pz-rule"></div>`;
  el.append(t);
  const q = (s) => t.querySelector(s);
  let chars, loops = [];

  return {
    el, tipo: "mes", mes: m,
    preparar() {
      // achicar el nombre del mes hasta que entre en su caja (Septiembre, Noviembre…)
      const mes = q(".pz-mes");
      let fs = 190;
      mes.style.fontSize = fs + "px";
      while (mes.scrollWidth > L.title.w && fs > 96) { fs -= 6; mes.style.fontSize = fs + "px"; }
      chars = splitChars(mes);
    },
    enter(dir) {
      const tl = gsap.timeline()
        .fromTo(ghost, { autoAlpha: 0, x: 160 * dir }, { autoAlpha: 1, x: 0, duration: 2.2, ease: "expo.out" }, 0)
        .fromTo(q(".pz-kicker"), { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: .9, ease: "power3.out" }, .1)
        .fromTo(chars, { yPercent: 115 }, { yPercent: 0, duration: 1.15, ease: "expo.out", stagger: .05 }, .15)
        .fromTo(q(".pz-rule"), { scaleX: 0, transformOrigin: L.title.align === "right" ? "right" : L.title.align === "center" ? "center" : "left" },
          { scaleX: 1, duration: 1.3, ease: "expo.inOut" }, .55)
        .fromTo(slots,
          { autoAlpha: 0, y: () => rnd(50, 120), x: () => rnd(-50, 50) * dir, scale: .86,
            rotation: (i, s) => +s.dataset.r + rnd(-9, 9), filter: "blur(14px)" },
          { autoAlpha: 1, y: 0, x: 0, scale: 1, rotation: (i, s) => +s.dataset.r, filter: "blur(0px)",
            duration: 1.6, ease: "expo.out", stagger: { each: .085, from: "random" } }, .25);
      if (q(".pz-titulo")) tl.fromTo(q(".pz-titulo"), { autoAlpha: 0, y: 22, filter: "blur(6px)" },
        { autoAlpha: 1, y: 0, filter: "blur(0px)", duration: 1.1, ease: "power3.out" }, .6);
      if (strip) tl.fromTo(strip, { x: 260 * dir }, { x: 0, duration: 2, ease: "expo.out" }, 0);
      return tl;
    },
    alMostrar() {
      loops.forEach((x) => x.kill());
      loops = [];
      // movimiento lento de cámara sobre cada foto/video
      el.querySelectorAll(".pz-media > img, .pz-media > video").forEach((m) => {
        loops.push(gsap.fromTo(m, { scale: 1.16, xPercent: -2.5, yPercent: -1.5 },
          { scale: 1.03, xPercent: 2.5, yPercent: 1.5, duration: rnd(11, 16), ease: "sine.inOut", repeat: -1, yoyo: true }));
      });
      if (strip) loops.push(gsap.to(strip, { x: L.strip.drift, duration: 18, ease: "sine.inOut", repeat: -1, yoyo: true, delay: 2 }));
    },
    alOcultar() { loops.forEach((x) => x.kill()); loops = []; },
    exit(dir) {
      return gsap.timeline()
        .to(slots, { autoAlpha: 0, y: -40, x: -60 * dir, scale: .95, filter: "blur(10px)", duration: .55, ease: "power2.in", stagger: { each: .025, from: "end" } }, 0)
        .to(chars, { yPercent: -115, duration: .45, ease: "power3.in", stagger: .02 }, 0)
        .to([q(".pz-kicker"), q(".pz-titulo"), q(".pz-rule"), ghost].filter(Boolean), { autoAlpha: 0, duration: .4, ease: "power2.in" }, 0);
    },
  };
}

// ---------- polvo dorado ----------
function polvo(canvas) {
  const ctx = canvas.getContext("2d");
  canvas.width = W; canvas.height = H;
  const ps = Array.from({ length: 90 }, () => ({
    x: Math.random() * W, y: Math.random() * H, r: rnd(.6, 2.4),
    vy: rnd(-.25, -.06), vx: rnd(-.08, .08), a: rnd(.15, .6), f: rnd(0, Math.PI * 2), s: rnd(.008, .025),
  }));
  gsap.ticker.add(() => {
    ctx.clearRect(0, 0, W, H);
    for (const p of ps) {
      p.x += p.vx; p.y += p.vy; p.f += p.s;
      if (p.y < -10) { p.y = H + 10; p.x = Math.random() * W; }
      const a = p.a * (.55 + .45 * Math.sin(p.f));
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4);
      g.addColorStop(0, `rgba(246, 230, 180, ${a})`); g.addColorStop(1, "rgba(232, 200, 116, 0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 4, 0, Math.PI * 2); ctx.fill();
    }
  });
}

// ---------- línea de tiempo de meses ----------
function lineaDeTiempo() {
  const el = h("div", "pz-tl");
  el.innerHTML = `<div class="pz-tl__line"></div><div class="pz-tl__fill"></div>` +
    MESES.map((m, i) => {
      const left = (i / (MESES.length - 1)) * 100;
      return `<div class="pz-tl__dot" style="left:${left}%"></div><div class="pz-tl__lbl" style="left:${left}%">${m}</div>`;
    }).join("");
  const dots = el.querySelectorAll(".pz-tl__dot"), lbls = el.querySelectorAll(".pz-tl__lbl");
  let visible = false;
  return {
    el,
    mostrar(idx) {
      if (!visible) { gsap.fromTo(el, { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: .9, ease: "power3.out" }); visible = true; }
      gsap.to(el.querySelector(".pz-tl__fill"), { width: (idx / (MESES.length - 1)) * 100 + "%", duration: 1.2, ease: "expo.inOut" });
      dots.forEach((d, i) => d.classList.toggle("on", i <= idx));
      lbls.forEach((l, i) => l.classList.toggle("on", i === idx));
      gsap.fromTo(dots[idx], { scale: 2.4 }, { scale: 1, duration: .9, ease: "elastic.out(1, .5)" });
    },
    ocultar() { if (visible) { gsap.to(el, { autoAlpha: 0, y: 20, duration: .5 }); visible = false; } },
  };
}

// ---------- arranque ----------
(async function init() {
  const content = await loadContent();
  const root = document.getElementById("pz-root");
  const stage = h("div", "pz-stage");
  const dust = h("canvas", "pz-dust");
  stage.append(dust, h("div", "pz-vignette"), h("div", "pz-grain"));
  root.append(stage);
  const hintL = h("div", "pz-hint pz-hint--l", "‹"), hintR = h("div", "pz-hint pz-hint--r", "›");
  const count = h("div", "pz-count");
  document.body.append(hintL, hintR, count);

  const fit = () => {
    const s = Math.min(innerWidth / W, innerHeight / H);
    stage.style.transform = `translate(-50%, -50%) scale(${s})`;
  };
  addEventListener("resize", fit); fit();
  polvo(dust);

  const recap = MESES.map((_, i) => datosMes(content, i));
  const slides = [
    slidePortada(content),
    slideFrase({
      kicker: `Temporada ${content.event.currentYear}`, linea1: "¿Qué pasó", linea2: "este año?",
      sub: "8 amigos. 1 año. Demasiadas anécdotas.",
      extra: `<div class="pz-months-preview">${MESES.map((m) => `<span>${m}</span>`).join("")}</div>`,
    }),
    ...recap.map((m) => slideMes(m, recap.length)),
    slideFrase({
      kicker: "Y ahora sí…", linea1: "Que empiece", linea2: "la premiación",
      sub: "Los votos ya están contados. Nadie sabe nada.", cta: "clic para comenzar", logo: true,
    }),
  ];
  const tl = lineaDeTiempo();
  slides.forEach((s) => stage.append(s.el));
  stage.append(tl.el);

  await document.fonts.ready;
  slides.forEach((s) => s.preparar && s.preparar());

  // carga diferida: imágenes y videos de la pantalla actual y las 2 siguientes
  const cargar = (i) => {
    const s = slides[i]; if (!s) return;
    s.el.querySelectorAll("img[data-src], video[data-src]").forEach((m) => { m.src = m.dataset.src; m.removeAttribute("data-src"); });
  };
  const medios = (s, on) => {
    s.el.querySelectorAll("video").forEach((v) => { if (on) v.play().catch(() => {}); else v.pause(); });
    s.el.querySelectorAll("[data-yt]").forEach((box) => {
      const f = box.querySelector("iframe");
      if (on && !f) {
        const id = box.dataset.yt;
        const ifr = document.createElement("iframe");
        ifr.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&mute=1&playsinline=1&rel=0&modestbranding=1&loop=1&playlist=${id}&enablejsapi=1`;
        ifr.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
        ifr.setAttribute("allowfullscreen", "");
        ifr.style.opacity = "0";
        ifr.onload = () => gsap.to(ifr, { opacity: 1, duration: .8, delay: .4 });
        box.append(ifr);
        box.append(h("div", "pz-yt-cap"));
      } else if (!on && f) { f.remove(); box.querySelector(".pz-yt-cap")?.remove(); }
    });
  };

  const visor = crearVisor(stage, W, { alSonar: (on) => on ? musica.pausar("visor") : musica.reanudar("visor") });
  const abrirVisor = (tile) => {
    const s = slides[cur];
    const items = [...s.el.querySelectorAll(".pz-slot.pz-clic")].map((el) => ({ el, item: el._item }));
    visor.abrir(items, items.findIndex((x) => x.el === tile), s.mes.nombre);
  };

  let cur = -1, actual = null, lanzando = false;
  function ir(i) {
    if (lanzando || i < 0 || i === cur) return;
    if (visor.abierto()) visor.cerrar();
    if (i >= slides.length) { lanzando = true; gsap.to(stage, { autoAlpha: 0, duration: .8, onComplete: () => { musica.guardarSegundo(); lanzarCeremonia(); } }); return; }
    const prev = slides[cur], next = slides[i], dir = i > cur ? 1 : -1;
    // si la animación anterior sigue corriendo, se completa al instante
    // (progress(1) dispara su onComplete, que limpia `actual`: guardarla antes)
    if (actual) { const previa = actual; actual = null; previa.progress(1); previa.kill(); }
    [i, i + 1, i + 2].forEach(cargar);
    const t = gsap.timeline({ onComplete: () => { actual = null; } });
    if (prev) {
      t.add(prev.exit(dir));
      t.add(() => { gsap.set(prev.el, { autoAlpha: 0 }); medios(prev, false); prev.alOcultar && prev.alOcultar(); });
    }
    t.add(() => { gsap.set(next.el, { autoAlpha: 1 }); medios(next, true); next.alMostrar && next.alMostrar(); }, prev ? "-=0.05" : 0);
    t.add(next.enter(dir), "<");
    actual = t; cur = i;
    musica.setModo(i === 0 ? "portada" : "resto");
    if (next.tipo === "mes") tl.mostrar(MESES.indexOf(next.mes.mes)); else tl.ocultar();
    count.textContent = `${pad2(i + 1)} / ${pad2(slides.length)}`;
  }

  // navegación: clic derecha/izquierda, teclado, tocar en celular
  addEventListener("click", (e) => {
    if (e.button !== 0 || !empezo) return;
    if (visor.abierto()) { if (!e.target.closest(".pz-lb__caja")) visor.cerrar(); return; }
    const tile = e.target.closest(".pz-slot.pz-clic");
    if (tile && slides[cur] && slides[cur].tipo === "mes" && slides[cur].el.contains(tile)) { abrirVisor(tile); return; }
    ir(cur + (e.clientX < innerWidth / 2 ? -1 : 1));
  });
  addEventListener("keydown", (e) => {
    if (!empezo) return;
    if (visor.abierto()) {
      if (e.key === "Escape" || e.key === "Backspace") { e.preventDefault(); visor.cerrar(); }
      else if (e.key === "ArrowRight") { e.preventDefault(); visor.pasar(1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); visor.pasar(-1); }
      return;
    }
    if (["ArrowRight", " ", "Enter", "PageDown"].includes(e.key)) { e.preventDefault(); ir(cur + 1); }
    else if (["ArrowLeft", "PageUp", "Backspace"].includes(e.key)) { e.preventDefault(); ir(cur - 1); }
    else if (e.key.toLowerCase() === "f") {
      if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {});
    }
  });
  let quieto;
  addEventListener("mousemove", (e) => {
    document.body.classList.toggle("pz-izq", e.clientX < innerWidth / 2);
    document.body.classList.toggle("pz-der", e.clientX >= innerWidth / 2);
    document.body.classList.remove("pz-quieto");
    document.body.classList.toggle("pz-sobre-medio", !!e.target.closest(".pz-slot.pz-clic") || visor.abierto());
    clearTimeout(quieto); quieto = setTimeout(() => document.body.classList.add("pz-quieto"), 1800);
  });

  // ?s=N abre directo en la pantalla N (útil para revisar un mes puntual)
  const inicio = Math.min(slides.length, Math.max(1, Number(new URLSearchParams(location.search).get("s")) || 1));
  // la música necesita un clic para sonar: si el navegador no la deja arrancar sola,
  // se muestra "Clic para comenzar" y la presentación arranca con ese clic
  let empezo = false;
  const arrancar = () => { if (empezo) return; empezo = true; musica.setModo(inicio === 1 ? "portada" : "resto"); ir(inicio - 1); };
  try { musica.setModo(inicio === 1 ? "portada" : "resto"); await musica.iniciar(); arrancar(); }
  catch {
    const ov = h("div", "pz-empezar", `<div class="pz-empezar__t">Aullame Awards</div><div class="pz-empezar__s">Clic para comenzar 🔊</div>`);
    document.body.append(ov);
    ov.addEventListener("click", (e) => {
      e.stopPropagation();
      musica.iniciar().catch(() => {});
      gsap.to(ov, { autoAlpha: 0, duration: .6, onComplete: () => ov.remove() });
      arrancar();
    });
  }
  window.__pz = { musica, ir: (n) => ir(n - 1), terminar: () => actual && actual.progress(1) };
})();
