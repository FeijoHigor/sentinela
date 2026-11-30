/* SENTINELA · abas das matérias e as simulações de cada uma */
(function () {
  const fmt = (n, d = 2) => n.toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d });

  /* ------------------------------ abas ------------------------------ */
  const tablist = document.querySelector('#tabs [role="tablist"]');
  if (!tablist) return;
  const tabs = [...tablist.querySelectorAll('[role="tab"]')];
  const panelOf = (t) => document.getElementById(t.getAttribute("aria-controls"));
  const tabsBox = document.getElementById("tabs");

  function select(tab, opts = {}) {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      panelOf(t).hidden = !on;
    });
    if (opts.focus) tab.focus({ preventScroll: true });
    // deixa a aba escolhida visível dentro da barra (no celular ela rola de lado)
    const l = tab.offsetLeft, r = l + tab.offsetWidth;
    if (l < tablist.scrollLeft) tablist.scrollLeft = l - 6;
    else if (r > tablist.scrollLeft + tablist.clientWidth) tablist.scrollLeft = r - tablist.clientWidth + 6;
    if (opts.hash) history.replaceState(null, "", "#" + panelOf(tab).id);
    if (opts.toTop) {
      const top = tabsBox.getBoundingClientRect().top;
      if (top < 0) window.scrollTo({ top: window.scrollY + top - 8, behavior: "smooth" });
    }
    panelOf(tab).querySelectorAll(".reveal").forEach((el) => el.classList.add("is-in"));
    document.dispatchEvent(new CustomEvent("tabshown", { detail: panelOf(tab).id }));
  }

  tabs.forEach((t, i) => {
    t.addEventListener("click", () => select(t, { hash: true, toTop: true }));
    t.addEventListener("keydown", (e) => {
      let j = null;
      if (e.key === "ArrowRight") j = (i + 1) % tabs.length;
      else if (e.key === "ArrowLeft") j = (i - 1 + tabs.length) % tabs.length;
      else if (e.key === "Home") j = 0;
      else if (e.key === "End") j = tabs.length - 1;
      if (j !== null) { e.preventDefault(); select(tabs[j], { focus: true, hash: true }); }
    });
  });

  const goToTabs = () => {
    const y = tabsBox.getBoundingClientRect().top + window.scrollY - 12;
    window.scrollTo({ top: y, behavior: "auto" });
  };
  function fromHash(initial) {
    const id = decodeURIComponent(location.hash.slice(1));
    const t = tabs.find((x) => x.getAttribute("aria-controls") === id);
    if (!t) return false;
    select(t);
    if (initial === true) {
      // espera a página terminar de carregar (fontes e imagens mudam a altura)
      const go = () => setTimeout(goToTabs, 60);
      if (document.readyState === "complete") go(); else window.addEventListener("load", go, { once: true });
    } else goToTabs();
    return true;
  }
  if ("scrollRestoration" in history && /^#materia-/.test(location.hash)) history.scrollRestoration = "manual";
  if (!fromHash(true)) select(tabs[0]);
  window.addEventListener("hashchange", () => fromHash(false));

  /* ---------------------- comparador de materiais ---------------------- */
  const MATS = {
    pla:  { E: 3.5, Et: "≈ 3,5 GPa", T: 55, Tt: "≈ 55 °C", rho: 1.24, emi: 0, cor: 2, good: false,
            v: "<b>Só para o protótipo.</b> O PLA amolece por volta de 55–60 °C, que é a faixa que a carcaça de um motor pode atingir. Também é pouco rígido e não blinda o circuito da interferência do motor." },
    petg: { E: 2.1, Et: "≈ 2,1 GPa", T: 70, Tt: "≈ 70 °C", rho: 1.27, emi: 0, cor: 3, good: false,
            v: "<b>Serve para o protótipo.</b> Aguenta um pouco mais de calor e de óleo que o PLA, mas continua pouco rígido e não blinda o circuito." },
    al:   { E: 69, Et: "≈ 69 GPa", T: 150, Tt: "> 150 °C", rho: 2.70, emi: 5, cor: 4, good: true,
            v: "<b>Escolha para a caixa no produto real.</b> É leve, bem mais rígido que o plástico, aguenta o calor do motor, blinda a interferência e, anodizado, resiste à corrosão." },
    aco:  { E: 200, Et: "≈ 200 GPa", T: 300, Tt: "> 300 °C", rho: 7.85, emi: 5, cor: 2, good: true,
            v: "<b>Escolha para a base.</b> É o mais rígido e mantém a frequência natural do suporte alta. Pesado demais para a caixa inteira e precisa de pintura ou zincagem contra a ferrugem." },
  };
  const level = ["nenhuma", "muito baixa", "baixa", "média", "alta", "muito alta"];
  const props = document.getElementById("matProps");
  const verdict = document.getElementById("matVerdict");
  const matBtns = document.querySelectorAll(".mat-pick button");
  function setMat(k) {
    const m = MATS[k];
    matBtns.forEach((b) => b.setAttribute("aria-checked", String(b.dataset.mat === k)));
    const rows = {
      E:   [Math.max(2, m.E / 200 * 100), m.Et, m.E >= 50 ? "var(--ok)" : "var(--bad)"],
      T:   [m.T / 300 * 100, m.Tt, m.T > 80 ? "var(--ok)" : "var(--bad)"],
      rho: [m.rho / 8 * 100, fmt(m.rho) + " g/cm³", "var(--white)"],
      emi: [Math.max(2, m.emi / 5 * 100), m.emi ? "sim" : "não", m.emi ? "var(--ok)" : "var(--bad)"],
      cor: [m.cor / 5 * 100, level[m.cor], m.cor >= 4 ? "var(--ok)" : m.cor >= 3 ? "var(--warn)" : "var(--bad)"],
    };
    Object.entries(rows).forEach(([p, [w, txt, c]]) => {
      const row = props.querySelector(`[data-prop="${p}"]`);
      const bar = row.querySelector(".p-bar i");
      bar.style.setProperty("--w", w + "%");
      bar.style.setProperty("--c", c);
      row.querySelector(".p-val").textContent = txt;
    });
    verdict.innerHTML = m.v;
    verdict.classList.toggle("good", m.good);
  }
  if (props) {
    const mark = props.querySelector(".p-mark");
    if (mark) { mark.style.left = (60 / 300 * 100) + "%"; mark.style.width = (20 / 300 * 100) + "%"; }
    matBtns.forEach((b) => b.addEventListener("click", () => setMat(b.dataset.mat)));
    setMat("pla");
  }

  /* ----------------------- tensão da linha I²C ----------------------- */
  const r1 = document.getElementById("r1"), r2 = document.getElementById("r2");
  if (r1 && r2) {
    const r1Out = document.getElementById("r1Out"), r2Out = document.getElementById("r2Out");
    const vOut = document.getElementById("vOut"), vState = document.getElementById("vState"), vFill = document.getElementById("vFill");
    const upd = () => {
      const R1 = +r1.value, R2 = +r2.value;
      const V = (5 * R2 + 3.3 * R1) / (R1 + R2);
      r1Out.textContent = fmt(R1, 1) + " kΩ";
      r2Out.textContent = fmt(R2, 1) + " kΩ";
      vOut.textContent = fmt(V) + " V";
      const ok = V >= 3.5;
      vState.textContent = ok ? "nível lógico 1 válido" : "abaixo de 3,5 V: o Arduino pode não ler 1";
      vState.classList.toggle("bad", !ok);
      vFill.style.width = (V / 5 * 100) + "%";
      vFill.classList.toggle("low", !ok);
    };
    r1.addEventListener("input", upd); r2.addEventListener("input", upd); upd();
  }

  /* ---------------- formas de onda I²C (osciloscópio) ---------------- */
  const wave = document.getElementById("i2cWave");
  if (wave) {
    const NS = "http://www.w3.org/2000/svg";
    const el = (n, a) => { const e = document.createElementNS(NS, n); Object.entries(a).forEach(([k, v]) => e.setAttribute(k, v)); return e; };
    const W = 720, x0 = 70, bw = 68;
    const sclHi = 22, sclLo = 52, sdaHi = 96, sdaLo = 126;
    for (let x = 0; x <= W; x += 36) wave.appendChild(el("line", { x1: x, y1: 0, x2: x, y2: 170, stroke: "rgba(80,255,170,.08)" }));
    for (let y = 0; y <= 170; y += 34) wave.appendChild(el("line", { x1: 0, y1: y, x2: W, y2: y, stroke: "rgba(80,255,170,.08)" }));
    const bits = [1, 1, 0, 1, 0, 0, 0, 0, 0]; // 0x68 = 1101000, depois W = 0 e ACK = 0
    const lbl = ["1", "1", "0", "1", "0", "0", "0", "W", "ACK"];
    // SCL: alto em repouso, cai depois do START, um pulso por bit
    let scl = `M0 ${sclHi} L${x0 - 10} ${sclHi} L${x0 - 10} ${sclLo}`;
    bits.forEach((_, i) => { const b = x0 + i * bw; scl += ` L${b + 20} ${sclLo} L${b + 20} ${sclHi} L${b + 48} ${sclHi} L${b + 48} ${sclLo}`; });
    scl += ` L${W} ${sclLo}`;
    // SDA: START = desce com SCL em 1; cada bit muda com SCL em 0
    let sda = `M0 ${sdaHi} L${x0 - 26} ${sdaHi} L${x0 - 26} ${sdaLo}`;
    let cur = 0;
    bits.forEach((v, i) => {
      const b = x0 + i * bw + 6;
      if (v !== cur) { sda += ` L${b} ${cur ? sdaHi : sdaLo} L${b} ${v ? sdaHi : sdaLo}`; cur = v; }
    });
    sda += ` L${W} ${cur ? sdaHi : sdaLo}`;
    wave.appendChild(el("path", { d: scl, fill: "none", stroke: "#ffd84a", "stroke-width": 2.2 }));
    wave.appendChild(el("path", { d: sda, fill: "none", stroke: "#5dffb0", "stroke-width": 2.2 }));
    const txt = (x, y, s, c, size = 12, anchor = "middle") => { const t = el("text", { x, y, fill: c, "font-size": size, "font-family": "JetBrains Mono, monospace", "font-weight": 700, "text-anchor": anchor }); t.textContent = s; wave.appendChild(t); };
    txt(6, sclHi - 6, "SCL", "#ffd84a", 12, "start");
    txt(6, sdaHi - 6, "SDA", "#5dffb0", 12, "start");
    bits.forEach((_, i) => txt(x0 + i * bw + 34, sdaLo + 22, lbl[i], i < 7 ? "#e9fff4" : "rgba(233,255,244,.6)", 12));
    txt(x0 - 26, sdaLo + 22, "START", "rgba(233,255,244,.6)", 10);
    // chave sobre os 7 bits do endereço
    const a0 = x0 + 4, a1 = x0 + 7 * bw - 4, by = 78;
    wave.appendChild(el("path", { d: `M${a0} ${by + 6} L${a0} ${by} L${a1} ${by} L${a1} ${by + 6}`, fill: "none", stroke: "rgba(233,255,244,.5)", "stroke-width": 1.2 }));
    txt((a0 + a1) / 2, by - 6, "endereço 0x68 (GY-521)", "#e9fff4", 12);
  }

  /* -------------------- gráfico do Cálculo Aplicado -------------------- */
  const cv = document.getElementById("calcGraph");
  if (cv) {
    const ctx = cv.getContext("2d");
    const gA = document.getElementById("gA"), gRpm = document.getElementById("gRpm"), gWin = document.getElementById("gWin");
    const tgBase = document.getElementById("tgBase"), tgDer = document.getElementById("tgDer"), tgInt = document.getElementById("tgInt");
    const out = {
      a: document.getElementById("aOut"), rpm: document.getElementById("rpmOut"), win: document.getElementById("winOut"),
      fxRpm: document.getElementById("fxRpm"), cRpm: document.getElementById("cRpm"), cF: document.getElementById("cF"),
      cW: document.getElementById("cW"), cT: document.getElementById("cT"), verdict: document.getElementById("gVerdict"),
      lgD: document.getElementById("lgD"), lgI: document.getElementById("lgI"),
    };
    const C = { bg: "#fbf9f5", grid: "#e4ddd0", axis: "#8c8277", text: "#4b4246", main: "#e1141f", base: "#b9ae9c", der: "#c98a00", int: "#1f6fd1" };

    function draw() {
      const box = cv.parentElement.getBoundingClientRect();
      if (box.width < 10) return; // aba escondida
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(box.width * dpr); cv.height = Math.round(box.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const W = box.width, H = box.height;
      const A = +gA.value, rpm = +gRpm.value, win = +gWin.value;
      const f = rpm / 60, w = 2 * Math.PI * f, T = 1 / f;
      const padL = 44, padR = 14, padT = 14, padB = 30;
      const pw = W - padL - padR, ph = H - padT - padB;
      const yMax = 3.2;
      const X = (x) => padL + (x / win) * pw;
      const Y = (y) => padT + ph / 2 - (y / yMax) * (ph / 2);

      ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);
      // grade
      ctx.lineWidth = 1; ctx.strokeStyle = C.grid; ctx.fillStyle = C.text;
      ctx.font = "600 11px Barlow, sans-serif";
      const step = [0.01, 0.02, 0.05, 0.1, 0.2, 0.25, 0.5].find((s) => win / s <= 10) || 0.5;
      ctx.textAlign = "center"; ctx.textBaseline = "top";
      for (let x = 0; x <= win + 1e-9; x += step) {
        ctx.beginPath(); ctx.moveTo(X(x), padT); ctx.lineTo(X(x), padT + ph); ctx.stroke();
        ctx.fillText(fmt(x, step < 0.1 ? 2 : 1), X(x), padT + ph + 8);
      }
      ctx.textAlign = "right"; ctx.textBaseline = "middle";
      for (let y = -3; y <= 3; y += 1) {
        ctx.beginPath(); ctx.moveTo(padL, Y(y)); ctx.lineTo(padL + pw, Y(y)); ctx.stroke();
        ctx.fillText(String(y).replace("-", "−"), padL - 8, Y(y));
      }
      ctx.strokeStyle = C.axis; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(padL, Y(0)); ctx.lineTo(padL + pw, Y(0)); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(padL, padT); ctx.lineTo(padL, padT + ph); ctx.stroke();
      ctx.textAlign = "right"; ctx.textBaseline = "bottom"; ctx.fillText("x (s)", padL + pw, padT + ph - 4);

      const N = Math.max(400, Math.round(pw * 3));
      const curve = (fn, color, width, dash) => {
        ctx.save(); ctx.beginPath();
        ctx.rect(padL, padT, pw, ph); ctx.clip();
        ctx.beginPath(); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.setLineDash(dash || []);
        for (let k = 0; k <= N; k++) { const x = (k / N) * win; const px = X(x), py = Y(fn(x)); k ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
        ctx.stroke(); ctx.restore();
      };
      const w0 = 2 * Math.PI * 500 / 60;
      if (tgBase.checked) curve((x) => Math.sin(w0 * x), C.base, 2, [6, 5]);
      if (tgInt.checked) curve((x) => -A * Math.cos(w * x), C.int, 1.8);
      if (tgDer.checked) curve((x) => A * Math.cos(w * x), C.der, 1.8);
      curve((x) => A * Math.sin(w * x), C.main, 2.4);

      // marca do período
      if (T <= win) {
        ctx.save(); ctx.setLineDash([3, 4]); ctx.strokeStyle = C.text; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(X(T), padT); ctx.lineTo(X(T), padT + ph); ctx.stroke(); ctx.restore();
        ctx.fillStyle = C.text; ctx.textAlign = "left"; ctx.textBaseline = "top"; ctx.font = "700 11px JetBrains Mono, monospace";
        ctx.fillText("T = " + fmt(T, 3) + " s", Math.min(X(T) + 5, padL + pw - 92), padT + 4);
      }

      // textos
      out.a.textContent = fmt(A, 1);
      out.rpm.textContent = rpm + " rpm";
      out.win.textContent = "0 a " + fmt(win, win < 1 ? 2 : 1) + " s";
      out.fxRpm.textContent = rpm;
      out.cRpm.textContent = rpm + " rpm";
      out.cF.textContent = fmt(f) + " Hz";
      out.cW.textContent = fmt(w) + " rad/s";
      out.cT.textContent = fmt(T, 3) + " s";
      out.lgD.hidden = !tgDer.checked; out.lgI.hidden = !tgInt.checked;
      const diffs = [];
      if (Math.abs(A - 1) > 0.05) diffs.push(`amplitude ${A > 1 ? fmt(A, 1) + "× maior" : fmt(1 / A, 1) + "× menor"} que o padrão`);
      if (rpm !== 500) diffs.push(`frequência de ${fmt(f)} Hz em vez de 8,33 Hz`);
      out.verdict.classList.toggle("alert", diffs.length > 0);
      out.verdict.innerHTML = diffs.length
        ? `<b>Fora do padrão:</b> ${diffs.join(" e ")}. É esse tipo de mudança que indica funcionamento anormal. Valor eficaz da curva: RMS = A/√2 = ${fmt(A / Math.SQRT2)}.`
        : `<b>Igual ao padrão do motor bom</b> (A = 1 e 500 rpm). Valor eficaz: RMS = A/√2 = ${fmt(A / Math.SQRT2)}.`;
    }

    const PRE = { padrao: [1, 500], desbal: [2, 500], rot: [1, 750] };
    document.querySelectorAll("[data-preset]").forEach((b) => b.addEventListener("click", () => {
      const [a, r] = PRE[b.dataset.preset]; gA.value = a; gRpm.value = r; draw();
    }));
    [gA, gRpm, gWin, tgBase, tgDer, tgInt].forEach((i) => i.addEventListener("input", draw));
    if ("ResizeObserver" in window) new ResizeObserver(draw).observe(cv.parentElement);
    else window.addEventListener("resize", draw);
    document.addEventListener("tabshown", (e) => { if (e.detail === "materia-calculo") requestAnimationFrame(draw); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
    draw();
  }
})();
