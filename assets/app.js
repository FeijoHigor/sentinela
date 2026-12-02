/* =====================================================================
   SENTINELA · página do projeto
   ---------------------------------------------------------------------
   VÍDEO: escolha UMA das opções abaixo.
   - YouTube (recomendado, vídeo "Não listado"): coloque só o ID.
       ex.: https://youtu.be/AbCdEf12345  ->  youtube: "AbCdEf12345"
   - Arquivo próprio: deixe youtube vazio e salve o vídeo em
       site/video/sentinela.mp4 (H.264, de preferência < 50 MB)
   Se nenhum dos dois existir, a página mostra "vídeo em breve".
   O navegador só deixa o vídeo começar sozinho se estiver sem som,
   por isso existe o botão "Ativar som".
   ===================================================================== */
const VIDEO = {
  youtube: "",
  arquivo: "video/sentinela.mp4",
  poster: "",
};

document.documentElement.classList.remove("no-js");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------------------------- vídeo ---------------------------- */
(function setupVideo() {
  const frame = document.getElementById("playerFrame");
  const soon = document.getElementById("playerSoon");
  const btn = document.getElementById("unmute");
  let unmute = null;

  if (VIDEO.youtube) {
    const id = encodeURIComponent(VIDEO.youtube.trim());
    const ifr = document.createElement("iframe");
    ifr.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&mute=1&playsinline=1&loop=1&playlist=${id}&rel=0&modestbranding=1&enablejsapi=1`;
    ifr.title = "Vídeo do protótipo SENTINELA";
    ifr.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    ifr.allowFullscreen = true;
    frame.appendChild(ifr);
    soon.remove();
    const cmd = (func) => ifr.contentWindow.postMessage(JSON.stringify({ event: "command", func, args: [] }), "*");
    unmute = () => { cmd("unMute"); cmd("setVolume"); cmd("playVideo"); };
    btn.hidden = false;
  } else if (VIDEO.arquivo) {
    const v = document.createElement("video");
    v.muted = true;
    v.defaultMuted = true;
    v.autoplay = true;
    v.loop = true;
    v.playsInline = true;
    v.setAttribute("muted", "");
    v.setAttribute("playsinline", "");
    v.setAttribute("webkit-playsinline", "");
    v.preload = "auto";
    if (VIDEO.poster) v.poster = VIDEO.poster;
    v.style.opacity = "0";
    v.addEventListener("loadeddata", () => {
      v.style.transition = "opacity .6s";
      v.style.opacity = "1";
      soon.remove();
      btn.hidden = false;
      const p = v.play();
      if (p && p.catch) p.catch(() => { v.controls = true; });
    }, { once: true });
    v.addEventListener("error", () => v.remove(), { once: true });
    v.src = VIDEO.arquivo;
    frame.appendChild(v);
    unmute = () => { v.muted = false; v.volume = 1; v.controls = true; v.play().catch(() => {}); };
  }

  btn.addEventListener("click", () => {
    if (unmute) unmute();
    btn.hidden = true;
  });
})();

/* -------------------------- LCD 16x2 --------------------------- */
// Fonte 5x8 do HD44780, só os caracteres que a tela usa.
const FONT = {
  " ": [0, 0, 0, 0, 0, 0, 0, 0],
  U: [17, 17, 17, 17, 17, 17, 14, 0],
  S: [15, 16, 16, 14, 1, 1, 30, 0],
  C: [14, 17, 16, 16, 16, 17, 14, 0],
  M: [17, 27, 21, 21, 17, 17, 17, 0],
  P: [30, 17, 17, 30, 16, 16, 16, 0],
  U2: [17, 17, 17, 17, 17, 17, 14, 0],
  "0": [14, 17, 19, 21, 25, 17, 14, 0],
  "5": [31, 16, 30, 1, 1, 17, 14, 0],
  "6": [6, 8, 16, 30, 17, 17, 14, 0],
  a: [0, 0, 14, 1, 15, 17, 15, 0],
  b: [16, 16, 22, 25, 17, 17, 30, 0],
  d: [1, 1, 13, 19, 17, 17, 15, 0],
  e: [0, 0, 14, 17, 31, 16, 14, 0],
  i: [4, 0, 12, 4, 4, 4, 14, 0],
  l: [12, 4, 4, 4, 4, 4, 14, 0],
  m: [0, 0, 26, 21, 21, 17, 17, 0],
  n: [0, 0, 22, 25, 17, 17, 17, 0],
  o: [0, 0, 14, 17, 17, 17, 14, 0],
  r: [0, 0, 22, 25, 16, 16, 16, 0],
  x: [0, 0, 17, 10, 4, 10, 17, 0],
  y: [0, 0, 17, 17, 15, 1, 14, 0],
  z: [0, 0, 31, 2, 4, 8, 31, 0],
  ".": [0, 0, 0, 0, 0, 12, 12, 0],
};
// Caracteres personalizados, iguais aos do sketch:
// 0..3 -> 1..4 colunas cheias a partir da esquerda; 4..7 -> a partir da direita; 255 -> bloco cheio
function glyph(c) {
  if (typeof c === "number") {
    if (c === 255) return Array(8).fill(31);
    if (c >= 0 && c <= 3) { const k = c + 1; return Array(8).fill((31 << (5 - k)) & 31); }
    if (c >= 4 && c <= 7) { const k = c - 3; return Array(8).fill((1 << k) - 1); }
    return FONT[" "];
  }
  return FONT[c] || FONT[" "];
}

class LCD {
  constructor(host) {
    this.host = host;
    this.cv = document.createElement("canvas");
    this.D = 6; this.g = 1; this.G = 6;
    this.cw = 5 * this.D + 4 * this.g;
    this.ch = 8 * this.D + 7 * this.g;
    this.cv.width = 16 * this.cw + 15 * this.G;
    this.cv.height = 2 * this.ch + this.G;
    host.appendChild(this.cv);
    this.ctx = this.cv.getContext("2d");
    this.cells = [Array(16).fill(" "), Array(16).fill(" ")];
    const cs = getComputedStyle(document.documentElement);
    this.on = cs.getPropertyValue("--lcd-on").trim() || "#e9f3ff";
    this.off = cs.getPropertyValue("--lcd-off").trim() || "rgba(255,255,255,.07)";
    this.dirty = true;
  }
  text(row, col, s) { for (const ch of s) { if (col > 15) break; this.cells[row][col++] = ch; } this.dirty = true; }
  put(row, col, c) { this.cells[row][col] = c; this.dirty = true; }
  clear() { this.cells = [Array(16).fill(" "), Array(16).fill(" ")]; this.dirty = true; }
  // mesma lógica do desenhaEixo() do Arduino
  axis(row, colLetra, nivel) {
    for (let i = 0; i < 3; i++) {
      let cheio = Math.max(0, Math.min(5, nivel - 5 * i));
      let dir, esq;
      if (cheio === 0) { dir = " "; esq = " "; }
      else if (cheio === 5) { dir = 255; esq = 255; }
      else { dir = cheio - 1; esq = cheio + 3; }
      this.put(row, colLetra + 1 + i, dir);
      this.put(row, colLetra - 1 - i, esq);
    }
  }
  draw() {
    if (!this.dirty) return;
    this.dirty = false;
    const { ctx, D, g, G, cw, ch } = this;
    ctx.clearRect(0, 0, this.cv.width, this.cv.height);
    for (let r = 0; r < 2; r++) for (let c = 0; c < 16; c++) {
      const gl = glyph(this.cells[r][c]);
      const x0 = c * (cw + G), y0 = r * (ch + G);
      for (let py = 0; py < 8; py++) for (let px = 0; px < 5; px++) {
        const lit = (gl[py] >> (4 - px)) & 1;
        ctx.fillStyle = lit ? this.on : this.off;
        ctx.fillRect(x0 + px * (D + g), y0 + py * (D + g), D, D);
      }
    }
  }
}

/* ------------------ simulação do sensor + sketch ------------------ */
// Gera a "vibração" (desvio em mg) de cada eixo, amostrada a 1 kHz,
// e aplica o mesmo tratamento do loop() do Arduino.
const FUNDO_ESCALA_MG = 500, RUIDO_MG = 15, DECAIMENTO = 0.8, INTERVALO_MS = 60;
const F_ROT = 500 / 60; // 8,33 Hz: motor de exemplo de 500 rpm (o mesmo do banner), não é a rotação de um motor real

const MODES = {
  parado: { amp: [0, 0, 0], h2: 0, desc: "Motor desligado. Sobra só o ruído do sensor, que fica abaixo de 15 mg e é descartado: barras vazias." },
  normal: { amp: [70, 55, 30], h2: 0.15, desc: "Motor saudável, no exemplo de 500 rpm do banner. Vibração pequena em 8,33 Hz: as barras mal saem do lugar." },
  desbal: { amp: [340, 270, 110], h2: 0.25, wobble: true, desc: "Massa presa fora do centro do eixo. A vibração em 1× a rotação cresce e as barras de X e Y quase enchem." },
  batida: { amp: [70, 55, 30], h2: 0.15, hit: true, desc: "Uma pancada isolada na carcaça. A barra pula e cai aos poucos, porque o pico perde 20% a cada atualização." },
};

function gauss() { return (Math.random() + Math.random() + Math.random() - 1.5) * 1.6; }

class Sensor {
  constructor() {
    this.t = 0; this.mode = "normal"; this.k = 1;
    this.shown = [0, 0, 0]; this.phase = [0, 1.7, 0.6];
    this.hitT = -1; this.nextHit = 0.8;
  }
  tick() { // avança 60 ms e devolve os níveis 0..15
    const m = MODES[this.mode];
    const peak = [0, 0, 0];
    for (let s = 0; s < INTERVALO_MS; s++) {
      this.t += 0.001;
      const w = 2 * Math.PI * F_ROT * this.t;
      const wob = m.wobble ? 1 + 0.12 * Math.sin(2 * Math.PI * 0.7 * this.t) : 1;
      let hit = 0;
      if (m.hit) {
        if (this.t >= this.nextHit) { this.hitT = this.t; this.nextHit = this.t + 2.6; }
        if (this.hitT >= 0) {
          const dt = this.t - this.hitT;
          if (dt < 0.25) hit = 900 * Math.exp(-dt / 0.03) * Math.sin(2 * Math.PI * 180 * dt);
        }
      }
      for (let e = 0; e < 3; e++) {
        const A = m.amp[e] * this.k * wob;
        const a = A * Math.sin(w + this.phase[e]) + A * m.h2 * Math.sin(2 * w + this.phase[e] * 2)
          + gauss() * 5 + hit * (e === 2 ? 0.5 : e === 0 ? 1 : 0.75) * Math.min(this.k, 1.5);
        const mg = Math.abs(a);
        if (mg > peak[e]) peak[e] = mg;
      }
    }
    return peak.map((p, e) => {
      const v = Math.max(0, p - RUIDO_MG);
      this.shown[e] *= DECAIMENTO;
      if (v > this.shown[e]) this.shown[e] = v;
      return Math.min(15, Math.round(this.shown[e] * 15 / FUNDO_ESCALA_MG));
    });
  }
}

function drawScreen(lcd, niveis) {
  lcd.axis(0, 3, niveis[0]);
  lcd.axis(0, 12, niveis[1]);
  lcd.axis(1, 12, niveis[2]);
}
function baseScreen(lcd) {
  lcd.clear();
  lcd.text(0, 0, "   x     ");
  lcd.text(0, 9, "   y   ");
  lcd.text(1, 0, "UniSenai    z   ");
}

/* LCD do topo: liga, "calibra" e depois alterna as situações sozinho */
const lcds = [];
document.querySelectorAll('[data-lcd="demo"]').forEach((host) => {
  const lcd = new LCD(host);
  const sensor = new Sensor();
  const cycle = ["normal", "desbal", "batida", "desbal"];
  let ci = 0, elapsed = 0, booted = false;
  lcd.text(0, 0, "Calibrando...");
  lcd.text(1, 0, "nao mexa");
  lcd.draw();
  lcds.push({ host, lcd, step(dt) {
    elapsed += dt;
    if (!booted) { if (elapsed > 1400) { booted = true; elapsed = 0; baseScreen(lcd); sensor.mode = cycle[0]; } return; }
    if (elapsed > 4200) { elapsed = 0; ci = (ci + 1) % cycle.length; sensor.mode = cycle[ci]; }
    drawScreen(lcd, sensor.tick());
  } });
});

/* LCD interativo */
const simHost = document.querySelector('[data-lcd="sim"]');
if (simHost) {
  const lcd = new LCD(simHost);
  const sensor = new Sensor();
  baseScreen(lcd);
  const out = ["mgX", "mgY", "mgZ"].map((id) => document.getElementById(id));
  const desc = document.getElementById("modeDesc");
  const btns = document.querySelectorAll(".modes button");
  const range = document.getElementById("intensity");
  const intOut = document.getElementById("intOut");
  const setMode = (m) => {
    sensor.mode = m;
    btns.forEach((b) => b.setAttribute("aria-checked", String(b.dataset.mode === m)));
    desc.textContent = MODES[m].desc;
    if (m === "batida") sensor.nextHit = sensor.t + 0.3;
  };
  btns.forEach((b) => b.addEventListener("click", () => setMode(b.dataset.mode)));
  range.addEventListener("input", () => { sensor.k = range.value / 100; intOut.textContent = range.value + "%"; });
  setMode("normal");
  let lastTxt = 0;
  lcds.push({ host: simHost, lcd, step(dt, now) {
    drawScreen(lcd, sensor.tick());
    if (now - lastTxt > 180) { lastTxt = now; sensor.shown.forEach((v, e) => { out[e].textContent = Math.round(v); }); }
  } });
}

/* ------------------------ ondas do topo ------------------------ */
const waves = ["waveX", "waveY", "waveZ"].map((id) => document.getElementById(id));
function drawWaves(t) {
  const N = 140, W = 1200, H = 120;
  const cfg = [
    { a: 14, f: 9, s: 1.6, p: 0 },
    { a: 26, f: 6, s: 2.3, p: 1.2 },
    { a: 9, f: 14, s: 1.1, p: 2.4 },
  ];
  cfg.forEach((c, i) => {
    const env = 0.55 + 0.45 * Math.sin(t * 0.0006 + i * 2);
    let d = "";
    for (let k = 0; k <= N; k++) {
      const x = (k / N) * W;
      const u = k / N;
      const taper = Math.sin(Math.PI * u);
      const y = H / 2 + c.a * env * taper * (Math.sin(u * c.f * Math.PI * 2 - t * 0.001 * c.s + c.p) + 0.3 * Math.sin(u * c.f * 4.1 * Math.PI - t * 0.0021 * c.s));
      d += (k ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1);
    }
    waves[i].setAttribute("d", d);
  });
}

/* ------------------------ laço principal ------------------------ */
const visible = new WeakMap();
const io = "IntersectionObserver" in window ? new IntersectionObserver((ents) => {
  ents.forEach((e) => visible.set(e.target, e.isIntersecting));
}) : null;
lcds.forEach((l) => { visible.set(l.host, true); if (io) io.observe(l.host); });

let acc = 0, last = performance.now();
function frame(now) {
  const dt = Math.min(250, now - last); last = now;
  acc += dt;
  while (acc >= INTERVALO_MS) {
    acc -= INTERVALO_MS;
    lcds.forEach((l) => { if (visible.get(l.host)) l.step(INTERVALO_MS, now); });
  }
  lcds.forEach((l) => l.lcd.draw());
  if (!reduceMotion) drawWaves(now);
  requestAnimationFrame(frame);
}
drawWaves(0);
requestAnimationFrame(frame);

/* ------------------------ revelar ao rolar ------------------------ */
const revealEls = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window && !reduceMotion) {
  const rio = new IntersectionObserver((ents) => {
    ents.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); rio.unobserve(e.target); } });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
  revealEls.forEach((el, i) => { el.style.transitionDelay = (i % 4) * 70 + "ms"; rio.observe(el); });
} else {
  revealEls.forEach((el) => el.classList.add("is-in"));
}
