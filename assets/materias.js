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
            v: "<b>É o material do protótipo, não do produto.</b> O PLA amolece por volta de 55–60 °C, que é a faixa que a carcaça de um motor pode atingir. Também é pouco rígido e não blinda o circuito da interferência do motor." },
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
      // Thévenin da linha: as duas fontes com seus resistores viram uma só
      const Rth = R1 * R2 / (R1 + R2), back = (5 - 3.3) / (R1 + R2), sink = 5 / R1 + 3.3 / R2;
      const $ = (id) => document.getElementById(id);
      if ($("thR")) {
        $("thR").textContent = fmt(Rth) + " kΩ";
        $("thV").textContent = fmt(V) + " V";
        $("thBack").textContent = fmt(back) + " mA";
        $("thSink").textContent = fmt(sink) + " mA";
        const sOk = sink <= 3;
        $("thSinkOk").textContent = sOk ? "dentro dos 3 mA do I²C" : "acima dos 3 mA do I²C padrão";
        $("thSinkOk").classList.toggle("bad", !sOk);
      }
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
      if (rpm !== 500) diffs.push(`frequência de ${fmt(f)} Hz em vez dos 8,33 Hz do exemplo`);
      out.verdict.classList.toggle("alert", diffs.length > 0);
      out.verdict.innerHTML = diffs.length
        ? (rpm === 1750 && Math.abs(A - 1) <= 0.05
          ? `<b>Motor de 4 polos típico, 1750 rpm (29,17 Hz).</b> Aqui a curva tracejada de 500 rpm não serve de referência: para este motor, o padrão seria esta própria curva. O que indica defeito é a mudança em relação ao padrão <i>do motor monitorado</i>. RMS = A/√2 = ${fmt(A / Math.SQRT2)}.`
          : `<b>Fora do padrão do exemplo:</b> ${diffs.join(" e ")}. É esse tipo de mudança que indica funcionamento anormal. Valor eficaz da curva: RMS = A/√2 = ${fmt(A / Math.SQRT2)}.`)
        : `<b>Igual ao padrão do exemplo</b> (A = 1 e 500 rpm, valor escolhido para o gráfico ficar legível). Valor eficaz: RMS = A/√2 = ${fmt(A / Math.SQRT2)}.`;
    }

    const PRE = { padrao: [1, 500], desbal: [2, 500], rot: [1, 750], real: [1, 1750] };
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

  /* ------------------ simulação do circuito (Eletricidade) ------------------ */
  const svg = document.getElementById("circSvg");
  if (svg) {
    const NS = "http://www.w3.org/2000/svg";
    const $ = (id) => document.getElementById(id);
    const R_LCD = 4.7, R_GY = 2.2, R_INT = 35; // kΩ, valores típicos
    const I_ARD = 45, I_LCD_LOG = 5, I_LUZ = 20, I_GY = 5; // mA, típicos
    const st = { m: "v5", btn: false, bl: true, low: false, fault: false };
    const sw = { btn: $("sBtn"), bl: $("sBl"), low: $("sLow"), fault: $("sFault") };
    const pickBtns = document.querySelectorAll(".pick button");
    const meterG = $("cMeter");
    const n2 = (v) => fmt(v, 2), n1 = (v) => fmt(v, 1);

    function solve() {
      const back = (5 - 3.3) / (R_LCD + R_GY);          // corrente de 5 V para 3,3 V por uma linha em repouso
      let lcdX = back, gyX = -back, pin = 0;             // SCL sempre em repouso
      if (st.low) { lcdX += 5 / R_LCD; gyX += 3.3 / R_GY; pin = 5 / R_LCD + 3.3 / R_GY; }
      else { lcdX += back; gyX -= back; }
      const ilcd = I_LCD_LOG + (st.bl ? I_LUZ : 0) + lcdX;
      const igy = I_GY + gyX;
      const ibtn = st.btn ? 5 / R_INT : 0;
      const iusb = I_ARD + ilcd + igy + ibtn;
      const vsda = st.low ? 0.1 : (5 * R_GY + 3.3 * R_LCD) / (R_LCD + R_GY);
      return { back, lcdX, gyX, pin, ilcd, igy, ibtn, iusb, vsda };
    }

    const M = {
      v5: { u: "V", how: "em paralelo · vermelha no 5V, preta no GND", p: [[210, 80, "+"], [210, 370, "−"]], hot: [],
        r: () => 5, t: () => ["Os três ramos estão em paralelo com a USB", "A mesma tensão chega ao Arduino, ao GY-521 e ao LCD. Num circuito em paralelo a tensão é igual em todos os ramos; o que muda de um ramo para o outro é a corrente. Na prática a USB entrega entre 4,75 e 5,25 V.", "V<sub>Arduino</sub> = V<sub>GY-521</sub> = V<sub>LCD</sub> = V<sub>USB</sub> ≈ 5,00 V"] },
      v33: { u: "V", how: "em paralelo · vermelha na saída do regulador, preta no GND", p: [[575, 145, "+"], [610, 370, "−"]], hot: [],
        r: () => 3.3, t: (s) => ["O regulador do GY-521 segura 3,3 V", "O MPU-6050 trabalha em 3,3 V, então a placa tem um regulador. Pela lei das malhas, a tensão que sobra fica sobre ele, e ela vira calor: P = V·I.", `malha: 5 V − V<sub>reg</sub> − 3,3 V = 0 → V<sub>reg</sub> = 1,7 V<br>P<sub>reg</sub> = 1,7 V × ${n2(s.igy)} mA ≈ ${n1(1.7 * s.igy)} mW`] },
      vsda: { u: "V", how: "em paralelo · vermelha em A4 (SDA), preta no GND", p: [[420, 205, "+"], [440, 390, "−"]], hot: [],
        r: (s) => s.vsda, t: (s) => st.low
          ? ["Um módulo puxou a linha para 0", "Para mandar um bit 0, o GY-521 liga a linha SDA ao GND por dentro do chip. A tensão cai para quase zero e toda a tensão da fonte fica sobre os resistores de pull-up.", `V<sub>SDA</sub> ≈ 0,1 V (queda no transistor interno do chip, valor típico)<br>V<sub>R LCD</sub> = 5 − 0,1 = 4,9 V · V<sub>R GY</sub> = 3,3 − 0,1 = 3,2 V`]
          : ["Superposição de duas fontes", "Em repouso ninguém puxa a linha. Ela fica presa ao 5 V pelo pull-up do LCD e ao 3,3 V pelo pull-up do GY-521. Somando o efeito de cada fonte sozinha (superposição), a tensão fica entre as duas. Nós medimos ~3,8 V, o que confirma o modelo.", `V = (5·R<sub>GY</sub> + 3,3·R<sub>LCD</sub>) / (R<sub>LCD</sub> + R<sub>GY</sub>) = (5·2,2 + 3,3·4,7) / 6,9 = ${n2(s.vsda)} V<br>mínimo para nível 1: 0,7 × 5 V = 3,5 V ✓`] },
      vd3: { u: "V", how: "em paralelo · vermelha em D3, preta no GND", p: [[365, 300, "+"], [380, 390, "−"]], hot: [],
        r: () => (st.btn ? 0 : 5), t: () => st.btn
          ? ["Botão fechado: a malha se completa", "O botão liga D3 direto ao GND, então a tensão no pino vai a 0 V. Toda a tensão da malha fica sobre o pull-up interno do Arduino. É assim que o código percebe o aperto.", "malha: 5 V − R<sub>int</sub>·I − V<sub>botão</sub> = 0, com V<sub>botão</sub> = 0 → V<sub>D3</sub> = 0 V"]
          : ["Botão solto: não passa corrente", "Com o botão aberto não há corrente no resistor interno. Pela lei de Ohm, a queda nele é zero, e o pino fica com os mesmos 5 V da alimentação.", "I = 0 → V<sub>R</sub> = R·I = 0 → V<sub>D3</sub> = 5 V − 0 = 5 V"] },
      iusb: { u: "mA", how: "em série · abrindo o fio positivo da USB", a: [130, 125], hot: ["wusbp", "wusbn"],
        r: (s) => s.iusb, t: (s) => ["Lei dos nós no 5V", "A corrente que sai da USB se divide entre os ramos em paralelo. Ligue a luz de fundo, aperte o botão ou faça o GY-521 puxar SDA e veja a soma mudar.", `I<sub>USB</sub> = I<sub>Arduino</sub> + I<sub>LCD</sub> + I<sub>GY</sub> + I<sub>botão</sub> = 45 + ${n2(s.ilcd)} + ${n2(s.igy)} + ${n2(s.ibtn)} = ${n2(s.iusb)} mA<br>P = 5 V × ${n2(s.iusb)} mA ≈ ${fmt(5 * s.iusb / 1000, 2)} W · uso da porta: ${fmt(s.iusb / 5, 0)}% de 500 mA`] },
      ilcd: { u: "mA", how: "em série · abrindo o fio VCC do LCD", a: [720, 88], hot: ["wlv"],
        r: (s) => s.ilcd, t: (s) => ["O ramo do LCD", "A maior parte da corrente do LCD é a luz de fundo, feita de LEDs. Os pull-ups do módulo também puxam corrente da linha de 5 V: um pouco em repouso e mais quando alguém segura SDA em 0.", `I<sub>LCD</sub> = lógica 5 + luz ${st.bl ? "20" : "0"} + pull-ups ${n2(s.lcdX)} = ${n2(s.ilcd)} mA`] },
      ipin: { u: "mA", how: "em série · entre a linha SDA e o pino do MPU-6050", a: [500, 225], hot: ["wmsda"],
        r: (s) => s.pin, t: (s) => st.low
          ? ["Lei dos nós no pino SDA", "Quando o chip puxa a linha para 0, as correntes dos dois pull-ups se encontram no pino e descem para o GND. Cada uma sai da lei de Ohm.", `I = 5 V / 4,7 kΩ + 3,3 V / 2,2 kΩ = ${n2(5 / R_LCD)} + ${n2(3.3 / R_GY)} = ${n2(s.pin)} mA<br>limite do I²C padrão: 3 mA ✓`]
          : ["Em repouso, o pino não consome", "O pino do chip fica em alta impedância, como um circuito aberto: 0 mA. Mesmo assim passa uma corrente pequena entre as duas fontes, do 5 V para o 3,3 V, pelos dois pull-ups em série.", `I<sub>pino</sub> = 0 · I<sub>5V→3,3V</sub> = (5 − 3,3) / (4,7 + 2,2) kΩ = ${n2(s.back)} mA por linha`] },
      ibtn: { u: "mA", how: "em série · no fio entre D3 e o botão", a: [400, 368], hot: ["wb1", "wb2", "wapu"],
        r: (s) => s.ibtn, t: (s) => st.btn
          ? ["Lei de Ohm no pull-up interno", "Com o botão apertado, a malha 5 V → resistor interno → D3 → botão → GND fecha. Como o resistor é grande, a corrente é minúscula: por isso não precisa de resistor externo.", `I = 5 V / 35 kΩ = ${n2(s.ibtn)} mA · P = 5 V × ${n2(s.ibtn)} mA ≈ ${n2(5 * s.ibtn)} mW`]
          : ["Malha aberta", "Com o botão solto, o circuito do botão está aberto e a corrente é zero. Aperte o botão na lista de situações.", "I = 0 mA"] },
    };

    function draw() {
      const s = solve(), m = M[st.m];
      // fios
      svg.querySelectorAll(".c-wire path").forEach((p) => p.classList.remove("hot", "off"));
      const flows = { wusbp: true, wusbn: true, wlv: true, wmsda: st.low, wb1: st.btn, wb2: st.btn, wapu: st.btn };
      if (!st.fault) (m.hot || []).forEach((id) => { if (flows[id]) $(id).classList.add("hot"); });
      $("wbl").classList.toggle("off", !st.bl);
      svg.querySelector(".c-led").classList.toggle("off", !st.bl);
      $("cBtnLever").setAttribute("d", st.btn ? "M400 318 L400 345" : "M400 318 L420 340");
      $("cFault").hidden = !st.fault;
      $("cScreen").classList.toggle("dead", st.fault || !st.bl);
      $("cScrTxt").textContent = st.fault ? "" : "SENTINELA";
      // instrumento
      meterG.innerHTML = "";
      const add = (tag, at, parent) => { const e = document.createElementNS(NS, tag); Object.entries(at).forEach(([k, v]) => e.setAttribute(k, v)); (parent || meterG).appendChild(e); return e; };
      if (m.p) m.p.forEach(([x, y, sgn]) => {
        const g = add("g", { class: "m-probe" });
        add("circle", { cx: x, cy: y, r: 10, fill: sgn === "+" ? "#e1141f" : "#141012" }, g);
        const t = add("text", { x, y: y + 4.5, "text-anchor": "middle" }, g); t.textContent = sgn;
      });
      if (m.a) {
        const g = add("g", { class: "m-amm" });
        add("circle", { cx: m.a[0], cy: m.a[1], r: 12 }, g);
        const t = add("text", { x: m.a[0], y: m.a[1] + 4.5, "text-anchor": "middle" }, g); t.textContent = "A";
      }
      // leitura
      const ex = $("circExplain");
      $("dmmMode").textContent = m.u === "V" ? "V ⎓" : "mA ⎓";
      $("dmmHow").textContent = m.how;
      $("dmmUnit").textContent = m.u;
      if (st.fault) {
        const isSda = st.m === "vsda";
        $("dmmVal").textContent = isSda ? "0,90" : "- - -";
        ex.classList.add("bad");
        ex.innerHTML = `<p class="panel-label">Defeito real · GND e SDA do LCD trocados</p><p>Com os fios invertidos, o pino de GND do LCD ficou na linha SDA e o pino SDA ficou no GND. A linha de dados passou a ser puxada para baixo o tempo todo: nenhum módulo conseguia mandar um “1”, a varredura não achava nenhum endereço e a USB chegou a desconectar.</p><p class="steps mono">${isSda ? "V<sub>SDA</sub> medido = 0,9 V &lt; 3,5 V (mínimo para nível 1) → barramento travado" : "Nesse defeito só medimos a tensão em SDA (0,9 V). Escolha “Tensão em SDA”. Os outros valores não foram medidos, então o simulador não inventa um número."}</p>`;
        return;
      }
      const v = m.r(s);
      $("dmmVal").textContent = fmt(v, m.u === "mA" && v >= 10 ? 1 : 2);
      const [h, p, eq] = m.t(s);
      ex.classList.remove("bad");
      ex.innerHTML = `<p class="panel-label">${h}</p><p>${p}</p><p class="steps mono">${eq}</p>`;
    }

    pickBtns.forEach((b) => b.addEventListener("click", () => {
      st.m = b.dataset.m;
      pickBtns.forEach((x) => x.setAttribute("aria-checked", String(x === b)));
      draw();
    }));
    Object.entries(sw).forEach(([k, el]) => el.addEventListener("change", () => { st[k] = el.checked; draw(); }));
    draw();
  }

  /* ---------------------- trimpot do contraste ---------------------- */
  const potHost = document.querySelector('[data-lcd="pot"]');
  const pot = document.getElementById("pot");
  if (potHost && pot && typeof LCD === "function") {
    Object.assign(FONT, {
      E: [31, 16, 16, 30, 16, 16, 31, 0], N: [17, 17, 25, 21, 19, 17, 17, 0], T: [31, 4, 4, 4, 4, 4, 4, 0],
      I: [14, 4, 4, 4, 4, 4, 14, 0], L: [16, 16, 16, 16, 16, 16, 31, 0], A: [14, 17, 17, 17, 31, 17, 17, 0],
    });
    const lcd = new LCD(potHost);
    lcd.text(0, 3, "SENTINELA");
    lcd.text(1, 4, "UniSenai");
    const $ = (id) => document.getElementById(id);
    const clamp = (x) => Math.max(0, Math.min(1, x));
    const upd = () => {
      const k = pot.value / 100, Rb = 10 * k, Ra = 10 - Rb, V0 = 5 * k;
      $("potOut").textContent = pot.value + "%";
      $("potRa").textContent = fmt(Ra, 1) + " kΩ";
      $("potRb").textContent = fmt(Rb, 1) + " kΩ";
      $("potV").textContent = fmt(V0) + " V";
      const onA = clamp(1 - (V0 - 1.2) / 1.0);
      const offA = 0.045 + 0.6 * clamp((0.45 - V0) / 0.35);
      lcd.on = `rgba(233,243,255,${onA.toFixed(3)})`;
      lcd.off = `rgba(255,255,255,${offA.toFixed(3)})`;
      lcd.dirty = true; lcd.draw();
      const st = $("potState");
      const msg = V0 < 0.15 ? "contraste no máximo: todos os quadrados acesos"
        : V0 < 0.45 ? "contraste forte: os quadrados de fundo aparecem"
        : V0 <= 1.2 ? "contraste bom"
        : V0 < 2.2 ? "contraste fraco: os caracteres somem"
        : "tela parece apagada";
      st.textContent = msg;
      st.classList.toggle("bad", msg !== "contraste bom");
    };
    pot.addEventListener("input", upd);
    upd();
  }
})();
