import "./style.css";
import "./admin.css";
import { editionYears, currentEdition } from "./migrate.js";
import { MESES, NOMBRES, YT_DEMO, datosMes, fotosDelMes, fotoAItem, autoItems, youtubeId } from "./presentacion/recap.js";
import { LAYOUTS } from "./presentacion/collages.js";

const root = document.getElementById("admin-root");
const state = {
  key: localStorage.getItem("aullame_key") || "",
  content: null,
  voteState: null,
  results: null,
  tab: "general",
};

const H = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const uid = (p) => p + Math.random().toString(36).slice(2, 7);

async function api(path, opts = {}) {
  const headers = { "x-admin-key": state.key, ...(opts.headers || {}) };
  if (opts.body && !(opts.body instanceof FormData)) headers["Content-Type"] = "application/json";
  return fetch(path, { ...opts, headers });
}
const saveContent = () => api("/api/content", { method: "PUT", body: JSON.stringify(state.content) });

async function uploadFiles(fileList) {
  const fd = new FormData();
  [...fileList].forEach((f) => fd.append("files", f));
  const r = await api("/api/upload", { method: "POST", body: fd });
  if (!r.ok) throw new Error("Error al subir imágenes");
  return (await r.json()).urls;
}
async function uploadGallery(fileList, dir) {
  const fd = new FormData();
  [...fileList].forEach((f) => fd.append("files", f));
  const r = await api(`/api/upload-gallery?dir=${encodeURIComponent(dir)}`, { method: "POST", body: fd });
  if (!r.ok) throw new Error("Error al subir");
  return (await r.json()).entries;
}

// ---------------- LOGIN ----------------
function renderLogin(err) {
  root.innerHTML = `
    <div class="adm-login">
      <div class="adm-login__box">
        <div class="adm-kicker">AULLAME AWARDS</div>
        <h1>Panel de edición</h1>
        <p class="adm-muted">Ingresá la clave de organizador.</p>
        <input id="key" type="password" placeholder="Clave" value="${H(state.key)}" />
        ${err ? `<p class="adm-error">${H(err)}</p>` : ""}
        <button id="enter">Entrar</button>
      </div>
    </div>`;
  const enter = () => tryLogin(document.getElementById("key").value.trim());
  document.getElementById("enter").onclick = enter;
  document.getElementById("key").addEventListener("keydown", (e) => e.key === "Enter" && enter());
}
async function tryLogin(key) {
  state.key = key;
  const r = await api("/api/admin/state");
  if (!r.ok) return renderLogin("Clave incorrecta o servidor apagado.");
  localStorage.setItem("aullame_key", key);
  await loadAll();
  if (state.tab.startsWith("y:") && !state.content.editions[state.tab.slice(2)]) state.tab = "general";
  renderApp();
}
async function loadAll() {
  state.content = await (await fetch("/api/content")).json();
  state.voteState = await (await api("/api/admin/state")).json();
}

// ---------------- APP SHELL ----------------
function renderApp() {
  const c = state.content;
  const years = editionYears(c);
  root.innerHTML = `
    <header class="adm-top">
      <div class="adm-brand">🐺 <b>Aullame</b></div>
      <nav class="adm-tabs">
        ${tabBtn("general", "General")}
        ${years.map((y) => tabBtn("y:" + y, y + (y === c.event.currentYear ? " ●" : ""))).join("")}
        <button class="adm-add" id="add-year">+ Año</button>
        <span class="adm-tabsep"></span>
        ${tabBtn("presentacion", "Presentación")}
        ${tabBtn("votantes", "Votantes")}
        ${tabBtn("resultados", "Resultados")}
        ${tabBtn("ajustes", "Ajustes")}
      </nav>
      <a class="adm-view" href="/" target="_blank">Ver sitio ↗</a>
    </header>
    <main class="adm-main" id="adm-main"></main>
    <div class="adm-toast" id="toast" hidden></div>`;
  root.querySelectorAll("[data-tab]").forEach((b) => (b.onclick = () => { state.tab = b.dataset.tab; renderApp(); }));
  document.getElementById("add-year").onclick = addYear;
  const main = document.getElementById("adm-main");
  if (state.tab === "general") tabGeneral(main);
  else if (state.tab.startsWith("y:")) tabYear(main, state.tab.slice(2));
  else ({ presentacion: tabPresentacion, votantes: tabVotantes, resultados: tabResultados, ajustes: tabAjustes }[state.tab])(main);
}
const tabBtn = (id, label) => `<button data-tab="${id}" class="${state.tab === id ? "on" : ""}">${label}</button>`;

function toast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg; t.hidden = false; t.classList.add("show");
  setTimeout(() => { t.classList.remove("show"); setTimeout(() => (t.hidden = true), 300); }, 2000);
}

function addYear() {
  const y = prompt("¿Qué año querés agregar? (ej: 2027)");
  const year = Number(y);
  if (!/^\d{4}$/.test(String(year))) return;
  const c = state.content;
  if (c.editions[year]) { state.tab = "y:" + year; return renderApp(); }
  const cur = c.editions[String(c.event.currentYear)];
  c.editions[year] = {
    anio: year, edicion: "", ceremonyDate: "",
    finalizada: year < c.event.currentYear,
    categorias: cur ? JSON.parse(JSON.stringify(cur.categorias)) : [],
    ganadores: [], aullameDelAnio: { ganador: "", foto: "", frase: "" }, meses: [],
  };
  saveContent();
  state.tab = "y:" + year; renderApp();
}

