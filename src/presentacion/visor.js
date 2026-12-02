// Visor de la presentación: al hacer clic en una foto o video del collage se abre
// en grande, creciendo desde su lugar. El video arranca desde el principio CON
// sonido (YouTube también). Esc, ✕ o clic afuera cierra; ← → pasa entre las
// fotos y videos del mismo mes.
import { gsap } from "gsap";

const CAJA = { x: 160, y: 70, w: 1600, h: 900 }; // en coordenadas del escenario (1920×1080)

export function crearVisor(stage, W, { alSonar = () => {} } = {}) {
  const el = document.createElement("div");
  el.className = "pz-lb";
  el.innerHTML = `<div class="pz-lb__fondo"></div><div class="pz-lb__caja"></div>
    <div class="pz-lb__pie"></div><button class="pz-lb__x" aria-label="Cerrar">✕</button>`;
  stage.append(el);
  gsap.set(el, { autoAlpha: 0 });
  const fondo = el.querySelector(".pz-lb__fondo"), caja = el.querySelector(".pz-lb__caja");
  const pie = el.querySelector(".pz-lb__pie"), x = el.querySelector(".pz-lb__x");

  let lista = [], idx = -1, abierto = false, nombre = "";

  // posición de un elemento del collage, en coordenadas del escenario
  const rectEnEscenario = (node) => {
    const s = stage.getBoundingClientRect(), r = node.getBoundingClientRect(), k = s.width / W;
    return { left: (r.left - s.left) / k, top: (r.top - s.top) / k, width: r.width / k, height: r.height / k };
  };
  // el video del collage se pausa mientras está abierto en grande, y después sigue mudo
  const pausarOriginal = (tile) => tile.querySelectorAll(".pz-media > video").forEach((v) => { v.pause(); v.muted = true; });
  const seguirOriginal = (tile) => tile.querySelectorAll(".pz-media > video").forEach((v) => { v.muted = true; v.play().catch(() => {}); });

  function mostrar(item) {
    caja.innerHTML = "";
    alSonar(item.tipo !== "foto"); // un video con sonido pausa la música de fondo
    if (item.tipo === "foto") {
      const img = new Image(); img.alt = ""; img.src = item.v || item.t;
      caja.append(img);
    } else if (item.tipo === "video") {
      const v = document.createElement("video");
      v.src = item.video; if (item.t) v.poster = item.t;
      v.controls = true; v.playsInline = true; v.muted = false; v.volume = 1;
      caja.append(v);
      v.currentTime = 0;
      // con sonido; si el navegador no lo deja, arranca mudo (con los controles se activa)
      v.play().catch(() => { v.muted = true; v.play().catch(() => {}); });
    } else if (item.tipo === "youtube") {
      const f = document.createElement("iframe");
      f.src = `https://www.youtube-nocookie.com/embed/${item.id}?autoplay=1&playsinline=1&rel=0&modestbranding=1`;
      f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      f.setAttribute("allowfullscreen", "");
      caja.append(f);
    }
    pie.textContent = `${nombre} · ${idx + 1} / ${lista.length}     Esc o clic afuera para cerrar  ·  ← → para pasar`;
  }

  return {
    abierto: () => abierto,
    // items: [{ el (recuadro del collage), item }]
    abrir(items, i, titulo) {
      lista = items; idx = i; nombre = titulo; abierto = true;
      const tile = lista[idx].el;
      pausarOriginal(tile);
      mostrar(lista[idx].item);
      gsap.killTweensOf([el, fondo, caja, pie, x]);
      gsap.set(el, { autoAlpha: 1, pointerEvents: "auto" });
      gsap.fromTo(fondo, { opacity: 0 }, { opacity: 1, duration: .5, ease: "power2.out" });
      gsap.fromTo(caja, { ...rectEnEscenario(tile), opacity: .4 },
        { left: CAJA.x, top: CAJA.y, width: CAJA.w, height: CAJA.h, opacity: 1, duration: .75, ease: "expo.out" });
      gsap.fromTo([pie, x], { autoAlpha: 0 }, { autoAlpha: 1, duration: .5, delay: .35 });
    },
    pasar(d) {
      if (!abierto || lista.length < 2) return;
      seguirOriginal(lista[idx].el);
      idx = (idx + d + lista.length) % lista.length;
      pausarOriginal(lista[idx].el);
      gsap.to(caja, {
        opacity: 0, x: -40 * d, duration: .2, ease: "power2.in",
        onComplete: () => { mostrar(lista[idx].item); gsap.fromTo(caja, { opacity: 0, x: 40 * d }, { opacity: 1, x: 0, duration: .35, ease: "power3.out" }); },
      });
    },
    cerrar() {
      if (!abierto) return;
      abierto = false;
      alSonar(false);
      const tile = lista[idx].el;
      gsap.set(el, { pointerEvents: "none" }); // mientras se cierra, los clics no hacen nada
      caja.querySelectorAll("video").forEach((v) => v.pause());
      gsap.killTweensOf([el, fondo, caja, pie, x]);
      gsap.to([pie, x], { autoAlpha: 0, duration: .2 });
      gsap.to(fondo, { opacity: 0, duration: .45, ease: "power2.in" });
      gsap.to(caja, {
        ...rectEnEscenario(tile), x: 0, opacity: 0, duration: .5, ease: "power3.inOut",
        onComplete: () => { gsap.set(el, { autoAlpha: 0 }); caja.innerHTML = ""; seguirOriginal(tile); },
      });
    },
  };
}
