// ============================================================
//  AULLAME AWARDS — Backend (Express + almacenamiento en JSON)
//  - Contenido editable (integrantes, categorías, timeline, 2025)
//  - Votación con token personal y secreto + conteo interno
//  - Subida de fotos
// ============================================================
import express from "express";
import multer from "multer";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import sharp from "sharp";
import ffmpegPath from "ffmpeg-static";
import QRCode from "qrcode";
import { migrateContent, currentEdition, mesCode, MES_ORDER } from "../src/migrate.js";

// ffmpeg async (no bloquea el server mientras transcodea un video)
const pexec = promisify(execFile);

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");
const DATA_DIR = path.join(ROOT, "data");
const UPLOAD_DIR = path.join(ROOT, "public", "img", "uploads");
const CONTENT_FILE = path.join(DATA_DIR, "content.json");
const VOTES_FILE = path.join(DATA_DIR, "votes.json");

// Modo producción: con --serve el server también sirve el sitio ya compilado
// (dist/) y usa el PORT que da el hosting. En dev usa API_PORT (Vite sirve la web).
const SERVE = process.argv.includes("--serve");
const PORT = SERVE ? (process.env.PORT || 8787) : (process.env.API_PORT || 8787);

// --- helpers de almacenamiento ---
fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const readJSON = (f, fallback) => {
  try { return JSON.parse(fs.readFileSync(f, "utf8")); }
  catch { return fallback; }
};
const writeJSON = (f, obj) => fs.writeFileSync(f, JSON.stringify(obj, null, 2));
const token = () => crypto.randomBytes(9).toString("hex");

// lee el contenido y lo migra al modelo de "ediciones" si hace falta (persiste)
function readContent() {
  const raw = readJSON(CONTENT_FILE, null);
  if (!raw) return { event: { currentYear: 0, logo: "" }, members: [], editions: {} };
  const migrated = migrateContent(raw);
  if (migrated !== raw && (!raw.editions || !raw.event?.currentYear)) writeJSON(CONTENT_FILE, migrated);
  return migrated;
}
// migración al arrancar
try { if (fs.existsSync(CONTENT_FILE)) readContent(); } catch (e) { console.warn("migración:", e.message); }

// seed votes store si no existe (la clave admin se puede fijar con ADMIN_KEY en el hosting)
if (!fs.existsSync(VOTES_FILE)) {
  writeJSON(VOTES_FILE, { adminKey: process.env.ADMIN_KEY || "aullame2026", locked: true, voters: [], ballots: {} });
}
// Si se define ADMIN_KEY en el entorno, SIEMPRE manda (permite resetear la clave
// desde EasyPanel aunque el votes.json del volumen ya tenga otra).
if (process.env.ADMIN_KEY) {
  try {
    const v = readJSON(VOTES_FILE, {});
    if (v.adminKey !== process.env.ADMIN_KEY) { v.adminKey = process.env.ADMIN_KEY; writeJSON(VOTES_FILE, v); }
  } catch (e) { console.warn("sync ADMIN_KEY:", e.message); }
}

// Textos para la ceremonia (en otra persona y tiempo verbal que los de la votación):
// se cargan una sola vez, solo en las categorías que todavía no tienen uno.
// Después se editan desde el panel (General → Categorías).
try {
  const textos = JSON.parse(fs.readFileSync(path.join(__dirname, "textos-ceremonia.json"), "utf8"));
  const content = readContent();
  let n = 0;
  for (const ed of Object.values(content.editions || {}))
    for (const cat of ed.categorias || [])
      if (!("descCeremonia" in cat) && textos[cat.id]) { cat.descCeremonia = textos[cat.id]; n++; }
  if (n) { writeJSON(CONTENT_FILE, content); console.log(`📝 Textos de ceremonia cargados: ${n}`); }
} catch (e) { console.warn("textos ceremonia:", e.message); }

// Estadísticas que se muestran ANTES del ganador en los premios por datos (sacadas del
// Excel de winrates). Se cargan una sola vez; después se editan en Panel → Resultados.
try {
  const arch = JSON.parse(fs.readFileSync(path.join(__dirname, "pistas-datos.json"), "utf8"));
  const pistas = arch.actual || {};
  const igual = (x, y) => JSON.stringify(x) === JSON.stringify(y);
  const content = readContent();
  let n = 0;
  for (const ed of Object.values(content.editions || {}))
    for (const cat of ed.categorias || []) {
      if (!cat.dato || !pistas[cat.id]) continue;
      const ya = cat.datoPodio && cat.datoPodio.pistas;
      // se cargan si no hay, o si siguen siendo las de una versión anterior (sin editar)
      const vieja = !ya || (arch.anteriores || []).some((v) => igual(v[cat.id], ya));
      if (vieja && !igual(ya, pistas[cat.id])) {
        cat.datoPodio = { ganadores: [], segundos: [], terceros: [], ...(cat.datoPodio || {}), pistas: pistas[cat.id] };
        n++;
      }
    }
  if (n) { writeJSON(CONTENT_FILE, content); console.log(`📊 Estadísticas de premios por datos cargadas: ${n}`); }
} catch (e) { console.warn("pistas datos:", e.message); }

// --- app ---
const app = express();
app.use(express.json({ limit: "2mb" }));

// auth admin por header
function requireAdmin(req, res, next) {
  const store = readJSON(VOTES_FILE, {});
  const key = req.get("x-admin-key");
  if (!key || key !== store.adminKey) return res.status(401).json({ error: "clave admin inválida" });
  next();
}

// ---------- CONTENIDO ----------
app.get("/api/content", (req, res) => {
  res.json(readContent());
});
app.put("/api/content", requireAdmin, (req, res) => {
  writeJSON(CONTENT_FILE, req.body || {});
  res.json({ ok: true });
});

// ---------- SUBIDA DE FOTOS ----------
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = (path.extname(file.originalname) || ".jpg").toLowerCase();
    cb(null, `${Date.now()}-${crypto.randomBytes(4).toString("hex")}${ext}`);
  },
});
const upload = multer({ storage, limits: { fileSize: 15 * 1024 * 1024 } });
app.post("/api/upload", requireAdmin, upload.array("files", 500), (req, res) => {
  const urls = (req.files || []).map((f) => `/img/uploads/${f.filename}`);
  res.json({ urls });
});

