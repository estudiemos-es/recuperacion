/* ---------- Cuenta atrás hasta el 16/01/2027 a las 9:00 (hora de España), para todos (18/12/2026) ---------- */
(function(){
  const ca = document.getElementById("ca"); if (!ca) return;
  const META = new Date("2027-01-16T09:00:00+01:00").getTime();
  const celdas = {}; ca.querySelectorAll(".ca-u b").forEach(b => celdas[b.dataset.k] = b);
  const previo = {};
  function pon(k, v, p){
    const b = celdas[k], txt = String(v).padStart(2, "0");
    b.parentNode.style.setProperty("--p", p.toFixed(4));
    if (previo[k] === txt) return;
    const viejo = previo[k] || ""; previo[k] = txt;
    // Solo se anima la cifra que cambia
    b.innerHTML = txt.split("").map((c, i) => `<span${viejo && viejo[i] !== c ? ' class="sube"' : ""}>${c}</span>`).join("");
  }
  function paso(){
    const ahora = Date.now(), r = META - ahora;
    if (r <= 0) {
      ca.classList.add("fin");
      document.querySelectorAll(".ca-mini").forEach(x => { x.querySelector(".ca-t").textContent = "¡Mucha suerte!"; if (ahora - META > 12 * 3600e3) x.hidden = true; });
      // El mismo día del examen se desea suerte; después desaparece
      if (ahora - META > 12 * 3600e3) ca.hidden = true;
      document.getElementById("ca-fin").textContent = "¡Mucha suerte en el examen!";
      return;
    }
    const s = Math.floor(r / 1000), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), se = s % 60;
    pon("d", d, Math.min(1, d / 60)); pon("h", h, h / 24); pon("m", m, m / 60); pon("s", se, se / 60);
    const dos = v => String(v).padStart(2, "0");
    // Tarjeta «Examen de recuperación» de Mis notas: días y, debajo, horas, minutos y segundos en vivo
    const hd = document.getElementById("hoy-dias"), hr = document.getElementById("hoy-reloj");
    if (hd) hd.textContent = d;
    if (hr) [["h", h, h / 24], ["m", m, m / 60], ["s", se, se / 60]].forEach(([k, v, p]) => {
      const a = hr.querySelector(`[data-k="${k}"]`); if (!a) return;
      a.querySelector("b").textContent = dos(v); a.querySelector(".cf-arco").style.strokeDashoffset = (100 - p * 100).toFixed(2);
    });
    // Camino recorrido desde el 1 de diciembre
    const INI = new Date("2026-12-01T00:00:00+01:00").getTime(), pct = Math.max(0, Math.min(1, (ahora - INI) / (META - INI)));
    const pb = document.getElementById("cf-prog"), pt = document.getElementById("cf-pct");
    if (pb) pb.style.width = (pct * 100).toFixed(2) + "%";
    if (pt) pt.textContent = Math.floor(pct * 100) + " % del camino";
    document.querySelectorAll(".ca-mini .ca-t").forEach(t => { t.innerHTML = `${d}<small>d</small>${dos(h)}<small>h</small>${dos(m)}<small>m</small><em>${dos(se)}</em><small>s</small>`; });
    ca.setAttribute("aria-label", `Faltan ${d} días, ${h} horas y ${m} minutos para el examen de recuperación`);
    setTimeout(paso, 1000 - (ahora % 1000) + 5);
  }
  paso();
})();
