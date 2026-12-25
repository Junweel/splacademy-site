#!/usr/bin/env node
/*
 * Verificação de contraste do site SPLA.
 *
 * Abre cada página como o visitante vê (celular e computador), mede a cor de
 * cada texto contra o fundo que está de fato atrás dele e falha se alguma letra
 * não puder ser lida. O fundo é medido na imagem da página com as letras
 * escondidas, então foto, degradê e quadrados desenhados pelo CSS também contam.
 *
 *   node .github/contraste/verificar.cjs [--pasta <site>] [--json <arquivo>]
 *
 * Na primeira vez: npm install --prefix .github/contraste --no-save --no-package-lock playwright@1.63.0
 *                   npx --prefix .github/contraste playwright install chromium
 *
 * Mínimos (WCAG 2.2 AA, os mesmos do Brandbook): 4,5 no texto normal, 3 no grande.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const args = process.argv.slice(2);
const arg = (n) => { const i = args.indexOf(n); return i < 0 ? null : args[i + 1]; };
const ROOT = path.resolve(arg('--pasta') || path.join(__dirname, '..', '..'));
const JSON_OUT = arg('--json');

const TELAS = [
  { nome: 'celular', viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true },
  { nome: 'computador', viewport: { width: 1280, height: 800 } },
];

const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.webp': 'image/webp', '.avif': 'image/avif', '.ico': 'image/x-icon', '.woff2': 'font/woff2',
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.mp3': 'audio/mpeg',
};

function paginas(dir, base = '') {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (e.name.startsWith('.') || e.name === 'node_modules' || e.name === 'assets') return [];
    const rel = path.posix.join(base, e.name);
    if (e.isDirectory()) return paginas(path.join(dir, e.name), rel);
    return e.name.endsWith('.html') && !/^google[0-9a-f]+\.html$/.test(e.name) ? ['/' + rel] : [];
  }).sort();
}

function servidor() {
  const s = http.createServer((req, res) => {
    let p = path.normalize(path.join(ROOT, decodeURIComponent(req.url.split('?')[0])));
    if (p !== ROOT && !p.startsWith(ROOT + path.sep)) { res.writeHead(403); return res.end(); }
    /* Só o site: nada de pasta oculta (.git) nem de atalho que aponte para fora. */
    if (path.relative(ROOT, p).split(path.sep).some((n) => n.startsWith('.'))) { res.writeHead(403); return res.end(); }
    if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
    if (fs.existsSync(p) && !fs.realpathSync(p).startsWith(fs.realpathSync(ROOT) + path.sep)) { res.writeHead(403); return res.end(); }
    fs.readFile(p, (err, data) => {
      if (err) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'content-type': MIME[path.extname(p).toLowerCase()] || 'application/octet-stream' });
      return res.end(data);
    });
  });
  return new Promise((ok) => { s.listen(0, '127.0.0.1', () => ok(s)); });
}

/* Deixa a página no estado final: sem animação, sem abertura, tudo revelado. */
const CSS_PARADO = `
  *, *::before, *::after { animation: none !important; transition: none !important; caret-color: transparent !important; }
  .entrada, .progress { display: none !important; }
  .reveal { opacity: 1 !important; translate: none !important; }
`;
/* Some com as letras, sem mexer em fundo nem em tamanho. */
const CSS_SEM_LETRAS = `
  *, *::before, *::after, ::placeholder { color: transparent !important; -webkit-text-fill-color: transparent !important;
    -webkit-text-stroke-color: transparent !important; text-shadow: none !important; text-decoration-color: transparent !important; }
`;

/* Estados que só aparecem depois de um toque. Cada um é conferido à parte. */
const ESTADOS = [
  { nome: 'como abre', preparar: () => true },
  {
    nome: 'aberto',
    preparar: () => {
      const abrir = document.querySelectorAll('details:not([open])');
      abrir.forEach((d) => { d.open = true; });
      const grupos = new Set();
      document.querySelectorAll('.opts input').forEach((i) => { if (!grupos.has(i.name)) { grupos.add(i.name); i.checked = true; } });
      return abrir.length + grupos.size > 0;
    },
  },
  {
    nome: 'menu aberto',
    so: '.drawer',
    preparar: () => {
      const b = document.querySelector('.burger');
      if (!b || !b.offsetWidth) return false;
      b.click();
      return true;
    },
  },
  {
    nome: 'conversa com a Marie',
    so: '.sp',
    preparar: () => {
      const b = document.querySelector('.sophia-fab');
      if (!b) return false;
      b.click();
      return true;
    },
  },
];