// ---------- SUBIDA OPTIMIZADA (galerías/mosaicos: fotos + videos) ----------
const uploadBig = multer({ storage, limits: { fileSize: 300 * 1024 * 1024 } });
const VIDEO_EXT = /\.(mp4|webm|mov|m4v|ogg)$/i;

async function optimizeInto(srcPath, originalName, destDir, urlBase) {
  fs.mkdirSync(path.join(destDir, "thumb"), { recursive: true });
  fs.mkdirSync(path.join(destDir, "view"), { recursive: true });
  const base = path.parse(srcPath).name;
  if (VIDEO_EXT.test(originalName)) {
    const origExt = (path.extname(originalName) || ".mp4").toLowerCase();
    const origCompatible = /\.(mp4|webm)$/i.test(origExt);
    const origSize = fs.statSync(srcPath).size;
    const tmpV = path.join(destDir, base + ".__t.mp4");
    // COMPRIMIR el video al subirlo (async, no bloquea el server). CRF 21, máx 1080p.
    let compressed = false;
    try {
      await pexec(ffmpegPath, ["-y", "-i", srcPath,
        "-vf", "scale='if(gte(iw,ih),min(1920,iw),-2)':'if(gte(iw,ih),-2,min(1920,ih))'",
        "-c:v", "libx264", "-crf", "21", "-preset", "veryfast", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", tmpV],
        { maxBuffer: 1 << 26 });
      compressed = fs.existsSync(tmpV) && fs.statSync(tmpV).size > 0;
    } catch (e) { compressed = false; }

    // usar el comprimido si es más chico, o si el original no es compatible (.mov, etc.)
    let vname;
    if (compressed && (fs.statSync(tmpV).size < origSize || !origCompatible)) {
      vname = base + ".mp4";
      fs.renameSync(tmpV, path.join(destDir, vname));
    } else {
      fs.rmSync(tmpV, { force: true });
      vname = base + (origCompatible ? origExt : ".mp4"); // ya estaba óptimo → dejar original
      fs.copyFileSync(srcPath, path.join(destDir, vname));
    }
    fs.rmSync(srcPath, { force: true });
    const vdest = path.join(destDir, vname);
    const entry = { video: `${urlBase}/${vname}` };
    // fotograma de portada desde el video ya comprimido
    const tmp = path.join(destDir, base + "__f.jpg");
    try {
      await pexec(ffmpegPath, ["-y", "-ss", "0.5", "-i", vdest, "-frames:v", "1", "-q:v", "3", tmp], { maxBuffer: 1 << 26 });
      if (fs.existsSync(tmp) && fs.statSync(tmp).size > 0) {
        await sharp(tmp).resize({ width: 160, withoutEnlargement: true }).webp({ quality: 60 }).toFile(path.join(destDir, "thumb", base + ".webp"));
        await sharp(tmp).resize({ width: 900, height: 900, fit: "inside", withoutEnlargement: true }).webp({ quality: 72 }).toFile(path.join(destDir, "view", base + ".webp"));
        entry.t = `${urlBase}/thumb/${base}.webp`;
        entry.poster = `${urlBase}/view/${base}.webp`;
      }
    } catch (e) { /* sin poster */ }
    fs.rmSync(tmp, { force: true });
    return entry;
  }
  // imagen
  await sharp(srcPath).rotate().resize({ width: 160, withoutEnlargement: true }).webp({ quality: 55 }).toFile(path.join(destDir, "thumb", base + ".webp"));
  await sharp(srcPath).rotate().resize({ width: 900, height: 900, fit: "inside", withoutEnlargement: true }).webp({ quality: 72 }).toFile(path.join(destDir, "view", base + ".webp"));
  fs.rmSync(srcPath, { force: true }); // borrar el original full-res subido
  return { t: `${urlBase}/thumb/${base}.webp`, v: `${urlBase}/view/${base}.webp` };
}

// ---------- CARGA INICIAL (seed): sube archivos ya optimizados al volumen ----------
// Solo admin. Sube archivo por archivo (sin reprocesar) a public/img o data/.
const SEED_ROOTS = { img: path.join(ROOT, "public", "img"), data: DATA_DIR };
function seedResolve(target, rel) {
  const base = SEED_ROOTS[target];
  if (!base || !rel) return null;
  const p = path.normalize(path.join(base, rel));
  if (p !== base && !p.startsWith(base + path.sep)) return null; // no escapar del dir
  return p;
}
// ¿ya existe (con ese tamaño)? para saltarlo y hacer la carga re-ejecutable
app.get("/api/seed-check", requireAdmin, (req, res) => {
  const p = seedResolve(req.query.target, req.query.path);
  if (!p) return res.status(400).json({ error: "path inválido" });
  const exists = fs.existsSync(p) && (!req.query.size || fs.statSync(p).size === Number(req.query.size));
  res.json({ exists });
});
// escribe un archivo (body crudo) en el volumen. append=1 => agrega (para subir por partes)
app.put("/api/seed-file", requireAdmin, express.raw({ type: "*/*", limit: "64mb" }), (req, res) => {
  const p = seedResolve(req.query.target, req.query.path);
  if (!p) return res.status(400).json({ error: "path inválido" });
  fs.mkdirSync(path.dirname(p), { recursive: true });
  if (req.query.append === "1") fs.appendFileSync(p, req.body);
  else fs.writeFileSync(p, req.body); // primer chunk (o archivo entero) trunca
  res.json({ ok: true, size: req.body.length });
});

// ?dir=nombre-de-carpeta (bajo public/img). Devuelve entries listos para el mosaico.
app.post("/api/upload-gallery", requireAdmin, uploadBig.array("files", 300), async (req, res) => {
  const safeDir = String(req.query.dir || "gallery").replace(/[^a-z0-9_-]/gi, "");
  const destDir = path.join(ROOT, "public", "img", safeDir);
  const urlBase = `/img/${safeDir}`;
  const entries = [];
  for (const f of (req.files || [])) {
    try { entries.push(await optimizeInto(f.path, f.originalname, destDir, urlBase)); }
    catch (e) { console.error("optimize fail", f.originalname, e.message); }
  }
  res.json({ entries });
});

// ---------- GALERÍA (fuente única de fotos; clave por acción) ----------
const galId = () => "g" + crypto.randomBytes(6).toString("hex");
function galleryOk(req, content) {
  const code = req.get("x-gallery-code") || req.query.codigo || req.body?.codigo;
  return code && String(code) === String(content.gallery?.codigo || "2324");
}
function requireGallery(req, res, next) {
  const content = readContent();
  if (!galleryOk(req, content)) return res.status(401).json({ error: "Clave incorrecta" });
  req._content = content;
  next();
}

// subir fotos a la galería. album (default general), year/mes OPCIONALES.
app.post("/api/gallery/upload", uploadBig.array("files", 300), async (req, res) => {
  const content = readContent();
  if (!galleryOk(req, content)) return res.status(401).json({ error: "Clave incorrecta" });
  const albumId = String(req.query.album || "general").replace(/[^a-z0-9_-]/gi, "") || "general";
  const yearRaw = String(req.query.year || "").trim();
  const year = /^\d{4}$/.test(yearRaw) ? Number(yearRaw) : null;
  const mes = mesCode(req.query.mes || "") || null;
  const destDir = path.join(ROOT, "public", "img", "gallery", albumId);
  const urlBase = `/img/gallery/${albumId}`;
  const added = [];
  for (const f of (req.files || [])) {
    try {
      const e = await optimizeInto(f.path, f.originalname, destDir, urlBase);
      added.push({ id: galId(), ...e, year, month: (year ? mes : null), albumId });
    } catch (e) { console.error("gallery optimize fail", f.originalname, e.message); }
  }
  if (!added.length) return res.status(400).json({ error: "No se pudo procesar ningún archivo" });
  content.gallery.fotos.push(...added);
  writeJSON(CONTENT_FILE, content);
  res.json({ ok: true, count: added.length, fotos: added });
});

// borrar fotos por id
app.post("/api/gallery/delete", express.json(), requireGallery, (req, res) => {
  const content = req._content;
  const ids = new Set((req.body?.ids) || []);
  const before = content.gallery.fotos.length;
  content.gallery.fotos = content.gallery.fotos.filter((f) => !ids.has(f.id));
  writeJSON(CONTENT_FILE, content);
  res.json({ ok: true, removed: before - content.gallery.fotos.length });
});

// reclasificar fotos (año/mes/álbum)
app.post("/api/gallery/classify", express.json(), requireGallery, (req, res) => {
  const content = req._content;
  const ids = new Set((req.body?.ids) || []);
  const { year, mes, albumId } = req.body || {};
  for (const f of content.gallery.fotos) {
    if (!ids.has(f.id)) continue;
    if (year !== undefined) { f.year = /^\d{4}$/.test(String(year)) ? Number(year) : null; if (!f.year) f.month = null; }
    if (mes !== undefined) f.month = f.year ? (mesCode(mes) || null) : null;
    if (albumId !== undefined) f.albumId = String(albumId).replace(/[^a-z0-9_-]/gi, "") || "general";
  }
  writeJSON(CONTENT_FILE, content);
  res.json({ ok: true });
});

// álbumes: crear / renombrar / borrar (las fotos del álbum borrado pasan a general)
app.post("/api/gallery/album", express.json(), requireGallery, (req, res) => {
  const content = req._content;
  const { action, nombre, id } = req.body || {};
  const g = content.gallery;
  if (action === "create") {
    const aid = "a" + crypto.randomBytes(4).toString("hex");
    g.albums.push({ id: aid, nombre: String(nombre || "Álbum").slice(0, 40) });
  } else if (action === "rename") {
    const a = g.albums.find((x) => x.id === id); if (a) a.nombre = String(nombre || "").slice(0, 40);
  } else if (action === "delete") {
    if (id === "general") return res.status(400).json({ error: "No se puede borrar General" });
    g.albums = g.albums.filter((x) => x.id !== id);
    for (const f of g.fotos) if (f.albumId === id) f.albumId = "general";
  }
  writeJSON(CONTENT_FILE, content);
  res.json({ ok: true, albums: g.albums });
});

// ---------- VOTACIÓN (público con token) ----------
const normNombre = (s) => String(s || "").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
// La votación cierra a la hora cargada en el panel (ed.cierreVotacion) o, si no hay,
// a las 00:00 del día de la ceremonia (o sea, al terminar el día anterior). También
// cierra si se desbloquean los resultados. Las fechas sin zona horaria se interpretan
// en hora de Argentina (UTC-3): el server corre en UTC.
const conZonaAR = (iso) => (/([zZ]|[+-]\d\d:?\d\d)$/.test(iso) ? iso : iso + "-03:00");
function cierreVotacion(ed) {
  if (ed && ed.cierreVotacion) {
    const t = Date.parse(conZonaAR(String(ed.cierreVotacion)));
    if (!isNaN(t)) return t;
  }
  const iso = String((ed && ed.ceremonyDate) || "");
  if (!iso) return null;
  const t = Date.parse(conZonaAR(iso));
  if (isNaN(t)) return null;
  const d = new Date(t - 3 * 3600e3); // fecha de la ceremonia en Argentina
  const p = (n) => String(n).padStart(2, "0");
  return Date.parse(`${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())}T00:00:00-03:00`);
}
function votacionCerrada(votes, ed) {
  if (votes.locked === false) return true; // premiación habilitada: ya no se vota
  // el host la abre o la cierra a mano desde el panel (pisa la fecha de cierre)
  if (votes.votacion === "abierta") return false;
  if (votes.votacion === "cerrada") return true;
  const t = cierreVotacion(ed);
  return t != null && Date.now() >= t;
}
// valida una elección (categoría votable, integrante existente, sin autovoto); devuelve el error o null
function errorDeEleccion(cat, pick, ctx) {
  if (!ctx.votables.has(cat) || !ctx.ids.has(pick)) return "Voto inválido. Recargá la página y volvé a intentar.";
  if (ctx.yo && pick === ctx.yo.id) return "No podés votarte a vos mismo 🐺\n\nRecargá la página (deslizá hacia abajo o F5): vas a ver la boleta actualizada, sin tu nombre entre las opciones.";
  return null;
}
function contextoVoto(voter, content) {
  const ed = currentEdition(content) || { categorias: [] };
  const members = content.members || [];
  return {
    ed,
    yo: miembroDeVotante(voter, members),
    votables: new Set((ed.categorias || []).filter((c) => !c.dato).map((c) => c.id)),
    ids: new Set(members.map((m) => m.id)),
  };
}

// integrante que corresponde a un votante: por el id guardado o por el nombre (no se puede autovotar)
function miembroDeVotante(voter, members) {
  return (members || []).find((m) => m.id === voter.memberId) ||
         (members || []).find((m) => normNombre(m.nombre) === normNombre(voter.name)) || null;
}
app.get("/api/ballot/:token", (req, res) => {
  const votes = readJSON(VOTES_FILE, {});
  const content = readContent();
  const voter = (votes.voters || []).find((v) => v.token === req.params.token);
  if (!voter) return res.status(404).json({ error: "Link de votación inválido" });
  const ed = currentEdition(content) || { categorias: [] };
  const members = content.members || [];
  const byId = Object.fromEntries(members.map((m) => [m.id, m]));
  // el Aullame del Año (premio mayor) siempre se vota último
  const orden = [...(ed.categorias || [])].sort((a, b) => (a.mayor ? 1 : 0) - (b.mayor ? 1 : 0));
  res.json({
    ok: true,
    voter: { name: voter.name },
    alreadyVoted: !!votes.ballots[voter.token],
    enviado: !!votes.ballots[voter.token],
    misVotos: votes.ballots[voter.token] || (votes.borradores || {})[voter.token] || {},
    misComentarios: (votes.comentarios || {})[voter.token] || {},
    cerrada: votacionCerrada(votes, ed),
    cierre: votes.votacion === "abierta" ? null : cierreVotacion(ed),
    ceremonia: ed.ceremonyDate || "",
    categories: orden.map((c) => {
      // no hay ternados: se vota entre todos los integrantes
      const yo = miembroDeVotante(voter, members);
      const nominados = members.filter((m) => !yo || m.id !== yo.id)
        .map((m) => ({ id: m.id, nombre: m.nombre, apodo: m.apodo, foto: m.foto }));
      return { id: c.id, nombre: c.nombre, emoji: c.emoji, desc: c.desc || "", imagen: c.imagen || "", dato: !!c.dato, mayor: !!c.mayor, nominados };
    }),
  });
});

app.post("/api/ballot/:token", (req, res) => {
  const votes = readJSON(VOTES_FILE, {});
  const voter = (votes.voters || []).find((v) => v.token === req.params.token);
  if (!voter) return res.status(404).json({ error: "Link inválido" });
  const ctx = contextoVoto(voter, readContent());
  if (votacionCerrada(votes, ctx.ed)) return res.status(403).json({ error: "La votación ya cerró 🐺" });
  const picks = (req.body && req.body.votes) || {};
  for (const [cat, pick] of Object.entries(picks)) {
    const err = errorDeEleccion(cat, pick, ctx);
    if (err) return res.status(400).json({ error: err });
  }
  const faltan = [...ctx.votables].filter((c) => !picks[c]);
  if (faltan.length) return res.status(400).json({ error: `Te faltan ${faltan.length} categoría(s) por elegir.` });
  // se guarda como voto enviado (si ya había votado, lo reemplaza: puede cambiarlo hasta el cierre)
  votes.ballots[voter.token] = { ...picks };
  votes.borradores = votes.borradores || {};
  votes.borradores[voter.token] = { ...picks };
  voter.voted = true;
  writeJSON(VOTES_FILE, votes);
  res.json({ ok: true });
});

// guardar UNA elección apenas se toca (autoguardado). Si ya había enviado el voto,
// el cambio impacta directo en su voto enviado (no hace falta reenviar).
app.post("/api/ballot/:token/elegir", (req, res) => {
  const votes = readJSON(VOTES_FILE, {});
  const voter = (votes.voters || []).find((v) => v.token === req.params.token);
  if (!voter) return res.status(404).json({ error: "Link inválido" });
  const ctx = contextoVoto(voter, readContent());
  if (votacionCerrada(votes, ctx.ed)) return res.status(403).json({ error: "La votación ya cerró 🐺" });
  const cat = String((req.body && req.body.cat) || ""), pick = String((req.body && req.body.pick) || "");
  const err = errorDeEleccion(cat, pick, ctx);
  if (err) return res.status(400).json({ error: err });
  votes.borradores = votes.borradores || {};
  votes.borradores[voter.token] = { ...(votes.borradores[voter.token] || votes.ballots[voter.token] || {}), [cat]: pick };
  const enviado = !!votes.ballots[voter.token];
  if (enviado) votes.ballots[voter.token][cat] = pick;
  writeJSON(VOTES_FILE, votes);
  res.json({ ok: true, enviado });
});


// comentario anónimo por categoría (todas, también las de datos): máx. 400 caracteres.
// Se guarda apenas se escribe; vacío = se borra. Se revelan recién en la ceremonia.
const MAX_COMENTARIO = 400;
app.post("/api/ballot/:token/comentar", (req, res) => {
  const votes = readJSON(VOTES_FILE, {});
  const voter = (votes.voters || []).find((v) => v.token === req.params.token);
  if (!voter) return res.status(404).json({ error: "Link inválido" });
  const ctx = contextoVoto(voter, readContent());
  if (votacionCerrada(votes, ctx.ed)) return res.status(403).json({ error: "La votación ya cerró 🐺" });
  const cat = String((req.body && req.body.cat) || "");
  if (!(ctx.ed.categorias || []).some((c) => c.id === cat)) return res.status(400).json({ error: "Categoría inválida" });
  const texto = String((req.body && req.body.texto) || "").replace(/\s+/g, " ").trim();
  if (texto.length > MAX_COMENTARIO) return res.status(400).json({ error: `Máximo ${MAX_COMENTARIO} caracteres` });
  votes.comentarios = votes.comentarios || {};
  const mios = (votes.comentarios[voter.token] = votes.comentarios[voter.token] || {});
  if (texto) mios[cat] = texto; else delete mios[cat];
  writeJSON(VOTES_FILE, votes);
  res.json({ ok: true });
});

// ---------- ADMIN: votantes, lock, resultados ----------
app.get("/api/admin/state", requireAdmin, (req, res) => {
  const votes = readJSON(VOTES_FILE, {});
  const ed = currentEdition(readContent()) || {};
  res.json({
    locked: votes.locked,
    votacionAbierta: !votacionCerrada(votes, ed),
    votacionManual: votes.votacion || null,
    totalVoters: (votes.voters || []).length,
    totalVoted: Object.keys(votes.ballots || {}).length,
    voters: (votes.voters || []).map((v) => ({
      id: v.id, name: v.name, token: v.token, voted: !!votes.ballots[v.token],
    })),
  });
});

// crear/actualizar votantes. body: { names: ["Fulano", ...] }
app.post("/api/admin/voters", requireAdmin, (req, res) => {
  const votes = readJSON(VOTES_FILE, {});
  const names = (req.body && req.body.names) || [];
  const existing = votes.voters || [];
  const members = readContent().members || [];
  const usados = new Set();
  votes.voters = names.map((name, i) => {
    const prev = existing.find((v) => !usados.has(v.token) && normNombre(v.name) === normNombre(name));
    if (prev) usados.add(prev.token);
    const yo = miembroDeVotante({ name }, members);
    return { id: "v" + (i + 1), name: String(name).trim(), token: prev ? prev.token : token(), memberId: yo ? yo.id : null };
  });
  writeJSON(VOTES_FILE, votes);
  res.json({ ok: true, voters: votes.voters });
});

// reiniciar la votación: borra votantes, links y votos, y vuelve a bloquear
// (para probar y después dejar todo en cero antes de mandar los links reales)
app.post("/api/admin/reset-votos", requireAdmin, (req, res) => {
  const votes = readJSON(VOTES_FILE, {});
  votes.voters = []; votes.ballots = {}; votes.borradores = {}; votes.comentarios = {}; votes.locked = true;
  writeJSON(VOTES_FILE, votes);
  res.json({ ok: true });
});

// bloquear/desbloquear resultados (desbloquear = habilita la ceremonia real)
// abrir / cerrar la votación a mano (body: { abierta: true|false })
app.post("/api/admin/votacion", requireAdmin, (req, res) => {
  const votes = readJSON(VOTES_FILE, {});
  votes.votacion = req.body && req.body.abierta ? "abierta" : "cerrada";
  writeJSON(VOTES_FILE, votes);
  res.json({ ok: true, votacion: votes.votacion, abierta: !votacionCerrada(votes, currentEdition(readContent()) || {}) });
});

app.post("/api/admin/lock", requireAdmin, (req, res) => {
  const votes = readJSON(VOTES_FILE, {});
  votes.locked = !!(req.body && req.body.locked);
  writeJSON(VOTES_FILE, votes);
  res.json({ ok: true, locked: votes.locked });
});

// espacio en disco del server (dónde viven las fotos y videos) y cuánto ocupan
app.get("/api/admin/disco", requireAdmin, (req, res) => {
  const imgDir = path.join(ROOT, "public", "img");
  let st;
  try { st = fs.statfsSync(imgDir); } catch (e) { return res.status(500).json({ error: "No se pudo leer el disco: " + e.message }); }
  const total = st.blocks * st.bsize, libre = st.bavail * st.bsize;
  let fotos = 0, archivos = 0;
  const recorrer = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) recorrer(p);
      else { try { fotos += fs.statSync(p).size; archivos++; } catch {} }
    }
  };
  try { recorrer(imgDir); } catch {}
  const content = readContent();
  const galeria = ((content.gallery && content.gallery.fotos) || []).length;
  res.json({ total, libre, usado: total - libre, fotos, archivos, galeria });
});