// ---------------- TAB: GENERAL ----------------
function tabGeneral(main) {
  const c = state.content;
  const years = editionYears(c);
  const cur = c.editions[String(c.event.currentYear)] || { edicion: "", ceremonyDate: "" };
  main.innerHTML = `
    <section class="adm-sec">
      <h2>Evento</h2>
      <div class="adm-grid2">
        <label>Edición en curso (año)
          <select id="cur-year">${years.map((y) => `<option value="${y}" ${y === c.event.currentYear ? "selected" : ""}>${y}</option>`).join("")}</select>
        </label>
        <label>Nombre de la edición en curso<input id="cur-edicion" value="${H(cur.edicion)}" placeholder="ej: II Edición" /></label>
      </div>
      <div class="adm-grid2">
        <label>Fecha y hora del evento (edición en curso)<input id="cur-fecha" type="datetime-local" value="${toLocalInput(cur.ceremonyDate)}" /></label>
        <label>Cierre de la votación <span class="adm-muted">(vacío = 00:00 del día del evento)</span><input id="cur-cierre" type="datetime-local" value="${toLocalInput(cur.cierreVotacion)}" /></label>
      </div>
      <label class="adm-logo">Logo (ícono del sitio)
        <div class="adm-logo__row">
          <div class="adm-logo__prev">${c.event?.logo ? `<img src="${H(c.event.logo)}">` : "🐺"}</div>
          <button class="adm-up" data-up="logo">Subir logo</button>
          ${c.event?.logo ? `<button class="adm-del" data-dellogo>Quitar</button>` : ""}
        </div>
      </label>
    </section>

    <section class="adm-sec">
      <h2>Integrantes <button class="adm-add" data-add="member">+ Agregar</button></h2>
      <div id="members">${c.members.map(memberRow).join("")}</div>
    </section>

    <div class="adm-savebar">
      <button class="adm-save" id="save">💾 Guardar</button>
      <span class="adm-muted">Los cambios se ven en el sitio al recargar.</span>
    </div>`;

  const bind = (id, setter) => { const el = document.getElementById(id); if (el) el.oninput = () => setter(el.value); };
  document.getElementById("cur-year").onchange = (e) => { c.event.currentYear = Number(e.target.value); renderApp(); };
  bind("cur-edicion", (v) => { if (c.editions[String(c.event.currentYear)]) c.editions[String(c.event.currentYear)].edicion = v; });
  bind("cur-fecha", (v) => { if (c.editions[String(c.event.currentYear)]) c.editions[String(c.event.currentYear)].ceremonyDate = fromLocalInput(v); });
  bind("cur-cierre", (v) => { if (c.editions[String(c.event.currentYear)]) c.editions[String(c.event.currentYear)].cierreVotacion = fromLocalInput(v); });

  main.querySelector("[data-up='logo']").onclick = () => pickFiles(false, async (files) => {
    const [url] = await uploadFiles(files); c.event.logo = url; renderApp();
  });
  const dl = main.querySelector("[data-dellogo]"); if (dl) dl.onclick = () => { c.event.logo = ""; renderApp(); };

  main.querySelectorAll("[data-mid]").forEach((card) => {
    const m = c.members.find((x) => x.id === card.dataset.mid);
    card.querySelectorAll("[data-f]").forEach((el) => (el.oninput = () => (m[el.dataset.f] = el.value)));
    card.querySelector("[data-upmember]").onclick = () => pickFiles(false, async (files) => {
      const [url] = await uploadFiles(files); m.foto = url; renderApp();
    });
    card.querySelector("[data-delmember]").onclick = () => { c.members = c.members.filter((x) => x !== m); renderApp(); };
    // canción del integrante (se guarda al toque, así no se pierde la subida)
    card.querySelector("[data-upsong]").onclick = () => pickFiles(false, async (files) => {
      toast("⏳ Subiendo canción…");
      const [url] = await uploadFiles(files);
      m.cancion = url; m.cancionNombre = files[0].name.replace(/.[a-z0-9]+$/i, "");
      m.cancionInicio = 0; m.cancionFin = SONG_SECS;
      toast((await saveContent()).ok ? "✅ Canción guardada" : "❌ Error al guardar");
      renderApp();
    }, "audio/*");
    if (m.cancion) bindSong(card, m);
    const sd = card.querySelector("[data-songdel]");
    if (sd) sd.onclick = async () => {
      if (!confirm("¿Quitar la canción de " + (m.nombre || "este integrante") + "?")) return;
      m.cancion = ""; m.cancionNombre = ""; m.cancionInicio = 0; m.cancionFin = 0;
      await saveContent(); renderApp();
    };
  });
  main.querySelector("[data-add='member']").onclick = () => { c.members.push({ id: uid("m"), nombre: "Nuevo", apodo: "", foto: "", desc: "" }); renderApp(); };
  document.getElementById("save").onclick = async () => toast((await saveContent()).ok ? "✅ Guardado" : "❌ Error");
}

// ---------------- TAB: AÑO (edición) ----------------
function tabYear(main, yearStr) {
  const c = state.content;
  const ed = c.editions[yearStr];
  if (!ed) { state.tab = "general"; return renderApp(); }
  const esCurso = Number(yearStr) === c.event.currentYear;

  main.innerHTML = `
    <section class="adm-sec">
      <h2>Edición ${yearStr} ${esCurso ? '<span class="adm-badge">en curso</span>' : ""}</h2>
      <div class="adm-grid2">
        <label>Nombre de la edición<input data-ed="edicion" value="${H(ed.edicion)}" placeholder="ej: I Edición" /></label>
        <label>Fecha del evento<input data-ed="ceremonyDate" type="datetime-local" value="${toLocalInput(ed.ceremonyDate)}" /></label>
      </div>
      <label class="adm-check adm-fin"><input type="checkbox" id="ed-fin" ${ed.finalizada ? "checked" : ""}/> Edición terminada (muestra los ganadores)</label>
    </section>

    <section class="adm-sec">
      <h2>Categorías <button class="adm-add" data-add="cat">+ Agregar</button></h2>
      <div id="cats">${(ed.categorias || []).map(catRow).join("")}</div>
    </section>

    ${ed.finalizada ? `
    <section class="adm-sec">
      <h2>Ganadores</h2>
      <div class="adm-grid2">
        <label>Aullame del Año<input data-aull="ganador" value="${H(ed.aullameDelAnio?.ganador || "")}" /></label>
        <label>Frase<input data-aull="frase" value="${H(ed.aullameDelAnio?.frase || "")}" /></label>
      </div>
      <div id="gans">${(ed.ganadores || []).map(ganRow).join("")}</div>
      <button class="adm-add" data-add="gan">+ Agregar ganador</button>
    </section>` : `
    <section class="adm-sec">
      <p class="adm-muted">Los ganadores salen de la votación. Cuando termine la ceremonia, marcá <b>"Edición terminada"</b> para cargarlos acá.</p>
    </section>`}

    <section class="adm-sec">
      <h2>Recuerdos ${yearStr} — títulos de los meses</h2>
      <p class="adm-muted">Las fotos se suben y gestionan en la <a class="adm-view" href="/galeria.html" target="_blank">Galería</a>. Acá solo ponés el título/descripción de cada mes (aparecen en la timeline del año).</p>
      <div id="months">${(ed.meses || []).map(mesMetaRow).join("")}</div>
      <button class="adm-add" data-add="month">+ Agregar mes</button>
    </section>

    <div class="adm-savebar">
      <button class="adm-save" id="save">💾 Guardar</button>
      ${esCurso ? "" : `<button class="adm-del" id="del-edition">Eliminar edición ${yearStr}</button>`}
    </div>`;

  // meta de la edición
  main.querySelectorAll("[data-ed]").forEach((el) => (el.oninput = () =>
    (ed[el.dataset.ed] = el.dataset.ed === "ceremonyDate" ? fromLocalInput(el.value) : el.value)));
  document.getElementById("ed-fin").onchange = (e) => { ed.finalizada = e.target.checked; renderApp(); };

  // categorías (con reordenamiento por arrastre)
  if (!ed.categorias) ed.categorias = [];
  main.querySelectorAll("#cats [data-cid]").forEach((row, i) => {
    const cat = ed.categorias.find((x) => x.id === row.dataset.cid);
    row.querySelectorAll("[data-f]").forEach((el) => {
      if (el.type === "checkbox") el.onchange = () => { cat[el.dataset.f] = el.checked; renderApp(); };
      else el.oninput = () => (cat[el.dataset.f] = el.value);
    });
    row.querySelector("[data-delcat]").onclick = () => { ed.categorias = ed.categorias.filter((x) => x !== cat); renderApp(); };

    // drag & drop: solo arranca desde el handle
    const handle = row.querySelector(".adm-drag");
    handle.addEventListener("mousedown", () => (row.draggable = true));
    row.querySelectorAll("input,textarea").forEach((el) => el.addEventListener("mousedown", () => (row.draggable = false)));
    row.addEventListener("dragstart", (e) => { e.dataTransfer.setData("text/plain", String(i)); row.classList.add("dragging"); });
    row.addEventListener("dragend", () => { row.draggable = false; row.classList.remove("dragging"); });
    row.addEventListener("dragover", (e) => e.preventDefault());
    row.addEventListener("drop", (e) => {
      e.preventDefault();
      const from = Number(e.dataTransfer.getData("text/plain"));
      if (Number.isNaN(from) || from === i) return;
      const arr = ed.categorias;
      const [moved] = arr.splice(from, 1);
      arr.splice(i, 0, moved);
      renderApp();
    });
  });

  // ganadores
  if (ed.finalizada) {
    if (!ed.aullameDelAnio) ed.aullameDelAnio = { ganador: "", foto: "", frase: "" };
    main.querySelectorAll("[data-aull]").forEach((el) => (el.oninput = () => (ed.aullameDelAnio[el.dataset.aull] = el.value)));
    if (!ed.ganadores) ed.ganadores = [];
    main.querySelectorAll("[data-gan]").forEach((row) => {
      const g = ed.ganadores[+row.dataset.gan];
      row.querySelectorAll("[data-f]").forEach((el) => (el.oninput = () => (g[el.dataset.f] = el.value)));
      row.querySelector("[data-delgan]").onclick = () => { ed.ganadores.splice(+row.dataset.gan, 1); renderApp(); };
    });
  }

  // recuerdos: solo metadatos de meses (título/descripción); las fotos van en la Galería
  if (!ed.meses) ed.meses = [];
  main.querySelectorAll("#months [data-mi]").forEach((row) => {
    const m = ed.meses[+row.dataset.mi];
    row.querySelectorAll("[data-f]").forEach((el) => (el.oninput = () => (m[el.dataset.f] = el.value)));
    row.querySelector("[data-delmonth]").onclick = () => { ed.meses.splice(+row.dataset.mi, 1); renderApp(); };
  });

  // add
  main.querySelectorAll("[data-add]").forEach((b) => (b.onclick = () => {
    if (b.dataset.add === "cat") ed.categorias.push({ id: uid("c"), nombre: "Nueva categoría", emoji: "🏆", desc: "", mayor: false, dato: false, nominados: [], imagen: "" });
    if (b.dataset.add === "gan") ed.ganadores.push({ categoria: "", ganador: "", foto: "" });
    if (b.dataset.add === "month") ed.meses.push({ mes: "ENE", titulo: "", desc: "" });
    renderApp();
  }));

  const del = document.getElementById("del-edition");
  if (del) del.onclick = () => {
    if (!confirm(`¿Eliminar la edición ${yearStr}? (no borra las fotos del disco)`)) return;
    delete c.editions[yearStr]; state.tab = "general"; saveContent(); renderApp();
  };

  document.getElementById("save").onclick = async () => toast((await saveContent()).ok ? "✅ Guardado" : "❌ Error");
}

