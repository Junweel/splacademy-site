/* Da pesquisa à sua voz: 4 momentos desenhados com pontos de luz (canvas 2D, sem bibliotecas). */
(() => {
document.querySelectorAll('[data-pq]').forEach(box => {
  const $ = s => box.querySelector(s), palco = $('[data-palco]'), cv = $('canvas'), g = cv.getContext('2d');
  const tec = $('[data-tec]'), info = $('[data-info]'), nav = $('[data-nav]'), bPlay = $('[data-play]'), bSom = $('[data-som]');
  const RM = matchMedia('(prefers-reduced-motion: reduce)');
  let quieto = RM.matches; // pausado ou com movimento reduzido: tudo responde ao toque, sem deslocamento
  const TAU = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), rnd = i => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

  /* ---- conteúdo ---- */
  const CENAS = [
    { nav: 'Pessoas', n: '48', t: 'pesquisadores estudados', p: 'Cada ponto é uma pessoa. Os 18 pontos amarelos autorizaram formalmente a citação.', dica: 'Toque nos pontos amarelos', sub: 'e veja quem está por trás do método.', s: 11 },
    { nav: 'Estudos', n: '150+', t: 'publicações científicas com DOI', p: 'Cada linha é um estudo da nossa bibliografia.', dica: 'Passe o dedo pelas linhas', sub: 'Um toque vira a página.', s: 8 },
    { nav: 'Técnicas', n: '80+', t: 'métodos, técnicas e princípios', p: 'O que a pesquisa descobriu vira exercício na sua sessão.', dica: 'Escolha uma técnica', sub: 'e veja como ela aparece na sua sessão.', s: 14 },
    { nav: 'Sua voz', n: 'Você', t: 'falando na reunião', p: 'É para isso que tudo existe. Arraste o dedo na onda e solte: ela vira fala.', dica: '“Let’s talk.”', sub: 'Sua próxima reunião começa aqui.', s: 10 }
  ];
  // só nomes com autorização para site e divulgação
  const GENTE = [
    ['Paul Nation', 'Vocabulário e fluência', 'Victoria University of Wellington (emérito)'],
    ['Norbert Schmitt', 'Vocabulário', 'University of Nottingham (emérito)'],
    ['Richard M. Ryan', 'Motivação', 'University of Rochester (emérito)'],
    ['Robert M. DeKeyser', 'Gramática e fluência', 'University of Maryland (emérito)'],
    ['Luke Plonsky', 'Avaliação', 'Northern Arizona University'],
    ['Ron I. Thomson', 'Pronúncia', 'Brock University'],
    ['Roy Lyster', 'Feedback', 'McGill University (emérito)'],
    ['Norman Segalowitz', 'Fluência', 'Concordia University, Montréal'],
    ['Kurt VanLehn', 'IA tutora', 'Arizona State University'],
    ['Doug Rohrer', 'Memorização', 'University of South Florida'],
    ['Charles A. Perfetti', 'Fluência', 'University of Pittsburgh (emérito)'],
    ['Melody Wiseheart', 'Memorização', 'York University']
  ];
  const TEC = [
    ['Repetição espaçada', 'A revisão traz cada palavra de volta pouco antes de você esquecer.'],
    ['Prática de recuperação', 'Você puxa a resposta da memória. Tentar lembrar fixa mais do que reler.'],
    ['Chunks lexicais', 'Você aprende expressões inteiras, como “on track” e “follow up”.'],
    ['Ensino baseado em tarefas', 'Você conversa com a Marie, por voz, numa cena do seu trabalho.'],
    ['Feedback corretivo', 'Errou? Primeiro vem uma pista para você mesmo corrigir.'],
    ['Fluência 4/3/2', 'Você conta a mesma história em menos tempo, e a fala fica mais solta.']
  ];

  /* ---- formas ---- */
  const PERFIL = [[.30,1],[.31,.90],[.28,.80],[.20,.71],[.13,.60],[.10,.48],[.11,.36],[.16,.25],[.24,.15],[.34,.08],[.45,.05],[.56,.06],[.66,.11],[.73,.19],[.765,.28],[.775,.36],[.765,.415],[.81,.48],[.855,.545],[.80,.575],[.79,.61],[.815,.635],[.775,.665],[.805,.695],[.77,.73],[.775,.79],[.72,.835],[.60,.84],[.565,.90],[.575,1]];
  const MENTE = [[.35,.17],[.47,.15],[.59,.18],[.25,.27],[.37,.28],[.51,.26],[.64,.29],[.20,.38],[.32,.385],[.44,.37],[.56,.38],[.67,.40],[.21,.50],[.34,.495],[.47,.49],[.60,.50],[.31,.61],[.44,.60]];
  const ORDEM = [9, 4, 14, 5, 13, 10, 8, 6, 1, 15, 3, 11]; // ponto amarelo que mostra cada nome
  const ROSTO = PERFIL.concat(MENTE), LIG = [];
  MENTE.forEach((a, i) => MENTE.forEach((b, j) => { if (j > i && Math.hypot(a[0] - b[0], a[1] - b[1]) < .155) LIG.push([30 + i, 30 + j]); }));

  const N = 900, P = Array.from({ length: N }, (_, i) => ({ x: 0, y: 0, vx: 0, vy: 0, a: 0, s: 1, w: 0, o: 0, r: rnd(i), q: rnd(i + 999) }));
  let passo = 3, W = 0, H = 0, texto = [], cena = 0, t = 0, tc = 0, auto = !quieto, sel = -1, vira = 0, fala = false, amp = .35, visivel = false, raf = 0, ant = 0, sobra = 0, proxSel = 0;
  const dedo = { on: false, x: 0, y: 0, dx: 0, dy: 0, foi: false, f: 0 };

  const medir = () => {
    const r = palco.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1), novo = !W;
    if (!r.width) return; const ax = r.width / (W || r.width), ay = r.height / (H || r.height);
    W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    P.forEach((p, i) => { if (novo) { p.x = rnd(i + 5) * W; p.y = rnd(i + 77) * H; } else { p.x *= ax; p.y *= ay; } });
    amostrar(); posTec(); if (quieto) quadro();
  };
  const amostrar = () => { // pontos dentro das letras de "Let's talk."
    const c = document.createElement('canvas'), k = c.getContext('2d', { willReadFrequently: true }); c.width = W; c.height = H;
    const fs = Math.min(W * .33, H * .36); k.font = `700 ${fs}px "SPLA Display",sans-serif`; k.textAlign = 'center'; k.textBaseline = 'middle';
    k.fillText('Let’s', W / 2, H / 2 - fs * .47); k.fillText('talk.', W / 2, H / 2 + fs * .47);
    const d = k.getImageData(0, 0, c.width, c.height).data, dentro = (x, y) => d[((y | 0) * c.width + (x | 0)) * 4 + 3] > 130; let todos = [];
    for (passo = 2.4; passo < 9; passo += .2) { todos = []; for (let y = 0; y < c.height; y += passo) for (let x = 0; x < c.width; x += passo) if (dentro(x, y)) todos.push([x, y]); if (todos.length <= N) break; }
    for (let i = todos.length - 1; i > 0; i--) { const j = Math.floor(rnd(i + 3) * (i + 1)); [todos[i], todos[j]] = [todos[j], todos[i]]; }
    texto = todos;
  };

  /* ---- alvo de cada ponto em cada momento: x, y, brilho, tamanho, largura do traço, ouro ---- */
  const T = { x: 0, y: 0, a: 0, s: 0, w: 0, o: 0 };
  const rosto = i => { const L = Math.min(W * .98, H * .95), b = quieto ? 0 : Math.sin(t * 1.1 + ROSTO[i][1] * 3) * 2; return [W / 2 + (ROSTO[i][0] - .5) * L, H * .51 + (ROSTO[i][1] - .5) * L + b]; };
  const livro = () => { const w = Math.min(W * .45, H * .5), h = Math.min(H * .66, w * 1.5); return { w, h, cx: W / 2, y: H / 2 - h / 2 + 12 }; };
  const pagY = (u, L) => -Math.sin(Math.min(1, u * 1.15) * Math.PI * .8) * L.h * .07;
  const alvo = i => {
    const p = P[i]; T.w = 0; T.o = 0; T.s = 1.6; T.a = 0;
    if (cena === 0 && i < 48) { [T.x, T.y] = rosto(i); T.a = 1; T.s = i < 30 ? 2.6 : (sel === i ? 9 : 5); T.o = i < 30 ? 0 : 1; return; }
    if (cena === 1 && i < 150) {
      const L = livro(), dir = i < 75 ? -1 : 1, k = i % 75, c = k % 5, l = Math.floor(k / 5), u = (c + .5) / 5 * .88 + .07;
      let x = u * L.w, y = L.y + (l + 1.2) / 16.4 * L.h + pagY(u, L), lar = L.w * .88 / 5 * (.5 + p.r * .34);
      if (dir > 0 && vira > 0) { const co = Math.cos(vira * Math.PI); x *= co; y -= Math.sin(vira * Math.PI) * u * L.h * .2; lar *= Math.abs(co); }
      T.x = L.cx + dir * x; T.y = y; T.a = .8; T.s = 1.5; T.w = lar;
      const dd = Math.hypot(T.x - dedo.x, T.y - dedo.y), f = dedo.f * Math.max(0, 1 - dd / 74); T.o = f > .15 ? 1 : 0; T.a += f * .2; T.s += f * 1.4; T.y -= f * 8;
      if (quieto && f > .15) T.y += f * 8; return;
    }
    if (cena === 2 && i < 80) {
      const j = i % 6, k = Math.floor(i / 6), n = j < 2 ? 14 : 13, c = centro(j), on = sel === j, an = k / n * TAU + (quieto ? 0 : t * (on ? 1.1 : .3) * (j % 2 ? -1 : 1));
      T.x = c.x + Math.cos(an) * (c.w / 2 + (on ? 17 : 12)); T.y = c.y + Math.sin(an) * (c.h / 2 + (on ? 19 : 14)); T.a = 1; T.s = on ? 3.4 : 2.4; T.o = on ? 1 : 0; return;
    }
    if (cena === 3) {
      if (fala && texto.length) { const q = texto[i % texto.length]; T.x = q[0]; T.y = q[1]; T.a = 1; T.s = passo * .4; T.o = 1; return; }
      const u = i / N, x = u * (W + 20) - 10, cam = i % 5, env = Math.sin(Math.PI * u) ** .8, d = dedo.on ? Math.exp(-(((x - dedo.x) / (W * .2)) ** 2)) : 0;
      const A = H * (.17 + amp * .16) * env * (1 - cam * .17) + d * Math.abs(dedo.y - H / 2) * .7;
      T.x = x; T.y = H / 2 + Math.sin(u * (14 + cam * 2.2) - t * (2.2 + cam * .35) + cam) * A * Math.cos(u * 5.2 + t * .7 + cam * .5);
      T.a = .95 - cam * .13; T.s = 2.1 - cam * .2; T.o = cam < 2 ? 1 : 0; return;
    }
    // poeira de fundo
    T.x = p.r * W; T.y = p.q * H; T.a = i % 12 === 0 ? .22 : 0; T.s = 1.1;
  };

  /* ---- botões das técnicas ---- */
  let cx = [];
  const centro = j => cx[j] || { x: W / 2, y: H / 2, w: 120, h: 50 };
  const botao = (pai, txt, barra) => { const b = document.createElement('button'); b.type = 'button'; if (barra) b.append(document.createElement('i')); b.append(txt); pai.append(b); return b; };
  TEC.forEach(x => botao(tec, x[0]).setAttribute('aria-pressed', 'false'));
  const bt = [...tec.children];
  const posTec = () => bt.forEach((b, j) => { const c = j % 2, l = Math.floor(j / 2), x = W * (c ? .745 : .255), y = H * ([.17, .49, .81][l] + (c ? .045 : -.02)); b.style.left = x + 'px'; b.style.top = y + 'px'; cx[j] = { x, y, w: b.offsetWidth || 124, h: b.offsetHeight || 52 }; });
  bt.forEach((b, j) => b.addEventListener('click', () => { parar(); escolher(j); nota(j * 2); }));

  /* ---- texto de apoio ---- */
  const dizer = (a, b, c) => { info.textContent = ''; const e = document.createElement('b'), s = document.createElement('span'); e.textContent = a; s.textContent = b; info.append(e, s); if (c) { const z = document.createElement('span'); z.textContent = c; info.append(z); } };
  const escolher = k => {
    sel = k;
    if (cena === 0) { const g0 = GENTE[ORDEM.indexOf(k - 30)]; g0 ? dizer(g0[0], g0[1], g0[2]) : dizer('Citação autorizada', 'Mais um nome da bibliografia do método.'); }
    if (cena === 2) { bt.forEach((b, j) => b.setAttribute('aria-pressed', j === k)); dizer(TEC[k][0], TEC[k][1]); }
    if (quieto) quadro();
  };
  const ir = k => {
    cena = k; tc = 0; sel = -1; vira = 0; proxSel = 0; fala = k === 3 && quieto; const c = CENAS[k];
    $('[data-n]').textContent = c.n; $('[data-t]').textContent = c.t; $('[data-p]').textContent = c.p; dizer(c.dica, c.sub);
    if (k === 3) { const a = document.createElement('a'); a.href = 'contato/#diagnostico'; a.textContent = 'Fazer diagnóstico'; info.append(a); }
    tec.hidden = k !== 2;
    if (k === 0) { palco.tabIndex = 0; palco.setAttribute('role', 'group'); palco.setAttribute('aria-label', 'Pesquisadores: use as setas para ver os nomes'); } else ['tabindex', 'role', 'aria-label'].forEach(a => palco.removeAttribute(a)); bt.forEach(b => b.setAttribute('aria-pressed', 'false')); if (k === 2) posTec();
    [...nav.children].forEach((b, i) => { b.toggleAttribute('aria-current', i === k); if (i === k) b.setAttribute('aria-current', 'step'); }); barra();
    if (quieto) quadro();
  };
  CENAS.forEach(c => botao(nav, c.nav, true));
  [...nav.children].forEach((b, i) => b.addEventListener('click', () => { parar(); ir(i); nota(i * 2 + 1); }));
  const barra = () => [...nav.children].forEach((b, i) => b.style.setProperty('--v', i < cena ? 1 : i > cena ? 0 : auto ? clamp(tc / CENAS[cena].s, 0, 1) : 1));
  const pintar = () => { bPlay.textContent = !quieto ? 'Pausar' : RM.matches ? 'Ativar movimento' : 'Reproduzir'; info.setAttribute('aria-live', auto ? 'off' : 'polite'); };
  const parar = () => { if (auto) { auto = false; pintar(); barra(); } };
  bPlay.addEventListener('click', () => { if (quieto) { quieto = false; auto = true; fala = false; tc = 0; } else { quieto = true; auto = false; vira = 0; quadro(); } pintar(); barra(); ligar(); });

  /* ---- som (mesma escala suave do site) ---- */
  const KEY = 'spla-fx'; let som = !RM.matches, ac, ult = 0; // mesma preferência dos sons da rede
  try { const v = localStorage.getItem(KEY); if (v) som = v === '1'; } catch (e) {}
  const ESC = [220, 261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25];
  const nota = n => {
    const AC = window.AudioContext || window.webkitAudioContext, ag = performance.now(); if (!som || !AC || ag - ult < 110) return; ult = ag;
    ac = ac || new AC(); if (ac.state === 'suspended') ac.resume(); const h = ac.currentTime, v = ac.createGain(); v.gain.setValueAtTime(0, h); v.gain.linearRampToValueAtTime(.05, h + .03); v.gain.exponentialRampToValueAtTime(.0008, h + 1.3); v.connect(ac.destination);
    [[1, 1], [.5, .35]].forEach(([m, q]) => { const o = ac.createOscillator(), z = ac.createGain(); o.frequency.value = ESC[((n % 9) + 9) % 9] * m; z.gain.value = q; o.connect(z); z.connect(v); o.start(h); o.stop(h + 1.4); });
  };
  const pSom = () => { bSom.textContent = som ? 'Som ligado' : 'Som desligado'; bSom.setAttribute('aria-pressed', som); };
  bSom.addEventListener('click', () => { som = !som; try { localStorage.setItem(KEY, som ? '1' : '0'); } catch (e) {} pSom(); nota(4); dispatchEvent(new CustomEvent('spla-fx', { detail: som })); });
  addEventListener('spla-fx', e => { som = e.detail; pSom(); });
  addEventListener('storage', e => { if (e.key === KEY && e.newValue) { som = e.newValue === '1'; pSom(); } });

  /* ---- toque ---- */
  const pos = e => { const r = palco.getBoundingClientRect(); dedo.x = e.clientX - r.left; dedo.y = e.clientY - r.top; };
  const perto = () => { let m = 34, k = -1; for (let i = 30; i < 48; i++) { const [x, y] = rosto(i), d = Math.hypot(x - dedo.x, y - dedo.y); if (d < m) { m = d; k = i; } } if (k >= 0 && k !== sel) { escolher(k); nota(k); } };
  palco.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; pos(e); dedo.on = true; dedo.dx = dedo.x; dedo.dy = dedo.y; dedo.foi = false; dedo.f = 1; parar();
    if (cena === 0) perto(); if (cena === 3) { if (!quieto) fala = false; nota(Math.round(dedo.x / W * 8)); } if (cena === 1) nota(Math.round(dedo.y / H * 8)); if (quieto) quadro(); });
  palco.addEventListener('pointermove', e => { const mouse = e.pointerType === 'mouse'; if (!dedo.on && !mouse) return; pos(e); if (dedo.on && Math.hypot(dedo.x - dedo.dx, dedo.y - dedo.dy) > 12) dedo.foi = true;
    if (cena === 1) dedo.f = 1; if (dedo.on) { if (cena === 0) perto(); if (cena === 1 || cena === 3) nota(Math.round((dedo.x / W + dedo.y / H) * 5)); } if (quieto) quadro(); });
  const solta = e => { if (!dedo.on) return; dedo.on = false; if (cena === 1 && !dedo.foi && e.type === 'pointerup' && !vira && !quieto) vira = .001; if (cena === 3) { fala = true; if (quieto) quadro(); [0, 3, 6].forEach((n, i) => setTimeout(() => nota(n), i * 130)); } };
  addEventListener('pointerup', solta); addEventListener('pointercancel', solta);
  palco.addEventListener('pointerleave', () => { if (!dedo.on) dedo.f = 0; });

  // teclado: as setas percorrem os nomes no momento "Pessoas"
  palco.addEventListener('keydown', e => {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (cena !== 0 || !d) return;
    e.preventDefault(); parar(); const k = ORDEM.indexOf(sel - 30); escolher(30 + ORDEM[k < 0 ? 0 : (k + d + ORDEM.length) % ORDEM.length]); nota(sel);
  });

  /* ---- tempo ---- */
  const avancar = dt => {
    t += dt; tc += dt; if (!dedo.on) dedo.f *= .97; amp += (((dedo.on ? 1.6 : .7) + Math.sin(t * 1.7) * .3) - amp) * .05;
    if (vira) { vira += dt / .9; if (vira >= 1) { vira = 0; for (let i = 75; i < 150; i++) { alvo(i); P[i].x = T.x; P[i].y = T.y; P[i].vx = P[i].vy = P[i].a = 0; } } }
    if (auto) {
      if (cena === 0 && tc > 2.4 + proxSel * 1.9 && proxSel < 5) escolher(30 + ORDEM[proxSel++]);
      if (cena === 1 && tc > 2.2 + proxSel * 2.2) { proxSel++; vira = .001; }
      if (cena === 2 && tc > 1.6 + proxSel * 2 && proxSel < 6) escolher(proxSel++);
      if (cena === 3 && tc > 3.4) fala = true;
      if (tc > CENAS[cena].s) ir((cena + 1) % 4);
      barra();
    } else if (cena === 3 && tc > 3.4 && !dedo.on) fala = true;
    const vir = cena === 1 && vira;
    for (let i = 0; i < N; i++) {
      const p = P[i]; alvo(i); const k = vir && i >= 75 && i < 150 ? .3 : .028 + p.r * .03, z = vir ? .6 : .82;
      p.vx = (p.vx + (T.x - p.x) * k) * z; p.vy = (p.vy + (T.y - p.y) * k) * z;
      if (dedo.on && (cena === 2 || cena === 0) && i >= (cena ? 0 : 48)) { const dx = p.x - dedo.x, dy = p.y - dedo.y, d = Math.hypot(dx, dy) || 1; if (d < 70) { const f = (1 - d / 70) * 2.4; p.vx += dx / d * f; p.vy += dy / d * f; } }
      p.x += p.vx; p.y += p.vy; p.a += (T.a - p.a) * .08; p.s += (T.s - p.s) * .12; p.w += (T.w - p.w) * (vir ? .5 : .1); p.o += (T.o - p.o) * .1;
    }
  };
  const linha = (a, b) => { g.beginPath(); g.moveTo(P[a].x, P[a].y); g.lineTo(P[b].x, P[b].y); g.stroke(); };
  let fx = [1, 0, 0, 0];
  const desenhar = () => {
    g.clearRect(0, 0, W, H); fx = fx.map((v, i) => quieto ? +(i === cena) : v + ((i === cena ? 1 : 0) - v) * .06); g.lineWidth = 1;
    if (fx[0] > .02) {
      g.strokeStyle = `rgba(243,235,221,${.42 * fx[0]})`; for (let i = 0; i < 29; i++) linha(i, i + 1);
      LIG.forEach(([a, b]) => { const on = a === sel || b === sel; g.lineWidth = on ? 1.8 : 1; g.strokeStyle = `rgba(245,197,24,${(on ? .95 : .24 + (quieto ? 0 : .14 * Math.sin(t * 2 - a * .7))) * fx[0]})`; linha(a, b); });
      const [mx, my] = rosto(22); g.lineWidth = 2; for (let k = 0; k < 3; k++) { const f = quieto ? (k + 1) / 4 : ((t * .45 + k / 3) % 1); g.strokeStyle = `rgba(245,197,24,${(1 - f) * .8 * fx[0]})`; g.beginPath(); g.arc(mx, my, 24 + f * Math.max(20, W * .985 - mx - 24), -.42, .42); g.stroke(); }
    }
    if (fx[1] > .02) {
      const L = livro(); g.fillStyle = `rgba(27,41,66,${fx[1]})`; g.strokeStyle = `rgba(143,180,214,${.6 * fx[1]})`;
      [-1, 1].forEach(s => { g.beginPath(); for (let k = 0; k <= 12; k++) { const u = k / 12; g.lineTo(L.cx + s * u * L.w, L.y + pagY(u, L)); } for (let k = 12; k >= 0; k--) { const u = k / 12; g.lineTo(L.cx + s * u * L.w, L.y + L.h + pagY(u, L)); } g.closePath(); g.fill(); g.stroke(); });
      if (vira) { const co = Math.cos(vira * Math.PI), si = Math.sin(vira * Math.PI); g.fillStyle = `rgba(38,56,88,${.92 * fx[1]})`; g.beginPath(); for (let k = 0; k <= 12; k++) { const u = k / 12; g.lineTo(L.cx + u * L.w * co, L.y + pagY(u, L) - si * u * L.h * .2); } for (let k = 12; k >= 0; k--) { const u = k / 12; g.lineTo(L.cx + u * L.w * co, L.y + L.h + pagY(u, L) - si * u * L.h * .2); } g.closePath(); g.fill(); g.stroke(); }
    }
    if (fx[2] > .02) for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) { const A = centro(a), B = centro(b), on = sel === a || sel === b; if (!on && b - a > 2) continue; g.lineWidth = on ? 1.6 : 1; g.strokeStyle = on ? `rgba(245,197,24,${.7 * fx[2]})` : `rgba(143,180,214,${.28 * fx[2]})`; g.beginPath(); g.moveTo(A.x, A.y); g.lineTo(B.x, B.y); g.stroke(); }
    for (let i = 0; i < N; i++) {
      const p = P[i]; if (p.a < .02) continue; g.globalAlpha = Math.min(1, p.a);
      const o = p.o; g.fillStyle = `rgb(${243 + 2 * o | 0},${235 - 38 * o | 0},${221 - 197 * o | 0})`;
      if (p.w > 2) g.fillRect(p.x - p.w / 2, p.y - p.s, p.w, p.s * 2); else if (p.s < 2.2 || (cena === 3 && fala)) g.fillRect(p.x - p.s, p.y - p.s, p.s * 2, p.s * 2); else { g.beginPath(); g.arc(p.x, p.y, p.s, 0, TAU); g.fill(); }
    }
    if (cena === 0 && sel >= 30) { const p = P[sel]; g.globalAlpha = 1; g.strokeStyle = '#F3EBDD'; g.lineWidth = 2; g.beginPath(); g.arc(p.x, p.y, p.s + 5, 0, TAU); g.stroke(); }
    g.globalAlpha = 1;
  };
  const quadro = () => { for (let i = 0; i < N; i++) { const p = P[i]; alvo(i); p.x = T.x; p.y = T.y; p.a = T.a; p.s = T.s; p.w = T.w; p.o = T.o; p.vx = p.vy = 0; } desenhar(); };
  const laco = ag => { if (!visivel || quieto) { raf = 0; return; } sobra += Math.min(100, ag - ant); ant = ag; while (sobra >= 16.6) { avancar(1 / 60); sobra -= 16.6; } desenhar(); raf = requestAnimationFrame(laco); };
  const ligar = () => { if (visivel && !quieto && !raf) { ant = performance.now(); raf = requestAnimationFrame(laco); } };
  new IntersectionObserver(es => { visivel = es[es.length - 1].isIntersecting; ligar(); }, { threshold: .15 }).observe(palco);
  new ResizeObserver(medir).observe(palco);
  RM.addEventListener?.('change', () => { if (RM.matches && !quieto) { quieto = true; auto = false; vira = 0; quadro(); } pintar(); barra(); }); // mantém o momento e a escolha da pessoa
  document.fonts?.load('700 40px "SPLA Display"').then(() => W && amostrar());
  box.classList.add('is-on'); medir(); ir(0); pintar(); pSom();
});
})();