// cambiar clave admin
app.post("/api/admin/key", requireAdmin, (req, res) => {
  const votes = readJSON(VOTES_FILE, {});
  const nk = (req.body && req.body.newKey || "").trim();
  if (nk.length < 4) return res.status(400).json({ error: "clave muy corta" });
  votes.adminKey = nk;
  writeJSON(VOTES_FILE, votes);
  res.json({ ok: true });
});

// "Neus", "Neus & Gino", "Neus, Gino & Bauti"
const joinNames = (names) => names.length <= 1 ? (names[0] || "—") : names.slice(0, -1).join(", ") + " & " + names[names.length - 1];

// calcula el conteo por categoría (de la edición en curso).
// Empate en el primer puesto → ganan TODOS los empatados (idem segundo puesto).
// ballotsOverride: para el modo prueba (votos simulados, no toca los reales).
function computeResults(ballotsOverride) {
  const votes = readJSON(VOTES_FILE, {});
  const content = readContent();
  const ed = currentEdition(content) || { categorias: [] };
  const memberName = (id) => (content.members || []).find((m) => m.id === id)?.nombre || id;
  const ballots = Object.values(ballotsOverride || votes.ballots || {});
  // los premios "dato" no se votan → no entran al conteo/ceremonia
  return (ed.categorias || []).filter((cat) => !cat.dato).map((cat) => {
    const counts = {};
    for (const b of ballots) {
      const pick = b[cat.id];
      if (pick) counts[pick] = (counts[pick] || 0) + 1;
    }
    const ranked = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    const topN = ranked.length ? ranked[0][1] : 0;
    const firsts = ranked.filter(([, n]) => n === topN).map(([id]) => id);
    const rest = ranked.filter(([, n]) => n < topN);
    const secondN = rest.length ? rest[0][1] : 0;
    const seconds = rest.filter(([, n]) => n === secondN).map(([id]) => id);
    const rest3 = rest.filter(([, n]) => n < secondN);
    const thirdN = rest3.length ? rest3[0][1] : 0;
    const thirds = rest3.filter(([, n]) => n === thirdN).map(([id]) => id);
    // los ternados de la pantalla: los más votados, siempre incluyendo a todos los ganadores
    const nominadosIds = ranked.map(([id]) => id).slice(0, Math.max(4, firsts.length));
    return {
      id: cat.id, categoria: cat.nombre, emoji: cat.emoji, mayor: !!cat.mayor,
      nominados: nominadosIds.map(memberName),
      primero: joinNames(firsts.map(memberName)),
      segundo: joinNames(seconds.map(memberName)),
      tercero: joinNames(thirds.map(memberName)),
      empate: firsts.length > 1,
      // ids de integrantes (la presentación los busca por id, no por nombre)
      nominadosIds, primeroIds: firsts, segundoIds: seconds, terceroIds: thirds,
      votos: counts, // { idIntegrante: cantidad } (la ceremonia los muestra con la tecla F)
      detalle: ranked.map(([id, n]) => ({ nombre: memberName(id), votos: n, ganador: n === topN })),
    };
  });
}

