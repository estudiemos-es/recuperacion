const URL_HOJA = (window.AGENTE_ADMIN_CONFIG || {}).googleSheetsWebAppUrl || "";
const $ = id => document.getElementById(id);
const esc = t => String(t).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
// Codifica cada trozo de la ruta, pero deja intacto el «?asignatura=…» (15/12/2026: antes daba 404)
const enc = p => { const i = p.indexOf("?"), r = i < 0 ? p : p.slice(0, i); return r.split("/").map(encodeURIComponent).join("/") + (i < 0 ? "" : p.slice(i)); };

/* ---------- Acceso por teléfono (misma lista autorizada que la página de inicio) ---------- */
function telefono(){ try { return localStorage.getItem("clase_telefono") || ""; } catch(e){ return ""; } }
// Teléfonos bloqueados por el dueño (18/12/2026): solo su huella (js/config.js), nunca el número
async function bloqueado(t){
  const lista = (window.AGENTE_ADMIN_CONFIG || {}).bloqueados || [];
  if (!t || !lista.length || !(window.crypto && crypto.subtle)) return false;
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("bloqueo|" + String(t).replace(/\D/g, "").slice(-9)));
  return lista.includes(Array.from(new Uint8Array(b)).map(x => x.toString(16).padStart(2, "0")).join(""));
}
/* ---------- Asignaturas ya aprobadas que el dueño no quiere ver (15/12/2026; van cifradas con su teléfono) ---------- */
let ASIG_OCULTAS = [];
function ocultarAsignaturas(lista){
  ASIG_OCULTAS = (lista || []).filter(k => /^[a-z]+$/.test(k));
  let st = $("estilo-ocultas");
  if (!st) { st = document.createElement("style"); st.id = "estilo-ocultas"; document.head.appendChild(st); }
  st.textContent = ASIG_OCULTAS.map(k => `.pestana[data-tab=${k}],#reg-asig [data-k=${k}],#bus-filtros [data-k=${k}],#nav-hoja [data-k=${k}]`).join(",") + (ASIG_OCULTAS.length ? "{display:none!important}" : "");
  if (ASIG_OCULTAS.includes(location.hash.slice(1))) abrir("inicio");
  if (RN_FILAS) pintarNotas(RN_FILAS);  // 16/12/2026: repinta el resumen de notas sin ellas
}
/* ---------- Botones de los Sheets del dueño (cifrados: solo se abren con su teléfono) ---------- */
async function mostrarHojas(t){
  const caja = $("mis-hojas");
  caja.classList.add("oculto"); caja.innerHTML = "";
  if (!HOJAS_CIFRADAS || !t || !window.crypto || !crypto.subtle) return;
  try {
    const b64 = x => Uint8Array.from(atob(x), c => c.charCodeAt(0));
    const base = await crypto.subtle.importKey("raw", new TextEncoder().encode("hojas|" + t), "PBKDF2", false, ["deriveKey"]);
    const clave = await crypto.subtle.deriveKey({ name: "PBKDF2", salt: b64(HOJAS_CIFRADAS.s), iterations: HOJAS_CIFRADAS.n, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
    const claro = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64(HOJAS_CIFRADAS.iv) }, clave, b64(HOJAS_CIFRADAS.d));
    const datos = JSON.parse(new TextDecoder().decode(claro));
    if (telefono() !== t) return;
    // Hasta el 13/12/2026 solo había una lista de hojas; ahora {hojas, explicaciones}
    const hojas = Array.isArray(datos) ? datos : (datos.hojas || []);
    EXPLICACIONES = Array.isArray(datos) ? [] : (datos.explicaciones || []);
    ocultarAsignaturas(Array.isArray(datos) ? [] : (datos.ocultar || []));
    hojas.forEach((h, i) => {
      if (!/^https:\/\/docs\.google\.com\//.test(h.url)) return;
      const a = document.createElement("a");
      a.className = "hoja-btn" + (i ? " clase" : "");
      a.href = h.url; a.target = "_blank"; a.rel = "noopener";
      a.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><rect x="4" y="2" width="16" height="20" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 8h8M8 12h8M8 16h8M12 8v8" stroke="currentColor" stroke-width="1.6"/></svg><span></span>';
      a.lastChild.textContent = h.texto;
      caja.appendChild(a);
    });
    // 18/12/2026: el dueño pidió quitar el botón «Explicación» de la barra (las explicaciones se conservan)
    if (false && EXPLICACIONES.length) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "hoja-btn expl";
      b.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.1V17h6v-.2c0-.8.4-1.6 1-2.1A7 7 0 0 0 12 2z"/></svg><span>Explicación</span>';
      b.addEventListener("click", () => abrirExplicaciones());
      caja.appendChild(b);
    }
    caja.classList.toggle("oculto", !caja.children.length);
  } catch (e) { /* otro teléfono: no se puede descifrar y no se muestra nada */ }
}
/* ---------- Explicaciones a medida del dueño (cifradas junto a sus Sheets; 13/12/2026) ---------- */
let EXPLICACIONES = [];
function abrirExplicaciones(id){
  let dlg = $("explicaciones");
  if (!dlg) {
    dlg = document.createElement("dialog");
    dlg.id = "explicaciones";
    dlg.setAttribute("aria-label", "Explicaciones");
    document.body.appendChild(dlg);
    dlg.addEventListener("click", e => {
      if (e.target === dlg || e.target.closest(".cor-x")) { dlg.close(); return; }
      const l = e.target.closest("[data-ex]");
      if (l) { dlg.close(); abrirLibreta(l.dataset.ex); }
    });
  }
  const ASIG = { contabilidad: ["Contabilidad", "#ffb547"], financiera: ["Gestión financiera", "#2fffb2"], rrhh: ["RRHH", "#c06bff"] };
  const lista = EXPLICACIONES.map(x => {
    const a = ASIG[x.asignatura] || ["General", "#38d9ff"];
    return "<button type='button' data-ex='" + esc(x.id) + "' style='--c:" + a[1] + "'><b>" + esc(x.titulo) + "</b><small>" + esc(a[0]) + (x.fecha ? " · " + esc(x.fecha) : "") + "</small></button>";
  }).join("");
  // Índice (14/12/2026): cada explicación se abre aparte, a pantalla completa, como una libreta
  dlg.innerHTML = "<div class='cor-cab'><h3>Explicaciones<small>" + EXPLICACIONES.length + (EXPLICACIONES.length === 1 ? " explicación" : " explicaciones") + " para ti</small></h3><button type='button' class='cor-x' aria-label='Cerrar'>✕</button></div>"
    + "<div class='ex-cuerpo indice'><p class='ex-pista'>Pulsa una y se abre a pantalla completa, como una libreta.</p><nav class='ex-lista' aria-label='Lista de explicaciones'>" + lista + "</nav></div>";
  if (!dlg.open) dlg.showModal();
}
const EX_ASIG = { contabilidad: "Contabilidad y fiscalidad", financiera: "Gestión financiera", rrhh: "Gestión de RRHH" };
function abrirLibreta(id){
  if (!document.getElementById("fuentes-libreta")) {
    const f = document.createElement("link"); f.id = "fuentes-libreta"; f.rel = "stylesheet";
    f.href = "https://fonts.googleapis.com/css2?family=Caveat:wght@400;700&family=Patrick+Hand&display=swap";
    document.head.appendChild(f);
  }
  let lb = $("libreta");
  if (!lb) {
    lb = document.createElement("div");
    lb.id = "libreta"; lb.setAttribute("role", "dialog"); lb.setAttribute("aria-modal", "true"); lb.hidden = true;
    document.body.appendChild(lb);
    lb.addEventListener("click", e => {
      const b = e.target.closest("[data-lb]"); if (!b) return;
      const q = b.dataset.lb;
      if (q === "cerrar") cerrarLibreta(true);
      else if (q === "pc") { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); else if (lb.requestFullscreen) lb.requestFullscreen().catch(() => {}); }
      else abrirLibreta(q);
    });
    document.addEventListener("keydown", e => {
      if (lb.hidden) return;
      if (e.key === "Escape" && !document.fullscreenElement) cerrarLibreta(true);
      else if (e.key === "ArrowRight" && lb.dataset.sig) abrirLibreta(lb.dataset.sig);
      else if (e.key === "ArrowLeft" && lb.dataset.ant) abrirLibreta(lb.dataset.ant);
    });
  }
  const i = Math.max(0, EXPLICACIONES.findIndex(x => x.id === id));
  const x = EXPLICACIONES[i], ant = EXPLICACIONES[i - 1], sig = EXPLICACIONES[i + 1];
  lb.dataset.ant = ant ? ant.id : ""; lb.dataset.sig = sig ? sig.id : "";
  const boton = (y, txt) => y ? "<button type='button' data-lb='" + esc(y.id) + "'>" + txt + "</button>" : "<span></span>";
  lb.innerHTML = "<div class='lb-barra'><button type='button' data-lb='cerrar'>← Todas las explicaciones</button>"
    + "<span class='lb-t'>" + (i + 1) + " de " + EXPLICACIONES.length + " · " + esc(x.titulo) + "</span>"
    + "<button type='button' data-lb='" + esc(ant ? ant.id : "") + "'" + (ant ? "" : " disabled") + " aria-label='Anterior'>‹</button>"
    + "<button type='button' data-lb='" + esc(sig ? sig.id : "") + "'" + (sig ? "" : " disabled") + " aria-label='Siguiente'>›</button>"
    + "<button type='button' class='lb-pc' data-lb='pc' title='Pantalla completa (F11)'>⛶</button>"
    + "<button type='button' data-lb='cerrar' aria-label='Cerrar'>✕</button></div>"
    + "<div class='lb-scroll'><article class='lb-hoja'><span class='lb-asig'>" + esc(EX_ASIG[x.asignatura] || "Apuntes") + "</span><h3>" + esc(x.titulo) + "</h3>"
    + (x.tema ? "<p class='lb-tema'>" + esc(x.tema) + (x.fecha ? " · " + esc(x.fecha) : "") + "</p>" : "")
    + x.html + "</article>"
    + "<div class='lb-pie'>" + boton(ant, "‹ " + esc(ant ? ant.titulo : "")) + boton(sig, esc(sig ? sig.titulo : "") + " ›") + "</div></div>";
  const nueva = lb.hidden;
  lb.hidden = false;
  document.documentElement.style.overflow = "hidden";
  lb.querySelector(".lb-scroll").scrollTop = 0;
  if (nueva && lb.requestFullscreen && !document.fullscreenElement) lb.requestFullscreen().catch(() => {});
}
function cerrarLibreta(volver){
  const lb = $("libreta"); if (!lb) return;
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  lb.hidden = true;
  document.documentElement.style.overflow = "";
  if (volver) abrirExplicaciones();
}
function mostrar(){
  const t = telefono();
  $("acceso").classList.toggle("oculto", !!t);
  $("app").classList.toggle("oculto", !t);
  if (t) { $("mi-tel").innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="2" width="12" height="20" rx="2.5"/><line x1="11" y1="18" x2="13" y2="18"/></svg><span></span>'; $("mi-tel").lastChild.textContent = "***" + t.slice(-4); $("mi-tel").title = "Tu teléfono (oculto para que no se vea en capturas ni vídeos)"; abrir(location.hash.slice(1) || "inicio"); cargarNotas(); cargarRegistro(); mostrarHojas(t); }
  else setTimeout(() => $("acceso-tel").focus(), 50);
}
$("form-acceso").addEventListener("submit", async ev => {
  ev.preventDefault();
  const valor = $("acceso-tel").value.trim();
  if (!valor) return;
  $("acceso-btn").disabled = true; $("acceso-btn").textContent = "Comprobando…"; $("acceso-error").textContent = "";
  try {
    if (await bloqueado(valor)) { $("acceso-error").textContent = "❌ Número no autorizado. Pide acceso al administrador."; return; }
    const cli = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    const { data, error } = await cli.rpc("check_phone_access", { phone_input: valor });
    if (error) throw new Error("No se pudo conectar con el servidor.");
    if (data === true) { localStorage.setItem("clase_telefono", valor); mostrar(); }
    else $("acceso-error").textContent = "❌ Número no autorizado. Pide acceso al administrador.";
  } catch (e) { $("acceso-error").textContent = "⚠️ " + e.message; }
  finally { $("acceso-btn").disabled = false; $("acceso-btn").textContent = "Entrar"; }
});
// Al abrir la portada se vuelve a comprobar el teléfono guardado (18/12/2026): si está bloqueado o ya no está
// en la lista autorizada, se cierra la sesión. Si el servidor no contesta, no se echa a nadie.
(async () => {
  const t = telefono(); if (!t) return;
  let fuera = await bloqueado(t);
  if (!fuera) try {
    const { data, error } = await window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY).rpc("check_phone_access", { phone_input: t });
    if (!error && data === false) fuera = true;
  } catch (e) {}
  if (fuera) { localStorage.removeItem("clase_telefono"); location.hash = ""; location.reload(); }
})();
$("salir").addEventListener("click", () => { localStorage.removeItem("clase_telefono"); ocultarAsignaturas([]); $("mis-hojas").classList.add("oculto"); $("mis-hojas").innerHTML = ""; location.hash = ""; mostrar(); });

