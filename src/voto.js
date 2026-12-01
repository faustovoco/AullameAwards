import "./style.css";

const page = document.getElementById("vote-page");
const params = new URLSearchParams(location.search);
const token = params.get("t");

const H = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

const MESES_LARGOS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const fechaLarga = (iso) => {
  const d = new Date(iso);
  return isNaN(d) ? "" : ` (${d.getDate()} de ${MESES_LARGOS[d.getMonth()]})`;
};
// "el sábado 12 de diciembre a las 21 hs" (el cierre viene del server como timestamp)
const cierreTexto = (ts) => {
  if (!ts) return "";
  const d = new Date(ts);
  if (d.getHours() === 0 && d.getMinutes() === 0) {
    const v = new Date(ts - 60000); // 00:00 del sábado = medianoche del viernes
    return `el ${DIAS[v.getDay()]} ${v.getDate()} de ${MESES_LARGOS[v.getMonth()]} a la medianoche`;
  }
  const hora = d.getMinutes() ? `${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}` : `${d.getHours()}`;
  return `el ${DIAS[d.getDay()]} ${d.getDate()} de ${MESES_LARGOS[d.getMonth()]} a las ${hora} hs`;
};

function shell(inner) { page.innerHTML = `<div class="vote-card">${inner}</div>`; }

const api = (path, body) => fetch(`/api/ballot/${encodeURIComponent(token)}${path}`, {
  method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
}).then(async (r) => { const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || "Error"); return j; });

async function main() {
  if (!token) {
    return shell(`<div class="vote-head"><h1>🐺</h1><p class="vote-msg">Falta tu link personal de votación.</p></div>`);
  }
  let data;
  try {
    const r = await fetch(`/api/ballot/${encodeURIComponent(token)}`);
    data = await r.json();
    if (!r.ok) throw new Error(data.error || "Error");
  } catch (e) {
    return shell(`<div class="vote-head"><h1>🐺</h1><p class="vote-msg">${H(e.message || "Link inválido")}</p>
      <p class="vote-sub">Pedile al organizador tu link correcto.</p></div>`);
  }
  if (data.cerrada) return cerrada(data);
  renderBallot(data);
}

