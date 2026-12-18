/* ---------- Navidad v2 (18/12/2026): del 1 de diciembre al 6 de enero; el 7 de enero desaparece todo ---------- */
(function(){
  const h = new Date(), m = h.getMonth(), d = h.getDate();
  if (!(m === 11 || (m === 0 && d <= 6))) return;
  document.body.classList.add("navidad");
  const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Aurora boreal (detrás de todo)
  const au = document.createElement("div"); au.className = "nv-aurora"; au.setAttribute("aria-hidden", "true");
  au.innerHTML = "<i></i><i></i><i></i>"; document.body.prepend(au);
  // Carámbanos bajo la cabecera
  const cab = document.querySelector("header");
  // 18/12/2026: el dueño pidió quitar los carámbanos; se desactivan (el código se conserva)
  if (false && cab) { const ca = document.createElement("div"); ca.className = "nv-carambanos"; ca.setAttribute("aria-hidden", "true"); cab.appendChild(ca); }
  // Cristal de hielo junto al logo
  const nucleo = document.querySelector(".marca-nucleo");
  if (nucleo) nucleo.insertAdjacentHTML("beforeend", '<svg class="nv-cristal" viewBox="-12 -12 24 24" aria-hidden="true"><g stroke="#eaf8ff" stroke-width="1.1" stroke-linecap="round" fill="none">' +
    [0, 60, 120, 180, 240, 300].map(a => `<g transform="rotate(${a})"><path d="M0 0V-10.5M0-6.5l-2.6-2.4M0-6.5l2.6-2.4M0-3.4l-1.7-1.5M0-3.4l1.7-1.5"/></g>`).join("") + '</g><circle r="1.4" fill="#fff"/></svg>');

  // ---- Nieve acumulada en los botones ----
  const azar = (a, b) => a + Math.random() * (b - a);
  // ---- Nieve v3 (18/12/2026): montón esponjoso con volumen (luz, sombra azulada, grano y brillos), dibujado al tamaño real del botón ----
  const BASE = 20;   // en el dibujo, la línea 16 es el borde de arriba del botón
  function forma(W){
    W = Math.max(40, Math.round(W)); const R = 16, H = 34;
    const borde = x => x < R ? BASE + R - Math.sqrt(Math.max(0, R * R - (R - x) ** 2)) : x > W - R ? BASE + R - Math.sqrt(Math.max(0, R * R - (x - (W - R)) ** 2)) : BASE;
    const tmax = Math.min(13, 7.5 + W / 28) + azar(-1, 1), f1 = azar(0, 6.3), f2 = azar(0, 6.3);
    let c = "";
    for (let x = 2.5; x <= W - 2.5; x += azar(4.5, 7)) {
      const u = x / W, env = Math.pow(Math.sin(Math.PI * u), .38), e = borde(x);
      const t = Math.max(1.5, tmax * env + 1.1 * Math.sin(u * 7 + f1) * env + .7 * Math.sin(u * 19 + f2) * env);
      const r = Math.max(3, t * .72 + azar(-.6, 1.2));
      c += `<circle cx="${(x + azar(-1, 1)).toFixed(1)}" cy="${(e - t + r).toFixed(1)}" r="${r.toFixed(1)}"/><circle cx="${x.toFixed(1)}" cy="${(e + 1.4).toFixed(1)}" r="3"/>`;
    }
    // un par de bultos que se descuelgan un poco por delante
    for (let k = 0; k < 3; k++) { const x = azar(.12, .88) * W; c += `<ellipse cx="${x.toFixed(1)}" cy="${(BASE + 2.6).toFixed(1)}" rx="${azar(5, 10).toFixed(1)}" ry="${azar(2.8, 4.4).toFixed(1)}"/>`; }
    // brillos (en otra capa sin filtro, para que su parpadeo no obligue a repintar la nieve)
    let b = "";
    for (let k = 0; k < Math.max(2, Math.round(W / 45)); k++) {
      const x = azar(.15, .85) * W, y = BASE - tmax * Math.pow(Math.sin(Math.PI * x / W), .55) * azar(.45, .8), z = azar(1.6, 2.6);
      b += `<path class="bri" style="animation-delay:${azar(0, 4).toFixed(2)}s" d="M${x} ${y - z}L${x + z * .22} ${y - z * .22}L${x + z} ${y}L${x + z * .22} ${y + z * .22}L${x} ${y + z}L${x - z * .22} ${y + z * .22}L${x - z} ${y}L${x - z * .22} ${y - z * .22}Z" fill="#fff"/>`;
    }
    return `<svg class="nv-cuerpo" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><g fill="#fff" filter="url(#nvNieve)">${c}</g></svg>` +
           `<svg class="nv-brillos" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${b}</svg>`;
  }
  // Filtro de la nieve, una sola vez y fuera de los paneles (si estuviera en un botón oculto no se pintaría)
  document.body.insertAdjacentHTML("beforeend", '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' +
    '<filter id="nvNieve" x="-4%" y="-40%" width="108%" height="180%" color-interpolation-filters="sRGB">' +
      '<feGaussianBlur in="SourceAlpha" stdDeviation="1.5" result="b"/>' +
      '<feColorMatrix in="b" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 18 -7.5" result="forma"/>' +
      '<feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="7" result="grano"/>' +
      '<feGaussianBlur in="forma" stdDeviation="2.8" result="relieve0"/>' +
      '<feComposite in="grano" in2="relieve0" operator="arithmetic" k2=".07" k3="1" result="relieve"/>' +
      '<feDiffuseLighting in="relieve" surfaceScale="5" diffuseConstant="1.12" lighting-color="#fff" result="luz"><feDistantLight azimuth="245" elevation="46"/></feDiffuseLighting>' +
      '<feComponentTransfer in="luz" result="tinte"><feFuncR type="table" tableValues=".7 .9 1"/><feFuncG type="table" tableValues=".77 .94 1"/><feFuncB type="table" tableValues=".9 .99 1"/></feComponentTransfer>' +
      '<feSpecularLighting in="relieve" surfaceScale="4.5" specularConstant=".5" specularExponent="26" lighting-color="#fff" result="brillo"><feDistantLight azimuth="245" elevation="58"/></feSpecularLighting>' +
      '<feComposite in="brillo" in2="tinte" operator="arithmetic" k2="1" k3="1" result="nieve"/>' +
      '<feComposite in="nieve" in2="forma" operator="in"/>' +
    '</filter></defs></svg>');
  let rects = null;      // tejados de los botones visibles (para que la nieve se pose)
  const nivel = new Map();   // botón -> nieve acumulada (0..1)
  function ponNivel(b, v){ v = Math.max(0, Math.min(1, v)); nivel.set(b, v); const c = b.querySelector(":scope > .nv-copete"); if (c) c.style.setProperty("--nv", v.toFixed(3)); }
  // Se dibuja cuando el botón tiene tamaño (al verse la pestaña) y se rehace si cambia de ancho
  const tamano = new ResizeObserver(ls => { for (const l of ls) { const b = l.target, c = b.querySelector(":scope > .nv-copete"), w = b.offsetWidth + 6;
    if (c && w > 46 && Math.abs((+c.dataset.w || 0) - w) > 2) { c.dataset.w = w; c.innerHTML = forma(w); } } });
  function nevar(raiz){
    (raiz.querySelectorAll ? raiz.querySelectorAll(".btn") : []).forEach(b => {
      if (b.querySelector(":scope > .nv-copete")) return;
      const c = document.createElement("span"); c.className = "nv-copete"; c.setAttribute("aria-hidden", "true");
      b.appendChild(c); ponNivel(b, quieto ? .9 : azar(.75, 1)); tamano.observe(b);
    });
    rects = null;
  }
  nevar(document);
  new MutationObserver(ls => { for (const r of ls) for (const n of r.addedNodes) if (n.nodeType === 1 && !n.classList.contains("nv-copete")) nevar(n.parentNode || n); }).observe(document.body, { childList: true, subtree: true });

  // Al pulsar un botón, la nieve se cae (y el enlace se abre un instante después para verlo)
  const trozos = [];
  function soltar(b, cuanto){
    const v = nivel.get(b) || 0; if (v < .08) return false;
    const r = b.getBoundingClientRect(), n = Math.round(10 + 46 * v * cuanto);
    for (let i = 0; i < n; i++) trozos.push({ x: azar(r.left, r.right), y: r.top + azar(-6, 3), vx: azar(-1.6, 1.6), vy: azar(-2.6, -.4), r: azar(.9, 2.6), t: 0, vida: azar(60, 110), rebote: r.bottom + azar(4, 40) });
    const c = b.querySelector(":scope > .nv-copete"); c.classList.add("cae"); ponNivel(b, v * (1 - cuanto));
    setTimeout(() => c.classList.remove("cae"), 260);
    if (cuanto > .5) { b.classList.remove("nv-sacude"); void b.offsetWidth; b.classList.add("nv-sacude"); }
    return true;
  }
  document.addEventListener("click", e => {
    const b = e.target.closest && e.target.closest(".btn"); if (!b || quieto) return;
    const lleva = soltar(b, 1);
    if (lleva && b.tagName === "A" && b.href && !b.target && !e.ctrlKey && !e.metaKey && !e.shiftKey && e.button === 0 && !e.defaultPrevented) {
      e.preventDefault(); const ir = b.href; setTimeout(() => { location.href = ir; }, 340);
    }
  }, true);
  document.addEventListener("pointerover", e => { const b = e.target.closest && e.target.closest(".btn"); if (b && !b.contains(e.relatedTarget) && !quieto) soltar(b, .12); });

  if (quieto) return;
  // ---- Nieve que cae: tres profundidades, cristales cerca, viento y el ratón la aparta ----
  const cv = document.createElement("canvas"); cv.id = "nieve"; cv.setAttribute("aria-hidden", "true");
  document.body.appendChild(cv);
  const cx = cv.getContext("2d");
  function sprite(tam, cristal){
    const s = document.createElement("canvas"), q = tam * 2; s.width = s.height = q; const g = s.getContext("2d");
    if (cristal) {
      g.translate(tam, tam); g.strokeStyle = "rgba(240,250,255,.95)"; g.lineCap = "round"; g.lineWidth = Math.max(1, tam / 9);
      g.shadowColor = "rgba(190,230,255,.9)"; g.shadowBlur = tam / 3;
      for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -tam * .82);
        for (const f of [.38, .6]) { g.moveTo(0, -tam * f); g.lineTo(-tam * .2, -tam * (f + .16)); g.moveTo(0, -tam * f); g.lineTo(tam * .2, -tam * (f + .16)); } g.stroke(); }
    } else {
      const rg = g.createRadialGradient(tam, tam, 0, tam, tam, tam); rg.addColorStop(0, "rgba(255,255,255,1)"); rg.addColorStop(.45, "rgba(240,248,255,.75)"); rg.addColorStop(1, "rgba(230,245,255,0)");
      g.fillStyle = rg; g.fillRect(0, 0, q, q);
    }
    return s;
  }
  const PUNTO = sprite(16, false), CRISTAL = sprite(22, true);
  const CAPAS = [ { n: .45, r: [1.4, 2.6], v: [.25, .45], o: .35, cr: false },
                  { n: .4, r: [2.6, 4.6], v: [.5, .9], o: .6, cr: false },
                  { n: .15, r: [6, 10], v: [.9, 1.4], o: .85, cr: true } ];
  let W, H, copos = [], viento = 0, vObj = 0, raton = { x: -999, y: -999, vx: 0 }, t = 0;
  function nuevo(arriba){
    let a = Math.random(), c = CAPAS[0]; for (const k of CAPAS) { if (a < k.n) { c = k; break; } a -= k.n; }
    return { x: Math.random() * W, y: arriba ? Math.random() * H : azar(-30, -8), r: azar(...c.r), v: azar(...c.v), o: c.o * azar(.7, 1), cr: c.cr, f: Math.random() * 6.28, rot: Math.random() * 6.28, vr: azar(-.01, .01), dx: 0 };
  }
  function medir(){
    const pr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight;
    cv.width = W * pr; cv.height = H * pr; cv.style.width = W + "px"; cv.style.height = H + "px"; cx.setTransform(pr, 0, 0, pr, 0, 0);
    const n = Math.round(Math.min(150, W / 11));
    while (copos.length < n) copos.push(nuevo(true));
    copos.length = n; rects = null;
  }
  addEventListener("pointermove", e => { raton.vx = e.clientX - (raton.x < -900 ? e.clientX : raton.x); raton.x = e.clientX; raton.y = e.clientY; }, { passive: true });
  document.addEventListener("pointerleave", () => { raton.x = raton.y = -999; });
  addEventListener("scroll", () => { rects = null; }, { passive: true });
  function tejados(){
    rects = [];
    for (const [b] of nivel) { if (!b.isConnected) { nivel.delete(b); continue; } const r = b.getBoundingClientRect(); if (r.width && r.bottom > 0 && r.top < H) rects.push([b, r.left, r.right, r.top]); }
  }
  let ultimo = performance.now();
  function paso(ahora){
    const dt = Math.min(2.5, (ahora - ultimo) / 16.7); ultimo = ahora; t += dt;
    if (!rects || t % 30 < dt) tejados();
    vObj = Math.sin(t / 420) * .5 + Math.sin(t / 97) * .18 + Math.max(-3, Math.min(3, raton.vx * .05)); raton.vx *= .9;
    viento += (vObj - viento) * .02 * dt;
    cx.clearRect(0, 0, W, H);
    for (const c of copos) {
      const py = c.y;
      c.f += .012 * dt; c.y += c.v * dt; c.x += (Math.sin(c.f) * .35 + viento * c.v) * dt + c.dx; c.rot += c.vr * dt; c.dx *= .92;
      const ex = c.x - raton.x, ey = c.y - raton.y, d2 = ex * ex + ey * ey;
      if (d2 < 8100) { const d = Math.sqrt(d2) || 1, k = (90 - d) / 90; c.dx += ex / d * k * 1.6; c.y += ey / d * k * 1.2; }
      if (c.x < -20) c.x += W + 40; else if (c.x > W + 20) c.x -= W + 40;
      if (c.y > H + 20) { Object.assign(c, nuevo(false)); continue; }
      if (!c.cr && rects) for (const [b, l, rr, top] of rects) if (py < top && c.y >= top && c.x > l && c.x < rr) { ponNivel(b, (nivel.get(b) || 0) + c.r * .006); Object.assign(c, nuevo(false)); break; }
      cx.globalAlpha = c.o;
      if (c.cr) { cx.save(); cx.translate(c.x, c.y); cx.rotate(c.rot); cx.drawImage(CRISTAL, -c.r, -c.r, c.r * 2, c.r * 2); cx.restore(); }
      else cx.drawImage(PUNTO, c.x - c.r, c.y - c.r, c.r * 2, c.r * 2);
    }
    // trocitos de nieve que se caen de los botones
    for (let i = trozos.length - 1; i >= 0; i--) {
      const p = trozos[i]; p.t += dt; p.vy += .22 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .985;
      if (p.y > p.rebote && p.vy > 0) { p.vy *= -.25; p.vx *= .6; p.rebote = 1e9; }
      const o = Math.max(0, 1 - p.t / p.vida); if (o <= 0 || p.y > H + 10) { trozos.splice(i, 1); continue; }
      cx.globalAlpha = o; cx.drawImage(PUNTO, p.x - p.r * 1.6, p.y - p.r * 1.6, p.r * 3.2, p.r * 3.2);
    }
    cx.globalAlpha = 1;
    if (!document.hidden) requestAnimationFrame(paso); else document.addEventListener("visibilitychange", () => { ultimo = performance.now(); requestAnimationFrame(paso); }, { once: true });
  }
  medir(); addEventListener("resize", medir); requestAnimationFrame(paso);
  // Si un botón se queda casi sin nieve, vuelve a nevarle poco a poco
  setInterval(() => { for (const [b, v] of nivel) if (v < .5) ponNivel(b, v + .02); }, 1500);
})();
