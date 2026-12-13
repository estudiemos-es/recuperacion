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

  var URL_HOJA = (window.AGENTE_ADMIN_CONFIG || {}).googleSheetsWebAppUrl || "";
  var fetchOriginal = window.fetch;
  window.fetch = function (u, o) {
    try {
      if (URL_HOJA && String(u) === URL_HOJA && o && typeof o.body === "string") {
        var p = JSON.parse(o.body);
        p.telefono = TEL;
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
      "#clase-barra{position:fixed;top:0;left:0;right:0;height:40px;z-index:99999;display:flex;align-items:center;justify-content:flex-end;padding:0 14px;" +
      "background:rgba(6,12,24,.92);border-bottom:1px solid rgba(56,217,255,.25);backdrop-filter:blur(6px)}" +
      "#clase-tel{display:inline-flex;align-items:center;gap:7px;padding:6px 14px;border-radius:999px;" +
      "font:600 13px/1 'Outfit','Segoe UI',system-ui,sans-serif;letter-spacing:.08em;color:#e8fbff;background:rgba(8,16,30,.9);" +
      "border:1px solid rgba(56,217,255,.55);box-shadow:0 0 12px rgba(56,217,255,.2);text-decoration:none}" +
      "#clase-tel svg{color:#38d9ff;flex:none}#clase-tel:hover{border-color:#7fdcff}";
    document.head.appendChild(css);
    var a = document.createElement("a");
    a.id = "clase-tel";
    a.href = BASE + "index.html";
    a.title = "Tu cuenta · volver al inicio";
    a.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="2" width="12" height="20" rx="2.5"/><line x1="11" y1="18" x2="13" y2="18"/></svg><span></span>';
    a.lastChild.textContent = TEL;
    var barra = document.createElement("div");
    barra.id = "clase-barra";
    barra.appendChild(a);
    document.body.appendChild(barra);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", pintarInsignia);
  else pintarInsignia();
})();