// Los resultados son SECRETOS hasta la ceremonia: ni el host los puede ver.
// Lo único que el panel puede saber es si hay empate en el 1° puesto de alguna
// categoría: en cuál y cuántos empatan, nunca quiénes.
app.get("/api/admin/empates", requireAdmin, (req, res) => {
  const votes = readJSON(VOTES_FILE, {});
  const r = computeResults();
  res.json({
    votaron: Object.keys(votes.ballots || {}).length,
    total: (votes.voters || []).length,
    empates: r.filter((x) => x.empate).map((x) => ({ categoria: x.categoria, emoji: x.emoji, mayor: x.mayor, empatados: x.primeroIds.length })),
    // cuántos integrantes tienen al menos un 1° puesto (votado o por datos; un empate cuenta). Nunca quiénes.
    ...(() => {
      const content = readContent();
      const ed = currentEdition(content) || { categorias: [] };
      const con = new Set();
      r.forEach((x) => x.primeroIds.forEach((id) => con.add(id)));
      (ed.categorias || []).forEach((c) => c.dato && c.datoPodio && (c.datoPodio.ganadores || []).forEach((id) => con.add(id)));
      const ids = (content.members || []).map((m) => m.id);
      const conPremio = ids.filter((id) => con.has(id)).length;
      // solo lo consulta el asistente a pedido del host (no se muestra en el panel)
      const sinPremioNombres = (content.members || []).filter((m) => !con.has(m.id)).map((m) => m.nombre);
      return { integrantes: ids.length, conPremio, sinPremio: ids.length - conPremio, sinPremioNombres };
    })(),
  });
});