/* Lista cada pedaço de texto visível, com cor, tamanho e posição na página. */
function coletar(so) {
  const itens = [];
  const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const rgba = (c) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = '#000'; cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); const d = cv.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const caminho = (el) => {
    const n = (e) => e.tagName.toLowerCase() + (e.classList.length ? '.' + [...e.classList].filter((c) => !/^(is-|reveal)/.test(c)).slice(0, 2).join('.') : '');
    return (el.parentElement && el.parentElement !== document.body ? n(el.parentElement) + ' > ' : '') + n(el);
  };
  const opacidade = (el) => { let o = 1; for (let e = el; e; e = e.parentElement) o *= parseFloat(getComputedStyle(e).opacity); return o; };
  const recorte = (el) => {
    let r = { l: 0, t: -Infinity, r: innerWidth, b: Infinity };
    for (let e = el; e && e !== document.body && e !== document.documentElement; e = e.parentElement) {
      const s = getComputedStyle(e);
      if (s.overflowX !== 'visible' || s.overflowY !== 'visible') {
        const b = e.getBoundingClientRect();
        r = { l: Math.max(r.l, b.left), t: Math.max(r.t, b.top), r: Math.min(r.r, b.right), b: Math.min(r.b, b.bottom) };
      }
      if (s.position === 'fixed') break;
    }
    return r;
  };
  const guardar = (el, st, texto, rects, onde) => {
    const cor = rgba(st.webkitTextFillColor || st.color);
    const op = opacidade(el);
    if (op < 0.05) return;
    if (cor[3] === 0) return; /* letra só de contorno, decorativa */
    const c = recorte(el);
    const caixas = rects.map((r) => ({ l: Math.max(r.left, c.l), t: Math.max(r.top, c.t), r: Math.min(r.right, c.r), b: Math.min(r.bottom, c.b) }))
      .filter((r) => r.r - r.l > 2 && r.b - r.t > 2)
      /* Só a faixa do meio, onde está o corpo da letra: sublinhado e a linha vizinha não contam. */
      .map((r) => ({ x: r.l + scrollX, y: r.t + scrollY + (r.b - r.t) * 0.25, w: r.r - r.l, h: (r.b - r.t) * 0.5 }));
    if (!caixas.length) return;
    itens.push({ onde, texto: texto.replace(/\s+/g, ' ').trim().slice(0, 60), cor, op, px: parseFloat(st.fontSize), peso: parseInt(st.fontWeight, 10) || 400, caixas });
  };
  const raiz = so ? document.querySelector(so) : document.body;
  if (!raiz) return itens;
  const visivel = (el) => el.checkVisibility({ visibilityProperty: true });

  const tw = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
  for (let n = tw.nextNode(); n; n = tw.nextNode()) {
    const el = n.parentElement;
    if (!n.data.trim() || /^(SCRIPT|STYLE|NOSCRIPT|TITLE)$/.test(el.tagName) || el.closest('svg, [data-contraste-decorativo]') || !visivel(el)) continue;
    const range = document.createRange(); range.selectNodeContents(n);
    guardar(el, getComputedStyle(el), n.data, [...range.getClientRects()], caminho(el));
  }
  raiz.querySelectorAll('*').forEach((el) => {
    if (el.closest('svg, [data-contraste-decorativo]') || !visivel(el)) return;
    if (el.matches('input:not([type=checkbox]):not([type=radio]):not([type=hidden]), textarea, select')) {
      const st = getComputedStyle(el, !el.value && el.placeholder ? '::placeholder' : null);
      if (el.value || el.placeholder) guardar(el, st, el.value || el.placeholder, [el.getBoundingClientRect()], caminho(el));
    }
    ['::before', '::after'].forEach((ps) => {
      const st = getComputedStyle(el, ps);
      const m = st.content;
      if (!m || m === 'none' || m === 'normal' || m === '""' || st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) < 0.05) return;
      const texto = m.replace(/^"|"$/g, '');
      if (!/counter|attr/.test(m) && !/[\p{L}\p{N}+×✓→›–-]/u.test(texto)) return;
      /* A posição do texto criado pelo CSS não é exposta: mede com uma cópia de verdade no lugar dele. */
      itens.push({ pseudo: true, ps, onde: caminho(el) + ps, texto, el: (el.dataset.ctr = el.dataset.ctr || String(Math.random()).slice(2), el.dataset.ctr) });
    });
  });
  return itens;
}