/* ---------- Pestañas ---------- */
function abrir(tab){
  if (!["inicio","contabilidad","financiera","rrhh","utilidades"].includes(tab)) tab = "inicio";
  if (ASIG_OCULTAS.includes(tab)) tab = "inicio";
  document.querySelectorAll(".pestana").forEach(b => b.classList.toggle("on", b.dataset.tab === tab));
  $("tab-inicio").classList.toggle("oculto", tab !== "inicio");
  $("tab-utilidades").classList.toggle("oculto", tab !== "utilidades");
  $("tab-asig").classList.toggle("oculto", tab === "inicio" || tab === "utilidades");
  if (tab === "utilidades") { const f = $("calc-frame"); if (!f.src) abrirCalc(document.querySelector(".calc-tab.on")); }
  else if (tab !== "inicio") pintarAsignatura(tab);
  // 18/12/2026: «Mis fallos» está arriba; abre los fallos de la asignatura que tengas abierta
  $("fallos-btn").href = $("pest-fallos").href = (DATOS[tab] && DATOS[tab].fallos) || "evaluacion/repaso-fallos/repaso_fallos.html";
  history.replaceState(null, "", "#" + tab);
  if (window.navMarcar) window.navMarcar(tab);
  if (tab === "inicio" && typeof HOY_FILAS !== "undefined" && HOY_FILAS.length) setTimeout(dibujarEvolucion, 0);
}
document.querySelectorAll(".pestana[data-tab]").forEach(b => b.addEventListener("click", () => { abrir(b.dataset.tab); scrollTo({top:0}); }));
function abrirCalc(b){
  document.querySelectorAll(".calc-tab").forEach(x => x.classList.toggle("on", x === b));
  const f = $("calc-frame"); f.style.height = (b.dataset.h || 900) + "px"; f.src = b.dataset.src;
  // 18/12/2026: el boletín ajusta el alto del marco a su contenido (con el dueño solo tiene 2 plantillas)
  if (window.calcObs) { window.calcObs.disconnect(); window.calcObs = null; }
  f.onload = () => {
    if (!b.dataset.auto) return;
    try {
      const d = f.contentDocument;
      const st = d.createElement("style"); st.textContent = "html,body{min-height:0!important;height:auto!important}"; d.head.appendChild(st);
      const ajustar = () => { f.style.height = Math.max(400, d.documentElement.scrollHeight) + "px"; };
      ajustar();
      window.calcObs = new ResizeObserver(ajustar); window.calcObs.observe(d.body);
    } catch (e) {}
  };
}
document.querySelectorAll(".calc-tab").forEach(b => b.addEventListener("click", () => abrirCalc(b)));

// EVA que llevan las preguntas del Ejercicio de Recuperación de MEDAC (colocar_recuperacion.py, 13/12/2026)
const EVA_RECUPERACION = {contabilidad: [7, 8], financiera: [6, 7]};
// EVA hechas con el examen ordinario oficial de diciembre (Contabilidad 8132, Gestión financiera 8131, RRHH 8130)
const EVA_DICIEMBRE = {contabilidad: [9], financiera: [9], rrhh: [9]};
// EVA 10: preguntas nuevas de los simulacros que pasaron a la clase (15/12/2026)
const EVA_SIMULACRO = {contabilidad: [10], financiera: [10], rrhh: [10]};
// 17/12/2026: preguntas de los Kahoot de las clases PRE EXAMEN, partidas en tests de máx. 30 (crear_kahoot.py)
const EVA_KAHOOT = {financiera: [11, 12], contabilidad: [11, 12], rrhh: [11, 12]};
const numKahoot = (k, n) => (EVA_KAHOOT[k] || []).indexOf(n) + 1;
// 18/12/2026: cada botón lleva una ficha (se ve al pasar el ratón) que explica de dónde salen sus preguntas.
// ficha = {k: etiqueta pequeña, t: título, d: explicación, m: [datos cortos]}
function boton(href, k, n, ficha){
  const f = typeof ficha === "string" ? { t: ficha } : ficha;
  const aria = [f.t, f.d].filter(Boolean).join(". ");
  return `<a class="btn" href="${enc(href)}" aria-label="${esc(aria)}" data-ficha="${esc(JSON.stringify(f))}"><span class="k">${k}</span><span class="n">${n}</span></a>`;
}
const dos = n => String(n).padStart(2, "0");
const preg = e => e.q ? e.q + " preguntas" : "";
function fichaEva(k, a, e){
  const kn = numKahoot(k, e.n);
  if (kn) {
    const r = e.rango ? `N.º ${e.rango[0]} a ${e.rango[1]}` : "";
    return { k: a.nombre + " · Kahoot " + kn, t: "Kahoot de la clase PRE EXAMEN",
      d: `Las preguntas del Kahoot que la profesora hizo en la clase de repaso${e.fecha ? " del " + e.fecha : ""}, justo antes del examen ordinario. ${e.total ? "Son " + e.total + " preguntas distintas, repartidas en dos tests; este es el " + (kn === 1 ? "primero" : "segundo") + "." : ""} Cada una lleva su explicación y el tema de los apuntes del que sale.`,
      m: [preg(e), r, "Con solución"].filter(Boolean) };
  }
  if ((EVA_DICIEMBRE[k] || []).includes(e.n))
    return { k: a.nombre + " · Examen", t: "Examen ordinario de diciembre",
      d: "Las preguntas del examen oficial de diciembre de este curso, tal como las corrigió la profesora en su vídeo. Las respuestas son las de la hoja oficial de soluciones.",
      m: [preg(e), "Solución oficial", "Curso 26-27"].filter(Boolean) };
  if ((EVA_RECUPERACION[k] || []).includes(e.n))
    return { k: a.nombre + " · Evaluación " + dos(e.n), t: "Ejercicio de Recuperación",
      d: "Preguntas del Ejercicio de Recuperación que MEDAC publicó en el campus, junto con preguntas de los tests de la 2.ª evaluación. Todas las respuestas están comprobadas con los apuntes.",
      m: [preg(e), "Recuperación", "Campus MEDAC"].filter(Boolean) };
  const ev = e.ev === 2 ? "2.ª" : "1.ª";
  return { k: a.nombre + " · Evaluación " + dos(e.n), t: "Tests de la " + ev + " evaluación",
    d: `Preguntas reales de los tests de la ${ev} evaluación del campus de MEDAC, recogidas de 30 intentos y comprobadas con los apuntes de la asignatura.`,
    m: [preg(e), ev + " evaluación", "Campus MEDAC"].filter(Boolean) };
}
function pintarAsignatura(k){
  const a = DATOS[k];
  const recup = EVA_RECUPERACION[k] || [];
  const dic = EVA_DICIEMBRE[k] || [];
  const sim = EVA_SIMULACRO[k] || [];
  // 17/12/2026: el usuario pidió quitar los botones del simulacro (EVA 10); los archivos siguen ahí
  const evasVis = a.evas.filter(e => !sim.includes(e.n));
  const evas = evasVis.map(e => numKahoot(k, e.n)
    ? boton(e.ruta, "KAHOOT", String(numKahoot(k, e.n)), fichaEva(k, a, e)).replace('class="btn"','class="btn eva-kahoot"')
    : sim.includes(e.n)
    ? boton(e.ruta, "SIMULACRO", String(e.n).padStart(2,"0"), a.nombre + " · Evaluación " + e.n + " · preguntas nuevas del simulacro").replace('class="btn"','class="btn eva-dic"')
    : dic.includes(e.n)
    ? boton(e.ruta, "EXAMEN DE", "DICIEMBRE", fichaEva(k, a, e)).replace('class="btn"','class="btn eva-dic"')
    : recup.includes(e.n)
    ? boton(e.ruta, "RECUPERACIÓN", String(e.n).padStart(2,"0"), fichaEva(k, a, e)).replace('class="btn"','class="btn eva-recup"')
    : boton(e.ruta, "EVA", String(e.n).padStart(2,"0"), fichaEva(k, a, e))).join("");
  const temas = a.temas.map(t => {
    const r = a.resumenes.find(x => x.n === t.n);
    return boton(t.ruta, "TEMA", dos(t.n), { k: a.nombre + " · Tema " + dos(t.n), t: r ? r.titulo : "Tema " + t.n,
      d: "Test de práctica con preguntas sobre este tema de los apuntes, cada una con su explicación.", m: ["30 preguntas", "Por tema"] });
  }).join("");
  const res = a.resumenes.map(r => `<a class="res-linea" href="${enc(r.ruta)}" target="_blank" title="${esc("Resumen en PDF · Tema " + r.n + ": " + r.titulo)}"><b>TEMA ${String(r.n).padStart(2,"0")}</b><span>${esc(r.titulo)}</span></a>`).join("");
  $("tab-asig").innerHTML = `
    <div class="fila">
      <section class="panel eva"><div class="panel-cab"><h2>Evaluaciones</h2><span class="totales">${a.preguntas ? `<em>${a.preguntas.toLocaleString("es-ES")}</em> preguntas sin repetir` : `${evasVis.length} exámenes`}${a.ncasos ? ` · <em>${a.ncasos.toLocaleString("es-ES")}</em> casos prácticos` : ""}</span></div>
        <div class="aviso-insiste" role="note"><span class="ai-ico" aria-hidden="true">!</span><div><b>Insiste en estos tests</b><p>Hay muchas probabilidades de que <strong>gran parte del examen salga de aquí</strong>. Repítelos hasta acertarlos todos.</p></div></div>
        <div class="botones">${evas}</div>
        <div class="acciones solo"><a class="accion" href="${enc(a.casos)}">✎ Casos prácticos</a></div>
      </section>
      <section class="panel temas"><div class="panel-cab"><h2>Tests por tema</h2><span>${a.temas.length} tests de 30 preguntas</span></div>
        <div class="aviso-temas" role="note"><span class="at-ico" aria-hidden="true">i</span><div><b>Tests de apoyo</b><p>Preguntas creadas a partir de cada tema de los apuntes. No son lo más importante, pero hacerlos te ayuda a afianzar el temario.</p></div></div>
        <div class="botones">${temas}</div>
      </section>
    </div>
    <section class="panel resumenes" style="margin-top:18px"><div class="panel-cab"><h2>Resúmenes por tema</h2>
      ${a.completo ? `<a class="pildora" href="${enc(a.completo)}" target="_blank">📄 Todos en PDF</a>` : ""}</div>
      <div class="res-lineas">${res}</div>
    </section>`;
  igualarAvisos();
}
// 18/12/2026: los avisos de Evaluaciones y Tests por tema con el mismo alto cuando están lado a lado
function igualarAvisos(){
  const a = document.querySelector("#tab-asig .aviso-insiste"), b = document.querySelector("#tab-asig .aviso-temas");
  if (!a || !b) return;
  a.style.height = b.style.height = "";
  if (Math.abs(a.getBoundingClientRect().top - b.getBoundingClientRect().top) > 4) return;  // uno debajo del otro (móvil)
  const h = Math.max(a.offsetHeight, b.offsetHeight) + "px";
  a.style.height = b.style.height = h;
}
addEventListener("resize", () => { clearTimeout(igualarAvisos.t); igualarAvisos.t = setTimeout(igualarAvisos, 120); });
if (document.fonts) document.fonts.ready.then(() => igualarAvisos());