// ---------- DESEMPATE EN VIVO (durante la ceremonia) ----------
// El host aprieta H en un premio empatado: se abre una votación SOLO entre los
// empatados. Votan todos menos los empatados, desde el celular (QR). Es anónimo:
// se guarda quién ya votó (para que no repita) y aparte cuántos votos tiene cada uno.
// El resultado solo se entrega al cerrar.
function desempatePublico(votes, content, token) {
  const d = votes.desempate;
  const members = content.members || [];
  const byId = Object.fromEntries(members.map((m) => [m.id, m]));
  if (!d || !d.abierto) return { abierto: false };
  const elegibles = (votes.voters || []).filter((v) => d.elegibles.includes(v.id));
  const yo = token ? elegibles.find((v) => v.token === token) : null;
  return {
    abierto: true, ronda: d.ronda, premio: d.premio,
    candidatos: d.candidatos.map((id) => ({ id, nombre: (byId[id] || {}).nombre || id, apodo: String((byId[id] || {}).apodo || "").split(",")[0].trim(), foto: (byId[id] || {}).foto || "" })),
    votaron: Object.keys(d.yaVotaron).length, total: elegibles.length,
    // para el que entra sin su link: elige su nombre (solo los que pueden votar y todavía no votaron)
    nombres: elegibles.map((v) => ({ id: v.id, nombre: v.name, voto: !!d.yaVotaron[v.id] })),
    yo: yo ? { id: yo.id, nombre: yo.name, voto: !!d.yaVotaron[yo.id] } : null,
    tokenInvalido: !!token && !yo && !(votes.voters || []).some((v) => v.token === token) ? true : undefined,
    soyEmpatado: !!token && !yo && (votes.voters || []).some((v) => v.token === token) ? true : undefined,
  };
}
app.get("/api/desempate", (req, res) => {
  res.json(desempatePublico(readJSON(VOTES_FILE, {}), readContent(), String(req.query.t || "")));
});
app.post("/api/desempate/votar", (req, res) => {
  const votes = readJSON(VOTES_FILE, {});
  const d = votes.desempate;
  if (!d || !d.abierto) return res.status(409).json({ error: "El desempate ya cerró" });
  const { t, voterId, id } = req.body || {};
  const voter = (votes.voters || []).find((v) => (t && v.token === t) || (!t && voterId && v.id === voterId));
  if (!voter) return res.status(404).json({ error: "No te encontré en la lista" });
  if (!d.elegibles.includes(voter.id)) return res.status(403).json({ error: "Estás en el empate: esta no la votás vos 😉" });
  if (d.yaVotaron[voter.id]) return res.status(409).json({ error: "Ya votaste" });
  if (!d.candidatos.includes(id)) return res.status(400).json({ error: "Opción inválida" });
  d.yaVotaron[voter.id] = true;
  d.conteo[id] = (d.conteo[id] || 0) + 1;
  writeJSON(VOTES_FILE, votes);
  res.json({ ok: true });
});
// QR con el link del desempate (el dominio sale del pedido: sirve en local y online)
app.get("/api/desempate/qr.svg", async (req, res) => {
  const proto = req.get("x-forwarded-proto") || req.protocol;
  const host = req.get("x-forwarded-host") || req.get("host");
  const url = String(req.query.u || `${proto}://${host}/desempate.html`);
  const svg = await QRCode.toString(url, { type: "svg", margin: 1, color: { dark: "#0a1315", light: "#ffffff" } });
  res.type("image/svg+xml").set("Cache-Control", "no-store").send(svg);
});
app.post("/api/admin/desempate/abrir", requireAdmin, (req, res) => {
  const votes = readJSON(VOTES_FILE, {});
  const members = readContent().members || [];
  const ids = new Set(members.map((m) => m.id));
  const candidatos = [...new Set(((req.body && req.body.candidatos) || []).filter((id) => ids.has(id)))];
  if (candidatos.length < 2) return res.status(400).json({ error: "Hacen falta al menos 2 empatados" });
  // quién es cada votante: por el integrante guardado o, si no lo tiene (votantes viejos), por el nombre
  const elegibles = (votes.voters || []).filter((v) => { const m = miembroDeVotante(v, members); return !(m && candidatos.includes(m.id)); }).map((v) => v.id);
  const prev = votes.desempate;
  // si la presentación se recargó (o se volvió a apretar H) con el mismo desempate, se RETOMA:
  // no se pierden los votos que ya entraron. Para empezar de cero: Esc (cancela) y H.
  const mismo = prev && !prev.cancelado && !!prev.demo === !!(votes.demo && votes.demo.on) && prev.premio === String((req.body && req.body.premio) || "") &&
    prev.candidatos.length === candidatos.length && prev.candidatos.every((id) => candidatos.includes(id));
  if (mismo && prev.abierto) return res.json({ ok: true, retomado: true, total: prev.elegibles.length, votaron: Object.keys(prev.yaVotaron || {}).length });
  if (mismo && prev.resultado && !(req.body && req.body.nuevaRonda)) return res.json({ ok: true, cerrado: true, total: prev.elegibles.length, resultado: prev.resultado });
  votes.desempate = {
    demo: !!(votes.demo && votes.demo.on),
    abierto: true, premio: String((req.body && req.body.premio) || ""), candidatos, elegibles,
    ronda: prev && prev.premio === req.body.premio ? (prev.ronda || 1) + 1 : 1,
    yaVotaron: {}, conteo: {}, abiertoEn: new Date().toISOString(),
  };
  writeJSON(VOTES_FILE, votes);
  res.json({ ok: true, total: elegibles.length });
});
app.get("/api/admin/desempate", requireAdmin, (req, res) => {
  const d = readJSON(VOTES_FILE, {}).desempate;
  if (!d) return res.json({ abierto: false });
  res.json({ abierto: !!d.abierto, premio: d.premio, votaron: Object.keys(d.yaVotaron || {}).length, total: (d.elegibles || []).length,
    ...(d.abierto ? {} : { resultado: d.resultado || null }) });
});
app.post("/api/admin/desempate/cerrar", requireAdmin, (req, res) => {
  const votes = readJSON(VOTES_FILE, {});
  const d = votes.desempate;
  if (!d) return res.status(404).json({ error: "No hay desempate" });
  if (d.abierto) {
    const max = Math.max(0, ...d.candidatos.map((id) => d.conteo[id] || 0));
    const ganadores = max > 0 ? d.candidatos.filter((id) => (d.conteo[id] || 0) === max) : d.candidatos.slice();
    const perdedores = d.candidatos.filter((id) => !ganadores.includes(id));
    d.abierto = false;
    d.resultado = { ganadores, perdedores, votos: d.candidatos.map((id) => d.conteo[id] || 0), votaron: Object.keys(d.yaVotaron).length };
    writeJSON(VOTES_FILE, votes);
  }
  res.json({ ok: true, resultado: d.resultado });
});
app.post("/api/admin/desempate/cancelar", requireAdmin, (req, res) => {
  const votes = readJSON(VOTES_FILE, {});
  if (votes.desempate) { votes.desempate.abierto = false; votes.desempate.cancelado = true; writeJSON(VOTES_FILE, votes); }
  res.json({ ok: true });
});

