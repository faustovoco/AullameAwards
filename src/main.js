import "./style.css";
import { initTrophy } from "./trophy.js";
import { startCeremony } from "./ceremony.js";
import { renderTimelineMosaic } from "./mosaic.js";
import { loadContent, fechaTexto } from "./content.js";
import { lanzarCeremonia } from "./lanzar-ceremonia.js";
import { currentEdition, editionYears, editionTimeline } from "./migrate.js";

// ---------- Trofeo 3D ----------
const canvas = document.getElementById("trophy-canvas");
const loading = document.getElementById("trophy-loading");
initTrophy(canvas, (err) => {
  loading.hidden = true;
  if (err) { loading.hidden = false; loading.textContent = "No se pudo cargar el trofeo 3D"; }
});

// ---------- Nav ----------
const nav = document.querySelector(".nav");
const onScroll = () => nav.classList.toggle("scrolled", window.scrollY > 40);
window.addEventListener("scroll", onScroll); onScroll();
document.querySelector("[data-scroll-top]").onclick = () =>
  window.scrollTo({ top: 0, behavior: "smooth" });

// ---------- Countdown ----------
const parts = {
  d: document.querySelector('[data-cd="d"]'), h: document.querySelector('[data-cd="h"]'),
  m: document.querySelector('[data-cd="m"]'), s: document.querySelector('[data-cd="s"]'),
};
const grid = document.getElementById("countdown-grid");
const ready = document.getElementById("countdown-ready");
const pad = (n) => String(n).padStart(2, "0");

function showReady() {
  grid.hidden = true; ready.hidden = false;
  const lab = document.getElementById("countdown-label");
  lab.hidden = true; lab.classList.remove("countdown__esperando");
}
// llegó la hora pero el host todavía no habilitó la premiación
function showCuenta() {
  grid.hidden = false; ready.hidden = true;
  const lab = document.getElementById("countdown-label");
  if (lab.dataset.orig) lab.textContent = lab.dataset.orig;
  lab.hidden = false; lab.classList.remove("countdown__esperando");
}
function showEsperando() {
  grid.hidden = true; ready.hidden = true;
  const lab = document.getElementById("countdown-label");
  if (!lab.dataset.orig) lab.dataset.orig = lab.textContent;
  lab.hidden = false; lab.textContent = "Esperando que se habilite la premiación…";
  lab.classList.add("countdown__esperando");
}
// el botón ▶ aparece cuando el host habilita la premiación (o en modo prueba);
// si llega la hora y no está habilitada, queda "esperando" y se consulta solo
let llego = false, habilitada = false, enPrueba = false, decidido = "";
function decidirCeremonia() {
  const modo = habilitada || enPrueba ? "listo" : llego ? "esperando" : "cuenta";
  if (modo === decidido) return;
  decidido = modo;
  if (modo === "listo") showReady(); else if (modo === "esperando") showEsperando(); else showCuenta();
}
async function consultarEstado() {
  try {
    const est = await (await fetch("/api/ceremonia/estado", { cache: "no-store" })).json();
    habilitada = !!est.habilitada; enPrueba = !!est.demo;
    document.getElementById("demo-note").hidden = !(est.demo && !est.habilitada);
    decidirCeremonia();
  } catch {}
}

function startCountdown(targetDate) {
  const target = new Date(targetDate).getTime();
  (function tick() {
    const diff = target - Date.now();
    if (diff <= 0) { llego = true; decidirCeremonia(); return; }
    const d = Math.floor(diff / 86400000);
    const h = Math.floor((diff % 86400000) / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    parts.d.textContent = pad(d); parts.h.textContent = pad(h);
    parts.m.textContent = pad(m); parts.s.textContent = pad(s);
    requestAnimationFrame(() => setTimeout(tick, 250));
  })();
}

// ▶ Ceremonia: lanza la presentación (public/ceremonia.html) con los datos
// reales de la votación si están desbloqueados; si no, usa su ejemplo.
document.getElementById("play-btn").onclick = () =>
  lanzarCeremonia(() => startCeremony(document.getElementById("ceremony")));

// ---------- Reveal on scroll ----------
const io = new IntersectionObserver((entries) => {
  entries.forEach((en) => { if (en.isIntersecting) en.target.classList.add("in"); });
}, { threshold: 0.12 });
const observeReveals = () => document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

// ---------- Votación ----------
document.getElementById("vote-btn").onclick = () => {
  window.location.href = "/voto.html";
};

// ---------- Render con el contenido cargado ----------
(async function init() {
  const content = await loadContent();

  // logo
  if (content.event?.logo) {
    const icon = document.getElementById("nav-icon");
    icon.src = content.event.logo;
    icon.hidden = false;
    document.getElementById("nav-icon-fallback").hidden = true;
  }

  // edición en curso
  const ed = currentEdition(content) || { categorias: [], timeline: [], ceremonyDate: "" };

  // fecha + countdown
  document.getElementById("hero-date").textContent = fechaTexto(ed.ceremonyDate).toUpperCase();
  if (ed.edicion) document.getElementById("countdown-label").textContent = `La ${ed.edicion} aúlla en`;
  startCountdown(ed.ceremonyDate);

  // modo prueba (se activa en el panel → Resultados): botón ▶ disponible ya,
  // con resultados simulados
  await consultarEstado();
  // se consulta seguido: cuando el host habilita (o deshabilita) la premiación, el sitio cambia solo
  setInterval(consultarEstado, 8000);

  // footer: edición + fecha en curso (lo que se configura desde admin), acorde al hero
  const [fDia, fMes, fAnio] = fechaTexto(ed.ceremonyDate).split(" ");
  const fMesTitle = fMes ? fMes.charAt(0) + fMes.slice(1).toLowerCase() : "";
  const footerLine = document.getElementById("footer-line");
  if (footerLine) footerLine.textContent =
    ["AULLAME AWARDS", ed.edicion, `${fDia} ${fMesTitle} ${fAnio}`].filter(Boolean).join(" · ");

  // integrantes
  document.getElementById("members-grid").innerHTML = content.members.map((m) => `
    <article class="member">
      <div class="member__photo">${m.foto ? `<img src="${m.foto}" alt="${m.nombre}">` : "🐺"}</div>
      <div class="member__body">
        <div class="member__name">${m.nombre}</div>
        <div class="member__apodo">${m.apodo || ""}</div>
        <div class="member__desc">${m.desc || ""}</div>
      </div>
    </article>`).join("");

  // categorías (de la edición en curso)
  document.getElementById("cats-grid").innerHTML = (ed.categorias || []).map((c) => `
    <div class="cat ${c.mayor ? "cat--major" : ""}">
      <div class="cat__emoji">${c.emoji}</div>
      <div>
        <div class="cat__name">${c.nombre}</div>
        <div class="cat__desc">${c.desc || ""}</div>
      </div>
    </div>`).join("");

  // timeline mosaico (recuerdos de la edición en curso, desde la galería)
  renderTimelineMosaic(document.getElementById("timeline-list"), editionTimeline(content, content.event.currentYear));

  // Ediciones anteriores: página propia
  const past = editionYears(content).filter((y) => y !== content.event.currentYear);
  const btn = document.getElementById("btn-2025");
  if (past.length) {
    btn.textContent = past.length === 1 ? `Edición ${past[0]}` : "Ediciones";
    btn.onclick = () => { window.location.href = `/2025.html?year=${past[0]}`; };
  } else { btn.hidden = true; }

  observeReveals();
})();