/* Troca cada ::before/::after com texto por um elemento igual, mede e desfaz. */
function medirPseudos(lista) {
  const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const rgba = (c) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); const d = cv.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  return lista.map((it) => {
    const el = document.querySelector(`[data-ctr="${it.el}"]`);
    const st = getComputedStyle(el, it.ps);
    const w = parseFloat(st.width), h = parseFloat(st.height);
    const cor = rgba(st.webkitTextFillColor || st.color);
    if (cor[3] === 0) return null;
    const px = parseFloat(st.fontSize), peso = parseInt(st.fontWeight, 10) || 400;
    let op = parseFloat(st.opacity);
    for (let e = el; e; e = e.parentElement) op *= parseFloat(getComputedStyle(e).opacity);
    const copia = document.createElement('span');
    const est = document.createElement('style');
    est.textContent = `[data-ctr="${it.el}"]${it.ps}{display:none!important}`;
    for (const p of st) copia.style.setProperty(p, st.getPropertyValue(p));
    if (st.display === 'inline') { copia.style.width = 'auto'; copia.style.height = 'auto'; }
    copia.textContent = /counter|attr/.test(it.texto) ? '0' : it.texto;
    document.head.append(est);
    if (it.ps === '::before') el.prepend(copia); else el.append(copia);
    const r = copia.getBoundingClientRect();
    copia.remove(); est.remove();
    if (op < 0.05 || r.width < 2 || r.height < 2) return null;
    /* Só o miolo: é onde a letra fica, longe da borda arredondada. */
    const mw = Math.min(r.width, px * 0.8), mh = Math.min(r.height, px * 0.8);
    const x = r.left + scrollX + (r.width - mw) / 2, y = r.top + scrollY + (r.height - mh) / 2;
    if (x < 0 || x + mw > innerWidth) return null;
    return { onde: it.onde, texto: it.texto, cor, op, px, peso, caixas: [{ x, y, w: mw, h: mh }], w, h };
  }).filter(Boolean);
}

/* Compara cada texto com o fundo fotografado sem as letras. */
async function comparar({ b64, itens }) {
  const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const bmp = await createImageBitmap(new Blob([bin], { type: 'image/png' }));
  const cv = document.createElement('canvas'); cv.width = bmp.width; cv.height = bmp.height;
  const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(bmp, 0, 0);
  const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const lum = (r, gg, b) => 0.2126 * lin(r) + 0.7152 * lin(gg) + 0.0722 * lin(b);
  return itens.map((it) => {
    const a = it.cor[3] * it.op;
    /* Mede em trechos de umas seis letras: um pedaço ilegível não se dilui no resto da frase. */
    const trechos = it.caixas.flatMap((c) => {
      const n = Math.max(1, Math.round(c.w / (it.px * 3)));
      return Array.from({ length: n }, (_, i) => ({ ...c, x: c.x + (c.w / n) * i, w: c.w / n }));
    });
    const piores = [];
    for (const c of trechos) {
      const cs = [];
      const x = Math.max(0, Math.round(c.x)), y = Math.max(0, Math.round(c.y));
      const w = Math.min(cv.width - x, Math.round(c.w)), h = Math.min(cv.height - y, Math.round(c.h));
      if (w < 1 || h < 1) continue;
      const d = g.getImageData(x, y, w, h).data;
      const passo = Math.max(1, Math.floor((w * h) / 1500));
      for (let i = 0; i < w * h; i += passo) {
        const r = d[i * 4], gg = d[i * 4 + 1], b = d[i * 4 + 2];
        const f = lum(it.cor[0] * a + r * (1 - a), it.cor[1] * a + gg * (1 - a), it.cor[2] * a + b * (1 - a));
        const k = lum(r, gg, b);
        cs.push([(Math.max(f, k) + 0.05) / (Math.min(f, k) + 0.05), r, gg, b]);
      }
      /* 15% piores pontos do trecho: pega a faixa clara de uma foto sem reprovar por um pixel de borda. */
      cs.sort((p, q) => p[0] - q[0]);
      piores.push(cs[Math.floor(cs.length * 0.15)]);
    }
    if (!piores.length) return null;
    const p = piores.reduce((m, q) => (q[0] < m[0] ? q : m));
    const grande = it.px >= 24 || (it.px >= 18.66 && it.peso >= 700);
    const hex = (v) => '#' + v.map((n) => Math.round(n).toString(16).padStart(2, '0')).join('');
    return { onde: it.onde, texto: it.texto, contraste: Math.floor(p[0] * 100) / 100, minimo: grande ? 3 : 4.5, letra: hex(it.cor.slice(0, 3)) + (a < 0.995 ? ` a ${Math.round(a * 100)}%` : ''), fundo: hex(p.slice(1)) };
  }).filter(Boolean);
}