// ---------- PRESENTACIÓN: "¿Qué pasó este año?" (collages de cada mes) ----------
// Guarda SOLO el armado de los meses (y sus títulos) sobre el contenido actual,
// sin pisar el resto (galería, votos, etc.).
// body: { year, recap: { ENE: { layout, items:[...] }, ... }, titulos: { ENE: "..." } }
app.put("/api/admin/recap", requireAdmin, (req, res) => {
  const content = readContent();
  const year = String((req.body && req.body.year) || content.event.currentYear);
  const ed = content.editions[year];
  if (!ed) return res.status(404).json({ error: "edición inexistente" });
  const recap = (req.body && req.body.recap) || {};
  ed.recap = recap;
  const titulos = (req.body && req.body.titulos) || {};
  ed.meses = Array.isArray(ed.meses) ? ed.meses : [];
  for (const [mes, titulo] of Object.entries(titulos)) {
    const m = ed.meses.find((x) => x.mes === mes);
    if (m) m.titulo = String(titulo || "");
    else if (titulo) ed.meses.push({ mes, titulo: String(titulo), desc: "" });
  }
  ed.meses.sort((a, b) => (MES_ORDER[a.mes] ?? 99) - (MES_ORDER[b.mes] ?? 99));
  writeJSON(CONTENT_FILE, content);
  res.json({ ok: true });
});