// ---------------- row helpers ----------------
const memberRow = (m) => `
  <div class="adm-card" data-mid="${m.id}">
    <div class="adm-photo">${m.foto ? `<img src="${H(m.foto)}">` : "🐺"}</div>
    <div class="adm-fields">
      <input data-f="nombre" placeholder="Nombre" value="${H(m.nombre)}" />
      <input data-f="apodo" placeholder="Apodo" value="${H(m.apodo)}" />
      <textarea data-f="desc" placeholder="Descripción">${H(m.desc)}</textarea>
      <div class="adm-song ${m.cancion ? "has" : ""}">
        ${m.cancion ? `
          <div class="adm-song__head">🎵 <input class="adm-song__title" data-songname placeholder="Nombre que se ve en la ceremonia" value="${H(m.cancionNombre || "")}" />
            <button class="adm-del" data-songdel title="Quitar canción">✕</button></div>
          <audio class="adm-song__player" data-songaudio controls preload="metadata" src="${H(m.cancion)}"></audio>
          <div class="adm-song__range" data-songrange>
            <div class="adm-song__track"><div class="adm-song__sel" data-songsel></div></div>
            <input type="range" data-r="ini" min="0" max="600" step="0.5" value="${H(m.cancionInicio || 0)}" aria-label="Inicio" />
            <input type="range" data-r="fin" min="0" max="600" step="0.5" value="${H(songFin(m))}" aria-label="Final" />
          </div>
          <div class="adm-song__ctrl">
            <span class="adm-song__info" data-songinfo></span>
            <button class="adm-up" data-mark="ini" title="Usa el punto donde está el reproductor">⏱ Inicio acá</button>
            <button class="adm-up" data-mark="fin" title="Usa el punto donde está el reproductor">⏱ Final acá</button>
            <button class="adm-up adm-up--gold" data-songplay>▶ Probar tramo</button>
          </div>` : `<span class="adm-song__name">🎵 Sin canción (suena al ganar un premio)</span>`}
      </div>
    </div>
    <div class="adm-card__actions">
      <button class="adm-up" data-upmember>Foto</button>
      <button class="adm-up" data-upsong>Canción</button>
      <button class="adm-del" data-delmember>✕</button>
    </div>
  </div>`;