async function conferir(browser, base, pagina, tela) {
  const { nome, ...opts } = tela;
  const ctx = await browser.newContext({ ...opts, deviceScaleFactor: 1, reducedMotion: 'reduce', locale: 'pt-BR' });
  const falhas = []; let medidos = 0;
  for (const estado of ESTADOS) {
    const page = await ctx.newPage();
    await page.route((u) => u.origin !== base, (r) => r.abort());
    await page.goto(base + pagina, { waitUntil: 'load' });
    await page.addStyleTag({ content: CSS_PARADO });
    await page.evaluate(() => document.fonts.ready);
    if (await page.evaluate(estado.preparar)) {
      /* Passa pela página toda para carregar imagens e disparar o que aparece ao rolar. */
      await page.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += innerHeight) { scrollTo(0, y); await new Promise((r) => { setTimeout(r, 40); }); }
        scrollTo(0, 0); await new Promise((r) => { setTimeout(r, 150); });
      });
      /* O cabeçalho e o botão da Marie flutuam por cima do conteúdo: são medidos à parte, no topo e com a página rolada. */
      const soltos = estado.so ? [] : ['.top', '.sophia-fab'];
      const partes = [{ so: estado.so || null, esconder: soltos }];
      if (estado.nome === 'como abre') partes.push({ so: '.top', esconder: [] }, { so: '.top', esconder: [], rolar: 600 }, { so: '.sophia-fab', esconder: [] });
      for (const parte of partes) {
        /* O cabeçalho se esconde ao descer: desce um pouco mais e volta, para ele aparecer. */
        const rolado = await page.evaluate(async (y) => {
          const ir = async (v) => { scrollTo({ top: v, behavior: 'instant' }); await new Promise((r) => { setTimeout(r, 150); }); };
          if (y) await ir(y + 200);
          await ir(y);
          if (y && document.querySelector('.top').getBoundingClientRect().top < 0) throw new Error('O cabeçalho não apareceu com a página rolada.');
          return scrollY;
        }, parte.rolar || 0);
        const st = await page.addStyleTag({ content: parte.esconder.length ? `${parte.esconder.join(',')}{visibility:hidden!important}${parte.esconder.map((s) => s + ' *').join(',')}{visibility:hidden!important}` : '/**/' });
        const brutos = await page.evaluate(coletar, parte.so);
        const itens = brutos.filter((i) => !i.pseudo).concat(await page.evaluate(medirPseudos, brutos.filter((i) => i.pseudo)));
        itens.forEach((i) => i.caixas.forEach((c) => { c.y -= rolado; }));
        const sem = await page.addStyleTag({ content: CSS_SEM_LETRAS });
        const png = await page.screenshot({ fullPage: !parte.so });
        const res = await page.evaluate(comparar, { b64: png.toString('base64'), itens });
        medidos += res.length;
        res.filter((r) => r.contraste < r.minimo).forEach((r) => falhas.push({ pagina, tela: nome, estado: rolado ? 'menu com a página rolada' : estado.nome, ...r }));
        await sem.evaluate((e) => e.remove()); await st.evaluate((e) => e.remove());
      }
    }
    await page.close();
  }
  await ctx.close();
  return { falhas, medidos };
}

(async () => {
  const s = await servidor();
  const base = `http://127.0.0.1:${s.address().port}`;
  const browser = await chromium.launch();
  const fila = paginas(ROOT).flatMap((p) => TELAS.map((t) => [p, t]));
  if (!fila.length) { await browser.close(); s.close(); throw new Error(`Nenhuma página encontrada em ${ROOT}.`); }
  const total = fila.length; const falhas = []; let medidos = 0;
  try {
    await Promise.all(Array.from({ length: 4 }, async () => {
      for (let job = fila.shift(); job; job = fila.shift()) {
        const r = await conferir(browser, base, ...job);
        falhas.push(...r.falhas); medidos += r.medidos;
        if (!r.medidos) throw new Error(`Nenhum texto medido em ${job[0]} (${job[1].nome}): a verificação não enxergou a página.`);
      }
    }));
  } finally { await browser.close(); s.close(); }

  const unicas = [...new Map(falhas.map((f) => [[f.pagina, f.tela, f.onde, f.texto, f.letra, f.fundo].join('|'), f])).values()]
    .sort((a, b) => a.contraste - b.contraste);
  if (JSON_OUT) fs.writeFileSync(JSON_OUT, JSON.stringify(unicas, null, 2));
  console.log(`${medidos} textos medidos em ${total} telas.`);
  if (!unicas.length) { console.log('Tudo legível.'); return; }
  console.log(`\n${unicas.length} textos difíceis de ler:\n`);
  unicas.forEach((f) => console.log(`  ${f.contraste.toFixed(2)} (mínimo ${f.minimo})  ${f.pagina} · ${f.tela} · ${f.estado}\n      "${f.texto}"  em ${f.onde}\n      letra ${f.letra} sobre fundo ${f.fundo}`));
  console.log('\nComo corrigir: na regra que pinta o fundo, defina também a cor da letra.');
  process.exitCode = 1;
})().catch((e) => { console.error(e); process.exitCode = 2; });