// ---------- MODO PRUEBA DE CEREMONIA ----------
// Simula una votación al azar (cada integrante vota en cada categoría) y habilita
// el botón ▶ en el sitio sin esperar la fecha ni tocar los votos reales.
function demoBallots() {
  const content = readContent();
  const ed = currentEdition(content) || { categorias: [] };
  const members = content.members || [];
  const ballots = {};
  members.forEach((v) => { ballots["demo-" + v.id] = {}; });
  // votos inventados al azar (NO son los reales). Para poder ensayar el desempate,
  // siempre hay empates: el 1° y el 3° premio votado con 2 empatados y el 2° con 3.
  const votados = (ed.categorias || []).filter((c) => !c.dato);
  const quiero = {};
  if (votados[0]) quiero[votados[0].id] = 2;
  if (votados[1]) quiero[votados[1].id] = 3;
  if (votados[2]) quiero[votados[2].id] = 2;
  const sortear = () => Object.fromEntries(members.map((v) => {
    const otros = members.filter((m) => m.id !== v.id);
    return [v.id, otros[Math.floor(Math.random() * otros.length)].id];
  }));
  const empatanArriba = (votos) => {
    const n = {}; Object.values(votos).forEach((id) => { n[id] = (n[id] || 0) + 1; });
    const max = Math.max(...Object.values(n));
    return Object.values(n).filter((x) => x === max).length;
  };
  for (const cat of votados) {
    let votos = sortear();
    const k = quiero[cat.id];
    for (let i = 0; k && i < 20000 && empatanArriba(votos) !== k; i++) votos = sortear();
    for (const [vid, id] of Object.entries(votos)) ballots["demo-" + vid][cat.id] = id;
  }
  return ballots;
}
// estado público: el sitio lo consulta para mostrar el botón en modo prueba
app.get("/api/ceremonia/estado", (req, res) => {
  const votes = readJSON(VOTES_FILE, {});
  res.json({ demo: !!(votes.demo && votes.demo.on), habilitada: votes.locked === false });
});
app.get("/api/admin/demo", requireAdmin, (req, res) => {
  const votes = readJSON(VOTES_FILE, {});
  const on = !!(votes.demo && votes.demo.on);
  res.json({ demo: on, results: on ? computeResults(votes.demo.ballots) : [] });
});
// body: { on: true|false, regenerar?: true }
app.post("/api/admin/demo", requireAdmin, (req, res) => {
  const votes = readJSON(VOTES_FILE, {});
  const on = !!(req.body && req.body.on);
  const prev = votes.demo || {};
  const ballots = on && (req.body.regenerar || !prev.ballots || !prev.on) ? demoBallots() : prev.ballots;
  votes.demo = { on, ballots: on ? ballots : null };
  // el desempate del ensayo no queda guardado para la noche real
  if (votes.desempate && votes.desempate.demo) delete votes.desempate;
  writeJSON(VOTES_FILE, votes);
  res.json({ ok: true, demo: on, results: on ? computeResults(ballots) : [] });
});