// reproduce un tramo de SONG_SECS segundos con fade in/out (mismo efecto que en la ceremonia)
const SONG_SECS = 10;
let previewAudio = null;
const songFin = (m) => (Number(m.cancionFin) > (Number(m.cancionInicio) || 0) ? Number(m.cancionFin) : (Number(m.cancionInicio) || 0) + SONG_SECS);
const mmss = (t) => { t = Math.max(0, Math.round(t)); return Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0"); };

// selector de tramo: dos manijas sobre la duración de la canción, autoguardado
function bindSong(card, m) {
  const audio = card.querySelector("[data-songaudio]");
  const ri = card.querySelector('[data-r="ini"]'), rf = card.querySelector('[data-r="fin"]');
  const sel = card.querySelector("[data-songsel]"), info = card.querySelector("[data-songinfo]");
  let dur = 0, t = 0;
  const pinta = () => {
    const max = dur || Number(ri.max) || 1;
    const a = Number(ri.value), b = Number(rf.value);
    sel.style.left = (a / max) * 100 + "%"; sel.style.width = Math.max(0, (b - a) / max) * 100 + "%";
    info.textContent = "Empieza " + mmss(a) + " · termina " + mmss(b) + " · suena " + Math.round(b - a) + " s";
  };
  const guardar = () => { clearTimeout(t); t = setTimeout(async () => toast((await saveContent()).ok ? "✅ Tramo guardado" : "❌ Error al guardar"), 700); };
  const set = (cual, v) => {
    v = Math.max(0, Math.min(dur || 600, Math.round(v * 2) / 2));
    if (cual === "ini") { ri.value = v; if (Number(rf.value) < v + 3) rf.value = Math.min(dur || 600, v + 3); }
    else { rf.value = v; if (Number(ri.value) > v - 3) ri.value = Math.max(0, v - 3); }
    m.cancionInicio = Number(ri.value); m.cancionFin = Number(rf.value);
    pinta(); guardar();
  };
  ri.oninput = () => set("ini", Number(ri.value));
  rf.oninput = () => set("fin", Number(rf.value));
  card.querySelectorAll("[data-mark]").forEach((b) => (b.onclick = () => set(b.dataset.mark, audio.currentTime || 0)));
  card.querySelector("[data-songplay]").onclick = () => { audio.pause(); playSongPreview(m.cancion, m.cancionInicio, songFin(m)); };
  const nm = card.querySelector("[data-songname]");
  nm.oninput = () => { m.cancionNombre = nm.value; guardar(); };
  audio.addEventListener("play", () => { if (previewAudio) { previewAudio.pause(); previewAudio = null; } });
  audio.addEventListener("loadedmetadata", () => {
    dur = Math.floor(audio.duration * 2) / 2; ri.max = rf.max = dur;
    if (Number(rf.value) > dur) rf.value = dur;
    pinta();
  });
  pinta();
}

function playSongPreview(src, start, fin) {
  if (previewAudio) { previewAudio.pause(); previewAudio = null; }
  const secs = Number(fin) > Number(start || 0) ? Number(fin) - Number(start || 0) : SONG_SECS;
  const a = new Audio(src);
  previewAudio = a;
  a.volume = 0;
  a.addEventListener("loadedmetadata", () => {
    a.currentTime = Math.min(Number(start) || 0, Math.max(0, a.duration - 1));
    a.play().catch(() => toast("❌ No se pudo reproducir"));
    const t0 = performance.now();
    (function fade() {
      if (previewAudio !== a) return;
      const t = (performance.now() - t0) / 1000;
      a.volume = Math.max(0, Math.min(1, t / 0.8, (secs - t) / 1.5));
      if (t < secs) requestAnimationFrame(fade); else { a.pause(); previewAudio = null; }
    })();
  });
}

const catRow = (c) => `
  <div class="adm-catrow ${c.dato ? "is-dato" : ""}" data-cid="${c.id}">
    <span class="adm-drag" title="Arrastrar para ordenar">⠿</span>
    <input class="adm-emoji" data-f="emoji" value="${H(c.emoji)}" />
    <div class="adm-catrow__main">
      <input data-f="nombre" placeholder="Categoría" value="${H(c.nombre)}" />
      <textarea class="adm-catdesc" data-f="desc" placeholder="Descripción (se ve en la votación)" rows="1">${H(c.desc)}</textarea>
      <textarea class="adm-catdesc adm-catdesc--cer" data-f="descCeremonia" placeholder="Texto para la ceremonia (si está vacío, usa la descripción)" rows="1">${H(c.descCeremonia || "")}</textarea>
    </div>
    <div class="adm-catrow__flags">
      ${c.mayor ? `<span class="adm-badge adm-badge--mayor" title="El premio mayor siempre es el Aullame del Año">⭐ MAYOR</span>`
                : `<label class="adm-check"><input type="checkbox" data-f="dato" ${c.dato ? "checked" : ""}/> Dato (sin votación)</label>`}
      <button class="adm-del" data-delcat>✕</button>
    </div>
  </div>`;

const ganRow = (g, i) => `
  <div class="adm-row" data-gan="${i}">
    <input data-f="categoria" placeholder="Categoría" value="${H(g.categoria)}" />
    <input data-f="ganador" placeholder="Ganador" value="${H(g.ganador)}" />
    <button class="adm-del" data-delgan>✕</button>
  </div>`;

const mesMetaRow = (m, i) => `
  <div class="adm-row" data-mi="${i}">
    <input class="adm-mes" data-f="mes" value="${H(m.mes)}" />
    <input data-f="titulo" placeholder="Título (ej: Escapada a Brasil)" value="${H(m.titulo)}" />
    <input data-f="desc" placeholder="Descripción" value="${H(m.desc)}" />
    <button class="adm-del" data-delmonth>✕</button>
  </div>`;

const monthRow = (t, i) => `
  <div class="adm-month" data-mi="${i}">
    <div class="adm-month__head">
      <input class="adm-mes" data-f="mes" value="${H(t.mes)}" />
      <input data-f="titulo" placeholder="Título" value="${H(t.titulo)}" />
      <input data-f="desc" placeholder="Descripción" value="${H(t.desc)}" />
      <button class="adm-up" data-upmonth>+ Fotos</button>
      <button class="adm-del" data-delmonth>✕</button>
    </div>
    <div class="adm-thumbs">
      ${(t.fotos || []).map((f, fi) => {
        const isVid = typeof f !== "string" && f.video;
        const src = typeof f === "string" ? f : (f.t || f.v || "");
        const inner = isVid && !src ? `<span class="adm-thumb__vid">🎬</span>` : `<img src="${H(src)}">`;
        return `<div class="adm-thumb">${inner}<button data-delfoto="${fi}">✕</button></div>`;
      }).join("") || `<span class="adm-muted">Sin fotos.</span>`}
    </div>
  </div>`;

// ---------------- TAB: VOTANTES ----------------
function tabVotantes(main) {
  const vs = state.voteState || { voters: [] };
  const c = state.content;
  const ed = currentEdition(c) || { categorias: [] };
  const origin = location.origin;
  const namesText = vs.voters.map((v) => v.name).join("\n");
  main.innerHTML = `
    <section class="adm-sec">
      <h2>¿Quiénes ya votaron? <span class="adm-badge">${vs.voters.filter((v) => v.voted).length} / ${vs.voters.length}</span></h2>
      ${vs.voters.length ? `
        <div class="adm-progress"><div style="width:${Math.round(100 * vs.voters.filter((v) => v.voted).length / vs.voters.length)}%"></div></div>
        <div class="adm-chips">
          ${vs.voters.map((v) => `<span class="adm-chip ${v.voted ? "ok" : ""}">${v.voted ? "✔" : "⏳"} ${H(v.name)}</span>`).join("")}
        </div>
        <p class="adm-muted">Solo se ve quién votó, nunca a quién votó.</p>`
      : `<p class="adm-muted">Todavía no generaste los links (abajo).</p>`}
    </section>

    <section class="adm-sec">
      <h2>Votantes</h2>
      <p class="adm-muted">Un nombre por línea. Al generar, cada uno recibe un <b>link personal y secreto</b>.</p>
      <textarea id="voters-names" class="adm-names" rows="8" placeholder="Fulano&#10;Mengano&#10;...">${H(namesText)}</textarea>
      <button class="adm-save" id="gen">Generar / actualizar links</button>
    </section>
    <section class="adm-sec">
      <h2>Links personales (${vs.voters.length})</h2>
      <p class="adm-muted">Enviale a cada uno SU link. ${state.voteState?.totalVoted || 0} de ${vs.voters.length} ya votaron.</p>
      <div class="adm-voters">
        ${vs.voters.map((v) => {
          const link = `${origin}/voto.html?t=${v.token}`;
          return `<div class="adm-voter">
            <span class="adm-voter__name">${H(v.name)} ${v.voted ? '<b class="ok">✔ votó</b>' : '<b class="pend">pendiente</b>'}</span>
            <input readonly value="${link}" />
            <button class="adm-copy" data-copy="${H(link)}">Copiar</button>
          </div>`;
        }).join("") || `<p class="adm-muted">Todavía no generaste links.</p>`}
      </div>
    </section>

    <section class="adm-sec">
      <h2>Reiniciar votación</h2>
      <p class="adm-muted">Borra todos los votantes, sus links y los votos, y vuelve a bloquear los resultados. Usalo después de probar, antes de mandar los links reales. <b>No se puede deshacer.</b></p>
      <button class="adm-del" id="reset-votos">🗑 Reiniciar votación</button>
    </section>

    <section class="adm-sec">
      <h2>Categorías: descripción e imagen · edición ${c.event.currentYear}</h2>
      <p class="adm-muted">No hay ternados: en cada categoría se vota entre todos los integrantes. Acá podés sumarle una descripción e imagen a cada una (se ven en la votación).</p>
      <div id="ternas">${(ed.categorias || []).map((cat) => ternaRow(cat, c.members)).join("")}</div>
      <button class="adm-save" id="save-ternas">💾 Guardar</button>
    </section>`;

  document.getElementById("gen").onclick = async () => {
    const names = document.getElementById("voters-names").value.split("\n").map((s) => s.trim()).filter(Boolean);
    const r = await api("/api/admin/voters", { method: "POST", body: JSON.stringify({ names }) });
    if (r.ok) { state.voteState = await (await api("/api/admin/state")).json(); toast("✅ Links generados"); renderApp(); }
    else toast("❌ Error");
  };
  document.getElementById("reset-votos").onclick = async () => {
    const n = state.voteState?.totalVoted || 0;
    if (!confirm(`¿Reiniciar la votación? Se borran ${vs.voters.length} votante(s), sus links y ${n} voto(s). No se puede deshacer.`)) return;
    if (!confirm("¿Seguro? Los links que ya mandaste dejan de funcionar.")) return;
    const r = await api("/api/admin/reset-votos", { method: "POST" });
    if (r.ok) { state.voteState = await (await api("/api/admin/state")).json(); toast("✅ Votación reiniciada"); renderApp(); }
    else toast("❌ Error");
  };
  main.querySelectorAll("[data-copy]").forEach((b) => (b.onclick = () => {
    navigator.clipboard.writeText(b.dataset.copy); toast("📋 Link copiado");
  }));

  // --- ternas ---
  main.querySelectorAll("[data-tcid]").forEach((row) => {
    const cat = (ed.categorias || []).find((x) => x.id === row.dataset.tcid);
    if (!cat) return;
    row.querySelector("[data-tf='desc']").oninput = (e) => (cat.desc = e.target.value);
    row.querySelector("[data-terna-img]").onclick = () => pickFiles(false, async (files) => {
      const [url] = await uploadFiles(files); cat.imagen = url; await saveContent(); renderApp();
    });
    const di = row.querySelector("[data-terna-imgdel]");
    if (di) di.onclick = async () => { cat.imagen = ""; await saveContent(); renderApp(); };
  });
  document.getElementById("save-ternas").onclick = async () => toast((await saveContent()).ok ? "✅ Guardado" : "❌ Error");
}

const ternaRow = (cat, members) => `
  <div class="adm-terna" data-tcid="${cat.id}">
    <div class="adm-terna__title">${cat.emoji || "🏆"} ${H(cat.nombre)}</div>
    <div class="adm-terna__grid">
      <div class="adm-terna__img">
        <div class="adm-terna__prev">${cat.imagen ? `<img src="${H(cat.imagen)}">` : "🖼️"}</div>
        <button class="adm-up" data-terna-img>Imagen</button>
        ${cat.imagen ? `<button class="adm-del" data-terna-imgdel>Quitar</button>` : ""}
      </div>
      <div class="adm-terna__body">
        <input data-tf="desc" placeholder="Descripción de la categoría" value="${H(cat.desc || "")}" />
      </div>
    </div>
  </div>`;

// ---------------- TAB: RESULTADOS ----------------
const PODIO_KEYS = [["ganadores", "🥇 1°"], ["segundos", "🥈 2°"], ["terceros", "🥉 3°"]];
async function tabResultados(main) {
  state.voteState = await (await api("/api/admin/state")).json();
  const emp = await (await api("/api/admin/empates")).json();
  const demo = await (await api("/api/admin/demo")).json();
  const locked = state.voteState.locked;
  const datos = (currentEdition(state.content)?.categorias || []).filter((c) => c.dato);
  const vAbierta = !!state.voteState.votacionAbierta;
  main.innerHTML = `
    <section class="adm-sec">
      <h2>🎛️ Votación y premiación</h2>
      <div class="adm-lock ${vAbierta ? "unlocked" : "locked"}">
        <div>
          <b>${vAbierta ? "🗳️ Votación ABIERTA" : "🔒 Votación cerrada"}</b>
          <p class="adm-muted">${!locked
            ? "La premiación está habilitada, así que ya no se puede votar. Para reabrir la votación, primero deshabilitá la premiación."
            : vAbierta
              ? "Todos pueden entrar con su link: votar, cambiar su voto y agregar o editar comentarios (también los que ya habían enviado)."
              : "Nadie puede votar ni comentar. Lo que ya votaron queda guardado."}</p>
        </div>
        <button class="adm-save" id="togglevot" ${!locked ? "disabled" : ""}>${vAbierta ? "Cerrar votación" : "Abrir votación"}</button>
      </div>
      <div class="adm-lock ${locked ? "locked" : "unlocked"}" style="margin-top: 14px;">
        <div>
          <b>${locked ? "⏳ Premiación deshabilitada" : "🏆 Premiación HABILITADA"}</b>
          <p class="adm-muted">${locked
            ? "En el sitio corre la cuenta regresiva y, al llegar la hora, dice \"Esperando que se habilite la premiación…\". Habilitala cuando arranque la gala."
            : "En el sitio ya está el botón ▶ Comenzar la ceremonia con los GANADORES REALES (y la votación quedó cerrada). ¡Cuidado!"}</p>
        </div>
        <button class="adm-save" id="togglelock">${locked ? "Habilitar premiación" : "Deshabilitar"}</button>
      </div>
    </section>
    <section class="adm-sec">
      <h2>🧪 Modo prueba de la ceremonia</h2>
      <div class="adm-lock ${demo.demo ? "unlocked" : "locked"}">
        <div>
          <b>${demo.demo ? "🧪 Modo prueba ACTIVO" : "Modo prueba apagado"}</b>
          <p class="adm-muted">${demo.demo
            ? "El botón ▶ Comenzar la ceremonia ya está visible en el sitio (para todos), con una votación SIMULADA al azar. Los votos reales no se tocan. Apagalo cuando termines de probar."
            : "Simula una votación al azar y muestra el botón ▶ en el sitio ya mismo, sin esperar la fecha ni tocar los votos reales."}</p>
        </div>
        <div class="adm-demo-btns">
          ${demo.demo
            ? `<button class="adm-up" id="demo-regen">🎲 Nuevos resultados</button><button class="adm-del" id="demo-off">Apagar</button>`
            : `<button class="adm-save" id="demo-on">Activar modo prueba</button>`}
        </div>
      </div>
      ${demo.demo ? `<div class="adm-demo-res">${demo.results.map((r) => `
        <div class="adm-demo-row"><span>${r.emoji} ${H(r.categoria)} ${r.mayor ? "⭐" : ""}</span><b>${H(r.primero)}${r.empate ? ` <em class="adm-tie">empate</em>` : ""}</b></div>`).join("")}</div>` : ""}
    </section>
    <section class="adm-sec">
      <h2>📊 Premios por datos</h2>
      <p class="adm-muted">Estos premios no se votan: cargá el podio según las métricas (Excel de winrates). Si hay empate, marcá a todos los empatados. Sin 1° puesto cargado, el premio no sale en la ceremonia.</p>
      ${datos.map((cat) => `
        <div class="adm-dato" data-dcid="${cat.id}">
          <div class="adm-terna__title">${cat.emoji || "📊"} ${H(cat.nombre)}</div>
          ${PODIO_KEYS.map(([k, lab]) => `
            <div class="adm-dato__row"><span class="adm-dato__lab">${lab}</span>
              ${state.content.members.map((m) => `<label class="adm-check2"><input type="checkbox" data-dk="${k}" data-pm="${m.id}" ${((cat.datoPodio || {})[k] || []).includes(m.id) ? "checked" : ""}/> ${H(m.nombre)}</label>`).join("")}
            </div>`).join("")}
          <label class="adm-dato__pistas"><span class="adm-dato__lab">📈 Estadísticas antes del ganador <em>(una por línea. Comparación: <b>dato | 1° | 2°</b> · títulos: <b>Puesto | 1° puesto | 2° puesto</b> · sin | es una frase suelta)</em></span>
            <textarea data-pistas rows="6" placeholder="Puesto | 1° puesto | 2° puesto&#10;Winrate | 34% | 29%&#10;Victorias | 21 | 16&#10;El ganador se llevó 4 Catanes y 8 Bazas">${H(((cat.datoPodio || {}).pistas || []).join("\n"))}</textarea>
          </label>
        </div>`).join("") || `<p class="adm-muted">No hay premios marcados como "Dato".</p>`}
      ${datos.length ? `<button class="adm-save" id="save-datos">💾 Guardar podios y estadísticas</button>` : ""}
    </section>
    <section class="adm-sec">
      <h2>🔒 Resultados secretos</h2>
      <p class="adm-muted">Nadie puede ver los votos hasta la ceremonia, ni siquiera el host. ${emp.votaron} de ${emp.total} ya votaron.</p>
      <h3 class="adm-sub">Empates en el 1° puesto</h3>
      <p class="adm-muted">Solo se indica en qué categoría hay empate y cuántos empatan, nunca quiénes.${emp.votaron < emp.total ? " Todavía faltan votos: puede cambiar." : ""}</p>
      ${emp.empates.length ? `<div class="adm-demo-res">${emp.empates.map((e) => `
        <div class="adm-demo-row"><span>${e.emoji} ${H(e.categoria)} ${e.mayor ? "⭐" : ""}</span><b>Empate entre ${e.empatados}</b></div>`).join("")}</div>`
        : `<p class="adm-muted">${emp.votaron ? "✅ No hay empates en el 1° puesto." : "Todavía no hay votos."}</p>`}
    </section>`;

  // podios de los premios por datos
  main.querySelectorAll("[data-dcid]").forEach((box) => {
    const cat = datos.find((c) => c.id === box.dataset.dcid);
    box.querySelectorAll("[data-dk]").forEach((chk) => (chk.onchange = () => {
      const p = (cat.datoPodio = cat.datoPodio || { ganadores: [], segundos: [], terceros: [] });
      const list = (p[chk.dataset.dk] = (p[chk.dataset.dk] || []).filter((x) => x !== chk.dataset.pm));
      if (chk.checked) list.push(chk.dataset.pm);
    }));
    box.querySelector("[data-pistas]").oninput = (e) => {
      const p = (cat.datoPodio = cat.datoPodio || { ganadores: [], segundos: [], terceros: [] });
      p.pistas = e.target.value.split("\n").map((x) => x.trim()).filter(Boolean);
    };
  });
  const sd = document.getElementById("save-datos");
  if (sd) sd.onclick = async () => toast((await saveContent()).ok ? "✅ Podios guardados" : "❌ Error");

  const setDemo = async (body, msg) => {
    const r = await api("/api/admin/demo", { method: "POST", body: JSON.stringify(body) });
    toast(r.ok ? msg : "❌ Error"); renderApp();
  };
  const don = document.getElementById("demo-on");
  if (don) don.onclick = () => setDemo({ on: true, regenerar: true }, "🧪 Modo prueba activado");
  const dre = document.getElementById("demo-regen");
  if (dre) dre.onclick = () => setDemo({ on: true, regenerar: true }, "🎲 Nuevos resultados simulados");
  const doff = document.getElementById("demo-off");
  if (doff) doff.onclick = () => setDemo({ on: false }, "Modo prueba apagado");

  document.getElementById("togglelock").onclick = async () => {
    if (locked && !confirm("¿Habilitar la premiación?\n\nEn el sitio aparece el botón ▶ con los GANADORES REALES y se cierra la votación.")) return;
    const r = await api("/api/admin/lock", { method: "POST", body: JSON.stringify({ locked: !locked }) });
    toast(r.ok ? (locked ? "🏆 Premiación habilitada" : "Premiación deshabilitada") : "❌ Error");
    renderApp();
  };
  document.getElementById("togglevot").onclick = async () => {
    const r = await api("/api/admin/votacion", { method: "POST", body: JSON.stringify({ abierta: !vAbierta }) });
    toast(r.ok ? (vAbierta ? "🔒 Votación cerrada" : "🗳️ Votación abierta") : "❌ Error");
    renderApp();
  };
}

// ---------------- TAB: AJUSTES ----------------
function tabAjustes(main) {
  main.innerHTML = `
    <section class="adm-sec">
      <h2>💾 Espacio en el servidor</h2>
      <div id="disco"><p class="adm-muted">Calculando…</p></div>
    </section>
    <section class="adm-sec">
      <h2>Cambiar clave de organizador</h2>
      <div class="adm-grid2">
        <label>Nueva clave<input id="newkey" type="text" placeholder="mínimo 4 caracteres" /></label>
      </div>
      <button class="adm-save" id="savekey">Cambiar clave</button>
    </section>
    <section class="adm-sec">
      <h2>Sesión</h2>
      <button class="adm-del" id="logout">Cerrar sesión</button>
    </section>`;
  // espacio en disco (fotos y videos viven en el disco del server)
  (async () => {
    const box = document.getElementById("disco");
    try {
      const r = await api("/api/admin/disco");
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Error");
      const gb = (b) => (b / 1024 ** 3).toFixed(1).replace(".", ",") + " GB";
      const pct = Math.round(100 * d.usado / d.total);
      // promedio real por foto/video de la galería (incluye su miniatura)
      const porItem = d.galeria ? d.fotos / d.galeria : 600 * 1024;
      const entran = Math.floor(d.libre / porItem);
      box.innerHTML = `
        <div class="adm-progress"><div style="width:${pct}%"></div></div>
        <p><b>Libre: ${gb(d.libre)}</b> de ${gb(d.total)} (${pct}% usado)</p>
        <p class="adm-muted">Fotos y videos del sitio: ${gb(d.fotos)} · ${d.galeria.toLocaleString("es-AR")} en la Galería.</p>
        <p class="adm-muted">Entran aprox. <b>${entran.toLocaleString("es-AR")} fotos/videos más</b>, calculando con el promedio actual (${(porItem / 1024 ** 2).toFixed(1).replace(".", ",")} MB cada uno, ya optimizados). Los videos largos ocupan bastante más.</p>`;
    } catch (e) { box.innerHTML = `<p class="adm-muted">No se pudo calcular: ${H(e.message)}</p>`; }
  })();

  document.getElementById("savekey").onclick = async () => {
    const newKey = document.getElementById("newkey").value.trim();
    const r = await api("/api/admin/key", { method: "POST", body: JSON.stringify({ newKey }) });
    if (r.ok) { state.key = newKey; localStorage.setItem("aullame_key", newKey); toast("✅ Clave cambiada"); }
    else toast("❌ " + ((await r.json()).error || "Error"));
  };
  document.getElementById("logout").onclick = () => { localStorage.removeItem("aullame_key"); state.key = ""; renderLogin(); };
}

// ---------------- utils ----------------
function pickFiles(multiple, cb, accept = "image/*") {
  const input = document.createElement("input");
  input.type = "file"; input.accept = accept; input.multiple = multiple;
  input.onchange = () => { if (input.files.length) cb(input.files).catch((e) => toast("❌ " + e.message)); };
  if (accept.startsWith("audio")) input.accept = "audio/*,.mp3,.m4a,.wav,.ogg,.aac";
  input.click();
}
function toLocalInput(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}
function fromLocalInput(v) { return v ? new Date(v).toISOString() : ""; }

// ---------------- TAB: PRESENTACIÓN ("¿Qué pasó este año?") ----------------
// Cada mes tiene un collage: se elige qué va en cada recuadro (foto/video de la
// Galería, uno nuevo que se sube a la Galería, o un link de YouTube).
const PV = 0.25; // escala de la vista previa (1920×1080 → 480×270)
const pad2 = (n) => String(n).padStart(2, "0");

function recapDe(c) {
  const ed = currentEdition(c);
  if (!ed.recap || typeof ed.recap !== "object") ed.recap = {};
  return ed.recap;
}
// al tocar un mes "automático" por primera vez, se arranca desde lo que ya se veía
function cfgMes(i) {
  const c = state.content, recap = recapDe(c), mes = MESES[i];
  if (!recap[mes] || !Array.isArray(recap[mes].items)) {
    const d = datosMes(c, i);
    recap[mes] = { layout: d.layoutIdx, items: d.items.map((it) => (it && it.tipo === "youtube" && it.id === YT_DEMO ? null : it)) };
  }
  return recap[mes];
}

function tabPresentacion(main) {
  const c = state.content, ed = currentEdition(c) || {};
  if (!state.recapTitulos) {
    state.recapTitulos = Object.fromEntries(MESES.map((m) => [m, ((ed.meses || []).find((x) => x.mes === m) || {}).titulo || ""]));
  }
  main.innerHTML = `
    <section class="adm-sec">
      <h2>Presentación · ¿Qué pasó este año? <a class="adm-add" href="/presentacion.html" target="_blank">Ver presentación ↗</a></h2>
      <p class="adm-muted">Armá el collage de cada mes: tocá un recuadro para elegir una foto o video de la Galería, subir uno nuevo o pegar un link de YouTube.
      Los meses que no armes se completan solos con las fotos de la Galería de ese mes.</p>
    </section>
    ${MESES.map((_, i) => mesCard(c, i)).join("")}
    <div class="adm-savebar">
      <button class="adm-save" id="save-recap">💾 Guardar presentación</button>
      <span class="adm-muted">Se guardan los collages y los títulos de los meses.</span>
    </div>`;

  main.querySelectorAll("[data-rmes]").forEach((card) => {
    const i = MESES.indexOf(card.dataset.rmes), mes = MESES[i];
    card.querySelector("[data-rtitulo]").oninput = (e) => (state.recapTitulos[mes] = e.target.value);
    card.querySelector("[data-rlayout]").onchange = (e) => {
      const cfg = cfgMes(i), L = LAYOUTS[Number(e.target.value)];
      cfg.layout = Number(e.target.value);
      cfg.items = L.slots.map((_, k) => cfg.items[k] || null);
      renderApp();
    };
    card.querySelector("[data-rauto]").onclick = () => {
      const cfg = cfgMes(i), L = LAYOUTS[cfg.layout];
      const fotos = fotosDelMes(c, mes);
      if (!fotos.length) return toast(`No hay fotos de ${NOMBRES[i]} en la Galería`);
      cfg.items = autoItems(fotos, L.slots);
      renderApp();
    };
    card.querySelector("[data-rclear]").onclick = () => {
      const cfg = cfgMes(i);
      cfg.items = LAYOUTS[cfg.layout].slots.map(() => null);
      renderApp();
    };
    card.querySelectorAll("[data-rslot]").forEach((b) => (b.onclick = () => abrirSelector(i, Number(b.dataset.rslot))));
  });

  document.getElementById("save-recap").onclick = async () => {
    const r = await api("/api/admin/recap", {
      method: "PUT",
      body: JSON.stringify({ year: c.event.currentYear, recap: recapDe(c), titulos: state.recapTitulos }),
    });
    if (!r.ok) return toast("❌ Error al guardar");
    // reflejar los títulos en el contenido local (para que otros guardados no los pisen)
    ed.meses = Array.isArray(ed.meses) ? ed.meses : [];
    for (const [mes, titulo] of Object.entries(state.recapTitulos)) {
      const m = ed.meses.find((x) => x.mes === mes);
      if (m) m.titulo = titulo; else if (titulo) ed.meses.push({ mes, titulo, desc: "" });
    }
    toast("✅ Presentación guardada");
    renderApp();
  };
}

function mesCard(c, i) {
  const d = datosMes(c, i), L = d.layout, T = L.title;
  const nFotos = fotosDelMes(c, d.mes).length;
  return `
    <section class="adm-sec adm-rc" data-rmes="${d.mes}">
      <div class="adm-rc__head">
        <div class="adm-rc__mes"><b>${pad2(i + 1)}</b> ${d.nombre}</div>
        <input class="adm-rc__titulo" data-rtitulo placeholder="Título del mes (ej: Arranque de año)" value="${H(state.recapTitulos[d.mes])}" />
        <select data-rlayout title="Diseño del collage">${LAYOUTS.map((l, k) => `<option value="${k}" ${k === d.layoutIdx ? "selected" : ""}>${l.nombre}</option>`).join("")}</select>
        <span class="adm-rc__estado ${d.armado ? "ok" : ""}">${d.armado ? "✔ Armado" : "Automático (Galería)"}</span>
      </div>
      <div class="adm-rc__body">
        <div class="adm-rc__prev">
          <div class="adm-rc__titlebox" style="left:${T.x * PV}px;top:${T.y * PV}px;width:${T.w * PV}px;text-align:${T.align}">${d.nombre}</div>
          ${L.slots.map((s, k) => slotPrev(s, d.items[k], k)).join("")}
        </div>
        <div class="adm-rc__side">
          <button class="adm-up" data-rauto>✨ Completar con la Galería</button>
          <button class="adm-del" data-rclear>Vaciar todo</button>
          <a class="adm-view" href="/presentacion.html?s=${i + 3}" target="_blank">Ver este mes ↗</a>
          <p class="adm-muted">${nFotos} foto(s)/video(s) de ${d.nombre} en la Galería.<br>Tocá un recuadro para cambiarlo.</p>
        </div>
      </div>
    </section>`;
}

function slotPrev(s, item, k) {
  const st = `left:${s.x * PV}px;top:${s.y * PV}px;width:${s.w * PV}px;height:${s.h * PV}px;transform:rotate(${s.r || 0}deg);z-index:${(s.z ?? 5) + 1}`;
  let inner;
  if (!item) inner = `<span class="adm-rc__plus">＋</span>`;
  else if (item.tipo === "youtube") inner = `<img src="https://i.ytimg.com/vi/${H(item.id)}/mqdefault.jpg" alt=""><span class="adm-rc__badge">▶ YouTube</span>`;
  else if (item.tipo === "video") inner = item.t ? `<img src="${H(item.t)}" alt=""><span class="adm-rc__badge">🎬</span>` : `<span class="adm-rc__plus">🎬</span>`;
  else inner = `<img src="${H(item.t || item.v)}" alt="">`;
  return `<button class="adm-rc__slot adm-rc__slot--${s.style || "frame"} ${item ? "" : "vacio"}" data-rslot="${k}" style="${st}" title="Recuadro ${k + 1}">${inner}</button>`;
}

// selector de contenido para un recuadro
function abrirSelector(i, k) {
  const c = state.content, mes = MESES[i], year = c.event.currentYear;
  const asignar = (item) => { cfgMes(i).items[k] = item; cerrar(); renderApp(); };
  const ov = document.createElement("div");
  ov.className = "adm-modal";
  ov.innerHTML = `
    <div class="adm-modal__box">
      <div class="adm-modal__head"><b>${NOMBRES[i]} · recuadro ${k + 1}</b><button class="adm-del" data-x>✕</button></div>
      <div class="adm-modal__tabs">
        <button data-pt="galeria" class="on">🖼️ Galería</button>
        <button data-pt="subir">⬆️ Subir</button>
        <button data-pt="youtube">▶ YouTube</button>
      </div>
      <div class="adm-modal__body"></div>
      <div class="adm-modal__foot"><button class="adm-del" data-vaciar>Dejar vacío</button></div>
    </div>`;
  document.body.append(ov);
  const body = ov.querySelector(".adm-modal__body");
  const cerrar = () => ov.remove();
  ov.querySelector("[data-x]").onclick = cerrar;
  ov.onclick = (e) => { if (e.target === ov) cerrar(); };
  ov.querySelector("[data-vaciar]").onclick = () => asignar(null);

  let todoElAnio = false;
  const vistas = {
    galeria() {
      const fotos = todoElAnio
        ? (c.gallery.fotos || []).filter((f) => Number(f.year) === Number(year))
        : fotosDelMes(c, mes);
      body.innerHTML = `
        <label class="adm-check"><input type="checkbox" data-todo ${todoElAnio ? "checked" : ""}/> Ver todo ${year} (no solo ${NOMBRES[i]})</label>
        <div class="adm-pick">${fotos.map((f, n) => `
          <button class="adm-pick__item" data-n="${n}" title="${f.video ? "Video" : "Foto"}">
            ${f.t ? `<img loading="lazy" src="${H(f.t)}" alt="">` : "<span>🎬</span>"}${f.video ? '<span class="adm-pick__vid">▶</span>' : ""}
          </button>`).join("") || `<p class="adm-muted">No hay fotos de ${todoElAnio ? year : NOMBRES[i]} en la Galería. Probá "Subir".</p>`}</div>`;
      body.querySelector("[data-todo]").onchange = (e) => { todoElAnio = e.target.checked; vistas.galeria(); };
      body.querySelectorAll("[data-n]").forEach((b) => (b.onclick = () => asignar(fotoAItem(fotos[Number(b.dataset.n)]))));
    },
    subir() {
      body.innerHTML = `
        <p class="adm-muted">Se sube a la Galería (álbum General, ${NOMBRES[i]} ${year}) y queda en este recuadro.</p>
        <input type="file" data-file accept="image/*,video/*" />
        <button class="adm-save" data-go disabled>Subir</button>
        <p class="adm-muted" data-st></p>`;
      const inp = body.querySelector("[data-file]"), go = body.querySelector("[data-go]"), st = body.querySelector("[data-st]");
      inp.onchange = () => (go.disabled = !inp.files.length);
      go.onclick = async () => {
        go.disabled = true; st.textContent = "⏳ Subiendo y optimizando… (los videos pueden tardar)";
        const fd = new FormData(); fd.append("files", inp.files[0]);
        const r = await fetch(`/api/gallery/upload?album=general&year=${year}&mes=${mes}`,
          { method: "POST", body: fd, headers: { "x-gallery-code": String(c.gallery.codigo || "") } });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || !(j.fotos || []).length) { go.disabled = false; st.textContent = "❌ " + (j.error || "No se pudo subir"); return; }
        c.gallery.fotos.push(...j.fotos); // que el próximo guardado general no las pise
        asignar(fotoAItem(j.fotos[0]));
      };
    },
    youtube() {
      body.innerHTML = `
        <p class="adm-muted">Pegá el link del video (sirve el de compartir, el de Shorts o el del navegador). En la presentación se reproduce al llegar a este mes.</p>
        <input data-url placeholder="https://youtu.be/…" style="width:100%" />
        <div data-prev class="adm-yt-prev"></div>
        <button class="adm-save" data-go disabled>Usar este video</button>`;
      const inp = body.querySelector("[data-url]"), go = body.querySelector("[data-go]"), prev = body.querySelector("[data-prev]");
      inp.oninput = () => {
        const id = youtubeId(inp.value);
        go.disabled = !id;
        prev.innerHTML = id ? `<img src="https://i.ytimg.com/vi/${id}/mqdefault.jpg" alt="">` : (inp.value ? "<span>Link no reconocido</span>" : "");
      };
      go.onclick = () => asignar({ tipo: "youtube", id: youtubeId(inp.value) });
      inp.focus();
    },
  };
  ov.querySelectorAll("[data-pt]").forEach((b) => (b.onclick = () => {
    ov.querySelectorAll("[data-pt]").forEach((x) => x.classList.toggle("on", x === b));
    vistas[b.dataset.pt]();
  }));
  vistas.galeria();
}

// ---------------- init ----------------
if (state.key) tryLogin(state.key); else renderLogin();
