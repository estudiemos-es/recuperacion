/* Calculadora científica de los casos prácticos (30/12/2026).
 * Botón flotante → ventana movible (ordenador) o panel desde abajo (móvil).
 * - Se puede escribir con el teclado o pulsar las teclas. Acepta coma o punto decimal.
 * - Operaciones: + − × ÷ ^ ( ) %, √, x², 1/x, n!, sin cos tan (y sus inversas), ln, log, eˣ, 10ˣ, π, e, Ans.
 * - Atajo financiero «(1+i)^n» para capitalización/actualización.
 * - Multiplicación implícita: 2(3+1), 2π, 5%·…
 * - Historial de las últimas 12 operaciones (pulsar una la reutiliza); se guarda en este navegador.
 * Calcula con un analizador propio (sin eval): solo números, operadores y funciones conocidas.
 */
(function () {
  "use strict";
  if (window.__calcCasos) return;
  window.__calcCasos = true;

  /* ---------- Motor de cálculo ---------- */
  const FUN = {
    sin: x => Math.sin(ang(x)), cos: x => Math.cos(ang(x)), tan: x => Math.tan(ang(x)),
    asin: x => desang(Math.asin(x)), acos: x => desang(Math.acos(x)), atan: x => desang(Math.atan(x)),
    ln: Math.log, log: Math.log10, sqrt: Math.sqrt, exp: Math.exp, abs: Math.abs
  };
  let grados = true;
  const ang = x => grados ? x * Math.PI / 180 : x;
  const desang = x => grados ? x * 180 / Math.PI : x;
  const fact = n => {
    if (n < 0 || !Number.isInteger(n) || n > 170) throw new Error("n! solo para enteros de 0 a 170");
    let r = 1; for (let i = 2; i <= n; i++) r *= i; return r;
  };

  function tokens(txt) {
    const s = txt.replace(/\s+/g, "").replace(/×|·|\*/g, "*").replace(/÷|:/g, "/").replace(/−|–/g, "-").replace(/√/g, "sqrt").replace(/π/g, "pi").replace(/²/g, "^2").replace(/³/g, "^3");
    const out = []; let i = 0;
    while (i < s.length) {
      const c = s[i];
      // Primero «5.000» o «12.345,67» (puntos de miles y coma decimal); si no, número normal con coma o punto decimal
      const miles = s.slice(i).match(/^\d{1,3}(?:\.\d{3})+(?:,\d+)?(?![\d.])/);
      const num = miles || s.slice(i).match(/^(\d+(?:[.,]\d*)?|[.,]\d+)(?:[eE][+-]?\d+)?/);
      if (num) {
        const t = miles ? num[0].replace(/\./g, "") : num[0];
        out.push({ t: "n", v: parseFloat(t.replace(",", ".")) }); i += num[0].length; continue;
      }
      const pal = s.slice(i).match(/^(asin|acos|atan|sin|cos|tan|ln|log|sqrt|exp|abs|pi|ans|e)/i);
      if (pal) {
        const w = pal[0].toLowerCase(); i += w.length;
        if (w === "pi") out.push({ t: "n", v: Math.PI });
        else if (w === "e") out.push({ t: "n", v: Math.E });
        else if (w === "ans") out.push({ t: "n", v: ans });
        else out.push({ t: "f", v: w });
        continue;
      }
      if ("+-*/^()%!".includes(c)) { out.push({ t: c }); i++; continue; }
      throw new Error("No entiendo «" + c + "»");
    }
    return out;
  }

  // Descenso recursivo: suma > producto > unario > potencia > postfijos > primario
  function evaluar(txt) {
    const tk = tokens(txt); let p = 0;
    const ver = () => tk[p], toma = () => tk[p++];
    const empiezaFactor = t => t && (t.t === "n" || t.t === "f" || t.t === "(");
    function suma() {
      let v = producto();
      while (ver() && (ver().t === "+" || ver().t === "-")) { const o = toma().t, d = producto(); v = o === "+" ? v + d : v - d; }
      return v;
    }
    function producto() {
      let v = unario();
      for (;;) {
        const t = ver();
        if (t && (t.t === "*" || t.t === "/")) { toma(); const d = unario(); if (t.t === "/" && d === 0) throw new Error("No se puede dividir entre 0"); v = t.t === "*" ? v * d : v / d; }
        else if (empiezaFactor(t)) v *= unario();  // multiplicación implícita: 2(3), 2π
        else return v;
      }
    }
    function unario() {
      if (ver() && ver().t === "-") { toma(); return -unario(); }
      if (ver() && ver().t === "+") { toma(); return unario(); }
      return potencia();
    }
    function potencia() {
      const b = postfijo();
      if (ver() && ver().t === "^") { toma(); return Math.pow(b, unario()); }  // 2^3^2 = 2^(3^2)
      return b;
    }
    function postfijo() {
      let v = primario();
      while (ver() && (ver().t === "!" || ver().t === "%")) { v = toma().t === "!" ? fact(v) : v / 100; }
      return v;
    }
    function primario() {
      const t = toma();
      if (!t) throw new Error("Falta un número");
      if (t.t === "n") return t.v;
      if (t.t === "(") { const v = suma(); if (ver() && ver().t === ")") toma(); return v; }  // el «)» final se puede omitir
      if (t.t === "f") {
        let a;
        if (ver() && ver().t === "(") { toma(); a = suma(); if (ver() && ver().t === ")") toma(); }
        else a = potencia();
        return FUN[t.v](a);
      }
      throw new Error("Falta un número antes de «" + t.t + "»");
    }
    const v = suma();
    if (p < tk.length) throw new Error("Sobra «" + (tk[p].t === "n" ? tk[p].v : tk[p].t) + "»");
    if (!isFinite(v)) throw new Error("El resultado no es un número válido");
    return v;
  }

  const fmt = v => {
    if (Math.abs(v) < 1e-12) v = 0;
    const r = Math.abs(v) >= 1e15 || (Math.abs(v) < 1e-6 && v !== 0)
      ? v.toExponential(8).replace(/\.?0+e/, "e").replace(".", ",")
      : v.toLocaleString("es-ES", { maximumFractionDigits: 10, useGrouping: true });
    return r.replace(/\u00a0/g, ".");
  };

  /* ---------- Estado ---------- */
  let ans = 0;
  const CLAVE = "calc_casos_historial";
  let hist = [];
  try { hist = JSON.parse(localStorage.getItem(CLAVE) || "[]").slice(0, 12); } catch (e) { hist = []; }

  /* ---------- Estilos ---------- */
  const css = `
#calc-fab{position:fixed;right:16px;bottom:78px;z-index:99996;display:flex;align-items:center;gap:8px;height:46px;padding:0 16px 0 13px;border-radius:999px;cursor:pointer;
  font:600 13px/1 'Outfit',system-ui,sans-serif;letter-spacing:.04em;color:#fff7ea;border:1px solid rgba(255,190,110,.55);
  background:linear-gradient(145deg,#1d2740,#0e1526);box-shadow:0 10px 26px -10px rgba(10,15,30,.75),0 0 0 4px rgba(255,180,90,.08);transition:transform .2s,box-shadow .2s}
#calc-fab:hover{transform:translateY(-2px);box-shadow:0 14px 30px -10px rgba(10,15,30,.8),0 0 0 5px rgba(255,180,90,.14)}
#calc-fab svg{width:20px;height:20px;color:#ffbf6e}
#calc-fab.abierta{opacity:0;pointer-events:none;transform:scale(.85)}
#calc{position:fixed;right:16px;bottom:78px;z-index:2147483000;width:296px;max-width:calc(100vw - 24px);max-height:calc(100dvh - 96px);border-radius:22px;overflow:auto;scrollbar-width:none;
  font-family:'Outfit',system-ui,sans-serif;color:#e9f0fb;background:linear-gradient(170deg,#1b2438 0%,#0c1222 75%);
  border:1px solid rgba(255,190,110,.35);box-shadow:0 30px 70px -20px rgba(5,8,18,.85),0 0 0 1px rgba(255,255,255,.04) inset;
  opacity:0;transform:translateY(14px) scale(.97);pointer-events:none;transition:opacity .2s ease,transform .25s cubic-bezier(.2,.8,.2,1)}
#calc.ver{opacity:1;transform:none;pointer-events:auto}
#calc::-webkit-scrollbar{display:none}
/* 30/12/2026: si la ventana es baja, la calculadora se compacta para que se vea entera (cabecera y × incluidas) */
@media (max-height:820px){#calc .cc-teclas button{height:29px}#calc .cc-hlista{max-height:52px}#calc .cc-expr{font-size:19px}}
@media (max-height:700px){#calc .cc-hist{display:none}#calc .cc-teclas button{height:27px}#calc .cc-prev{min-height:12px}}
@media (max-height:600px){#calc{bottom:12px;max-height:calc(100dvh - 24px)}#calc .cc-teclas button{height:27px;font-size:13px}#calc .cc-pantalla{padding:6px 12px 8px}}
#calc *{box-sizing:border-box}
#calc button{margin:0;min-height:0;min-width:0;text-transform:none;letter-spacing:normal;font-family:'Outfit',system-ui,sans-serif;box-shadow:none;outline-offset:2px}
#calc button:focus-visible{outline:2px solid #ffbf6e}
#calc .cc-cab{position:sticky;top:0;z-index:2;background:#1b2438;display:flex;align-items:center;gap:8px;padding:9px 10px 7px 14px;cursor:grab;user-select:none;touch-action:none}
#calc .cc-cab:active{cursor:grabbing}
#calc .cc-tit{flex:1;font-size:11px;font-weight:600;letter-spacing:.2em;text-transform:uppercase;color:#ffbf6e}
#calc .cc-modo,#calc .cc-x,#calc .cc-hbtn{height:28px;padding:0 10px;border-radius:999px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05);color:#cfd9e8;
  font:600 11px/1 'Outfit',sans-serif;letter-spacing:.06em;cursor:pointer}
#calc .cc-x{width:30px;height:30px;padding:0;font-size:17px;color:#fff;border-color:rgba(255,190,110,.45);background:rgba(255,190,110,.12)}
#calc .cc-modo:hover,#calc .cc-x:hover,#calc .cc-hbtn:hover{border-color:rgba(255,190,110,.6);color:#fff}
#calc .cc-pantalla{margin:0 10px;padding:7px 12px 9px;border-radius:16px;background:linear-gradient(180deg,#060a14,#0b1120);border:1px solid rgba(255,255,255,.07);
  box-shadow:0 0 0 1px rgba(0,0,0,.4) inset,0 10px 24px -14px rgba(255,170,80,.25) inset}
#calc .cc-prev{min-height:16px;font-size:12px;color:#8ea0b8;text-align:right;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#calc .cc-expr{display:block;width:100%;border:0;outline:0;background:transparent;color:#fff;text-align:right;font:500 21px/1.25 'Outfit',sans-serif;letter-spacing:.01em;caret-color:#ffbf6e;padding:2px 0}
#calc .cc-res{min-height:22px;text-align:right;font:700 17px/1.2 'Outfit',sans-serif;color:#ffcf8f;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#calc .cc-res.err{color:#ff8a8a;font-weight:500;font-size:13px}
#calc .cc-teclas{display:grid;grid-template-columns:repeat(5,1fr);gap:5px;padding:10px}
#calc .cc-teclas button{height:32px;border-radius:12px;border:1px solid rgba(255,255,255,.07);background:linear-gradient(180deg,rgba(255,255,255,.075),rgba(255,255,255,.025));
  color:#e9f0fb;font:500 14px/1 'Outfit',sans-serif;cursor:pointer;transition:background .15s,transform .08s,border-color .15s;-webkit-tap-highlight-color:transparent}
#calc .cc-teclas button:hover{border-color:rgba(255,255,255,.2);background:linear-gradient(180deg,rgba(255,255,255,.12),rgba(255,255,255,.04))}
#calc .cc-teclas button:active{transform:scale(.95)}
#calc .cc-teclas .cc-k-f{font-size:11.5px;color:#b9c7da;background:rgba(255,255,255,.025)}
#calc .cc-teclas .cc-k-op{color:#ffcf8f;font-size:18px;background:linear-gradient(180deg,rgba(255,180,90,.14),rgba(255,180,90,.05));border-color:rgba(255,180,90,.2)}
#calc .cc-teclas .cc-k-borra{color:#ff9b9b}
#calc .cc-teclas .cc-k-igual{grid-column:span 2;color:#1b1206;font-weight:700;font-size:18px;border:0;background:linear-gradient(135deg,#ffcf8f,#ff9f45);box-shadow:0 8px 20px -10px rgba(255,159,69,.9)}
#calc .cc-teclas .cc-k-igual:hover{background:linear-gradient(135deg,#ffd9a3,#ffab5a)}
#calc .cc-teclas .cc-k-fin{grid-column:span 2;font-size:12.5px;color:#9be7c4;background:rgba(80,220,160,.07);border-color:rgba(80,220,160,.2)}
#calc .cc-hist{border-top:1px solid rgba(255,255,255,.07);padding:7px 10px 10px}
#calc .cc-hcab{display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;font-size:10.5px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;color:#7f91a9}
#calc .cc-hlista{max-height:70px;overflow:auto;scrollbar-width:none;display:grid;gap:4px}
#calc .cc-hlista::-webkit-scrollbar{display:none}
#calc .cc-hlista button{display:flex;justify-content:space-between;gap:10px;width:100%;padding:6px 10px;border-radius:10px;border:1px solid transparent;background:rgba(255,255,255,.03);
  color:#b9c7da;font:400 12.5px/1.3 'Outfit',sans-serif;text-align:left;cursor:pointer}
#calc .cc-hlista button:hover{border-color:rgba(255,190,110,.35);color:#fff}
#calc .cc-hlista b{color:#ffcf8f;font-weight:600;white-space:nowrap}
#calc .cc-hlista span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#calc .cc-hvacio{font-size:12px;color:#6f8098;padding:2px 2px 4px}
#calc .cc-ayuda{display:none}
@media (max-width:700px){
  #calc-fab{right:12px;bottom:calc(144px + env(safe-area-inset-bottom,0px));height:42px;width:42px;padding:0;justify-content:center}
  #calc-fab span{display:none}
  #calc{left:8px;right:8px;width:auto;max-width:none;bottom:calc(80px + env(safe-area-inset-bottom,0px));border-radius:20px;max-height:calc(100dvh - 140px - env(safe-area-inset-bottom,0px));overflow:auto;scrollbar-width:none}
  #calc::-webkit-scrollbar{display:none}
  #calc .cc-cab{cursor:default}
  #calc .cc-teclas{gap:5px;padding:10px}
  #calc .cc-teclas button{height:37px}
  #calc .cc-hlista{max-height:84px}
  #calc .cc-ayuda{display:none}
}
@media (prefers-reduced-motion:reduce){#calc,#calc-fab{transition:none}}
@media print{#calc,#calc-fab{display:none!important}}
/* 30/12/2026: solo dentro de un ejercicio; en el menú de casos (body.modo-menu) no aparece */
body.modo-menu #calc-fab,body.modo-menu #calc{display:none!important}`;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  /* ---------- Interfaz ---------- */
  const fab = document.createElement("button");
  fab.id = "calc-fab"; fab.type = "button"; fab.setAttribute("aria-label", "Abrir la calculadora científica");
  fab.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
    + '<rect x="5" y="2.5" width="14" height="19" rx="2.5"/><rect x="8" y="5.5" width="8" height="3.5" rx="1"/>'
    + '<path d="M8.5 13h.01M12 13h.01M15.5 13h.01M8.5 16.5h.01M12 16.5h.01M15.5 16.5h.01"/></svg><span>Calculadora</span>';

  // [texto, lo que escribe, clase]
  const T = [
    ["sin", "sin(", "cc-k-f"], ["cos", "cos(", "cc-k-f"], ["tan", "tan(", "cc-k-f"], ["ln", "ln(", "cc-k-f"], ["log", "log(", "cc-k-f"],
    ["sin⁻¹", "asin(", "cc-k-f"], ["cos⁻¹", "acos(", "cc-k-f"], ["tan⁻¹", "atan(", "cc-k-f"], ["eˣ", "e^(", "cc-k-f"], ["10ˣ", "10^(", "cc-k-f"],
    ["x²", "^2", "cc-k-f"], ["xʸ", "^", "cc-k-f"], ["√", "√(", "cc-k-f"], ["1/x", "^(-1)", "cc-k-f"], ["n!", "!", "cc-k-f"],
    ["(", "(", "cc-k-f"], [")", ")", "cc-k-f"], ["π", "π", "cc-k-f"], ["e", "e", "cc-k-f"], ["%", "%", "cc-k-f"],
    ["7", "7"], ["8", "8"], ["9", "9"], ["⌫", "@borra1", "cc-k-borra"], ["AC", "@borra", "cc-k-borra"],
    ["4", "4"], ["5", "5"], ["6", "6"], ["×", "×", "cc-k-op"], ["÷", "÷", "cc-k-op"],
    ["1", "1"], ["2", "2"], ["3", "3"], ["+", "+", "cc-k-op"], ["−", "−", "cc-k-op"],
    ["0", "0"], [",", ","], ["Ans", "Ans"], ["=", "@igual", "cc-k-igual"],
    ["(1+i)ⁿ", "(1+", "cc-k-fin"], ["(1+i)⁻ⁿ", "@actualiza", "cc-k-fin"], ["EXP", "e", "cc-k-f"]
  ];
  // La última fila: «(1+i)ⁿ» escribe «(1+» y luego se completa «)^n»; «(1+i)⁻ⁿ» pone la plantilla de actualización
  const panel = document.createElement("section");
  panel.id = "calc"; panel.setAttribute("role", "dialog"); panel.setAttribute("aria-label", "Calculadora científica");
  panel.innerHTML = '<div class="cc-cab"><span class="cc-tit">Calculadora</span>'
    + '<button type="button" class="cc-modo" title="Grados o radianes para sin, cos y tan">DEG</button>'
    + '<button type="button" class="cc-x" aria-label="Cerrar la calculadora">×</button></div>'
    + '<div class="cc-pantalla"><div class="cc-prev" aria-live="polite"></div>'
    + '<input class="cc-expr" type="text" inputmode="none" autocomplete="off" spellcheck="false" aria-label="Operación" placeholder="0" title="Puedes escribir con el teclado. Intro = resultado · Esc = cerrar">'
    + '<div class="cc-res" aria-live="polite"></div></div>'
    + '<div class="cc-teclas">' + T.map(t => '<button type="button" data-v="' + t[1].replace(/"/g, "&quot;") + '"' + (t[2] ? ' class="' + t[2] + '"' : "")
      + (t[1] === "e" && t[0] === "EXP" ? ' title="Notación científica: 1,2e5 = 120.000"' : "") + '>' + t[0] + '</button>').join("") + '</div>'
    + '<div class="cc-hist"><div class="cc-hcab"><span>Historial</span><button type="button" class="cc-hbtn">Borrar</button></div><div class="cc-hlista"></div></div>'
    + '<div class="cc-ayuda">Puedes escribir con el teclado. Intro = resultado · Esc = cerrar · Ejemplo: 5000*(1+0,06*2)</div>';
  document.body.appendChild(fab); document.body.appendChild(panel);

  const $ = s => panel.querySelector(s);
  const expr = $(".cc-expr"), res = $(".cc-res"), prev = $(".cc-prev"), lista = $(".cc-hlista"), modo = $(".cc-modo");
  const movil = () => matchMedia("(max-width:700px)").matches;
  // En el ordenador se puede escribir; en el móvil no se abre el teclado del sistema (se usan las teclas)
  const ajustaTeclado = () => expr.setAttribute("inputmode", movil() ? "none" : "text");

  function vistaPrevia() {
    const t = expr.value.trim();
    res.classList.remove("err");
    if (!t || panel.dataset.hecho === "1") { res.textContent = ""; return; }
    try { res.textContent = "= " + fmt(evaluar(t)); } catch (e) { res.textContent = ""; }
  }
  function pintaHist() {
    lista.innerHTML = hist.length
      ? hist.map((h, i) => '<button type="button" data-i="' + i + '" title="Usar esta operación"><span>' + esc(h.e) + '</span><b>' + esc(h.r) + '</b></button>').join("")
      : '<div class="cc-hvacio">Aquí aparecerán tus operaciones.</div>';
  }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function inserta(txt) {
    const a = expr.selectionStart ?? expr.value.length, b = expr.selectionEnd ?? expr.value.length;
    // Tras un resultado, una cifra empieza de nuevo y un operador sigue con Ans
    if (panel.dataset.hecho === "1") {
      panel.dataset.hecho = "";
      if (/^[×÷+−^!%]/.test(txt)) { expr.value = "Ans"; } else { expr.value = ""; }
      expr.value += txt; fin(); return;
    }
    expr.value = expr.value.slice(0, a) + txt + expr.value.slice(b);
    const pos = a + txt.length; expr.setSelectionRange(pos, pos);
    vistaPrevia(); if (!movil()) expr.focus();
  }
  const fin = () => { const n = expr.value.length; expr.setSelectionRange(n, n); vistaPrevia(); if (!movil()) expr.focus(); };

  function igual() {
    const t = expr.value.trim(); if (!t) return;
    try {
      const v = evaluar(t), r = fmt(v);
      ans = v;
      prev.textContent = t + " =";
      expr.value = r; res.classList.remove("err"); res.textContent = "";
      panel.dataset.hecho = "1";
      if (!hist.length || hist[0].e !== t) { hist.unshift({ e: t, r }); hist = hist.slice(0, 12); try { localStorage.setItem(CLAVE, JSON.stringify(hist)); } catch (e) {} }
      pintaHist(); fin();
    } catch (e) {
      res.classList.add("err"); res.textContent = e.message;
    }
  }

  panel.querySelector(".cc-teclas").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    const v = b.dataset.v;
    if (v === "@igual") return igual();
    if (v === "@borra") { expr.value = ""; prev.textContent = ""; panel.dataset.hecho = ""; return fin(); }
    if (v === "@borra1") {
      panel.dataset.hecho = "";
      const a = expr.selectionStart ?? expr.value.length, z = expr.selectionEnd ?? a;
      if (a !== z) { expr.value = expr.value.slice(0, a) + expr.value.slice(z); expr.setSelectionRange(a, a); }
      else if (a > 0) {
        const m = expr.value.slice(0, a).match(/(asin\(|acos\(|atan\(|sin\(|cos\(|tan\(|ln\(|log\(|Ans|.)$/);
        const n = m ? m[0].length : 1; expr.value = expr.value.slice(0, a - n) + expr.value.slice(a); expr.setSelectionRange(a - n, a - n);
      }
      vistaPrevia(); if (!movil()) expr.focus(); return;
    }
    if (v === "@actualiza") return inserta("(1+)^(-)");
    if (b.classList.contains("cc-k-fin")) return inserta("(1+)^()");
    inserta(v);
  });
  // Las plantillas financieras dejan el cursor donde va el tipo de interés
  panel.querySelector(".cc-teclas").addEventListener("click", e => {
    const b = e.target.closest("button.cc-k-fin"); if (!b) return;
    const i = expr.value.lastIndexOf("(1+)"); if (i >= 0) { expr.setSelectionRange(i + 3, i + 3); if (!movil()) expr.focus(); }
  });
  lista.addEventListener("click", e => {
    const b = e.target.closest("button[data-i]"); if (!b) return;
    expr.value = hist[+b.dataset.i].e; panel.dataset.hecho = ""; fin();
  });
  $(".cc-hbtn").addEventListener("click", () => { hist = []; try { localStorage.removeItem(CLAVE); } catch (e) {} pintaHist(); });
  modo.addEventListener("click", () => { grados = !grados; modo.textContent = grados ? "DEG" : "RAD"; vistaPrevia(); });
  expr.addEventListener("input", () => { panel.dataset.hecho = ""; vistaPrevia(); });
  expr.addEventListener("keydown", e => {
    if (e.key === "Enter" || e.key === "=") { e.preventDefault(); igual(); }
    else if (e.key === "Escape") { e.preventDefault(); cerrar(); }
    else if (panel.dataset.hecho === "1" && e.key.length === 1) {
      // Igual que en las teclas: tras un resultado, un operador continúa con Ans
      e.preventDefault(); inserta(e.key === "*" ? "×" : e.key === "/" ? "÷" : e.key === "-" ? "−" : e.key);
    }
  });

  function abrir() {
    ajustaTeclado();
    const r = panel.getBoundingClientRect();
    if (panel.style.top && (r.top < 8 || r.bottom > innerHeight - 8)) Object.assign(panel.style, { left: "", top: "", right: "", bottom: "" });
    panel.classList.add("ver"); fab.classList.add("abierta");
    pintaHist(); vistaPrevia();
    if (!movil()) setTimeout(() => expr.focus(), 60);
  }
  function cerrar() { panel.classList.remove("ver"); fab.classList.remove("abierta"); fab.focus({ preventScroll: true }); }
  fab.addEventListener("click", abrir);
  $(".cc-x").addEventListener("click", cerrar);
  document.addEventListener("keydown", e => { if (e.key === "Escape" && panel.classList.contains("ver")) cerrar(); });
  // Al cerrar el caso (volver al menú) la calculadora se cierra también
  new MutationObserver(() => {
    if (document.body.classList.contains("modo-menu") && panel.classList.contains("ver")) { panel.classList.remove("ver"); fab.classList.remove("abierta"); }
  }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  // Pulsar fuera de la calculadora también la cierra (no al terminar de arrastrarla)
  document.addEventListener("pointerdown", e => {
    if (panel.classList.contains("ver") && !panel.contains(e.target) && !fab.contains(e.target)) cerrar();
  });

  // Mover la ventana arrastrando la cabecera (solo en el ordenador)
  (function () {
    const cab = $(".cc-cab"); let x0, y0, l0, t0, mueve = false;
    cab.addEventListener("pointerdown", e => {
      if (movil() || e.target.closest("button")) return;
      const r = panel.getBoundingClientRect(); mueve = true; x0 = e.clientX; y0 = e.clientY; l0 = r.left; t0 = r.top;
      cab.setPointerCapture(e.pointerId);
    });
    cab.addEventListener("pointermove", e => {
      if (!mueve) return;
      const w = panel.offsetWidth, h = panel.offsetHeight;
      const l = Math.max(8, Math.min(innerWidth - w - 8, l0 + e.clientX - x0)), t = Math.max(8, Math.min(innerHeight - h - 8, t0 + e.clientY - y0));
      Object.assign(panel.style, { left: l + "px", top: t + "px", right: "auto", bottom: "auto" });
    });
    cab.addEventListener("pointerup", () => { mueve = false; });
    addEventListener("resize", () => { if (movil()) Object.assign(panel.style, { left: "", top: "", right: "", bottom: "" }); ajustaTeclado(); });
  })();

  window.calcCasos = { evaluar, fmt };  // para las pruebas automáticas
})();
