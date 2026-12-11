// ============================================================
//  Desempate en vivo durante la ceremonia.
//  En un premio con empate en el 1° puesto, el host aprieta H:
//   - se abre una votación solo entre los empatados (votan todos menos ellos)
//   - en pantalla: los empatados, un QR para votar desde el celular y
//     el contador "votaron X de N" (anónimo: nunca quién votó a quién)
//   - cuando votaron todos (o H de nuevo) se cierra y se revela el ganador,
//     con su canción. Si vuelve a empatar, comparten el premio.
//   - → sigue la presentación (el podio y el palmarés ya muestran al ganador)
//   - Esc: cancela el desempate y todo queda como estaba
// ============================================================
(function () {
  var ORO = "#e8c874", TURQ = "#2fd0c4", CREMA = "#ece7db", GRIS = "#8fa09e";
  var root = null, st = null, fase = "", premio = null, poll = 0, cierreT = 0, info = { votaron: 0, total: 0 };

  function key() {
    var k = localStorage.getItem("aullame_key") || "";
    if (!k) { k = window.prompt("Clave del host para abrir el desempate:") || ""; if (k) localStorage.setItem("aullame_key", k); }
    return k;
  }
  function api(metodo, ruta, body) {
    return fetch(ruta, { method: metodo, headers: { "Content-Type": "application/json", "x-admin-key": key() }, body: body ? JSON.stringify(body) : undefined, cache: "no-store" })
      .then(function (r) { return r.json().then(function (j) { if (r.status === 401) localStorage.removeItem("aullame_key"); if (!r.ok) throw new Error(j.error || "error"); return j; }); });
  }
  function M(id) { return (window.AULLAME_MIEMBROS || {})[id] || { nombre: id }; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function ids(p) { return (p.ganadores && p.ganadores.length) ? p.ganadores.slice() : String(p.ganador || "").split("+").filter(Boolean); }

  var css = document.createElement("style");
  css.textContent =
    "#aul-des{position:fixed;inset:0;z-index:2147482500;background:#050b0c;overflow:hidden;color:" + CREMA + ";font-family:var(--font-body, Lora, Georgia, serif)}" +
    "#aul-des .st{position:absolute;left:50%;top:50%;width:1920px;height:1080px;overflow:hidden;background:radial-gradient(ellipse at 50% 0%,#10262a 0%,#071012 62%)}" +
    "#aul-des .marco{position:absolute;inset:28px;border:1px solid rgba(232,200,116,.2);pointer-events:none}" +
    "#aul-des .h{font-family:var(--font-heading, 'Cormorant Garamond', Georgia, serif);font-weight:400}" +
    "#aul-des .ft{position:absolute;left:68px;bottom:50px;font-size:18px;letter-spacing:.32em;text-transform:uppercase;color:#56686a}" +
    "#aul-des .ay{position:absolute;right:68px;bottom:50px;font-size:18px;letter-spacing:.22em;text-transform:uppercase;color:#56686a}" +
    "#aul-des .ff{border:1px solid " + ORO + ";padding:10px;background:#0a1315}" +
    "#aul-des .ff img,#aul-des .ff .sf{width:100%;height:100%;object-fit:cover;object-position:50% 22%;display:block;background:#13272a}" +
    "#aul-des .pt{display:inline-block;width:16px;height:16px;border-radius:50%;border:2px solid " + ORO + ";margin:0 6px;transition:background .3s,box-shadow .3s}" +
    "#aul-des .pt.on{background:" + ORO + ";box-shadow:0 0 14px " + ORO + "}" +
    "@keyframes auld-up{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:none}}" +
    "@keyframes auld-pop{0%{opacity:0;transform:scale(.6)}60%{opacity:1;transform:scale(1.05)}100%{opacity:1;transform:scale(1)}}" +
    "@keyframes auld-num{0%{opacity:0;transform:scale(1.8)}25%{opacity:1;transform:scale(1)}80%{opacity:1}100%{opacity:0;transform:scale(.85)}}" +
    "@keyframes auld-lat{0%,100%{opacity:.5}50%{opacity:1}}" +
    "@keyframes auld-caer{0%{transform:translateY(0) rotate(0)}100%{transform:translateY(1250px) rotate(var(--rx))}}";
  document.head.appendChild(css);

  function fit() { if (!st) return; var s = Math.min(innerWidth / 1920, innerHeight / 1080); st.style.transform = "translate(-50%,-50%) scale(" + s + ")"; }

  function abrirOverlay() {
    root = document.createElement("div"); root.id = "aul-des";
    st = document.createElement("div"); st.className = "st";
    root.appendChild(st); document.body.appendChild(root);
    addEventListener("resize", fit); fit();
  }
  function cerrarOverlay() {
    clearInterval(poll); clearTimeout(cierreT); poll = 0;
    if (root) root.remove(); root = null; st = null; fase = ""; premio = null;
    removeEventListener("resize", fit);
  }

  function fotoBox(id, px, extra) {
    var m = M(id);
    return '<div class="ff" style="width:' + px + 'px;height:' + px + 'px;' + (extra || "") + '">' + (m.foto ? '<img src="' + esc(m.foto) + '">' : '<div class="sf"></div>') + '</div>';
  }

  function pintarVotacion() {
    var c = ids(premio), n = c.length, px = n <= 2 ? 330 : n === 3 ? 270 : 210;
    var cands = c.map(function (id, k) {
      return '<div style="display:flex;flex-direction:column;align-items:center;gap:18px;animation:auld-up .7s ' + (0.15 + k * 0.12) + 's both">' + fotoBox(id, px, "box-shadow:0 0 60px rgba(233,200,116,.15)") +
        '<div class="h" style="font-size:' + (n <= 2 ? 64 : 52) + 'px;line-height:1">' + esc(M(id).nombre) + '</div></div>';
    }).join("");
    st.innerHTML = '<div class="marco"></div>' +
      '<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:120px;padding:0 140px 60px">' +
        '<div style="display:flex;flex-direction:column;gap:30px;align-items:center">' +
          '<div style="font-size:24px;letter-spacing:.42em;text-transform:uppercase;color:' + TURQ + ';animation:auld-up .7s both">Desempate en vivo</div>' +
          '<div class="h" style="font-size:92px;line-height:1;text-align:center;animation:auld-up .7s .05s both">¿Quién se lo lleva?</div>' +
          '<div style="font-size:26px;letter-spacing:.34em;text-transform:uppercase;color:' + ORO + ';animation:auld-up .7s .1s both">' + esc(premio.nombre) + '</div>' +
          '<div style="display:flex;gap:44px;margin-top:16px">' + cands + '</div>' +
        '</div>' +
        '<div style="flex:none;width:440px;display:flex;flex-direction:column;align-items:center;gap:22px;animation:auld-up .8s .3s both">' +
          '<div style="background:#fff;padding:22px;box-shadow:0 0 0 1px ' + ORO + ',0 0 80px rgba(233,200,116,.18)"><img src="/api/desempate/qr.svg?v=' + Date.now() + '" style="width:340px;height:340px;display:block;image-rendering:pixelated"></div>' +
          '<div style="font-size:22px;letter-spacing:.12em;color:' + CREMA + ';text-align:center">' + esc(location.host) + '/desempate.html</div>' +
          '<div style="font-size:24px;line-height:1.45;color:' + GRIS + ';text-align:center">Escaneá y votá desde el celular.<br>Es anónimo · los empatados no votan.</div>' +
          '<div data-cont style="margin-top:12px;display:flex;flex-direction:column;align-items:center;gap:16px"></div>' +
        '</div>' +
      '</div>' +
      '<div class="ft">Aullame Awards 2026</div><div class="ay">H cerrar votación · Esc cancelar</div>';
    pintarContador();
  }
  function pintarContador() {
    var box = st && st.querySelector("[data-cont]"); if (!box) return;
    var pts = ""; for (var i = 0; i < info.total; i++) pts += '<span class="pt' + (i < info.votaron ? " on" : "") + '"></span>';
    box.innerHTML = '<div class="h" style="font-size:72px;line-height:1">' + info.votaron + ' <span style="color:' + GRIS + ';font-size:44px">de ' + info.total + '</span></div>' +
      '<div style="font-size:20px;letter-spacing:.3em;text-transform:uppercase;color:' + GRIS + '">' + (info.votaron >= info.total && info.total ? "¡Votaron todos!" : "ya votaron") + '</div>' +
      '<div>' + pts + '</div>';
  }

  function pintarEspera(txt) {
    var box = st && st.querySelector("[data-cont]");
    if (box) box.innerHTML = '<div style="font-size:30px;color:' + ORO + ';animation:auld-lat 1.2s infinite">' + esc(txt) + '</div>';
  }

  function confeti() {
    var d = document.createElement("div"); d.style.cssText = "position:absolute;inset:0;pointer-events:none;overflow:hidden";
    var cols = [ORO, "#fff3cf", TURQ, CREMA];
    for (var i = 0; i < 110; i++) {
      var p = document.createElement("i");
      p.style.cssText = "position:absolute;top:-30px;left:" + (Math.random() * 100) + "%;width:" + (8 + Math.random() * 10) + "px;height:" + (14 + Math.random() * 14) + "px;background:" + cols[i % 4] + ";animation:auld-caer " + (2.6 + Math.random() * 2) + "s " + (Math.random() * .6) + "s cubic-bezier(.3,.6,.5,1) both;--rx:" + (Math.random() * 900 - 450) + "deg";
      d.appendChild(p);
    }
    st.appendChild(d);
  }

  function aplicar(res) {
    // actualiza el premio en memoria: el podio, el palmarés y la canción ya usan al ganador
    // triple empate: si 2 de 3 vuelven a empatar, comparten el premio esos 2 y el otro pasa a segundo
    var g = res.ganadores || [], perd = res.perdedores || [];
    if (!g.length || !perd.length) return; // empataron todos otra vez: queda como estaba
    var seg = (premio.segundos && premio.segundos.length) ? premio.segundos : String(premio.segundo || "").split("+").filter(Boolean);
    premio.ganadores = g.slice(); premio.ganador = g.join("+");
    if (g.indexOf(premio.cancionDe) < 0) premio.cancionDe = g[Math.floor(Math.random() * g.length)];
    seg = seg.filter(function (id) { return g.indexOf(id) < 0 && perd.indexOf(id) < 0; });
    premio.terceros = seg.slice(); premio.tercero = seg.join("+");
    premio.segundos = perd.slice(); premio.segundo = perd.join("+");
    premio.desempatado = true;
    // los segundos ahora son los que perdieron el desempate: si son varios, nombre combinado
    var MM = window.AULLAME_MIEMBROS || {};
    [premio.ganador, premio.segundo, premio.tercero].forEach(function (k) {
      if (k && k.indexOf("+") >= 0 && !MM[k]) {
        var L = k.split("+"), nom = L.map(function (id) { return (MM[id] || {}).nombre || id; });
        MM[k] = Object.assign({}, MM[k === premio.ganador ? premio.cancionDe : L[0]] || {}, { nombre: nom.slice(0, -1).join(", ") + " & " + nom[nom.length - 1], apodo: "¡Empate!" });
      }
    });
  }

  function revelar(res) {
    fase = "revelado"; premio.__desRevelado = true;
    var g = res.ganadores || [];
    if (g.length === 1) {
      var w = g[0], m = M(w);
      st.innerHTML = '<div class="marco"></div>' +
        '<div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:34px;padding-bottom:40px">' +
          '<div style="font-size:26px;letter-spacing:.42em;text-transform:uppercase;color:' + ORO + ';animation:auld-up .7s both">' + esc(premio.nombre) + ' · desempate</div>' +
          fotoBox(w, 420, "box-shadow:0 0 120px rgba(233,200,116,.35);animation:auld-pop .9s .15s both") +
          '<div class="h" style="font-size:150px;line-height:.95;animation:auld-pop .9s .3s both">' + esc(m.nombre) + '</div>' +
          (m.apodo ? '<div style="font-size:34px;letter-spacing:.2em;text-transform:uppercase;color:' + ORO + ';animation:auld-up .8s .5s both">' + esc(m.apodo) + '</div>' : '') +
          '<div style="font-size:26px;color:' + GRIS + ';animation:auld-up .8s .7s both">Ganó el desempate con ' + Math.max.apply(null, res.votos || [0]) + ' de ' + (res.votaron || 0) + ' votos</div>' +
        '</div>' +
        '<div class="ft">Aullame Awards 2026</div><div class="ay" style="animation:auld-lat 1.6s infinite">→ continuar</div>';
      confeti();
      if (window.__aullameTocarId) window.__aullameTocarId(w);
    } else {
      st.innerHTML = '<div class="marco"></div>' +
        '<div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:34px;padding-bottom:40px">' +
          '<div style="font-size:26px;letter-spacing:.42em;text-transform:uppercase;color:' + ORO + ';animation:auld-up .7s both">' + esc(premio.nombre) + ' · desempate</div>' +
          '<div class="h" style="font-size:120px;line-height:1;animation:auld-pop .9s .1s both">¡Otra vez empate!</div>' +
          '<div style="display:flex;gap:40px">' + g.map(function (id, k) { return '<div style="display:flex;flex-direction:column;align-items:center;gap:16px;animation:auld-up .7s ' + (0.3 + k * .12) + 's both">' + fotoBox(id, 240) + '<div class="h" style="font-size:52px">' + esc(M(id).nombre) + '</div></div>'; }).join("") + '</div>' +
          '<div style="font-size:30px;color:' + GRIS + ';animation:auld-up .8s .6s both">Comparten el premio.' + ((res.perdedores || []).length ? ' ' + esc((res.perdedores || []).map(function (id) { return M(id).nombre; }).join(" y ")) + ' queda' + ((res.perdedores || []).length > 1 ? 'n' : '') + ' en segundo puesto.' : '') + '</div>' +
        '</div>' +
        '<div class="ft">Aullame Awards 2026</div><div class="ay" style="animation:auld-lat 1.6s infinite">→ continuar</div>';
      confeti();
    }
    aplicar(res);
  }

  var resultado = null;
  function cerrarVotacion() {
    if (fase !== "votando") return;
    fase = "cerrando"; clearInterval(poll); poll = 0; clearTimeout(cierreT);
    pintarEspera("Cerrando la votación…");
    api("POST", "/api/admin/desempate/cerrar").then(function (j) {
      if (fase !== "cerrando") return;
      listo(j.resultado || { ganadores: ids(premio), perdedores: [] });
    }).catch(function (e) { fase = "votando"; pintarEspera("No se pudo cerrar: " + e.message + " · H para reintentar"); });
  }
  // votos cerrados: espera a que el host haga clic / → para la cuenta regresiva
  function listo(res) {
    resultado = res; fase = "listo";
    var box = st && st.querySelector("[data-cont]");
    if (box) box.innerHTML = '<div class="h" style="font-size:64px;line-height:1">¡Votaron' + (res.votaron < info.total ? ' ' + res.votaron : ' todos') + '!</div>' +
      '<div style="font-size:22px;letter-spacing:.3em;text-transform:uppercase;color:' + ORO + ';animation:auld-lat 1.4s infinite">→ ver quién gana</div>';
    var ay = st && st.querySelector(".ay"); if (ay) ay.textContent = "→ / clic: resultado · Esc cancelar";
  }
  function golpe(f) {
    try {
      var c = window.__auldCtx = window.__auldCtx || new (window.AudioContext || window.webkitAudioContext)(); if (c.state === "suspended") c.resume();
      var o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
      o.type = "sine"; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.45, t + 0.35);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
      o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 0.55);
    } catch (e) {}
  }
  function cuenta() {
    if (fase !== "listo") return;
    fase = "cuenta";
    st.innerHTML = '<div class="marco"></div><div data-num style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center"></div>' +
      '<div style="position:absolute;left:0;right:0;top:200px;text-align:center;font-size:26px;letter-spacing:.42em;text-transform:uppercase;color:' + ORO + '">' + esc(premio.nombre) + ' · desempate</div>' +
      '<div class="ft">Aullame Awards 2026</div>';
    var box = st.querySelector("[data-num]"), n = 3;
    (function paso() {
      if (fase !== "cuenta") return;
      if (n === 0) { revelar(resultado); return; }
      box.innerHTML = '<div class="h" style="font-size:420px;line-height:1;color:' + ORO + ';text-shadow:0 0 80px rgba(233,200,116,.35);animation:auld-num 1s cubic-bezier(.2,.9,.3,1) both">' + n + '</div>';
      golpe(n === 1 ? 110 : 150);
      n--; setTimeout(paso, 1000);
    })();
  }

  function abrir(p) {
    var c = ids(p);
    if (c.length < 2) return;
    premio = p; fase = "abriendo"; info = { votaron: 0, total: 0 };
    abrirOverlay(); pintarVotacion(); pintarEspera("Abriendo la votación…");
    api("POST", "/api/admin/desempate/abrir", { premio: p.nombre, candidatos: c, nuevaRonda: !!p.__desRevelado }).then(function (j) {
      if (fase !== "abriendo") return;
      info.total = j.total || 0; info.votaron = j.votaron || 0;
      if (j.cerrado) { fase = "votando"; listo(j.resultado); return; } // ya se había votado: directo al resultado
      fase = "votando"; pintarContador();
      var fallas = 0;
      poll = setInterval(function () {
        api("GET", "/api/admin/desempate").then(function (d) {
          if (fase !== "votando") return;
          fallas = 0;
          info.votaron = d.votaron || 0; info.total = d.total || info.total; pintarContador();
          if (info.total && info.votaron >= info.total && !cierreT) cierreT = setTimeout(cerrarVotacion, 1500);
        }).catch(function () {
          // sin conexión: los votos quedan guardados en el servidor; se sigue intentando
          if (fase === "votando" && ++fallas >= 3) pintarEspera("Sin conexión… reintentando (los votos no se pierden)");
        });
      }, 1000);
    }).catch(function (e) { fase = "error"; pintarEspera("No se pudo abrir: " + e.message + " · Esc para volver"); });
  }

  function cancelar() {
    if (fase === "votando" || fase === "abriendo" || fase === "cerrando") api("POST", "/api/admin/desempate/cancelar").catch(function () {});
    cerrarOverlay();
  }

  addEventListener("keydown", function (e) {
    var k = e.key;
    if (root) {
      if (fase === "revelado" && (k === "ArrowRight" || k === " " || k === "Enter")) { cerrarOverlay(); return; } // deja pasar → a la presentación
      e.preventDefault(); e.stopImmediatePropagation();
      if (fase === "listo" && (k === "ArrowRight" || k === " " || k === "Enter")) { cuenta(); return; }
      if (k === "Escape") { if (fase === "revelado") cerrarOverlay(); else cancelar(); }
      else if (k === "h" || k === "H") { if (fase === "votando") cerrarVotacion(); }
      return;
    }
    if ((k === "h" || k === "H") && !e.repeat) {
      var a = window.__aullamePasoActual; if (!a || !a.premio) return;
      if (window.__aullameEdit && window.__aullameEdit.activo()) return;
      if (a.premio.dato || ids(a.premio).length < 2) return;
      if (!/^(ganador|segundo|final|comentarios)$/.test(a.p.t)) return;
      e.preventDefault(); e.stopImmediatePropagation();
      abrir(a.premio);
    }
  }, true);
  ["click", "mousedown", "pointerdown", "wheel"].forEach(function (t) { addEventListener(t, function (e) {
    if (!root) return;
    e.stopPropagation(); e.preventDefault();
    if (t !== "click") return;
    if (fase === "listo") cuenta();
    else if (fase === "revelado") { cerrarOverlay(); window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight" })); }
  }, true); });

  window.__aullameDesempate = { abierto: function () { return !!root; }, fase: function () { return fase; } };
})();