// ---------- Buscador (14/12/2026): preguntas de EVA y temas (js/buscador.json), temas y resúmenes ----------
(function(){
  const dlg = $("buscador"), inp = $("bus-q"), res = $("bus-res");
  const COL = { contabilidad: "#ffb547", financiera: "#2fffb2", rrhh: "#c06bff" };
  const NOM = { contabilidad: "Contabilidad", financiera: "Gestión financiera", rrhh: "RRHH" };
  const nrm = s => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  let BANCO = null, cargando = null, filtroK = "", t = 0;
  const cargar = () => cargando || (cargando = fetch("js/buscador.json").then(r => r.json()).then(d => {
    BANCO = d.map(x => Object.assign(x, { n: nrm(x.q + " " + x.r + " " + x.e) }));
  }).catch(() => { BANCO = []; res.innerHTML = "<p class='bus-info'>No se pudo cargar el buscador. Comprueba la conexión.</p>"; }));
  // Palabras completas: «van» encuentra «VAN» o «van», pero no «relevante» (letras = a-z, 0-9 y ñ, sin tildes)
  const reTerm = p => new RegExp("(^|[^a-z0-9\u00f1])(" + p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")(?=[^a-z0-9\u00f1]|$)", "g");
  const marcar = (txt, ps) => {
    const raw = String(txt || ""), n = nrm(raw), tramos = [];
    ps.forEach(p => { const re = reTerm(p); let m; while ((m = re.exec(n))) { const ini = m.index + m[1].length; tramos.push([ini, ini + p.length]); re.lastIndex = ini + p.length; } });
    tramos.sort((a, b) => a[0] - b[0]);
    let out = "", i = 0;
    tramos.forEach(([a, b]) => { if (a < i) return; out += esc(raw.slice(i, a)) + "<mark>" + esc(raw.slice(a, b)) + "</mark>"; i = b; });
    return out + esc(raw.slice(i));
  };
  function buscar(){
    const q = nrm(inp.value).trim();
    const ps = q.split(/\s+/).filter(p => p.length >= 2);
    if (q.length < 3 || !ps.length) { res.innerHTML = "<p class='bus-info'>Escribe al menos 3 letras. Busca en las preguntas de las EVA y de los tests por tema, en sus respuestas y en los títulos de los temas y resúmenes.</p>"; return; }
    if (!BANCO) { res.innerHTML = "<p class='bus-info'>Cargando preguntas…</p>"; cargar().then(buscar); return; }
    const res_ = ps.map(reTerm);
    const ok = x => res_.every(re => { re.lastIndex = 0; return re.test(x); });
    // Temas y resúmenes (de los datos de la portada)
    const temas = [];
    Object.keys(DATOS).forEach(k => {
      if (filtroK && k !== filtroK) return;
      (DATOS[k].temas || []).forEach(tm => {
        if (!tm.titulo || !ok(nrm(tm.titulo))) return;
        const r = (DATOS[k].resumenes || []).find(x => x.n === tm.n);
        temas.push("<a class='bus-tema' style='--c:" + COL[k] + "' href='" + enc(r ? r.ruta : tm.ruta) + "'" + (r ? " target='_blank' rel='noopener'" : "") + "><span>" + marcar("Tema " + tm.n + " · " + tm.titulo, ps) + "</span><small>" + NOM[k] + (r ? " · resumen PDF" : " · test") + "</small></a>");
      });
    });
    const hits = BANCO.filter(x => (!filtroK || x.a === filtroK) && ok(x.n));
    const MAX = 60;
    let h = "<p class='bus-info'>" + (hits.length + temas.length ? hits.length + (hits.length === 1 ? " pregunta" : " preguntas") + (temas.length ? " · " + temas.length + (temas.length === 1 ? " tema" : " temas") : "") : "Sin resultados. Prueba con otra palabra o quita alguna.") + "</p>";
    if (temas.length) h += "<div class='bus-grupo'>Temas y resúmenes</div>" + temas.join("");
    if (hits.length) h += "<div class='bus-grupo'>Preguntas</div>" + hits.slice(0, MAX).map(x =>
      "<details class='bus-preg' style='--c:" + COL[x.a] + "'><summary><div class='bus-q'>" + marcar(x.q, ps) + "</div><div class='bus-meta'><span class='asig'>" + NOM[x.a] + "</span>"
      + x.f.map(f => "<a href='" + enc(f[1]) + "'>" + esc(f[0]) + "</a>").join("") + "</div></summary>"
      + "<div class='bus-det'><p class='ok'>✓ " + marcar(x.r, ps) + "</p>" + (x.e ? "<p>" + marcar(x.e, ps) + "</p>" : "") + "</div></details>").join("")
      + (hits.length > MAX ? "<p class='bus-info'>Y " + (hits.length - MAX) + " más: añade otra palabra para afinar.</p>" : "");
    res.innerHTML = h;
  }
  window.abrirBuscador = () => { if (!dlg.open) dlg.showModal(); cargar(); setTimeout(() => inp.focus(), 30); };
  $("bus-cerrar").addEventListener("click", () => dlg.close());
  dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });
  inp.addEventListener("input", () => { clearTimeout(t); t = setTimeout(buscar, 180); });
  $("bus-filtros").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    filtroK = b.dataset.k;
    document.querySelectorAll("#bus-filtros button").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
    buscar();
  });
  document.addEventListener("keydown", e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k" && !$("app").classList.contains("oculto")) { e.preventDefault(); window.abrirBuscador(); }
  });
})();

// ---------- App instalable y tests sin conexión (14/12/2026) ----------
(function(){
  let aviso = null;
  const btnI = $("app-instalar"), btnG = $("app-guardar"), est = $("app-estado"), barra = $("app-barra");
  const instalada = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  function pintarInstalar(){
    if (instalada()) { btnI.textContent = "✓ App instalada"; btnI.disabled = true; return; }
    btnI.disabled = false;
  }
  addEventListener("beforeinstallprompt", e => { e.preventDefault(); aviso = e; pintarInstalar(); });
  addEventListener("appinstalled", () => { aviso = null; est.innerHTML = "<b>✓ App instalada.</b> Ya la tienes en tu pantalla de inicio."; pintarInstalar(); });
  btnI.addEventListener("click", async () => {
    if (aviso) { aviso.prompt(); try { await aviso.userChoice; } catch (e) {} aviso = null; return; }
    est.textContent = ios ? "En iPhone: abre esta web en Safari, toca Compartir (□↑) y elige «Añadir a pantalla de inicio»."
      : "En el menú del navegador (⋮), elige «Instalar app» o «Añadir a pantalla de inicio».";
  });
  pintarInstalar();
  // Lista de páginas para usar sin conexión: todas las EVA, temas, casos, repaso y calculadoras
  function paginas(){
    const l = ["index.html", "js/config.js", "js/clase.js", "js/navegacion.js", "js/fondo.js", "js/buscador.json",
      "evaluacion/repaso-fallos/repaso_fallos.html", "evaluacion/repaso-fallos/repaso_examen.html",
      "utilidades/boletin_calificaciones.html", "utilidades/calculadora_examen_neon.html", "utilidades/calculadora_notas_asignatura.html"];
    Object.values(DATOS).forEach(a => { (a.evas || []).concat(a.temas || []).forEach(x => l.push(x.ruta)); if (a.casos) l.push(a.casos); });
    return l.map(enc);
  }
  async function contarGuardadas(){
    if (!("caches" in window)) return;
    const c = await caches.open("clase-web"), l = paginas();
    let n = 0; for (const u of l) if (await c.match(u)) n++;
    if (n >= l.length) { btnG.textContent = "✓ Tests guardados · actualizar"; est.innerHTML = "<b>✓ Todo guardado:</b> puedes hacer los tests sin conexión."; }
    else if (n > 1) est.textContent = n + " de " + l.length + " páginas ya guardadas en este dispositivo.";
  }
  btnG.addEventListener("click", async () => {
    if (!("caches" in window) || !("serviceWorker" in navigator)) { est.textContent = "Este navegador no permite guardar la web sin conexión."; return; }
    const l = paginas(), c = await caches.open("clase-web");
    btnG.disabled = true; barra.hidden = false; let ok = 0, mal = 0;
    for (let i = 0; i < l.length; i++) {
      try { const r = await fetch(l[i], { cache: "reload" }); if (r.ok) { await c.put(l[i], r); ok++; } else mal++; } catch (e) { mal++; }
      barra.firstChild.style.width = Math.round(100 * (i + 1) / l.length) + "%";
      est.textContent = "Guardando… " + (i + 1) + " de " + l.length;
    }
    btnG.disabled = false; setTimeout(() => { barra.hidden = true; }, 800);
    est.innerHTML = mal ? "Guardadas " + ok + " páginas; " + mal + " no se pudieron (¿sin conexión?). Vuelve a intentarlo con internet."
      : "<b>✓ " + ok + " páginas guardadas.</b> Ya puedes hacer los tests sin conexión. Los resúmenes PDF se guardan al abrirlos.";
    btnG.textContent = "✓ Tests guardados · actualizar";
  });
  contarGuardadas();
})();

