/* Web de la clase · navegación común (14/12/2026)
 * Se carga en la portada y en todas las páginas (EVA, temas, repaso de fallos, casos prácticos).
 * 1) Barra de navegación abajo en el móvil: Notas · Asignaturas · Fallos · Utilidades.
 * 2) Botón «volver arriba» cuando la página es larga.
 * 3) Interruptor del fondo animado (se recuerda en este navegador: clase_fondo = "off").
 */
(function () {
  var yo = document.currentScript && document.currentScript.src || "";
  var BASE = yo.replace(/js\/navegacion\.js(\?.*)?$/, "");
  var raiz = document.documentElement;

  function fondoApagado() { try { return localStorage.getItem("clase_fondo") === "off"; } catch (e) { return false; } }
  raiz.classList.toggle("sin-fondo", fondoApagado());

  var ICON = {
    notas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/></svg>',
    asig: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/></svg>',
    fallos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/></svg>',
    util: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="2" width="14" height="20" rx="2"/><path d="M9 6h6M9 11h.01M12 11h.01M15 11h.01M9 15h.01M12 15h.01M15 15h.01M9 18h6"/></svg>',
    arriba: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>',
    fondo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/></svg>'
  };
  var ASIG = [["contabilidad", "Contabilidad y fiscalidad", "#ffb547"], ["financiera", "Gestión financiera", "#2fffb2"], ["rrhh", "Gestión de RRHH", "#c06bff"]];

  var css = document.createElement("style");
  css.textContent =
    // Sin barra de scroll visible en ninguna página (se sigue desplazando igual)
    "html{scrollbar-width:none;-ms-overflow-style:none}html::-webkit-scrollbar,body::-webkit-scrollbar{display:none;width:0;height:0}" +
    "#nav-abajo,#nav-hoja{display:none}" +
    "#subir{position:fixed;right:16px;bottom:20px;z-index:99997;width:46px;height:46px;border-radius:50%;display:grid;place-items:center;cursor:pointer;" +
    "color:#e9f3ff;background:rgba(6,12,24,.88);border:1px solid rgba(56,217,255,.45);box-shadow:0 10px 24px -10px rgba(0,0,0,.9),0 0 16px -4px rgba(56,217,255,.5);" +
    "backdrop-filter:blur(8px);opacity:0;transform:translateY(12px);pointer-events:none;transition:opacity .25s,transform .25s}" +
    "#subir.ver{opacity:1;transform:none;pointer-events:auto}#subir:hover{border-color:#38d9ff}#subir svg{width:20px;height:20px}" +
    "html button.nav-fondo{display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:6px 10px;border-radius:999px;cursor:pointer;" +
    "font:600 11px/1 'Outfit','Segoe UI',system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#bfefff;" +
    "background:rgba(8,16,30,.9);border:1px solid rgba(56,217,255,.4);box-shadow:none;transform:none;margin:0;width:auto;min-width:0;min-height:0;height:auto}" +
    "html button.nav-fondo svg{width:14px;height:14px}html button.nav-fondo[aria-pressed=false]{color:#7d8ba3;border-color:rgba(147,167,194,.3)}" +
    "html button.nav-fondo:hover{border-color:#38d9ff}" +
    "html button.crono{cursor:default;font-variant-numeric:tabular-nums;letter-spacing:.04em;font-size:12.5px;color:#ffd27a;border-color:rgba(255,181,71,.5)}" +
    "html button.crono.parado{color:#7d8ba3;border-color:rgba(147,167,194,.3);border-style:dashed}" +
    "html button.crono.hecho{color:#2fffb2;border-color:rgba(47,255,178,.55)}" +
    "#crono-final{font-size:1.05rem;margin:4px 0 14px;color:#e9f3ff}#crono-final strong{color:#ffd27a}" +
    // Fondo apagado: portada sin lienzo; páginas sin auroras ni rejilla en movimiento
    ".sin-fondo #fondo-vivo,.sin-fondo #fx{display:none!important}" +
    ".sin-fondo body::before,.sin-fondo body::after,.sin-fondo .aur,.sin-fondo .bg .grid{animation:none!important}" +
    "@media (max-width:700px){" +
    "#nav-abajo{position:fixed;left:8px;right:8px;bottom:calc(8px + env(safe-area-inset-bottom,0px));z-index:99998;display:grid;grid-template-columns:repeat(4,1fr);gap:4px;" +
    "padding:6px;border-radius:18px;background:rgba(6,12,24,.94);border:1px solid rgba(56,217,255,.25);backdrop-filter:blur(10px);box-shadow:0 12px 30px -10px rgba(0,0,0,.95)}" +
    "#nav-abajo a,#nav-abajo button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;min-height:48px;padding:6px 2px;border:0;border-radius:12px;" +
    "background:none;color:#93a7c2;font:600 10.5px/1 'Outfit','Segoe UI',system-ui,sans-serif;letter-spacing:.04em;text-decoration:none;text-transform:none;cursor:pointer;-webkit-tap-highlight-color:transparent;box-shadow:none;transform:none;margin:0;width:auto;min-width:0;filter:none}" +
    "#nav-abajo svg{width:21px;height:21px}" +
    "#nav-abajo .on{color:#fff;background:rgba(56,217,255,.14);box-shadow:inset 0 0 0 1px rgba(56,217,255,.38)}#nav-abajo .on svg{color:#38d9ff;filter:drop-shadow(0 0 6px rgba(56,217,255,.7))}" +
    "#nav-hoja.abierta{position:fixed;left:8px;right:8px;bottom:calc(80px + env(safe-area-inset-bottom,0px));z-index:99998;display:grid;gap:6px;padding:8px;border-radius:16px;" +
    "background:rgba(6,12,24,.97);border:1px solid rgba(56,217,255,.25);box-shadow:0 12px 30px -10px rgba(0,0,0,.95)}" +
    "#nav-hoja a{display:flex;align-items:center;gap:10px;padding:13px 14px;border-radius:12px;text-decoration:none;color:#e9f3ff;font:600 14px/1.2 'Outfit','Segoe UI',system-ui,sans-serif;" +
    "background:rgba(255,255,255,.03);border:1px solid rgba(118,209,255,.14);border-left:4px solid var(--c)}" +
    "#nav-hoja a i{width:9px;height:9px;border-radius:50%;background:var(--c);box-shadow:0 0 8px var(--c)}" +
    "body{padding-bottom:88px!important}" +
    "#subir{bottom:calc(92px + env(safe-area-inset-bottom,0px));right:12px;width:42px;height:42px}" +
    "}";
  // Todo con !important: las páginas de tests tienen estilos generales de «button» que no deben colarse aquí
  css.textContent = css.textContent.replace(/([^{};]+:[^{};]+?)(?=[;}])/g, function (m) { return /!important/.test(m) ? m : m + "!important"; });
  document.head.appendChild(css);

  function enPortada() { return typeof window.abrir === "function" && !!document.getElementById("tab-inicio"); }
  function ir(tab) {
    if (enPortada()) { window.abrir(tab); window.scrollTo({ top: 0 }); }
    else location.href = BASE + "index.html#" + tab;
  }

  function montar() {
    if (document.getElementById("nav-abajo")) return;
    var ruta = decodeURIComponent(location.pathname);
    var actual = enPortada() ? (location.hash.slice(1) || "inicio") : (/repaso-fallos/.test(ruta) ? "fallos" : "asig");

    // Barra inferior (móvil)
    var nav = document.createElement("nav");
    nav.id = "nav-abajo";
    nav.setAttribute("aria-label", "Navegación principal");
    nav.innerHTML =
      '<button type="button" data-n="inicio">' + ICON.notas + "Notas</button>" +
      '<button type="button" data-n="asig" aria-haspopup="true" aria-expanded="false">' + ICON.asig + "Asignaturas</button>" +
      '<a data-n="fallos" href="' + BASE + 'evaluacion/repaso-fallos/repaso_fallos.html">' + ICON.fallos + "Fallos</a>" +
      '<button type="button" data-n="utilidades">' + ICON.util + "Utilidades</button>";
    var hoja = document.createElement("div");
    hoja.id = "nav-hoja";
    hoja.innerHTML = ASIG.map(function (a) {
      return '<a href="' + BASE + "index.html#" + a[0] + '" data-k="' + a[0] + '" style="--c:' + a[2] + '"><i></i>' + a[1] + "</a>";
    }).join("");
    document.body.appendChild(hoja);
    document.body.appendChild(nav);

    window.navMarcar = function (tab) {
      var n = tab === "inicio" || tab === "utilidades" || tab === "fallos" ? tab : "asig";
      nav.querySelectorAll("[data-n]").forEach(function (b) { b.classList.toggle("on", b.dataset.n === n); });
    };
    window.navMarcar(actual);

    function cerrarHoja() { hoja.classList.remove("abierta"); nav.querySelector('[data-n="asig"]').setAttribute("aria-expanded", "false"); }
    nav.addEventListener("click", function (ev) {
      var b = ev.target.closest("[data-n]");
      if (!b || b.tagName === "A") return;
      var n = b.dataset.n;
      if (n === "asig") {
        var abierta = hoja.classList.toggle("abierta");
        b.setAttribute("aria-expanded", String(abierta));
        return;
      }
      cerrarHoja();
      ir(n);
    });
    hoja.addEventListener("click", function (ev) {
      var a = ev.target.closest("a[data-k]");
      if (!a) return;
      cerrarHoja();
      if (enPortada()) { ev.preventDefault(); ir(a.dataset.k); }
    });
    document.addEventListener("click", function (ev) {
      if (hoja.classList.contains("abierta") && !ev.target.closest("#nav-hoja,#nav-abajo")) cerrarHoja();
    });

    // Volver arriba
    var subir = document.createElement("button");
    subir.id = "subir";
    subir.type = "button";
    subir.title = "Volver arriba";
    subir.setAttribute("aria-label", "Volver arriba");
    subir.innerHTML = ICON.arriba;
    subir.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });
    document.body.appendChild(subir);
    var pendiente = false;
    window.addEventListener("scroll", function () {
      if (pendiente) return;
      pendiente = true;
      requestAnimationFrame(function () { pendiente = false; subir.classList.toggle("ver", window.scrollY > 500); });
    }, { passive: true });

    // Interruptor del fondo animado: en la cabecera de la portada o en la franja de arriba de cada página
    var sitio = document.querySelector("#app .cuenta") || document.getElementById("clase-barra");
    if (sitio) {
      var f = document.createElement("button");
      f.type = "button";
      f.className = "nav-fondo";
      f.innerHTML = ICON.fondo + "<span>Fondo</span>";
      var pintar = function () {
        var off = fondoApagado();
        f.setAttribute("aria-pressed", String(!off));
        f.title = off ? "Encender el fondo animado" : "Apagar el fondo animado (ahorra batería)";
        raiz.classList.toggle("sin-fondo", off);
      };
      f.addEventListener("click", function () {
        try { localStorage.setItem("clase_fondo", fondoApagado() ? "on" : "off"); } catch (e) {}
        pintar();
      });
      pintar();
      var tel = document.getElementById("clase-tel");
      if (tel && tel.parentNode === sitio) sitio.insertBefore(f, tel); else sitio.insertBefore(f, sitio.firstChild);
      cronometro(sitio, f);
    }
  }

  // 4) Cronómetro en los exámenes (cuenta hacia arriba). Empieza al abrir el test, se para al
  //    terminar y vuelve a cero al reiniciar. Los tiempos se guardan en este navegador (clase_tiempos).
  function cronometro(sitio, antesDe) {
    var datos = document.getElementById("quiz-data");
    var marcador = document.getElementById("score-container");
    if (!datos || !marcador || document.getElementById("crono")) return;
    var total = 0;
    try { total = JSON.parse(datos.textContent).items.length; } catch (e) {}
    var acum = 0, desde = Date.now(), pausado = false, fin = false, finalMs = 0;
    function pad(x) { return (x < 10 ? "0" : "") + x; }
    function fmt(t) {
      var s = Math.floor(t / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60);
      return (h ? h + ":" + pad(m) : pad(m)) + ":" + pad(s % 60);
    }
    function ms() { return fin ? finalMs : acum + (pausado ? 0 : Date.now() - desde); }

    var b = document.createElement("button");
    b.type = "button";
    b.id = "crono";
    b.className = "nav-fondo crono";
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9.5 2h5M12 2v3"/></svg><span>00:00</span>';
    var txt = b.querySelector("span");
    sitio.insertBefore(b, antesDe);

    function pintar() {
      txt.textContent = fmt(ms());
      b.classList.toggle("parado", pausado && !fin);
      b.classList.toggle("hecho", fin);
      b.setAttribute("aria-pressed", String(!pausado && !fin));
      b.title = fin ? "Tiempo que has tardado en este examen" : "Cronómetro del examen · se para solo al terminar el examen";
    }
    // Sin pausa: cuenta el tiempo real del examen y solo se para al terminarlo (pantalla de resultados)
    b.setAttribute("aria-disabled", "true");

    function historial() { try { return JSON.parse(localStorage.getItem("clase_tiempos") || "{}") || {}; } catch (e) { return {}; } }
    function terminar() {
      finalMs = ms(); fin = true;
      var seg = Math.floor(finalMs / 1000), todo = historial(), clave = location.pathname;
      var antes = (todo[clave] || []).slice();
      todo[clave] = antes.concat([{ f: Date.now(), s: seg, n: total }]).slice(-20);
      try { localStorage.setItem("clase_tiempos", JSON.stringify(todo)); } catch (e) {}
      var linea = "⏱ Tiempo: <strong>" + fmt(finalMs) + "</strong>";
      if (total) linea += " · unos " + Math.round(seg / total) + " s por pregunta";
      if (antes.length) {
        var media = antes.reduce(function (a, x) { return a + x.s; }, 0) / antes.length;
        linea += "<br><span style='opacity:.75;font-size:.9em'>Media de tus " + antes.length + " intento" + (antes.length > 1 ? "s" : "") +
          " anteriores: " + fmt(media * 1000) + "</span>";
      }
      var p = document.getElementById("crono-final") || document.createElement("p");
      p.id = "crono-final";
      p.innerHTML = linea;
      var nota = document.getElementById("final-score");
      var ref = nota && nota.closest("p");
      if (ref && ref.parentNode === marcador) marcador.insertBefore(p, ref.nextSibling); else marcador.appendChild(p);
    }
    function reiniciar() {
      acum = 0; desde = Date.now(); pausado = false; fin = false; finalMs = 0;
      var p = document.getElementById("crono-final");
      if (p) p.remove();
      pintar();
    }
    // Reiniciar desde el botón (el test pide confirmación con «¿Reiniciar el examen…?»)
    var confirmar = window.confirm;
    window.confirm = function (m) {
      var r = confirmar.apply(window, arguments);
      if (r && /reiniciar/i.test(String(m || ""))) setTimeout(reiniciar, 0);
      return r;
    };
    // Lo usa clase.js para mandar el tiempo junto con el intento
    // Si el envío llega antes que la comprobación de cada medio segundo, cierra el tiempo en ese momento
    function cerrarSiAcabado() { if (!fin && !marcador.classList.contains("hidden")) { terminar(); pintar(); } }
    window.claseCrono = {
      texto: function () { cerrarSiAcabado(); return fmt(ms()); },
      segundos: function () { cerrarSiAcabado(); return Math.floor(ms() / 1000); }
    };

    setInterval(function () {
      var visto = !marcador.classList.contains("hidden");
      if (visto && !fin) terminar();
      else if (!visto && fin) reiniciar();
      pintar();
    }, 500);
    pintar();
  }
  // Fondo vivo (cifras, monedas, velas, gráficas y libros): el mismo en la portada y en todas las páginas
  (function () {
    var s = document.createElement("script");
    s.src = BASE + "js/fondo.js";
    document.head.appendChild(s);
  })();
  // App instalable y sin conexión (sw.js en la raíz de la web)
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol) && BASE) {
    window.addEventListener("load", function () { navigator.serviceWorker.register(BASE + "sw.js", { scope: BASE }).catch(function () {}); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", montar);
  else montar();
})();