function renderBallot(data) {
  const cats = data.categories;
  const votables = cats.filter((c) => !c.dato && (c.nominados || []).length > 0);
  const mis = data.misVotos || {};
  let enviado = !!data.enviado;
  const hasta = cierreTexto(data.cierre);

  shell(`
    <div class="vote-head">
      <div class="vote-kicker">AULLAME AWARDS · VOTACIÓN SECRETA</div>
      <h1 class="vote-title">Hola, ${H(data.voter.name)}</h1>
      <p class="vote-sub">Elegí un ganador en cada categoría. El Aullame del Año, el premio mayor, se vota al final.</p>
    </div>
    <div class="vote-secret">
      <div class="vote-secret__title">🔒 Votación 100% secreta</div>
      <p>Nadie puede ver los resultados hasta la noche de la ceremonia${fechaLarga(data.ceremonia)}.
      <b>Ni siquiera el host:</b> el panel solo muestra quién ya votó, nunca a quién votó.
      Los votos se revelan recién en la ceremonia.</p>
    </div>
    <div class="vote-estado" id="estado"></div>
    <form id="ballot"></form>
    <div class="vote-actions">
      <button class="vote-submit" id="submit" disabled>Enviar mi voto</button>
      <p class="vote-note" id="progress"></p>
    </div>
  `);

  const form = document.getElementById("ballot");
  form.innerHTML = cats.map((c) => `
    <fieldset class="vote-cat ${c.dato ? "vote-cat--dato" : ""}" data-cat="${c.id}">
      <legend><span class="vote-emoji">${c.emoji || "🏆"}</span> ${H(c.nombre)}${c.dato ? ` <span class="vote-dato-tag">se decide por datos</span>` : ` <span class="vote-saved" data-saved="${c.id}"></span>`}</legend>
      ${c.imagen ? `<div class="vote-cat__img"><img src="${H(c.imagen)}" alt=""></div>` : ""}
      ${c.desc ? `<p class="vote-cat__desc">${H(c.desc)}</p>` : ""}
      ${c.dato ? `<p class="vote-dato-note">Este premio no se vota — se decide por datos del año. Se muestra para que lo conozcas.</p>` : `
      <div class="vote-options">
        ${(c.nominados || []).map((m) => `
          <label class="vote-opt">
            <input type="radio" name="${c.id}" value="${m.id}" ${mis[c.id] === m.id ? "checked" : ""} />
            <span class="vote-opt__box">
              <span class="vote-opt__photo">${m.foto ? `<img src="${H(m.foto)}" alt="">` : "🐺"}</span>
              <span class="vote-opt__name">${H(m.nombre)}</span>
              ${m.apodo ? `<span class="vote-opt__apodo">${H(m.apodo)}</span>` : ""}
            </span>
          </label>`).join("")}
      </div>`}
    </fieldset>`).join("");

  const submit = document.getElementById("submit");
  const progress = document.getElementById("progress");
  const estado = document.getElementById("estado");
  const total = votables.length;
  const elegidas = () => votables.filter((c) => form.querySelector(`input[name="${c.id}"]:checked`)).length;

  const pintarEstado = () => {
    estado.innerHTML = enviado
      ? `<b>✔ Tu voto ya está enviado.</b> Si cambiás de opinión, podés cambiarlo${hasta ? ` hasta ${hasta}` : " hasta la ceremonia"}: tocá otra opción y se guarda sola. Lo que quede elegido al cierre es lo que cuenta.`
      : `Cada elección se guarda sola: si cerrás la página, al volver la encontrás como la dejaste. Cuando completes todas, tocá <b>Enviar mi voto</b>.${hasta ? ` Podés cambiarlo hasta ${hasta}.` : ""}`;
    estado.classList.toggle("ok", enviado);
  };
  const actualizar = () => {
    const done = elegidas();
    if (enviado) {
      submit.hidden = true;
      progress.textContent = "✔ Voto enviado · los cambios se guardan solos";
    } else {
      submit.hidden = false;
      progress.textContent = `${done} de ${total} categorías elegidas`;
      submit.disabled = done < total;
    }
  };
  pintarEstado();
  actualizar();
  votables.forEach((c) => { if (mis[c.id]) marca(c.id, "ok"); });

  function marca(cat, tipo) {
    const el = form.querySelector(`[data-saved="${cat}"]`);
    if (!el) return;
    el.className = `vote-saved ${tipo}`;
    el.textContent = tipo === "ok" ? "✓ guardado" : tipo === "err" ? "⚠ no se guardó" : "guardando…";
  }

  // autoguardado: cada elección se manda apenas se toca
  form.addEventListener("change", async (e) => {
    const input = e.target;
    if (input.type !== "radio") return;
    const cat = input.name, pick = input.value;
    actualizar();
    marca(cat, "saving");
    try {
      const r = await api("/elegir", { cat, pick });
      enviado = !!r.enviado;
      marca(cat, "ok");
    } catch (err) {
      marca(cat, "err");
      alert(err.message || "No se pudo guardar tu elección");
      input.checked = false;
      actualizar();
    }
  });

  submit.onclick = async () => {
    const votes = {};
    votables.forEach((c) => {
      const sel = form.querySelector(`input[name="${c.id}"]:checked`);
      if (sel) votes[c.id] = sel.value;
    });
    submit.disabled = true; submit.textContent = "Enviando…";
    try {
      await api("", { votes });
      thanks(data.voter.name, hasta);
    } catch (e) {
      submit.disabled = false; submit.textContent = "Enviar mi voto";
      alert(e.message || "No se pudo enviar el voto");
    }
  };
}

function thanks(name, hasta) {
  shell(`
    <div class="vote-head vote-thanks">
      <h1>🐺</h1>
      <div class="vote-title">¡Gracias, ${H(name)}!</div>
      <p class="vote-sub">Tu voto quedó registrado en secreto.<br/>Los resultados se revelan la noche de la ceremonia.</p>
      <p class="vote-sub">¿Cambiaste de opinión? Volvé a entrar con este mismo link y cambialo${hasta ? ` hasta ${hasta}` : ""}.</p>
      <button class="vote-back" id="cambiar">Ver o cambiar mi voto</button>
      <a class="vote-back" href="/">Volver al inicio</a>
    </div>
  `);
  document.getElementById("cambiar").onclick = () => location.reload();
}

function cerrada(data) {
  shell(`
    <div class="vote-head vote-thanks">
      <h1>🐺</h1>
      <div class="vote-title">La votación cerró</div>
      <p class="vote-sub">${data.enviado ? "Tu voto quedó registrado." : "No llegaste a enviar tu voto."}<br/>Los resultados se revelan en la ceremonia.</p>
      <a class="vote-back" href="/">Volver al inicio</a>
    </div>
  `);
}

main();