/* ---------- Tu camino al examen (14/12/2026) ---------- */
const EXAMEN = new Date(2027, 0, 16);   // Exámenes de recuperación: 16 de enero de 2027
function pintarCuentaAtras(){
  const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
  const dias = Math.round((EXAMEN - hoy) / 86400000);
  $("hoy-dias").innerHTML = dias > 1 ? dias + "<small>días</small>" : dias === 1 ? "1<small>día</small>" : dias === 0 ? "¡Hoy!" : "Hecho";
  $("hoy-fecha").textContent = dias >= 0 ? "sábado, 16 de enero de 2027 · 9:00 h" : "El examen ya pasó: ¡enhorabuena por el esfuerzo!";
}
pintarCuentaAtras();
// Fecha de un intento («13/12», «13/12/2026» o «2026-12-13») → Date local. Sin año: el más reciente que no sea futuro.
function fechaIntento(s){
  s = String(s || "");
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
  m = s.match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?/);
  if (!m) return null;
  const hoy = new Date();
  let y = m[3] ? (+m[3] < 100 ? 2000 + +m[3] : +m[3]) : hoy.getFullYear();
  let d = new Date(y, +m[2] - 1, +m[1]);
  if (!m[3] && d > hoy) d = new Date(y - 1, +m[2] - 1, +m[1]);
  return d;
}
const claveDia = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
let HOY_FILAS = [];
function pintarCamino(filas){
  HOY_FILAS = filas || [];
  // Racha: días seguidos con algún test, contando hasta hoy (o hasta ayer si hoy aún no has hecho ninguno)
  const dias = new Set();
  HOY_FILAS.forEach(r => { const d = fechaIntento(r[0]); if (d) dias.add(claveDia(d)); });
  const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
  const cursor = new Date(hoy);
  if (!dias.has(claveDia(cursor))) cursor.setDate(cursor.getDate() - 1);
  let racha = 0;
  while (dias.has(claveDia(cursor))) { racha++; cursor.setDate(cursor.getDate() - 1); }
  const orden = Array.from(dias).sort();
  let mejor = 0, seguidos = 0, previo = null;
  orden.forEach(k => {
    const d = new Date(k + "T00:00:00");
    seguidos = previo && Math.round((d - previo) / 86400000) === 1 ? seguidos + 1 : 1;
    mejor = Math.max(mejor, seguidos); previo = d;
  });
  $("hoy-racha-txt").classList.remove("ec-brillo-t");
  $("hoy-racha").innerHTML = racha + "<small>" + (racha === 1 ? "día" : "días") + "</small>";
  $("hoy-racha-txt").textContent = !dias.size ? "Haz tu primer test para empezar"
    : racha === 0 ? "Haz un test hoy para empezar otra · mejor: " + mejor
    : (dias.has(claveDia(hoy)) ? "¡Hoy ya has estudiado!" : "Haz un test hoy para no perderla") + " · mejor: " + mejor;
  dibujarEvolucion();
}
// Gráfica: nota media de cada día por asignatura (EVA y temas). Colores validados para fondo oscuro.
const EVO_ASIG = [["contabilidad", "Contabilidad", "#d98420"], ["financiera", "Gestión financiera", "#0fb07c"], ["rrhh", "RRHH", "#b866ff"]];
function dibujarEvolucion(){
  // Un punto por cada test hecho (EVA y temas), en orden de fecha; una línea por asignatura (13/12/2026)
  const caja = $("hoy-svg");
  if (!caja || (caja.offsetParent === null && caja.dataset.w)) return;
  const tests = [];
  HOY_FILAS.forEach(r => {
    const d = fechaIntento(r[0]), k = claveAsig(r[1]), n = parseFloat(String(r[5]).replace(",", "."));
    if (!d || !k || isNaN(n)) return;
    const eva = /evalu/i.test(String(r[3]) + String(r[2])), num = +((String(r[2]).match(/(\d+)/) || [])[1] || 0);
    tests.push({ d, c: claveDia(d), k, n, eva, num, int: +r[4] || 1, et: (eva ? "EVA " : "T") + String(num).padStart(2, "0") });
  });
  tests.sort((a, b) => a.c.localeCompare(b.c) || (b.eva - a.eva) || a.num - b.num || a.int - b.int);
  $("hoy-ley").innerHTML = EVO_ASIG.map(a => "<span><i style='--k:" + a[2] + "'></i>" + a[1] + "</span>").join("") + "<span><i style='--k:rgba(255,255,255,.35)'></i>Aprobado (5)</span>";
  if (!tests.length) { caja.innerHTML = "<p class='vacio'>Cuando hagas tests, aquí verás la nota de cada uno.</p>"; return; }
  const W = Math.max(280, Math.round(caja.clientWidth || 600)), H = W < 500 ? 200 : 232;
  caja.dataset.w = W;
  const m = { l: 30, r: W < 500 ? 12 : 92, t: 16, b: 40 };
  const iw = W - m.l - m.r, ih = H - m.t - m.b, N = tests.length;
  const x = i => m.l + (N === 1 ? iw / 2 : 14 + i * (iw - 28) / (N - 1));
  const y = v => m.t + ih - v / 10 * ih;
  const corto = c => { const p = c.split("-"); return +p[2] + "/" + +p[1]; };
  const f2 = v => v.toFixed(2).replace(".", ",");
  const NOM = { contabilidad: "Contabilidad", financiera: "Gestión financiera", rrhh: "RRHH" };
  const COL = Object.fromEntries(EVO_ASIG.map(a => [a[0], a[2]]));
  let s = "<svg viewBox='0 0 " + W + " " + H + "' role='img' aria-label='Nota de cada test realizado, por asignatura'>";
  [0, 5, 10].forEach(v => {
    s += "<line x1='" + m.l + "' x2='" + (W - m.r) + "' y1='" + y(v) + "' y2='" + y(v) + "' stroke='" + (v === 5 ? "rgba(255,255,255,.35)" : "rgba(255,255,255,.08)") + "'" + (v === 5 ? " stroke-dasharray='4 4'" : "") + "/>";
    s += "<text x='" + (m.l - 8) + "' y='" + (y(v) + 4) + "' text-anchor='end' fill='#93a7c2' font-size='11'>" + v + "</text>";
  });
  // Eje X: nombre de cada test y, debajo, la fecha cuando cambia de día
  const paso = Math.max(1, Math.ceil(N / Math.max(1, Math.floor((iw - 28) / 52))));
  let diaPrev = "";
  tests.forEach((t, i) => {
    if (i % paso === 0 || i === N - 1) s += "<text x='" + x(i).toFixed(1) + "' y='" + (H - 22) + "' text-anchor='middle' fill='#c9d8ea' font-size='10.5'>" + t.et + "</text>";
    if (t.c !== diaPrev) {
      if (i) s += "<line x1='" + ((x(i) + x(i - 1)) / 2).toFixed(1) + "' x2='" + ((x(i) + x(i - 1)) / 2).toFixed(1) + "' y1='" + m.t + "' y2='" + (H - 4) + "' stroke='rgba(255,255,255,.07)'/>";
      s += "<text x='" + x(i).toFixed(1) + "' y='" + (H - 6) + "' text-anchor='" + (N === 1 ? "middle" : "start") + "' fill='#7d8ba3' font-size='10.5'>" + corto(t.c) + "</text>";
      diaPrev = t.c;
    }
  });
  const finales = [];
  EVO_ASIG.forEach(a => {
    const pts = tests.map((t, i) => t.k === a[0] ? [x(i), y(t.n), t.n] : null).filter(Boolean);
    if (!pts.length) return;
    if (pts.length > 1) s += "<polyline fill='none' stroke='" + a[2] + "' stroke-width='2' stroke-linejoin='round' stroke-linecap='round' points='" + pts.map(p => p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" ") + "'/>";
    pts.forEach(p => { s += "<circle cx='" + p[0].toFixed(1) + "' cy='" + p[1].toFixed(1) + "' r='4.5' fill='" + a[2] + "' stroke='#0a1222' stroke-width='2'/>"; });
    const u = pts[pts.length - 1];
    finales.push({ y: u[1], t: a[1], v: u[2] });
  });
  // Etiquetas directas al final (última nota de cada asignatura), separadas para que no se pisen
  if (W >= 500) {
    finales.sort((p, q) => p.y - q.y);
    finales.forEach((p, i) => { if (i && p.y - finales[i - 1].y < 15) p.y = finales[i - 1].y + 15; });
    finales.forEach(p => { s += "<text x='" + (W - m.r + 8) + "' y='" + (p.y + 4) + "' fill='#e9f3ff' font-size='11'>" + esc(p.t.replace("Gestión financiera", "Financiera")) + " " + f2(p.v) + "</text>"; });
  }
  s += "<line id='hoy-cruz' y1='" + m.t + "' y2='" + (m.t + ih) + "' stroke='rgba(159,220,255,.5)' visibility='hidden'/>";
  s += "<circle id='hoy-foco' r='8' fill='none' stroke-width='2' visibility='hidden'/>";
  s += "<rect id='hoy-zona' x='" + m.l + "' y='0' width='" + iw + "' height='" + H + "' fill='transparent'/>";
  s += "</svg><div class='hoy-tip' id='hoy-tip' hidden></div>";
  caja.innerHTML = s;
  const svg = caja.querySelector("svg"), cruz = $("hoy-cruz"), foco = $("hoy-foco"), tip = $("hoy-tip");
  const mover = ev => {
    const p = (ev.touches ? ev.touches[0] : ev);
    const r = svg.getBoundingClientRect(), px = (p.clientX - r.left) * W / r.width;
    const i = N === 1 ? 0 : Math.max(0, Math.min(N - 1, Math.round((px - m.l - 14) / ((iw - 28) / (N - 1)))));
    const t = tests[i], X = x(i);
    cruz.setAttribute("x1", X); cruz.setAttribute("x2", X); cruz.setAttribute("visibility", "visible");
    foco.setAttribute("cx", X); foco.setAttribute("cy", y(t.n)); foco.setAttribute("stroke", COL[t.k]); foco.setAttribute("visibility", "visible");
    tip.innerHTML = "<b>" + corto(t.c) + " · " + (t.eva ? "Evaluación " : "Tema ") + String(t.num).padStart(2, "0") + "</b>"
      + "<div><i style='--k:" + COL[t.k] + "'></i>" + NOM[t.k] + " <small>(intento " + t.int + ")</small><em>" + f2(t.n) + "</em></div>";
    tip.hidden = false;
    const left = X * r.width / W;
    tip.style.left = Math.max(80, Math.min(r.width - 80, left)) + "px";
    tip.style.top = (y(t.n) * r.height / H - tip.offsetHeight - 10 < 0 ? y(t.n) * r.height / H + 12 : y(t.n) * r.height / H - tip.offsetHeight - 10) + "px";
  };
  const salir = () => { cruz.setAttribute("visibility", "hidden"); foco.setAttribute("visibility", "hidden"); tip.hidden = true; };
  const zona = $("hoy-zona");
  zona.addEventListener("mousemove", mover); zona.addEventListener("mouseleave", salir);
  zona.addEventListener("touchstart", mover, { passive: true }); zona.addEventListener("touchmove", mover, { passive: true });
}
let hoyTimer = 0;
addEventListener("resize", () => { clearTimeout(hoyTimer); hoyTimer = setTimeout(() => { if (HOY_FILAS.length) dibujarEvolucion(); }, 200); });

