/* Web de la clase · Recuperación (estudiemos-es/recuperacion)
 * Se carga en cada test/EVA después de js/config.js.
 * 1) Si no hay teléfono verificado, vuelve a la portada (pantalla de acceso).
 * 2) Muestra el teléfono arriba a la derecha.
 * 3) Añade el teléfono a cada resultado que el test envía al Google Sheet de la clase.
 */
(function () {
  var TEL = "";
  try { TEL = localStorage.getItem("clase_telefono") || ""; } catch (e) {}
  var yo = document.currentScript && document.currentScript.src || "";
  var BASE = yo.replace(/js\/clase\.js(\?.*)?$/, "");
  if (!TEL) { location.replace(BASE + "index.html"); return; }
  // Teléfonos bloqueados por el dueño (18/12/2026): se cierra la sesión y vuelve a la pantalla de acceso
  (function () {
    var lista = (window.AGENTE_ADMIN_CONFIG || {}).bloqueados || [];
    if (!lista.length || !window.crypto || !crypto.subtle) return;
    var n = String(TEL).replace(/\D/g, "").slice(-9);
    crypto.subtle.digest("SHA-256", new TextEncoder().encode("bloqueo|" + n)).then(function (b) {
      var h = Array.from(new Uint8Array(b)).map(function (x) { return x.toString(16).padStart(2, "0"); }).join("");
      if (lista.indexOf(h) >= 0) { try { localStorage.removeItem("clase_telefono"); } catch (e) {} location.replace(BASE + "index.html"); }
    });
  })();

  var URL_HOJA = (window.AGENTE_ADMIN_CONFIG || {}).googleSheetsWebAppUrl || "";
  var fetchOriginal = window.fetch;
  window.fetch = function (u, o) {
    try {
      if (URL_HOJA && String(u) === URL_HOJA && o && typeof o.body === "string") {
        var p = JSON.parse(o.body);
        p.telefono = TEL;
        if (window.claseCrono) { p.tiempo = window.claseCrono.texto(); p.tiempoSegundos = window.claseCrono.segundos(); }
        o = Object.assign({}, o, { body: JSON.stringify(p) });
      }
    } catch (e) {}
    return fetchOriginal.call(this, u, o);
  };

  function pintarInsignia() {
    if (document.getElementById("clase-tel")) return;
    var css = document.createElement("style");
    css.textContent =
      // Franja propia arriba: la página baja 44px y la insignia no tapa ningún botón.
      "body{padding-top:44px!important}" +
      "#clase-barra{position:fixed;top:0;left:0;right:0;height:40px;z-index:99999;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:0 14px;" +
      "background:rgba(6,12,24,.92);border-bottom:1px solid rgba(56,217,255,.25);backdrop-filter:blur(6px)}" +
      "#clase-tel{display:inline-flex;align-items:center;gap:7px;padding:6px 14px;border-radius:999px;" +
      "font:600 13px/1 'Outfit','Segoe UI',system-ui,sans-serif;letter-spacing:.08em;color:#e8fbff;background:rgba(8,16,30,.9);" +
      "border:1px solid rgba(56,217,255,.55);box-shadow:0 0 12px rgba(56,217,255,.2);text-decoration:none}" +
      "#clase-tel svg{color:#38d9ff;flex:none}#clase-tel:hover{border-color:#7fdcff}" +
      // Marca de la web a la izquierda (igual que la portada): vuelve al inicio
      "#clase-marca{margin-right:auto;display:inline-flex;align-items:center;gap:8px;text-decoration:none;font:800 13px/1 'Outfit','Segoe UI',system-ui,sans-serif;letter-spacing:.2em;" +
      "background:linear-gradient(90deg,#38d9ff,#c06bff,#2fffb2);-webkit-background-clip:text;background-clip:text;color:transparent}" +
      "#clase-marca svg{flex:none}#clase-marca:hover{filter:brightness(1.25)}" +
      "@media (max-width:420px){#clase-marca span{display:none}#clase-marca{padding:9px;margin:-9px auto -9px -9px}#clase-tel{padding:6px 10px;font-size:12px}}";  // 18/12/2026: logo más fácil de tocar en el móvil
    document.head.appendChild(css);
    var a = document.createElement("a");
    a.id = "clase-tel";
    a.href = BASE + "index.html";
    a.title = "Tu cuenta · volver al inicio";
    a.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="2" width="12" height="20" rx="2.5"/><line x1="11" y1="18" x2="13" y2="18"/></svg><span></span>';
    a.lastChild.textContent = "***" + TEL.slice(-4);  // 16/12/2026: nunca el número entero en pantalla
    var barra = document.createElement("div");
    barra.id = "clase-barra";
    var m = document.createElement("a");
    m.id = "clase-marca";
    m.href = BASE + "index.html";
    m.title = "Volver al inicio";
    m.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#38d9ff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/></svg><span>RECUPERACIÓN</span>';
    barra.appendChild(m);
    barra.appendChild(a);
    document.body.appendChild(barra);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", pintarInsignia);
  else pintarInsignia();
})();
