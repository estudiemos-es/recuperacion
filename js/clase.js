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
    css.textContent = "#clase-tel{position:fixed;top:10px;right:12px;z-index:99999;display:flex;align-items:center;gap:8px;padding:7px 14px;border-radius:999px;" +
      "font:600 12px/1 'Outfit','Segoe UI',system-ui,sans-serif;letter-spacing:.06em;color:#e8fbff;background:rgba(8,16,30,.82);" +
      "border:1px solid rgba(56,217,255,.55);box-shadow:0 6px 18px -8px rgba(0,0,0,.8),0 0 14px rgba(56,217,255,.25);backdrop-filter:blur(6px);text-decoration:none}" +
      "#clase-tel:hover{border-color:#7fdcff}";
    document.head.appendChild(css);
    var a = document.createElement("a");
    a.id = "clase-tel";
    a.href = BASE + "index.html";
    a.title = "Tu cuenta · volver al inicio";
    a.textContent = "📱 " + TEL;
    document.body.appendChild(a);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", pintarInsignia);
  else pintarInsignia();
})();