/* ---------- Mis notas (desde el Google Sheet de la clase) ---------- */
function claveAsig(n){ n = String(n||"").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,""); return n.includes("contab") ? "contabilidad" : n.includes("financ") ? "financiera" : (n.includes("recursos") || n.includes("rrhh")) ? "rrhh" : ""; }
function color(x){ return x>=9?"#1f8a5b":x>=8?"#3f7d3a":x>=7?"#8a6d1f":x>=5?"#8a3a1f":"#8a1f2e"; }
function cargarNotas(){
  // Desde el 14/12/2026 las notas se calculan con lo que hay en TU Google Sheet (accion=registro):
  // si borras un intento en el Sheet, desaparece también del resumen.
  if (!URL_HOJA) { $("notas-estado").textContent = ""; $("notas").innerHTML = '<p class="vacio">El registro de notas se activará en breve. Mientras tanto, puedes hacer los tests con normalidad.</p>'; return; }
  $("notas-estado").textContent = "Leyendo tu Google Sheet…";
}
const NOMBRE_ASIG = { "CONTABILIDAD": "Contabilidad y fiscalidad", "GESTIÓN FINANCIERA": "Gestión financiera", "GESTIÓN DE RRHH": "Gestión de RRHH" };
function filasDesdeRegistro(reg){
  const filas = [];
  Object.keys(reg || {}).forEach(nombre => {
    const esEva = nombre.indexOf("EVA. ") === 0;
    const asig = NOMBRE_ASIG[nombre.replace(/^EVA\. /, "")];
    if (!asig) return;
    (reg[nombre] || []).forEach(b => {
      // 17/12/2026: el simulacro (EVA 10) ya no se muestra ni cuenta en las medias
      if (esEva && (EVA_SIMULACRO[claveAsig(asig)] || []).includes(b.n)) return;
      const hechos = (b.intentos || []).map((it, k) => ({ it, k })).filter(x => (x.it.r || "").replace(/-/g, ""));
      // 02/01/2027: por fecha real (el Sheet guarda «dd/MM» sin año); antes «mes×100+día» ponía el 02/01 antes del 29/12
      const orden = f => { const d = fechaIntento(f); return d ? d.getTime() : 0; };
      hechos.sort((x, y) => orden(x.it.f) - orden(y.it.f) || x.k - y.k);
      hechos.forEach((x, i) => filas.push([x.it.f || "", asig, (esEva ? "Evaluación " : "Tema ") + b.n, esEva ? "Evaluación" : "Tema", String(i + 1), coma(notaDe(x.it.r))]));
    });
  });
  return filas;
}
// Las calculadoras no tienen scroll propio: el marco toma la altura de su contenido
// y se reajusta cuando este cambia (14/12/2026). Solo queda el scroll de la página.
(function(){
  const f = $("calc-frame");
  let obs = null;
  const ajustar = () => {
    try {
      const d = f.contentDocument;
      if (!d || !d.body) return;
      // La altura del <html> nunca baja de la del marco: se mide el <body> con sus márgenes.
      const cs = getComputedStyle(d.body);
      const h = Math.ceil(d.body.getBoundingClientRect().height + parseFloat(cs.marginTop) + parseFloat(cs.marginBottom));
      if (h && Math.abs(h - f.offsetHeight) > 2) f.style.height = h + "px";
    } catch (e) {}
  };
  f.addEventListener("load", () => {
    try {
      const d = f.contentDocument;
      const st = d.createElement("style");
      st.textContent = "html,body{min-height:0!important;height:auto!important;overflow:hidden!important}";
      d.head.appendChild(st);
      if (obs) obs.disconnect();
      obs = new ResizeObserver(ajustar);
      obs.observe(d.body);
      ajustar();
      setTimeout(ajustar, 400);
    } catch (e) {}
  });
})();

/* ---------- Ficha de los botones (18/12/2026) ---------- */
(function(){
  const fi = document.createElement("div");
  fi.id = "ficha"; fi.setAttribute("role", "tooltip");
  document.body.appendChild(fi);
  let actual = null;
  const ocultar = () => { actual = null; fi.classList.remove("ver"); };
  function mostrar(b){
    let f; try { f = JSON.parse(b.dataset.ficha); } catch (e) { return; }
    actual = b;
    fi.style.setProperty("--fc", f.c || getComputedStyle(b).getPropertyValue("--ac").trim() || "#38d9ff");
    fi.classList.toggle("nota", !!f.p || !!f.g);
    const col = n => n >= 9 ? "#22c55e" : n >= 8 ? "#84cc16" : n >= 7 ? "#eab308" : n >= 5 ? "#f97316" : "#ef4444";
    const g = (f.g || []).slice(-10), coma = n => n.toFixed(2).replace(".", ",");
    fi.innerHTML = (f.k ? `<div class="fk">${esc(f.k)}</div>` : "") + `<div class="ft">${esc(f.t || "")}</div>`
      + (f.d ? `<p class="fd">${esc(f.d)}</p>` : "")
      + (g.length ? `<div class="fg-t">Tus intentos${f.g.length > g.length ? " (últimos " + g.length + ")" : ""}</div><div class="fg">${g.map((n, i) => `<span class="${i === g.length - 1 ? "ult" : ""}" style="--h:${Math.max(6, Math.min(100, n * 10))}%;--bc:${col(n)}"><em>${coma(n)}</em><i></i></span>`).join("")}</div>` : "")
      + (f.m && f.m.length ? `<div class="fm">${f.m.map(x => `<span>${esc(x)}</span>`).join("")}</div>` : "")
      + (f.p ? `<div class="fp"><b>↻</b>${esc(f.p)}</div>` : "");
    const r = b.getBoundingClientRect(), w = fi.offsetWidth, h = fi.offsetHeight;
    let x = r.left + r.width / 2 - w / 2;
    x = Math.max(12, Math.min(x, innerWidth - w - 12));
    let y = r.top - h - 10;
    if (y < 70) y = r.bottom + 10;
    fi.style.left = x + "px"; fi.style.top = y + "px";
    fi.classList.add("ver");
  }
  document.addEventListener("mouseover", e => { const b = e.target.closest("[data-ficha]"); if (b && b !== actual) mostrar(b); else if (!b && actual) ocultar(); });
  document.addEventListener("focusin", e => { const b = e.target.closest("[data-ficha]"); if (b) mostrar(b); });
  document.addEventListener("focusout", ocultar);
  addEventListener("scroll", ocultar, { passive: true });
  document.addEventListener("click", ocultar);
})();