// ceremonia pública: solo si está DESBLOQUEADO (la noche del evento)
app.get("/api/ceremony", (req, res) => {
  const votes = readJSON(VOTES_FILE, {});
  if (votes.locked) return res.status(403).json({ error: "locked" });
  // respeta el orden de las categorías (el organizador lo define en el panel)
  const r = computeResults().map(({ detalle, ...rest }) => rest);
  res.json(r);
});

// PREMIOS: mismo formato que el array de la presentación (ceremonia.html).
// { nombre, desc, nominados:[...], ganador, segundo, nota, mayor }
// Solo disponible cuando el organizador desbloqueó (si no, la presentación usa su ejemplo),
// o en MODO PRUEBA (con los votos simulados).
// Empate: ganador = "m1+m5" (el sitio arma ese integrante combinado) y cancionDe =
// uno de los empatados al azar (suena su canción y se muestra su foto).
app.get("/api/premios", (req, res) => {
  const votes = readJSON(VOTES_FILE, {});
  const demo = votes.demo && votes.demo.on;
  if (votes.locked && !demo) return res.status(403).json({ error: "locked" });
  const content = readContent();
  const ed = currentEdition(content) || { categorias: [] };
  const rnd = (ids) => ids[Math.floor(Math.random() * ids.length)] || "";
  const podio = (cat, g, s, t, votos) => ({
    nombre: cat.nombre,
    desc: cat.descCeremonia || cat.desc || "", // texto pensado para la ceremonia (el otro es para votar)
    nominados: [],
    ganador: g.join("+"), segundo: s.join("+"), tercero: t.join("+"),
    ganadores: g, segundos: s, terceros: t,
    cancionDe: rnd(g),
    nota: "",
    ...(votos ? { votos } : {}),
    ...(cat.mayor ? { mayor: true } : {}),
    ...(cat.dato ? { dato: true } : {}),
  });
  const votados = computeResults(demo ? votes.demo.ballots : undefined);
  // comentarios anónimos de cada categoría, mezclados (en modo prueba: de ejemplo)
  const DEMO_COM = ["Se lo merecía hace años", "Ni lo dudé, fue el más claro de todos", "Polémico pero justo",
    "Este año la rompió", "Que alguien le avise que lo votamos", "Sin palabras", "El grupo habló", "Merecidísimo 🐺"];
  const mezclar = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
  // los de quienes votaron al ganador van primero y destacados (sin decir quién los escribió)
  const comentariosDe = (catId, ganadoresIds = []) => {
    if (demo) return mezclar(DEMO_COM).slice(0, 5 + Math.floor(Math.random() * 4)).map((texto, k) => ({ texto, destacado: k < 3 }));
    const ballots = votes.ballots || {};
    const lista = Object.entries(votes.comentarios || {})
      .filter(([, c]) => c && c[catId])
      .map(([token, c]) => ({ texto: c[catId], destacado: ganadoresIds.includes((ballots[token] || {})[catId]) }));
    return [...mezclar(lista.filter((c) => c.destacado)), ...mezclar(lista.filter((c) => !c.destacado))];
  };
  const premios = [];
  for (const cat of ed.categorias || []) {
    if (cat.dato) {
      // premio por DATOS: el podio lo carga el organizador (Panel → Resultados); sin podio, no sale
      const d = cat.datoPodio || {};
      const pistas = (d.pistas || []).filter((x) => String(x).trim());
      // tabla opcional (ranking completo con el desempate marcado): agrega una pantalla tras el podio
      if ((d.ganadores || []).length) premios.push({
        ...podio(cat, d.ganadores, d.segundos || [], d.terceros || []),
        ...(Array.isArray(d.tabla) && d.tabla.length ? { tabla: d.tabla, tablaNota: d.tablaNota || "" } : {}),
        ...(pistas.length ? { pistas } : {}),
        comentarios: comentariosDe(cat.id),
      });
      continue;
    }
    const r = votados.find((x) => x.id === cat.id);
    if (r) premios.push({ ...podio(cat, r.primeroIds, r.segundoIds, r.terceroIds, r.votos), comentarios: comentariosDe(cat.id, r.primeroIds) });
  }
  // Orden del panel, pero el premio mayor SIEMPRE cierra la ceremonia:
  // la presentación arma el palmarés en el anteúltimo y el final en el último.
  premios.sort((a, b) => (a.mayor ? 1 : 0) - (b.mayor ? 1 : 0));
  res.json(premios);
});

// --- Servir el sitio compilado (solo en modo producción: node server --serve) ---
if (SERVE) {
  const DIST = path.join(ROOT, "dist");
  if (fs.existsSync(DIST)) app.use(express.static(DIST));
  else console.warn("⚠️  No existe dist/. Corré 'npm run build' antes de 'npm start'.");
  // public/ se sirve en vivo: fotos (subidas + timeline), modelo 3D y ceremonia.html
  app.use(express.static(path.join(ROOT, "public")));
}

app.listen(PORT, () => {
  if (SERVE) console.log(`🐺 Aullame (sitio + API) en http://localhost:${PORT}`);
  else console.log(`🐺 Aullame API en http://localhost:${PORT}`);
});
