/* Web de la clase · fondo vivo (14/12/2026), común a la portada y a todas las páginas.
 * Lo carga js/navegacion.js. Con el botón «Fondo» apagado (html.sin-fondo) no dibuja nada.
 */
// ---------- Fondo vivo (14/12/2026): cifras, monedas de euro, velas de compra-venta,
// gráficas y libros que flotan. Se pausa con la pestaña oculta; con «reducir movimiento», queda quieto.
(function(){
  if (window.__fondoVivo) return;
  window.__fondoVivo = true;
  let cv = document.getElementById("fondo-vivo");
  if (!cv) {
    // Páginas de tests, repaso y casos: el lienzo se crea aquí, algo más suave para no distraer de las preguntas
    cv = document.createElement("canvas");
    cv.id = "fondo-vivo";
    cv.setAttribute("aria-hidden", "true");
    const st = document.createElement("style");
    st.textContent = "#fondo-vivo{position:fixed;inset:0;width:100vw;height:100vh;z-index:-1;pointer-events:none;opacity:.58}" +
      "@media (max-width:700px){#fondo-vivo{opacity:.42}}.sin-fondo #fondo-vivo{display:none!important}";
    document.head.appendChild(st);
    const capa = document.querySelector("body > .bg");   // casos prácticos: el fondo va en su propia capa, bajo el contenido
    if (capa) { cv.style.position = "absolute"; cv.style.zIndex = "0"; capa.appendChild(cv); }
    else document.body.insertBefore(cv, document.body.firstChild);
  }
  if (!cv.getContext) return;
  const cx = cv.getContext("2d");
  const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const COL = ["#38d9ff", "#2fffb2", "#c06bff", "#ffb547", "#ff4fd8", "#7ae8ff", "#a3ff5c"];
  const TXT = ["€", "$", "%", "+3,2 %", "−1,8 %", "1.250,00 €", "IVA 21 %", "Debe", "Haber", "TAE 4,5 %", "ROI", "∑", "Activo",
    "Pasivo", "PGC", "+12 %", "IRPF", "Nómina", "8.400 €", "Balance", "Cash flow", "€/$ 1,08", "BUY ▲", "SELL ▼", "VAN", "TIR 7 %",
    "Amortización", "57 Tesorería", "430 Clientes", "400 Proveedores", "Beneficio", "÷", "×", "+", "=", "0,25", "100 %", "Ibex 35"];
  const r = (a, b) => a + Math.random() * (b - a), elegir = a => a[Math.floor(Math.random() * a.length)];
  let W = 0, H = 0, items = [], lineas = [];
  function medir(){
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function paseo(n, v){ const a = [r(40, 60)]; for (let i = 1; i < n; i++) a.push(Math.max(5, a[i - 1] + r(-v, v * 1.08))); return a; }
  function nuevo(arriba){
    const t = Math.random(), o = { x: r(0, W), y: arriba ? r(0, H) : H + r(30, 140), vy: -r(.18, .55), vx: r(-.12, .12),
      giro: r(-.25, .25), vg: r(-.0035, .0035), c: elegir(COL), a: r(.4, .85), f: r(0, 6.28) };
    if (t < .5) { o.tipo = "txt"; o.s = elegir(TXT); o.tam = r(13, 27); }
    else if (t < .7) { o.tipo = "moneda"; o.R = r(9, 18); o.vy *= 1.2; }
    else if (t < .85) { o.tipo = "velas"; o.n = 6 + Math.floor(r(0, 4)); o.w = r(5, 8); o.v = paseo(o.n + 1, 6); o.giro = 0; o.vg = 0; o.reloj = 0; }
    else { o.tipo = "libro"; o.w = r(20, 32); o.h = o.w * 1.32; o.c2 = elegir(COL); }
    return o;
  }
  function iniciar(){
    medir();
    const n = Math.max(18, Math.min(70, Math.round(W * H / 34000)));
    items = Array.from({ length: n }, () => nuevo(true));
    lineas = [0.32, 0.74].map((p, i) => ({ y: p, pts: paseo(Math.ceil(W / 14) + 3, 5), paso: 14, off: 0, c: i ? "#2fffb2" : "#38d9ff", vel: i ? .35 : .5 }));
  }
  function moneda(o){
    const ancho = Math.abs(Math.cos(o.f)) * o.R + 1;
    const g = cx.createRadialGradient(-o.R * .3, -o.R * .3, 1, 0, 0, o.R);
    g.addColorStop(0, "#fff3b0"); g.addColorStop(.55, "#ffc93c"); g.addColorStop(1, "#d98a00");
    cx.fillStyle = g; cx.beginPath(); cx.ellipse(0, 0, ancho, o.R, 0, 0, 6.283); cx.fill();
    cx.lineWidth = 1.5; cx.strokeStyle = "rgba(255,230,140,.9)"; cx.stroke();
    if (ancho > o.R * .45) {
      cx.save(); cx.scale(ancho / o.R, 1); cx.fillStyle = "rgba(120,70,0,.85)";
      cx.font = "700 " + Math.round(o.R * 1.15) + "px Outfit, sans-serif"; cx.textAlign = "center"; cx.textBaseline = "middle";
      cx.fillText("€", 0, 1); cx.restore();
    }
  }
  function velas(o){
    const v = o.v, max = Math.max(...v) + 6, min = Math.min(...v) - 6, alto = 46, esc = alto / (max - min), y = x => (max - x) * esc;
    cx.strokeStyle = "rgba(255,255,255,.25)"; cx.lineWidth = 1;
    cx.beginPath(); cx.moveTo(-4, alto + 4); cx.lineTo(o.n * (o.w + 4) + 2, alto + 4); cx.stroke();
    for (let i = 0; i < o.n; i++) {
      const a = v[i], b = v[i + 1], sube = b >= a, xx = i * (o.w + 4);
      const col = sube ? "#2fffb2" : "#ff5d7a";
      cx.strokeStyle = col; cx.fillStyle = col;
      cx.beginPath(); cx.moveTo(xx + o.w / 2, y(Math.max(a, b) + 3)); cx.lineTo(xx + o.w / 2, y(Math.min(a, b) - 3)); cx.stroke();
      cx.fillRect(xx, y(Math.max(a, b)), o.w, Math.max(2, Math.abs(a - b) * esc));
    }
  }
  function libro(o){
    const w = o.w, h = o.h;
    cx.fillStyle = "rgba(255,255,255,.85)"; cx.fillRect(-w / 2 + 3, -h / 2 + 3, w, h);
    cx.fillStyle = o.c; cx.fillRect(-w / 2, -h / 2, w, h);
    cx.fillStyle = "rgba(0,0,0,.28)"; cx.fillRect(-w / 2, -h / 2, w * .16, h);
    cx.fillStyle = o.c2; cx.fillRect(-w / 2 + w * .3, -h / 2 + h * .2, w * .55, h * .12);
    cx.fillStyle = "rgba(255,255,255,.6)"; cx.fillRect(-w / 2 + w * .3, -h / 2 + h * .42, w * .45, 2); cx.fillRect(-w / 2 + w * .3, -h / 2 + h * .52, w * .35, 2);
  }
  function grafica(l){
    const y0 = l.y * H, pts = l.pts, max = Math.max(...pts), min = Math.min(...pts), esc = 90 / Math.max(1, max - min);
    cx.save(); cx.globalAlpha = .55; cx.lineWidth = 2; cx.strokeStyle = l.c; cx.shadowColor = l.c; cx.shadowBlur = 10;
    cx.beginPath();
    pts.forEach((p, i) => { const x = i * l.paso - l.off, y = y0 + (max - p) * esc - 45; i ? cx.lineTo(x, y) : cx.moveTo(x, y); });
    cx.stroke();
    // Relleno bajo la línea que se desvanece hacia abajo (sin borde recto)
    cx.shadowBlur = 0; cx.globalAlpha = 1; cx.lineTo((pts.length - 1) * l.paso - l.off, y0 + 110); cx.lineTo(-l.off, y0 + 110); cx.closePath();
    const g = cx.createLinearGradient(0, y0 - 45, 0, y0 + 110);
    g.addColorStop(0, l.c + "22"); g.addColorStop(1, l.c + "00");
    cx.fillStyle = g; cx.fill(); cx.restore();
  }
  function dibujar(){
    cx.clearRect(0, 0, W, H);
    lineas.forEach(grafica);
    items.forEach(o => {
      cx.save(); cx.translate(o.x, o.y); cx.rotate(o.giro); cx.globalAlpha = o.a;
      if (o.tipo === "txt") {
        cx.font = "700 " + o.tam + "px Outfit, sans-serif"; cx.fillStyle = o.c; cx.shadowColor = o.c; cx.shadowBlur = 8; cx.fillText(o.s, 0, 0);
      } else if (o.tipo === "moneda") moneda(o);
      else if (o.tipo === "velas") velas(o);
      else libro(o);
      cx.restore();
    });
  }
  function mover(){
    items.forEach((o, i) => {
      o.x += o.vx; o.y += o.vy; o.giro += o.vg; o.f += .045;
      if (o.tipo === "velas" && ++o.reloj % 90 === 0) { o.v.shift(); o.v.push(Math.max(5, o.v[o.v.length - 1] + r(-6, 6.5))); }
      if (o.y < -90 || o.x < -150 || o.x > W + 150) items[i] = nuevo(false);
    });
    lineas.forEach(l => {
      l.off += l.vel;
      if (l.off >= l.paso) { l.off -= l.paso; l.pts.shift(); l.pts.push(Math.max(5, l.pts[l.pts.length - 1] + r(-5, 5.4))); }
    });
  }
  let ultimo = 0;
  function bucle(t){
    // Con el fondo apagado (botón «Fondo», clase sin-fondo) no se dibuja nada: ahorra batería
    if (!document.hidden && !document.documentElement.classList.contains("sin-fondo") && t - ultimo > 30) { ultimo = t; mover(); dibujar(); }
    requestAnimationFrame(bucle);
  }
  addEventListener("resize", () => { medir(); lineas.forEach(l => { while (l.pts.length * l.paso < W + 3 * l.paso) l.pts.push(l.pts[l.pts.length - 1]); }); });
  iniciar();
  if (quieto) dibujar(); else requestAnimationFrame(bucle);
})();