/* ---------- Mi registro: la cuadrícula B / M / S del Sheet personal ---------- */
let REGISTRO = null;
const REG = { k: "contabilidad", t: "eva", sel: {} };
const PESTANA = { contabilidad: "CONTABILIDAD", financiera: "GESTIÓN FINANCIERA", rrhh: "GESTIÓN DE RRHH" };
// Tiempos del cronómetro: salen de INTENTOS (accion=misnotas, columna 7), porque el registro solo tiene B/M/S (13/12/2026)
let TIEMPOS_HOJA = null;
function cargarTiempos(){
  if (!URL_HOJA) return;
  const cb = "misTiempos" + Date.now(), s = document.createElement("script");
  window[cb] = r => { TIEMPOS_HOJA = (r && r.filas) || []; delete window[cb]; s.remove(); if (RN_FILAS) pintarNotas(RN_FILAS); };
  s.onerror = () => { delete window[cb]; s.remove(); };
  s.src = URL_HOJA + "?accion=misnotas&telefono=" + encodeURIComponent(telefono()) + "&callback=" + cb;
  document.head.appendChild(s);
}
function cargarRegistro(){
  if (!URL_HOJA) return;
  cargarTiempos();
  $("reg-estado").textContent = "Cargando…";
  const cb = "miRegistro" + Date.now();
  window[cb] = r => { REGISTRO = (r && r.pestanas) || {}; $("reg-estado").textContent = ""; pintarRegistro(); pintarNotas(filasDesdeRegistro(REGISTRO), ""); delete window[cb]; };
  const s = document.createElement("script");
  s.src = URL_HOJA + "?accion=registro&telefono=" + encodeURIComponent(telefono()) + "&callback=" + cb;
  s.onerror = () => { $("reg-estado").textContent = "No se pudo cargar el registro"; $("notas-estado").textContent = "No se pudo leer tu Google Sheet"; $("hoy-racha-txt").classList.remove("ec-brillo-t"); $("hoy-racha-txt").textContent = "Sin conexión con tu Sheet"; $("hoy-svg").innerHTML = "<p class='vacio'>No se pudo leer tu Google Sheet.</p>"; };
  document.head.appendChild(s);
  setTimeout(() => { if (!REGISTRO) { $("reg-estado").textContent = "Sin respuesta del registro"; $("notas-estado").textContent = "Sin respuesta de tu Google Sheet"; REGISTRO = {}; pintarRegistro(); } }, 20000);
}
function notaDe(r){
  const b = (r.match(/B/g) || []).length, m = (r.match(/M/g) || []).length, s = (r.match(/S/g) || []).length;
  // 17/12/2026: sobre las preguntas que tiene ese test (B + M + S), no siempre sobre 30
  // (el examen tiene 20-23, los Kahoot 17-25); si no hay ninguna marcada, sobre 30 como antes
  const total = b + m + s || 30;
  return Math.max(0, (b - m / 3) / total * 10);
}
const coma = x => x.toFixed(2).replace(".", ",");
const EST = { B: "bien", M: "mal", S: "sin contestar" };
function tablaRegistro(n, ints, esEva, maxInt, compacta, et){
  const que = esEva ? "esta evaluación" : "este tema";
  const llevas = ints.filter(i => (i.r || "").replace(/-/g, "")).length;
  // 18/12/2026: en EVA, el mismo nombre y color que los botones (Kahoot, Examen de diciembre, Recuperación)
  const titulo = (et && et.t) || (esEva ? (compacta ? "EVA " : "EVALUACIÓN ") : "TEMA ") + String(n).padStart(2, "0");
  let h = `<table class="reg-bloque${compacta ? " compacta" : ""}${llevas ? " hecha" : ""}${et && et.c ? " " + et.c : ""}" style="--i:${n}"><thead><tr><th colspan="${maxInt + 1}" title="Llevas ${llevas} ${llevas === 1 ? "intento" : "intentos"} en ${que}">${titulo}</th></tr><tr><th title="Número de pregunta">N.º</th>`;
  for (let k = 1; k <= maxInt; k++) {
    const it = ints[k - 1] || {}, r = it.r || "";
    const hecho = r.replace(/-/g, "");
    const info = hecho ? ` · ${it.f ? it.f + " · " : ""}nota ${coma(notaDe(r))}` : " · sin hacer todavía";
    h += `<th title="Intento ${k}${info}\nLlevas ${llevas} ${llevas === 1 ? "intento" : "intentos"} en ${que}">${String(k).padStart(2, "0")}</th>`;
  }
  h += "</tr></thead><tbody>";
  for (let q = 0; q < 30; q++) {
    h += `<tr><td class="num">${String(q + 1).padStart(2, "0")}</td>`;
    for (let k = 0; k < maxInt; k++) {
      const x = ((ints[k] || {}).r || "")[q] || "-";
      h += x === "-" ? "<td></td>" : x === "B" ? `<td class="c-B" title="Intento ${k + 1} · pregunta ${q + 1}: ${EST[x]}">B</td>`
        : `<td class="c-${x} clic" tabindex="0" role="button" data-n="${n}" data-e="${esEva ? 1 : 0}" data-i="${k + 1}" data-q="${q + 1}" data-x="${x}" data-f="${esc((ints[k] || {}).f || "")}" title="Intento ${k + 1} · pregunta ${q + 1}: ${EST[x]} · pulsa para ver la corrección">${x}</td>`;
    }
    h += "</tr>";
  }
  h += '</tbody><tfoot><tr class="nota"><td title="Nota de cada intento">Nota</td>';
  for (let k = 0; k < maxInt; k++) {
    const r = (ints[k] || {}).r || "";
    if (!r.replace(/-/g, "")) { h += "<td></td>"; continue; }
    const nota = notaDe(r);
    h += `<td style="background:${color(nota)};color:#fff" title="Intento ${k + 1}: nota ${coma(nota)}">${compacta ? nota.toFixed(1).replace(".", ",") : coma(nota)}</td>`;
  }
  h += `</tr><tr><td title="Fecha de cada intento">${compacta ? "Día" : "Fecha"}</td>`;
  for (let k = 0; k < maxInt; k++) {
    const f = (ints[k] || {}).f || "";
    h += `<td title="${esc(f ? "Intento " + (k + 1) + ": " + f : "")}">${esc(compacta ? f.split("/").slice(0, 2).join("/") : f)}</td>`;
  }
  return h + "</tr></tfoot></table>";
}
function pintarRegistro(){
  const caja = $("registro"), pest = $("reg-pestanas"), res = $("reg-resumen");
  $("reg-fallos").href = DATOS[REG.k].fallos;
  if (!REGISTRO) { pest.innerHTML = res.innerHTML = ""; caja.innerHTML = '<p class="reg-vacio">Cargando tu registro…</p>'; return; }
  const esEva = REG.t === "eva";
  const nombre = (esEva ? "EVA. " : "") + PESTANA[REG.k];
  const hechos = ints => (ints || []).filter(i => (i.r || "").replace(/-/g, ""));
  const datos = new Map((REGISTRO[nombre] || []).map(b => [b.n, b.intentos || []]));
  const total = esEva ? (DATOS[REG.k].evas.length || 8) : (DATOS[REG.k].temas.length || 15);
  const MAX = 5;
  if (esEva) {
    // Todas las evaluaciones juntas en la misma pantalla, 5 intentos cada una
    pest.innerHTML = res.innerHTML = "";
    // 18/12/2026: sin el simulacro (EVA 10, oculto), en dos filas para que cada bloque tenga sitio
    const k = REG.k, sim = EVA_SIMULACRO[k] || [];
    const lista = [];
    for (let n = 1; n <= total; n++) if (!sim.includes(n)) lista.push(n);
    const et = n => numKahoot(k, n) ? { t: "KAHOOT " + numKahoot(k, n), c: "t-kahoot" }
      : (EVA_DICIEMBRE[k] || []).includes(n) ? { t: "EXAMEN DICIEMBRE", c: "t-dic" }
      : (EVA_RECUPERACION[k] || []).includes(n) ? { t: "RECUPERACIÓN " + String(n).padStart(2, "0"), c: "t-recup" }
      : null;
    let html = `<div class="reg-todas" style="--n:${Math.ceil(lista.length / 2)}">`;
    for (const n of lista) {
      const ints = datos.get(n) || [];
      html += tablaRegistro(n, ints, true, Math.max(MAX, ints.length), true, et(n));
    }
    caja.innerHTML = html + "</div>";
    return;
  }
  const clave = REG.k + "|" + REG.t;
  let n = REG.sel[clave];
  if (!n || n > total) { n = 1; for (let i = 1; i <= total; i++) if (hechos(datos.get(i)).length) { n = i; break; } REG.sel[clave] = n; }
  // Pestañas 01, 02, 03…
  let p = "";
  for (let i = 1; i <= total; i++) {
    const c = hechos(datos.get(i)).length;
    p += `<button type="button" style="--i:${i}" data-n="${i}" class="${i === n ? "activo " : ""}${c ? "hay" : ""}" title="Tema ${i}"><small>TEMA</small>${String(i).padStart(2, "0")}<em>${c ? c + (c === 1 ? " intento" : " intentos") : "sin hacer"}</em></button>`;
  }
  pest.innerHTML = p;
  const ints = datos.get(n) || [];
  const notas = hechos(ints).map(i => notaDe(i.r));
  const ultimo = [...ints].reverse().find(i => (i.r || "").replace(/-/g, ""));
  res.innerHTML = notas.length
    ? `<div><b>${notas.length}</b><span>intentos</span></div><div><b>${coma(Math.max(...notas))}</b><span>mejor nota</span></div><div><b>${coma(notas.reduce((a, x) => a + x, 0) / notas.length)}</b><span>media</span></div><div><b>${esc((ultimo && ultimo.f) || "—")}</b><span>último intento</span></div>`
    : `<div><b>—</b><span>Aún no has hecho este tema</span></div>`;
  caja.innerHTML = tablaRegistro(n, ints, false, Math.max(MAX, ints.length), false);
}
document.addEventListener("click", e => {
  const t = e.target.closest("#reg-pestanas button");
  if (!t) return;
  REG.sel[REG.k + "|" + REG.t] = Number(t.dataset.n);
  pintarRegistro();
});
document.addEventListener("click", e => {
  const b = e.target.closest("#reg-asig button, #reg-tipo button");
  if (!b) return;
  const grupo = b.parentElement;
  grupo.querySelectorAll("button").forEach(x => x.classList.toggle("activo", x === b));
  if (b.dataset.k) REG.k = b.dataset.k;
  if (b.dataset.t) REG.t = b.dataset.t;
  pintarRegistro();
});

// ---------- Corrección al pulsar una M / S en «Mi registro» (14/12/2026) ----------
// La fila N.º es la posición de la pregunta en el examen: la pregunta, la respuesta correcta y la explicación salen
// del propio test. Lo que contestaste sale de la pestaña FALLOS del Sheet de la clase (accion=fallos).
(function(){
  const dlg = document.createElement("dialog");
  dlg.id = "correccion";
  dlg.setAttribute("aria-label", "Corrección de la pregunta");
  document.body.appendChild(dlg);
  const nrm = t => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9ñ]+/g, " ").trim();
  const EXAMENES = {};
  let FALLOS = null;
  function examen(ruta){
    return EXAMENES[ruta] || (EXAMENES[ruta] = fetch(enc(ruta)).then(r => r.text()).then(html => {
      const d = new DOMParser().parseFromString(html, "text/html").getElementById("quiz-data");
      let raw = (d && d.textContent || "").trim();
      if (raw.includes("&quot;")) { const t = document.createElement("textarea"); t.innerHTML = raw; raw = t.value; }
      return (JSON.parse(raw).items || []);
    }).catch(() => { delete EXAMENES[ruta]; return null; }));
  }
  function fallos(){
    if (FALLOS) return FALLOS;
    return FALLOS = new Promise(ok => {
      if (!URL_HOJA) return ok([]);
      const cb = "misFallosCor" + Date.now();
      const s = document.createElement("script");
      const fin = v => { delete window[cb]; s.remove(); ok(v); };
      window[cb] = r => fin((r && r.filas) || []);
      s.onerror = () => { FALLOS = null; fin([]); };
      s.src = URL_HOJA + "?accion=fallos&telefono=" + encodeURIComponent(telefono()) + "&callback=" + cb;
      document.head.appendChild(s);
      setTimeout(() => { if (window[cb]) { FALLOS = null; fin([]); } }, 15000);
    });
  }
  function buscarFallo(filas, c){
    const cand = filas.filter(r => claveAsig(r[2]) === REG.k && Number(r[6]) === c.q
      && ((String(r[3]).match(/(\d+)/) || [])[1] | 0) === c.n
      && (/evalu/.test(nrm(r[8] || r[3])) ? 1 : 0) === c.e);
    if (!cand.length) return null;
    const dia = c.f.split("/").slice(0, 2).map(x => String(+x)).join("/");
    const mismoDia = r => String(r[1]).split("/").slice(0, 2).map(x => String(+x)).join("/") === dia;
    return cand.find(r => Number(r[4]) === c.i && (!c.f || mismoDia(r))) || cand.find(r => c.f && mismoDia(r)) || cand.find(r => Number(r[4]) === c.i) || null;
  }
  function pintar(c, items, fila){
    const asig = { contabilidad: "Contabilidad y fiscalidad", financiera: "Gestión financiera", rrhh: "Gestión de RRHH" }[REG.k];
    const nom = (c.e ? "EVA " : "Tema ") + String(c.n).padStart(2, "0");
    let it = items ? items[c.q - 1] : null;
    if (fila && fila[7] && items) {                     // si el banco cambió, busca la pregunta por su texto
      const t = nrm(fila[7]), otra = items.find(x => nrm(x.question) === t);
      if (otra) it = otra; else if (!it || nrm(it.question) !== t) it = null;
    }
    const pregunta = it ? it.question : fila ? fila[7] : "";
    const correcta = it ? it.options[it.correctAnswer] : fila ? fila[10] : "";
    const tuya = fila && fila[9] && !/no respondida/i.test(fila[9]) ? fila[9] : "";
    let h = "<div class='cor-cab'><h3>" + esc(asig + " · " + nom) + "<small>Pregunta " + c.q + " · intento " + c.i + (c.f ? " · " + esc(c.f) : "") + "</small></h3>"
      + "<span class='cor-est " + c.x + "'>" + (c.x === "M" ? "Mal" : "Sin contestar") + "</span><button type='button' class='cor-x' aria-label='Cerrar'>✕</button></div><div class='cor-cuerpo'>";
    if (!pregunta) {
      h += "<p class='cor-nota'>No he podido encontrar esta pregunta. Puede que el examen haya cambiado desde ese intento.</p>";
    } else {
      h += "<p class='cor-preg'>" + esc(pregunta) + "</p>";
      if (it) {
        h += "<ul class='cor-ops'>" + it.options.map((o, j) => {
          const ok = j === it.correctAnswer, mia = !ok && tuya && nrm(o) === nrm(tuya);
          return "<li class='" + (ok ? "ok" : mia ? "tuya" : "") + "'><i>" + (ok ? "✓" : mia ? "✗" : String.fromCharCode(65 + j)) + "</i><span>" + esc(o) + "</span>"
            + (ok ? "<em>Correcta</em>" : mia ? "<em>Tu respuesta</em>" : "") + "</li>";
        }).join("") + "</ul>";
      } else {
        h += "<ul class='cor-ops'>" + (tuya ? "<li class='tuya'><i>✗</i><span>" + esc(tuya) + "</span><em>Tu respuesta</em></li>" : "")
          + "<li class='ok'><i>✓</i><span>" + esc(correcta) + "</span><em>Correcta</em></li></ul>";
      }
      if (c.x === "S") h += "<p class='cor-nota'>La dejaste sin contestar.</p>";
      else if (!tuya) h += "<p class='cor-nota'>No tengo guardado qué contestaste en este intento (solo se guarda en los tests hechos desde esta web).</p>";
      const exp = it && String(it.explanation || "").replace(/^explicaci[oó]n:\s*/i, "").trim();
      if (exp) h += "<div class='cor-exp'><b>Por qué</b>" + esc(exp) + "</div>";
    }
    const ruta = ((DATOS[REG.k] || {})[c.e ? "evas" : "temas"] || []).find(x => x.n === c.n);
    h += "<div class='cor-pie'>" + (ruta ? "<a href='" + enc(ruta.ruta) + "'>Repetir " + esc(nom) + "</a>" : "")
      + "<a href='" + enc(DATOS[REG.k].fallos) + "'>Mis fallos de " + esc(asig) + "</a></div></div>";
    dlg.innerHTML = h;
  }
  async function abrirCor(td){
    const c = { n: +td.dataset.n, e: +td.dataset.e, i: +td.dataset.i, q: +td.dataset.q, x: td.dataset.x, f: td.dataset.f || "" };
    dlg.innerHTML = "<div class='cor-cab'><h3>Buscando la pregunta " + c.q + "…</h3><button type='button' class='cor-x' aria-label='Cerrar'>✕</button></div><div class='cor-cuerpo'><p class='cor-nota'>Un momento.</p></div>";
    if (!dlg.open) dlg.showModal();
    const ruta = ((DATOS[REG.k] || {})[c.e ? "evas" : "temas"] || []).find(x => x.n === c.n);
    const [items, filas] = await Promise.all([ruta ? examen(ruta.ruta) : Promise.resolve(null), fallos()]);
    pintar(c, items, buscarFallo(filas, c));
  }
  document.addEventListener("click", e => {
    if (e.target.closest(".cor-x") || e.target === dlg) { dlg.close(); return; }
    const td = e.target.closest("#registro td.clic");
    if (td) abrirCor(td);
  });
  document.addEventListener("keydown", e => {
    const td = e.target.closest && e.target.closest("#registro td.clic");
    if (td && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); abrirCor(td); }
  });
})();

