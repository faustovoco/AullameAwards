// Contenido de "¿Qué pasó este año?": qué va en cada recuadro de cada mes.
// Lo comparten la presentación y el editor del panel (HOST → Presentación).
//
// Se guarda en la edición: ed.recap = { ENE: { layout: <índice>, items: [item | null, ...] }, ... }
//   item: { tipo: "foto", v, t } · { tipo: "video", video, t } · { tipo: "youtube", id }
//   null → recuadro vacío (en la presentación se ve como plantilla "tu foto acá")
// Un mes sin armar se completa solo con las fotos de la Galería de ese mes.
import { currentEdition } from "../migrate.js";
import { LAYOUTS } from "./collages.js";

export const MESES = ["ENE", "FEB", "MAR", "ABR", "MAY", "JUN", "JUL", "AGO", "SEP", "OCT", "NOV"];
export const NOMBRES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre"];
export const YT_DEMO = "aqz-KE-bpKQ"; // ejemplo (Big Buck Bunny) para meses sin armar

// acepta un link de YouTube en cualquier formato (watch, youtu.be, shorts, embed) o el id directo
export function youtubeId(s) {
  const str = String(s || "").trim();
  const m = str.match(/(?:youtu\.be\/|[?&]v=|shorts\/|embed\/|live\/)([\w-]{11})/);
  return m ? m[1] : (/^[\w-]{11}$/.test(str) ? str : "");
}

// foto/video de la galería → item guardable
export function fotoAItem(f) {
  return f.video ? { tipo: "video", video: f.video, t: f.t || "" } : { tipo: "foto", v: f.v || f.t, t: f.t || f.v };
}

// fotos y videos de la galería de un mes
export function fotosDelMes(content, mes) {
  const year = Number(content.event.currentYear);
  return ((content.gallery && content.gallery.fotos) || []).filter((f) => Number(f.year) === year && f.month === mes);
}

// reparte las fotos del mes en los recuadros (videos a los recuadros que los prefieren)
export function autoItems(fotos, slots, { demoYoutube = false, dejarUnoVacio = false } = {}) {
  const imgs = fotos.filter((f) => !f.video), vids = fotos.filter((f) => f.video);
  const vacio = dejarUnoVacio ? slots.length - 1 : -1;
  let ii = 0, vi = 0;
  return slots.map((s, i) => {
    if (s.youtube) return demoYoutube ? { tipo: "youtube", id: YT_DEMO } : null;
    if (!fotos.length || i === vacio) return null;
    if (s.prefer === "video" && vids.length) return fotoAItem(vids[vi++ % vids.length]);
    if (imgs.length) return fotoAItem(imgs[Math.floor((ii++ + 0.5) * imgs.length / slots.length) % imgs.length]);
    if (vids.length) return fotoAItem(vids[vi++ % vids.length]);
    return null;
  });
}

export const layoutIdx = (cfg, i) => {
  const n = Number(cfg && cfg.layout);
  return Number.isInteger(n) && n >= 0 && n < LAYOUTS.length ? n : i % LAYOUTS.length;
};

// datos de un mes para mostrar: { mes, num, nombre, titulo, layout, layoutIdx, items, armado }
export function datosMes(content, i) {
  const mes = MESES[i];
  const ed = currentEdition(content) || {};
  const cfg = (ed.recap || {})[mes];
  const li = layoutIdx(cfg, i);
  const layout = LAYOUTS[li];
  const titulo = ((ed.meses || []).find((m) => m.mes === mes) || {}).titulo || "";
  const armado = !!(cfg && Array.isArray(cfg.items));
  const items = armado
    ? layout.slots.map((_, k) => cfg.items[k] || null)
    : autoItems(fotosDelMes(content, mes), layout.slots, { demoYoutube: true, dejarUnoVacio: true });
  return { mes, num: i + 1, nombre: NOMBRES[i], titulo, layout, layoutIdx: li, items, armado };
}
