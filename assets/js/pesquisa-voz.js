/* Da pesquisa à sua voz: 4 quadros que se animam sozinhos quando aparecem na tela (canvas 2D, sem bibliotecas).
   Todo o conteúdo está no HTML; o toque é só um extra. */
(() => {
const RM = matchMedia('(prefers-reduced-motion: reduce)'), TAU = Math.PI * 2;
const rnd = i => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), suave = v => v * v * (3 - 2 * v);
const AM = '245,197,24', CR = '243,235,221', AZ = '143,180,214';

document.querySelectorAll('[data-pq]').forEach(box => {
  let quieto = RM.matches; // pausado ou com movimento reduzido: desenho parado e todos os textos abertos
  const bPlay = box.querySelector('[data-play]'), bSom = box.querySelector('[data-som]');

  /* ---- som, só quando a pessoa toca (mesma escala e preferência dos sons da rede) ---- */
  const KEY = 'spla-fx', ESC = [220, 261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25];
  let som = !RM.matches, ac, ult = 0;
  try { const v = localStorage.getItem(KEY); if (v) som = v === '1'; } catch (e) {}
  const nota = n => {
    const AC = window.AudioContext || window.webkitAudioContext, ag = performance.now(); if (!som || !AC || ag - ult < 110) return; ult = ag;
    ac = ac || new AC(); if (ac.state === 'suspended') ac.resume();
    const h = ac.currentTime, v = ac.createGain(); v.gain.setValueAtTime(0, h); v.gain.linearRampToValueAtTime(.05, h + .03); v.gain.exponentialRampToValueAtTime(.0008, h + 1.3); v.connect(ac.destination);
    [[1, 1], [.5, .35]].forEach(([m, q]) => { const o = ac.createOscillator(), z = ac.createGain(); o.frequency.value = ESC[((n % 9) + 9) % 9] * m; z.gain.value = q; o.connect(z); z.connect(v); o.start(h); o.stop(h + 1.4); });
  };
  const pSom = () => { bSom.textContent = som ? 'Som ao tocar: ligado' : 'Som ao tocar: desligado'; bSom.setAttribute('aria-pressed', som); };
  bSom.addEventListener('click', () => { som = !som; try { localStorage.setItem(KEY, som ? '1' : '0'); } catch (e) {} pSom(); nota(4); dispatchEvent(new CustomEvent('spla-fx', { detail: som })); });
  addEventListener('spla-fx', e => { som = e.detail; pSom(); });
  addEventListener('storage', e => { if (e.key === KEY && e.newValue) { som = e.newValue === '1'; pSom(); } });

  /* ---- um quadro ---- */
  const criar = el => {
    const tipo = el.dataset.quadro, palco = el.querySelector('.pq__palco'), cv = palco.querySelector('canvas'), g = cv.getContext('2d');
    const itens = [...el.querySelectorAll('.pq__lista li')], leg = el.querySelector('[data-leg]');
    const N = 900, P = Array.from({ length: N }, (_, i) => ({ x: 0, y: 0, vx: 0, vy: 0, a: 0, r: rnd(i) }));
    const voz = tipo === 'voz', TEMPO = voz ? [3.2, 7] : [2.6, itens.length ? itens.length * 2.1 : 13];
    let W = 0, H = 0, passo = 3, texto = [], t = 0, tf = 0, fase = 0, m = 0, sel = -1, livre = 0, giro = 0, vg = 0, visto = false, raf = 0, ant = 0, sobra = 0;
    const dedo = { on: false, x: 0, y: 0 };

    const amostrar = () => { // pontos dentro das letras
      const c = document.createElement('canvas'), k = c.getContext('2d', { willReadFrequently: true }), L = voz ? ['Let’s', 'talk.'] : [el.dataset.num]; c.width = W; c.height = H;
      k.font = '700 100px "SPLA Display",sans-serif'; const larg = Math.max(...L.map(s => k.measureText(s).width)), fs = Math.min(W * .84 / larg * 100, H * (voz ? .43 : .78));
      k.font = `700 ${fs}px "SPLA Display",sans-serif`; k.textAlign = 'center'; k.textBaseline = 'middle';
      L.forEach((s, i) => k.fillText(s, W / 2, H / 2 + (i - (L.length - 1) / 2) * fs * .94 + fs * .03));
      const d = k.getImageData(0, 0, c.width, c.height).data; let q = [];
      for (passo = 2.6; passo < 14; passo += .2) { q = []; for (let y = 0; y < c.height; y += passo) for (let x = 0; x < c.width; x += passo) if (d[((y | 0) * c.width + (x | 0)) * 4 + 3] > 130) q.push([x, y]); if (q.length <= N) break; }
      for (let i = q.length - 1; i > 0; i--) { const j = Math.floor(rnd(i + 3) * (i + 1)); [q[i], q[j]] = [q[j], q[i]]; }
      texto = q;
    };

    /* ---- formas ---- */
    // foto de grupo: 48 pessoas em 4 fileiras, 18 em amarelo
    const FILAS = [14, 13, 11, 10], gente = [], ouro = [];
    FILAS.forEach((n, f) => { for (let i = 0; i < n; i++) gente.push({ f, u: (i + .5) / n - .5, n }); });
    for (let i = 0; i < 18; i++) ouro.push(Math.floor(i * 48 / 18 + 1));
    const NOMES = [15, 9, 13, 11, 4, 16, 7, 14, 2, 10, 12, 5].map(i => ouro[i]);
    const corpo = i => {
      const p = gente[i], w = Math.min(W * .118, H * .19) * (.74 + p.f * .11), v = Math.min(W * .97, w * p.n * 1.16);
      return { x: W / 2 + p.u * v, y: H * (.13 + p.f * .19) + (rnd(i + 40) - .5) * w * .22, w };
    };
    // globo: 150 folhas
    const FOLHAS = Array.from({ length: 150 }, (_, i) => { const y = 1 - (i + .5) / 75, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * r, y, Math.sin(a) * r]; });
    const folha = i => { const [a, b, c] = FOLHAS[i], s = Math.sin(giro), k = Math.cos(giro), x = a * k + c * s, z = c * k - a * s, R = Math.min(W * .43, H * .43), ti = .32; return { x: W / 2 + x * R, y: H / 2 + (b * Math.cos(ti) - z * Math.sin(ti)) * R, z: z * Math.cos(ti) + b * Math.sin(ti) }; };
    // dupla hélice: 80 pontos
    const no = i => { const k = i >> 1, u = k / 39, a = u * TAU * 1.55 + giro + (i % 2 ? Math.PI : 0); return { x: W * (.06 + .88 * u), y: H / 2 + Math.sin(a) * H * .31, z: Math.cos(a), k }; };
    const alvo = i => tipo === 'gente' ? (b => [b.x, b.y - b.w * .1])(corpo(i % 48)) : tipo === 'estudos' ? (b => [b.x, b.y])(folha(i % 150)) : (b => [b.x, b.y])(no(i % 80));

    /* ---- legenda que acompanha o desenho ---- */
    const escolher = k => {
      sel = k; itens.forEach((li, i) => li.classList.toggle('is-on', i === k)); if (!leg) return;
      leg.textContent = ''; const b = document.createElement('b'), s = document.createElement('span');
      if (k < 0) return; b.textContent = itens[k].querySelector('b').textContent; s.textContent = itens[k].querySelector('small').textContent; leg.append(b, s);
    };
    const mudar = f => { fase = f; tf = 0; if (f && itens.length) escolher(0); };

    const avancar = dt => {
      t += dt; tf += dt; livre = Math.max(0, livre - dt);
      if (!dedo.on) { if (tf > TEMPO[fase] && !livre) mudar(1 - fase); if (fase && itens.length && !livre && tf > .9) { const k = Math.floor((tf - .9) / 2.1); if (k !== sel && k < itens.length) escolher(k); } }
      m = clamp(m + (fase ? dt : -dt) / 1.1, 0, 1); vg *= .95; giro += dt * (tipo === 'estudos' ? .38 : .8) + vg;
      for (let i = 0; i < N; i++) {
        const p = P[i]; let x, y, a = 1;
        if (voz && !fase) [x, y] = onda(i);
        else if (voz || !fase) { const q = texto[i % (texto.length || 1)] || [W / 2, H / 2]; [x, y] = q; a = i < texto.length ? 1 : 0; }
        else { [x, y] = alvo(i); a = 1 - m; }
        const k = .03 + p.r * .035; p.vx = (p.vx + (x - p.x) * k) * .8; p.vy = (p.vy + (y - p.y) * k) * .8;
        if (dedo.on && (voz ? fase : !fase)) { const dx = p.x - dedo.x, dy = p.y - dedo.y, d = Math.hypot(dx, dy) || 1; if (d < 60) { p.vx += dx / d * (1 - d / 60) * 5; p.vy += dy / d * (1 - d / 60) * 5; } }
        p.x += p.vx; p.y += p.vy; p.a += (a - p.a) * .1;
      }
    };
    const onda = i => {
      const u = i / N, x = u * (W + 20) - 10, c = i % 5, env = Math.sin(Math.PI * u) ** .8, d = dedo.on ? Math.exp(-(((x - dedo.x) / (W * .2)) ** 2)) : 0;
      const A = H * (.27 + Math.sin(t * 1.7) * .05) * env * (1 - c * .17) + d * Math.abs(dedo.y - H / 2) * .7;
      return [x, H / 2 + Math.sin(u * (14 + c * 2.2) - t * (2.2 + c * .35) + c) * A * Math.cos(u * 5.2 + t * .7 + c * .5)];
    };

    /* ---- desenho ---- */
    const pessoa = (i, k) => {
      const c = corpo(i), am = ouro.includes(i), on = am && NOMES.indexOf(i) === sel && sel >= 0, f = gente[i].f, w = c.w * (on ? 1.16 : 1);
      const v = suave(clamp(k * 1.9 - rnd(i + 9) * .9, 0, 1)); if (!v) return;
      const x = c.x, y = c.y + (1 - v) * w * 1.2 - (on ? w * .2 : 0) + (quieto ? 0 : Math.sin(t * 1.3 + i * 1.9) * 1.1), h = w * .27, cor = am ? AM : [`82,103,134`, `104,127,159`, `134,157,187`, `171,190,213`][f];
      g.globalAlpha = v; g.fillStyle = `rgb(${cor})`; g.strokeStyle = '#10192A'; g.lineWidth = w * .1; g.lineJoin = 'round';
      const b = y + h * 1.42, s = w * .5, z = f === 3 ? H + 20 : b + w * 1.05; // ombros
      g.beginPath(); g.moveTo(x - s, z); g.lineTo(x - s, b + w * .5); g.bezierCurveTo(x - s, b + w * .12, x - s * .62, b, x, b); g.bezierCurveTo(x + s * .62, b, x + s, b + w * .12, x + s, b + w * .5); g.lineTo(x + s, z); g.closePath(); g.stroke(); g.fill();
      g.beginPath(); g.arc(x, y, h, 0, TAU); g.stroke(); g.fill();
      if (on) { g.strokeStyle = '#F7F2E8'; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, h + 4, 0, TAU); g.stroke(); }
    };
    const formas = {
      gente: k => {
        for (let i = 0; i < 48; i++) pessoa(i, k);
        const d = g.createLinearGradient(0, H * .84, 0, H); d.addColorStop(0, 'rgba(16,25,42,0)'); d.addColorStop(1, '#10192A'); g.globalAlpha = 1; g.fillStyle = d; g.fillRect(0, H * .84, W, H * .16);
      },
      estudos: k => {
        const L = FOLHAS.map((_, i) => ({ i, ...folha(i) })).sort((a, b) => a.z - b.z), R = Math.min(W * .43, H * .43), luz = (t * .5) % 2.6 - 1.3;
        for (const q of L) {
          const pr = (q.z + 1) / 2, h = R * (.1 + pr * .1), w = h * .74 * (.35 + .65 * Math.sqrt(Math.max(0, 1 - ((q.x - W / 2) / R) ** 2))), am = !quieto ? Math.abs((q.x - W / 2) / R + (q.y - H / 2) / R * .5 - luz) < .16 : q.i % 9 === 0;
          g.globalAlpha = k * (.16 + pr * .84); g.fillStyle = `rgb(${am && pr > .45 ? AM : pr > .5 ? CR : AZ})`;
          g.beginPath(); g.roundRect ? g.roundRect(q.x - w / 2, q.y - h / 2, w, h, h * .12) : g.rect(q.x - w / 2, q.y - h / 2, w, h); g.fill();
          if (pr > .5) { g.fillStyle = 'rgba(16,25,42,.6)'; for (let l = 0; l < 3; l++) g.fillRect(q.x - w * .3, q.y - h * .27 + l * h * .21, w * (l === 2 ? .36 : .6), Math.max(1, h * .07)); }
        }
      },
      tecnicas: k => {
        const pt = Array.from({ length: 80 }, (_, i) => no(i)), on = q => sel >= 0 && Math.floor(q.k / 40 * 6) === sel;
        for (let i = 0; i < 80; i += 2) { const a = pt[i], b = pt[i + 1], o = on(a); g.globalAlpha = k * (o ? .95 : .32); g.strokeStyle = `rgb(${o ? AM : AZ})`; g.lineWidth = o ? 2.2 : 1.2; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); }
        [0, 1].forEach(s => { for (let j = s; j + 2 < 80; j += 2) { const a = pt[j], b = pt[j + 2], z = (a.z + 1) / 2; g.globalAlpha = k * (.2 + z * .6); g.strokeStyle = `rgb(${s ? AZ : CR})`; g.lineWidth = 1 + z * 2; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); } });
        pt.map((q, i) => ({ ...q, i })).sort((a, b) => a.z - b.z).forEach(q => { const o = on(q), z = (q.z + 1) / 2, r = Math.min(W / 80, 6) * (.55 + z * .55) * (o ? 1.45 : 1); g.globalAlpha = k * (.45 + z * .55); g.fillStyle = `rgb(${o ? AM : q.i % 2 ? AZ : CR})`; g.beginPath(); g.arc(q.x, q.y, r, 0, TAU); g.fill(); });
      }
    };
    const desenhar = () => {
      g.clearRect(0, 0, W, H); const letra = voz ? m : 1 - m;
      if (!voz && m > .01) formas[tipo](suave(m));
      for (let i = 0; i < N; i++) {
        const p = P[i]; if (p.a < .02) continue; const c = i % 5, s = voz ? lerp(2.1 - c * .2, passo * .4, m) : lerp(1.5, passo * .4, letra);
        g.globalAlpha = p.a * (voz ? lerp(.95 - c * .13, 1, m) : 1); g.fillStyle = `rgb(${voz && c > 1 && m < .5 ? CR : AM})`; g.fillRect(p.x - s, p.y - s, s * 2, s * 2);
      }
      g.globalAlpha = 1;
    };
    const parado = () => { if (!W) return; fase = 1; m = 1; P.forEach((p, i) => { const q = voz && texto[i]; p.a = q ? 1 : 0; [p.x, p.y] = q || [rnd(i + 5) * W, rnd(i + 77) * H]; p.vx = p.vy = 0; }); desenhar(); };

    const medir = () => {
      const r = palco.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); if (!r.width) return; const novo = !W, ax = r.width / (W || 1), ay = r.height / (H || 1);
      W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
      P.forEach((p, i) => { if (novo) { p.x = rnd(i + 5) * W; p.y = rnd(i + 77) * H; } else { p.x *= ax; p.y *= ay; } });
      amostrar(); quieto ? parado() : desenhar();
    };
    const laco = ag => { if (!visto || quieto) { raf = 0; return; } sobra += Math.min(100, ag - ant); ant = ag; while (sobra >= 16.6) { avancar(1 / 60); sobra -= 16.6; } desenhar(); raf = requestAnimationFrame(laco); };
    const ligar = () => { if (quieto) parado(); else if (visto && !raf) { ant = performance.now(); raf = requestAnimationFrame(laco); } };

    /* ---- toque (extra) ---- */
    const tocar = e => {
      const r = palco.getBoundingClientRect(), x = e.clientX - r.left, dx = x - dedo.x; dedo.x = x; dedo.y = e.clientY - r.top;
      if (tipo === 'estudos' && dedo.on && !quieto) vg = dx / W * .5;
      if (!fase) return;
      if (tipo === 'gente') { let d0 = 30, k = -1; NOMES.forEach((i, n) => { const c = corpo(i), d = Math.hypot(c.x - dedo.x, c.y - dedo.y); if (d < d0) { d0 = d; k = n; } }); if (k >= 0 && k !== sel) { escolher(k); nota(k); } livre = 5; }
      if (tipo === 'tecnicas') { const k = clamp(Math.floor((dedo.x / W - .06) / .88 * 6), 0, 5); if (k !== sel) { escolher(k); nota(k); } livre = 5; }
      if (quieto) desenhar();
    };
    palco.addEventListener('pointerdown', e => { dedo.x = e.clientX - palco.getBoundingClientRect().left; tocar(e); dedo.on = true; if (voz && !quieto && fase) mudar(0); if (voz || tipo === 'estudos') nota(Math.round(dedo.x / W * 8)); });
    palco.addEventListener('pointermove', e => { if (dedo.on) { tocar(e); if (voz) nota(Math.round(dedo.x / W * 8)); } });
    const solta = () => { if (!dedo.on) return; dedo.on = false; if (voz && !quieto) { mudar(1); [0, 3, 6].forEach((n, i) => setTimeout(() => nota(n), i * 130)); } };
    addEventListener('pointerup', solta); addEventListener('pointercancel', solta);

    new IntersectionObserver(es => { visto = es[es.length - 1].isIntersecting; if (!quieto) ligar(); }, { threshold: .2 }).observe(palco);
    new ResizeObserver(medir).observe(palco);
    document.fonts?.load('700 40px "SPLA Display"').then(() => { if (W) { amostrar(); if (quieto) parado(); } });
    if (itens.length && !quieto) escolher(0);
    return { ligar, escolher: k => escolher(itens.length ? k : -1) };
  };

  const quadros = [...box.querySelectorAll('[data-quadro]')].map(criar);
  const pintar = () => { bPlay.textContent = !quieto ? 'Pausar animações' : 'Ativar animações'; box.classList.toggle('is-parado', quieto); };
  const trocar = q => { quieto = q; pintar(); quadros.forEach(x => { x.escolher(q ? -1 : 0); x.ligar(); }); };
  bPlay.addEventListener('click', () => trocar(!quieto));
  RM.addEventListener?.('change', () => { if (RM.matches && !quieto) trocar(true); });
  box.classList.add('is-js'); pintar(); pSom();
});
})();