// Vista del resumen: "eva" (8 evaluaciones) o "tema" (15 tests por tema). 14/12/2026
let RN_VISTA = "eva", RN_FILAS = null;
document.addEventListener("click", e => {
  const b = e.target.closest("#rn-vista button");
  if (!b || b.dataset.v === RN_VISTA) return;
  RN_VISTA = b.dataset.v;
  document.querySelectorAll("#rn-vista button").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
  if (RN_FILAS) pintarNotas(RN_FILAS);
});
function pintarNotas(filas, urlHoja){
  // Resumen de notas (panel de analítica). Datos: filas del Sheet personal.
  if (filas !== RN_FILAS) pintarCamino(filas);
  RN_FILAS = filas;
  const esEva = RN_VISTA === "eva";
  const ASIGS = [["contabilidad","Contabilidad y fiscalidad","#ffb547"],["financiera","Gestión financiera","#2fffb2"],["rrhh","Gestión de RRHH","#c06bff"]]
    .filter(a => !ASIG_OCULTAS.includes(a[0]));  // 16/12/2026: sin las asignaturas que el dueño ocultó (RRHH)
  const f = x => x.toFixed(2).replace(".", ",");
  const avg = a => a.length ? a.reduce((s,x) => s+x, 0) / a.length : 0;
  const norm = t => String(t||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
  const escala = n => n >= 9 ? "#22c55e" : n >= 8 ? "#84cc16" : n >= 7 ? "#eab308" : n >= 5 ? "#f97316" : "#ef4444";
  const barra = n => "<span class='rn-barra'><i style='width:" + Math.max(0, Math.min(100, n * 10)) + "%;--k:" + escala(n) + "'></i></span>";
  const D = ASIGS.map(a => ({ k:a[0], n:a[1], c:a[2], u:"", t:[], e:[] }));
  filas.forEach(r => {
    const d = D.find(x => x.k === claveAsig(r[1]));
    const nota = parseFloat(String(r[5]).replace(",", "."));
    if (!d || isNaN(nota)) return;
    const tema = norm(r[2]), eva = /evalu/.test(norm(r[3])) || /evalu/.test(tema);
    const num = (tema.match(/(\d+)(?!.*\d)/) || [])[1];
    if (!num || eva !== esEva) return;
    const lista = esEva ? d.e : d.t, x = parseInt(num, 10) - 1;
    while (lista.length <= x) lista.push([]);
    lista[x].push(nota);
    // 02/01/2027: «último test» = la fecha más reciente de verdad (antes, la de la última fila leída)
    const fd = fechaIntento(r[0]);
    if (fd && (!d.uf || fd > d.uf)) { d.uf = fd; d.u = String(fd.getDate()).padStart(2, "0") + "/" + String(fd.getMonth() + 1).padStart(2, "0"); }
  });
  $("notas-estado").textContent = "";
  const ley = document.querySelector(".rn-ley-txt");
  if (ley) ley.innerHTML = esEva ? "En cada EVA: tu <b>media</b> de todos los intentos, la nota más alta, la más baja y cuántos intentos llevas; pasa el ratón para verlos todos."
    : "Cada casilla muestra la nota de tu <b>último intento</b>; pasa el ratón para ver todos y tu mejor nota.";
  // 16/12/2026: hasta la última EVA que exista (la 10 = simulacro); antes se cortaba en la 9
  const nEvas = k => ((DATOS[k] || {}).evas || []).map(e => e.n);
  const cols = esEva ? Math.max(8, ...D.map(d => d.e.length), ...D.map(d => Math.max(0, ...nEvas(d.k)))) : Math.max(15, ...D.map(d => d.t.length));
  // Nombre de cada columna de EVA: la del examen de diciembre se llama «Examen» y la del simulacro «Simulacro»
  const nomEva = (k, n) => numKahoot(k, n) ? "Kahoot " + numKahoot(k, n) : (EVA_DICIEMBRE[k] || []).includes(n) ? "Examen" : (EVA_SIMULACRO[k] || []).includes(n) ? "Simulacro" : "EVA " + String(n).padStart(2, "0");
  const nomCol = n => { const v = [...new Set(D.map(d => nomEva(d.k, n)))]; return v.length === 1 ? v[0] : "EVA " + String(n).padStart(2, "0"); };
  const etq = esEva ? "EVA" : "Tema", etqP = esEva ? "EVA" : "temas";
  let todas = [], ultimas = [], dieces = 0, peor = null;
  let h = "<thead><tr><th class='rn-th-asig'>Asignatura</th>";
  // 17/12/2026: sin la columna del simulacro (EVA 10)
  const ocultaCol = n => esEva && D.length > 0 && D.every(d => (EVA_SIMULACRO[d.k] || []).includes(n));
  for (let i = 1; i <= cols; i++) if (!ocultaCol(i)) h += "<th>" + (esEva ? nomCol(i) : "T " + String(i).padStart(2, "0")) + "</th>";
  h += "<th class='rn-th-media'>Media<br>últimos</th><th class='rn-th-media'>Media<br>global</th></tr></thead><tbody>";
  D.forEach(d => {
    const datos = esEva ? d.e : d.t;
    let notas = [], ult = [];
    const hechas = datos.filter(a => a && a.length).length;
    // Cuántas EVA / temas tiene de verdad esta asignatura (Gestión financiera: 7 EVA). Las que no existen quedan vacías.
    const total = Math.max(hechas, ((DATOS[d.k] || {})[esEva ? "evas" : "temas"] || []).filter(e => !(esEva && (EVA_SIMULACRO[d.k] || []).includes(e.n))).length || cols);
    h += "<tr><th scope='row' class='rn-asig' style='--c:" + d.c + "'><span class='rn-asig-nom'>" + esc(d.n) + "</span>"
      + "<span class='rn-asig-meta'>" + hechas + " de " + total + " " + etqP + (d.u ? " · último test " + d.u : "") + "</span>"
      + "<span class='rn-prog'><i style='width:" + (hechas / total * 100) + "%'></i></span></th>";
    for (let i = 0; i < cols; i++) {
      if (ocultaCol(i + 1)) continue;
      const a = datos[i] || [];
      // Sin casilla si esa EVA no existe en la asignatura (Gestión financiera no tiene EVA 08)
      if (!a.length && (esEva && nEvas(d.k).length ? !nEvas(d.k).includes(i + 1) : i >= total)) { h += "<td class='rn-nohay' aria-hidden='true'></td>"; continue; }
      const nom = esEva ? nomEva(d.k, i + 1) : etq + " " + String(i + 1).padStart(2, "0"), lab = esEva ? nomEva(d.k, i + 1) : "T" + String(i + 1).padStart(2, "0");
      // 18/12/2026: pulsar la casilla abre ese test para volver a hacerlo
      const ruta = (((DATOS[d.k] || {})[esEva ? "evas" : "temas"] || []).find(e => e.n === i + 1) || {}).ruta;
      // 18/12/2026: ficha propia (no el recuadro gris del navegador): asignatura, test, barras de intentos y datos
      const abre = (cls, extra, fi, dentro) => {
        const df = " data-ficha='" + esc(JSON.stringify(Object.assign({ k: d.n, t: nom, c: d.c, p: ruta ? (fi.g ? "Pulsa para volver a hacerlo" : "Pulsa para hacerlo") : "" }, fi))) + "'";
        return ruta
          ? "<a class='" + cls + " rn-ir' href='" + enc(ruta) + "'" + extra + df + " aria-label='" + esc(d.n + " · " + nom + ": hacer el test") + "'>" + dentro + "<i class='rn-rep' aria-hidden='true'>↻</i></a>"
          : "<span class='" + cls + "'" + extra + df + ">" + dentro + "</span>";
      };
      if (!a.length) { h += "<td data-l='" + lab + "'>" + abre("rn-celda rn-vacia", "", { d: "Todavía no lo has hecho." }, "") + "</td>"; continue; }
      const u = a[a.length - 1], m = Math.max(...a);
      notas = notas.concat(a); ult.push(u);
      if (!peor || u < peor.n) peor = { n: u, a: d.n, e: nom, c: d.c };
      const tip = d.n + " · " + nom + "\nIntentos: " + a.map(f).join(" → ") + "\nMejor nota: " + f(m) + (ruta ? "\nPulsa para volver a hacerlo" : "");
      const pie = esEva ? (a.length > 1 ? "mejor " + f(m) + " · " : "") + a.length + (a.length === 1 ? " intento" : " intentos") : a.length + " int.";
      if (esEva) {
        // 16/12/2026: cada casilla de EVA con 4 líneas: media de todos los intentos, nota más alta, más baja e intentos
        const md = avg(a), mn = Math.min(...a);
        h += "<td data-l='" + lab + "'>" + abre("rn-celda rn-4", " style='--k:" + escala(md) + "'", { g: a, m: ["Media " + f(md), "Mejor " + f(m), a.length + (a.length === 1 ? " intento" : " intentos")] },
            "<b>" + f(md) + "</b><small class='rn-l1'>media</small>"
          + "<small class='rn-alta'><span class='rn-mas'>Más a</span><span class='rn-may'>A</span>lta " + f(m) + "</small><small class='rn-baja'><span class='rn-mas'>Más b</span><span class='rn-may'>B</span>aja " + f(mn) + "</small>"
          + "<small>" + a.length + (a.length === 1 ? " intento" : " intentos") + "</small>") + "</td>";
      } else
      h += "<td data-l='" + lab + "'>" + abre("rn-celda", " style='--k:" + escala(u) + "'", { g: a, m: ["Última " + f(u), "Mejor " + f(m), a.length + (a.length === 1 ? " intento" : " intentos")] }, "<b>" + f(u) + "</b><small>" + pie + "</small>") + "</td>";
    }
    notas.forEach(x => { if (x >= 10) dieces++; });
    todas = todas.concat(notas); ultimas = ultimas.concat(ult);
    const mu = ult.length ? avg(ult) : null, mt = notas.length ? avg(notas) : null;
    h += "<td class='rn-media' data-l='Media últimos'>" + (mu === null ? "<span class='rn-nd'>—</span>" : "<b>" + f(mu) + "</b>" + barra(mu)) + "<small>" + ult.length + " " + (ult.length === 1 && !esEva ? "tema" : etqP) + "</small></td>"
      + "<td class='rn-media' data-l='Media global'>" + (mt === null ? "<span class='rn-nd'>—</span>" : "<b>" + f(mt) + "</b>" + barra(mt)) + "<small>" + notas.length + (notas.length === 1 ? " test" : " tests") + "</small></td></tr>";
  });
  h += "</tbody>";
  const mTodo = avg(todas), mUlt = avg(ultimas);
  // Tiempo medio por test (cronómetro): del Sheet si ya lo manda (columna 7 = m:ss); si no, de este navegador (clase_tiempos)
  const aSeg = t => { const p = String(t || "").trim().split(":").map(Number); return p.length >= 2 && p.every(n => !isNaN(n)) ? p.reduce((s, n) => s * 60 + n, 0) : 0; };
  const mmss = s => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ":" + String(m).padStart(2, "0") : m) + ":" + String(x).padStart(2, "0"); };
  let tiempos = (TIEMPOS_HOJA || []).filter(r => {
    const tema = norm(r[2]), eva = /evalu/.test(norm(r[3])) || /evalu/.test(tema);
    return eva === esEva && claveAsig(r[1]) && aSeg(r[6]) > 0;
  }).map(r => ({ s: aSeg(r[6]), n: 0 })), origenT = "en tu Sheet";
  if (!tiempos.length) {
    origenT = "en este navegador";
    try {
      const T = JSON.parse(localStorage.getItem("clase_tiempos") || "{}") || {};
      Object.keys(T).forEach(ruta => {
        const r = decodeURIComponent(ruta), deEva = /\/evaluacion\//.test(r) && !/repaso-fallos/.test(r), deTema = /\/test\/html\//.test(r);
        if (esEva ? deEva : deTema) (T[ruta] || []).forEach(x => { if (x && x.s > 0) tiempos.push({ s: x.s, n: x.n || 0 }); });
      });
    } catch (e) {}
  }
  const mT = tiempos.length ? avg(tiempos.map(x => x.s)) : 0, mejorT = tiempos.length ? Math.min(...tiempos.map(x => x.s)) : 0;
  const conN = tiempos.filter(x => x.n > 0), porPreg = conN.length ? avg(conN.map(x => x.s / x.n)) : 0;
  const kpi = (et, valor, pie, extra, acento) => "<div class='rn-kpi' style='--a:" + (acento || "#38d9ff") + "'><span class='rn-kpi-etq'>" + et + "</span><b class='rn-kpi-val'>" + valor + "</b>" + (extra || "") + "<span class='rn-kpi-pie'>" + pie + "</span></div>";
  const kpis = [
    kpi("Tests realizados", todas.length, esEva ? "intentos de evaluaciones" : "intentos de tests por tema", "", "#38d9ff"),
    kpi("Media global", todas.length ? f(mTodo) : "—", "de todos los intentos", todas.length ? barra(mTodo) : "", todas.length ? escala(mTodo) : "#38d9ff"),
    kpi("Media actual", ultimas.length ? f(mUlt) : "—", "último intento de cada " + (esEva ? "EVA" : "tema"), ultimas.length ? barra(mUlt) : "", ultimas.length ? escala(mUlt) : "#38d9ff"),
    kpi("Dieces", dieces, dieces === 1 ? "test perfecto" : "tests perfectos", "", "#c06bff"),
    kpi("Tiempo medio", tiempos.length ? mmss(mT) : "—",
      tiempos.length ? "<span title='" + tiempos.length + (tiempos.length === 1 ? " test cronometrado " : " tests cronometrados ") + origenT + "'>por test · mejor " + mmss(mejorT) + (porPreg ? " · " + Math.round(porPreg) + " s/preg." : "") + "</span>"
        : "haz un test con el cronómetro", "", "#ffb547"),
    kpi("A reforzar", peor ? f(peor.n) : "—", peor ? "<span class='rn-chip' style='--c:" + peor.c + "'>" + esc(peor.a) + " · " + peor.e + "</span>" : (esEva ? "aún sin EVA hechas" : "aún sin temas hechos"), "", peor ? escala(peor.n) : "#38d9ff")
  ];
  $("notas").innerHTML = "<div class='rn-kpis'>" + kpis.join("") + "</div>"
    + "<div class='rn-scroll'><table class='rn-tabla" + (esEva ? "" : " rn-temas") + "'>" + h + "</table></div>";
}

