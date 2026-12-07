// Lanza la ceremonia de premios (public/ceremonia.html) con los datos de esa noche.
// La usan el botón ▶ del inicio y el final de la presentación (recap del año).
import { loadContent } from "./content.js";
import { currentEdition } from "./migrate.js";

// Guarda en sessionStorage los premios reales (si están desbloqueados o en modo prueba)
// y los integrantes por id; si no hay datos reales, la ceremonia usa su ejemplo interno.
export async function prepararDatosCeremonia() {
  try {
    const r = await fetch("/api/premios");
    if (!r.ok) throw new Error("locked");
    const premios = await r.json();
    sessionStorage.setItem("AULLAME_PREMIOS", JSON.stringify(premios));
    // integrantes reales por id (los premios vienen con ids): nombre, apodo, foto y canción
    const content = await loadContent();
    const miembros = Object.fromEntries((content.members || []).map((m) => {
      const apodo = String(m.apodo || "").split(",")[0].trim();
      return [m.id, {
        nombre: m.nombre, apodo: /^n\/?a$/i.test(apodo) ? "" : apodo, foto: m.foto || "",
        cancion: m.cancion || "", cancionInicio: Number(m.cancionInicio) || 0,
        cancionFin: Number(m.cancionFin) || 0, cancionNombre: m.cancionNombre || "",
      }];
    }));
    // empates: ganador "m1+m5" → integrante combinado ("Neus & Gino"), con la
    // foto y la canción del elegido al azar por el server (cancionDe)
    const joinNames = (n) => n.length <= 1 ? (n[0] || "—") : n.slice(0, -1).join(", ") + " & " + n[n.length - 1];
    for (const p of premios) {
      for (const [key, elegido] of [[p.ganador, p.cancionDe], [p.segundo, null], [p.tercero, null]]) {
        if (!key || !key.includes("+") || miembros[key]) continue;
        const ids = key.split("+");
        const base = miembros[elegido] || miembros[ids[0]] || {};
        miembros[key] = { ...base, nombre: joinNames(ids.map((id) => miembros[id]?.nombre || id)), apodo: "¡Empate!" };
      }
    }
    sessionStorage.setItem("AULLAME_MIEMBROS", JSON.stringify(miembros));
  } catch {
    // votación todavía secreta: las categorías REALES, pero sin ganadores (un "???" en su lugar)
    try { await premiosSinGanadores(); }
    catch {
      sessionStorage.removeItem("AULLAME_PREMIOS");
      sessionStorage.removeItem("AULLAME_MIEMBROS");
    }
  }
}

const SECRETO = "secreto";
async function premiosSinGanadores() {
  const content = await loadContent();
  const ed = currentEdition(content);
  const cats = (ed && ed.categorias) || [];
  if (!cats.length) throw new Error("sin categorías");
  // premios por DATOS: no son secretos (los carga el organizador), se ven con sus nombres reales
  const real = (cat) => {
    const d = cat.dato && cat.datoPodio;
    if (!d || !(d.ganadores || []).length) return null;
    const [g, s, t3] = [d.ganadores || [], d.segundos || [], d.terceros || []];
    return { ganador: g.join("+"), segundo: s.join("+"), tercero: t3.join("+"), ganadores: g, segundos: s, terceros: t3, votos: null };
  };
  const premios = cats.map((cat) => ({
    nombre: cat.nombre, desc: cat.descCeremonia || cat.desc || "", nominados: [],
    ganador: SECRETO, segundo: SECRETO + "2", tercero: SECRETO + "3",
    ganadores: [SECRETO], segundos: [SECRETO + "2"], terceros: [SECRETO + "3"],
    votos: { [SECRETO]: "?", [SECRETO + "2"]: "?", [SECRETO + "3"]: "?" },
    ...(real(cat) || {}),
    cancionDe: "", nota: "",
    // los premios por datos muestran sus estadísticas; los comentarios siguen secretos
    ...(cat.dato && cat.datoPodio && (cat.datoPodio.pistas || []).length ? { pistas: cat.datoPodio.pistas } : {}),
    // tabla (El Choto): igual que en la ceremonia (antes del 3-2-1 oculta a los 2 últimos)
    ...(cat.dato && cat.datoPodio && (cat.datoPodio.tabla || []).length ? {
      tabla: cat.datoPodio.tabla,
      tablaNota: "",
    } : {}),
    comentarios: Array(8).fill("🔒 Se revela en la ceremonia"),
    ...(cat.mayor ? { mayor: true } : {}), ...(cat.dato ? { dato: true } : {}),
  })).sort((a, b) => (a.mayor ? 1 : 0) - (b.mayor ? 1 : 0));
  const oculto = { nombre: "???", apodo: "Se revela en la ceremonia", foto: "", cancion: "", cancionInicio: 0 };
  // los integrantes (para los nombres de la tabla de El Choto) + los "???" de los ganadores
  // con sus canciones: en la vista previa cada premio suena con la canción de alguien al azar
  // (no revela nada: el ganador sigue siendo "???"); los premios por datos usan la del ganador real
  const miembros = Object.fromEntries((content.members || []).map((m) => [m.id, {
    nombre: m.nombre, apodo: "", foto: m.foto || "",
    cancion: m.cancion || "", cancionInicio: Number(m.cancionInicio) || 0,
    cancionFin: Number(m.cancionFin) || 0, cancionNombre: m.cancionNombre || "",
  }]));
  const conCancion = (content.members || []).filter((m) => m.cancion).map((m) => m.id);
  let mazo = [];
  for (const p of premios) {
    if (p.ganador !== SECRETO || !conCancion.length) continue;
    if (!mazo.length) mazo = conCancion.slice().sort(() => Math.random() - 0.5); // todas antes de repetir
    p.cancionDe = mazo.pop();
  }
  Object.assign(miembros, { [SECRETO]: oculto, [SECRETO + "2"]: oculto, [SECRETO + "3"]: oculto });
  // empates en los premios por datos ("m1+m2" → "Neus & Chorb")
  const joinNames = (n) => n.length <= 1 ? (n[0] || "—") : n.slice(0, -1).join(", ") + " & " + n[n.length - 1];
  for (const p of premios) for (const key of [p.ganador, p.segundo, p.tercero])
    if (key && key.includes("+") && !miembros[key]) {
      const ids = key.split("+");
      miembros[key] = { ...(miembros[ids[0]] || {}), nombre: joinNames(ids.map((id) => (miembros[id] || {}).nombre || id)), apodo: "¡Empate!" };
    }
  sessionStorage.setItem("AULLAME_PREMIOS", JSON.stringify(premios));
  sessionStorage.setItem("AULLAME_MIEMBROS", JSON.stringify(miembros));
}

// Prepara los datos y abre public/ceremonia.html; si no existe, llama a `fallback`.
export async function lanzarCeremonia(fallback) {
  await prepararDatosCeremonia();
  try {
    const head = await fetch("/ceremonia.html", { method: "HEAD" });
    if (head.ok) { window.location.href = "/ceremonia.html"; return; }
  } catch {}
  if (fallback) fallback();
}