mostrar();

// ---------- Pantalla de acceso (14/12/2026): lluvia de código hexadecimal y red de nodos con
// paquetes de datos. Solo se anima mientras la pantalla de acceso está visible.
(function(){
  const sec = document.getElementById("acceso"), cv = document.getElementById("seg-lienzo");
  if (!sec || !cv || !cv.getContext) return;
  const cx = cv.getContext("2d"), quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const CAR = "0123456789ABCDEF01101001<>{}[]#$%&@*";
  const r = (a, b) => a + Math.random() * (b - a);
  let W = 0, H = 0, cols = [], nodos = [], paquetes = [], paso = 20;
  function medir(){
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = sec.clientWidth; H = sec.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cols = Array.from({ length: Math.ceil(W / paso) }, (_, i) => ({ x: i * paso + 4, y: r(-H, H), v: r(1.4, 4.2), largo: 8 + Math.floor(r(0, 12)),
      c: Math.random() < .14 ? "255,79,216" : Math.random() < .25 ? "47,255,178" : "56,217,255", txt: Array.from({ length: 22 }, () => CAR[Math.floor(Math.random() * CAR.length)]) }));
    nodos = Array.from({ length: Math.round(Math.min(46, W * H / 32000)) }, () => ({ x: r(0, W), y: r(0, H), vx: r(-.3, .3), vy: r(-.3, .3), R: r(1.5, 3.2) }));
    paquetes = [];
  }
  function dibujar(){
    cx.clearRect(0, 0, W, H);
    cx.font = "600 14px ui-monospace, Consolas, monospace"; cx.textAlign = "center";
    cols.forEach(c => {
      for (let k = 0; k < c.largo; k++) {
        const y = c.y - k * 17;
        if (y < -20 || y > H + 20) continue;
        const a = k === 0 ? .95 : (1 - k / c.largo) * .42;
        cx.fillStyle = k === 0 ? "rgba(235,255,255," + a + ")" : "rgba(" + c.c + "," + a + ")";
        cx.fillText(c.txt[(k + Math.floor(c.y / 17)) % c.txt.length], c.x, y);
      }
    });
    for (let i = 0; i < nodos.length; i++) for (let j = i + 1; j < nodos.length; j++) {
      const a = nodos[i], b = nodos[j], d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d < 180) { cx.strokeStyle = "rgba(122,232,255," + (1 - d / 180) * .35 + ")"; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(a.x, a.y); cx.lineTo(b.x, b.y); cx.stroke(); }
    }
    nodos.forEach(n => { cx.fillStyle = "#9ff0ff"; cx.shadowColor = "#38d9ff"; cx.shadowBlur = 10; cx.beginPath(); cx.arc(n.x, n.y, n.R, 0, 6.283); cx.fill(); });
    paquetes.forEach(p => { const x = p.a.x + (p.b.x - p.a.x) * p.t, y = p.a.y + (p.b.y - p.a.y) * p.t;
      cx.fillStyle = p.c; cx.shadowColor = p.c; cx.shadowBlur = 14; cx.beginPath(); cx.arc(x, y, 2.6, 0, 6.283); cx.fill(); });
    cx.shadowBlur = 0;
  }
  function mover(){
    cols.forEach(c => { c.y += c.v; if (Math.random() < .04) c.txt[Math.floor(Math.random() * c.txt.length)] = CAR[Math.floor(Math.random() * CAR.length)];
      if (c.y - c.largo * 17 > H) { c.y = r(-200, 0); c.v = r(1.4, 4.2); } });
    nodos.forEach(n => { n.x += n.vx; n.y += n.vy; if (n.x < 0 || n.x > W) n.vx *= -1; if (n.y < 0 || n.y > H) n.vy *= -1; });
    if (paquetes.length < 14 && Math.random() < .12) {
      const a = nodos[Math.floor(Math.random() * nodos.length)];
      const cerca = nodos.filter(b => b !== a && Math.hypot(a.x - b.x, a.y - b.y) < 180);
      if (cerca.length) paquetes.push({ a, b: cerca[Math.floor(Math.random() * cerca.length)], t: 0, v: r(.012, .03), c: Math.random() < .5 ? "#ff4fd8" : "#2fffb2" });
    }
    paquetes = paquetes.filter(p => (p.t += p.v) < 1);
  }
  const reloj = document.getElementById("seg-reloj"), hex = document.getElementById("seg-hex");
  let ultimo = 0, ultimoHud = 0;
  function bucle(t){
    if (!sec.classList.contains("oculto") && !document.hidden) {
      if (!W) medir();
      if (t - ultimo > 30) { ultimo = t; mover(); dibujar(); }
      if (t - ultimoHud > 140) {
        ultimoHud = t;
        if (reloj) reloj.textContent = "SESIÓN " + new Date().toLocaleTimeString("es-ES");
        if (hex) hex.textContent = Array.from({ length: 6 }, () => Math.floor(Math.random() * 0xffff).toString(16).toUpperCase().padStart(4, "0")).join(" ");
      }
    }
    requestAnimationFrame(bucle);
  }
  addEventListener("resize", () => { W = 0; });
  if (quieto) { medir(); dibujar(); } else requestAnimationFrame(bucle);
})();

