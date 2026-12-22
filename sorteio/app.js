{
const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const NET = { ig: 'Instagram', tt: 'TikTok' };
const KEY = 'nb-sorteio-v1';
const uid = () => Math.random().toString(36).slice(2, 10);
const fresh = () => ({ entries: [], diff: [], rule: '', own: 'usekaiaglow', name: 'Sorteio de Natal Kaia Glow', prize: 'Kit Medicube PDRN Pink, Fino Gen Luxe e Óleo Fino Premium Touch', subs: 2, lock: null, tries: 0, repeats: 0, hist: [] });
let S = fresh(), queue = [], undo = [], sel = new Set(), run = null, busy = false, page = 'p1';
try { S = { ...S, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* sem armazenamento */ }
let warned = false;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { if (!warned) { warned = true; say('Este navegador não está guardando os dados. Não feche a página antes de baixar o comprovante.', true); } } };
const say = (t, bad) => { $('msg').textContent = t; $('msg').className = 'small' + (bad ? ' bad' : ''); };
const show = h => Core.isHandle(h) ? '@' + h : h;
const net = () => $('nettt').checked ? 'tt' : 'ig';
const people = () => {
  const m = new Map(), own = Core.key(S.own);
  for (const e of S.entries) {
    if (own && Core.key(e.h) === own) continue;
    if (!m.has(e.p)) m.set(e.p, { p: e.p, ig: [], tt: [], tags: [] });
    const p = m.get(e.p); p[e.net].push(e.h); p.tags.push(...(e.tags || []));
  }
  for (const p of m.values()) { const self = new Set([...p.ig, ...p.tt].map(Core.key)), seen = new Set([own]); p.tags = p.tags.filter(t => { const k = Core.key(t); if (self.has(k) || seen.has(k)) return false; seen.add(k); return true; }); }
  return [...m.values()];
};
const byTag = () => S.rule === 'tags';
const playing = () => people().filter(p => !byTag() || p.tags.length);
const label = p => [...new Set([...p.ig, ...p.tt].map(show))].join(' / ');
const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;

let dl = null;
if (window.claude?.use) window.claude.use('downloads').then(d => { dl = d; }).catch(() => {});
async function saveFile(filename, data, type) {
  try {
    if (dl) await dl.save({ filename, data: new Blob([data], { type }) });
    else if (window.claude?.use) return say('Não foi possível baixar aqui. Use o botão de copiar.', true);
    else { const a = el('a', { href: URL.createObjectURL(new Blob([data], { type })), download: filename }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
  } catch { say('O download não foi concluído.', true); }
}
const copy = async t => { try { await navigator.clipboard.writeText(t); say('Copiado.'); } catch { say('Não foi possível copiar. Selecione o texto e copie manualmente.', true); } };

function go(id) {
  page = id;
  for (const s of ['p1', 'p2', 'p3', 'p4']) $(s).hidden = s !== id;
  document.querySelectorAll('nav button').forEach(b => b.dataset.go === id ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'));
  say(''); render();
}
document.querySelectorAll('nav button').forEach(b => b.onclick = () => { go(b.dataset.go); });

/* ---------- entrada de participantes ---------- */
function guard() { if (S.lock) { say('A lista está fechada. Reabra a lista na etapa Sortear para mudar participantes.', true); return true; } return false; }
const mark = () => { undo.push(JSON.stringify([S.entries, S.diff, S.repeats])); if (undo.length > 30) undo.shift(); };
function add(items, n) {
  const have = new Map(S.entries.filter(e => e.net === n).map(e => [Core.key(e.h), e]));
  let ok = 0, tags = 0, rep = 0;
  for (const it of items) {
    const h = Core.tidy(it.h), k = Core.key(h); if (!k) continue;
    let e = have.get(k), isNew = !e, got = 0;
    if (isNew) { e = { net: n, h, p: uid(), tags: [] }; have.set(k, e); S.entries.push(e); ok++; }
    e.tags ||= []; const seen = new Set(e.tags.map(Core.key));
    for (const t of it.tags) { const x = Core.key(t); if (!x || x === k) continue; if (seen.has(x)) { rep++; continue; } seen.add(x); e.tags.push(Core.tidy(t)); got++; }
    tags += got; if (!isNew && !it.tags.length) rep++;
  }
  S.repeats += rep; save(); render();
  const t = `${plural(ok, 'conta nova', 'contas novas')} do ${NET[n]} e ${plural(tags, 'amigo marcado', 'amigos marcados')}. ${plural(rep, 'repetição ignorada', 'repetições ignoradas')}.`; say(t); return t;
}
const addText = t => {
  if (guard()) return false;
  const items = Core.parseText(t);
  if (!items.length) { say('Não reconheci os nomes nesse texto. Use uma linha por pessoa: @participante: @amigo1 @amigo2', true); return false; }
  mark(); add(items, net()); return true;
};
$('addp').onclick = () => { if (addText($('paste').value)) $('paste').value = ''; };
$('listf').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (f) addText(await f.text()); };
$('netig').onchange = $('nettt').onchange = () => { $('ttnote').hidden = net() !== 'tt'; };
$('next1').onclick = () => go('p2'); $('next2').onclick = () => go('p3');
$('demo').onclick = () => {
  if (guard()) return;
  if (S.entries.length) return say('Limpe a lista na etapa Conferir antes de carregar o exemplo.', true);
  mark(); S.name = 'Sorteio de exemplo'; S.prize = 'Prêmio de exemplo';
  const ex = l => l.map(([h, ...tags]) => ({ h, tags }));
  add(ex([['exemplo.ana', 'amiga.um', 'amiga.dois', 'amiga.tres'], ['exemplo_bruno', 'amigo.um'], ['exemplo.carla', 'amiga.um', 'amigo.dois'], ['exemplo.diego', 'amigo.tres'], ['exemplo_elisa'], ['exemplo.fabio', 'amigo.um', 'amigo.dois'], ['exemplo.ana', 'amiga.um'], ['exemplo.gabi', 'amiga.dois'], ['exemplo.hugo', 'amigo.um']]), 'ig');
  add(ex([['exemplo.ana', 'amiga.quatro'], ['exemplobruno', 'amigo.cinco'], ['exemplo_igor', 'amigo.seis'], ['exemplo.julia', 'amiga.um', 'amiga.sete'], ['exemplo.kaue', 'amigo.oito'], ['exemplo.lara', 'amiga.nove']]), 'tt');
  say('Exemplo carregado. Limpe a lista na etapa Conferir antes do sorteio real.');
};

/* ---------- busca pela API oficial do Instagram ---------- */
const API = 'https://sorteio-comentarios.luandersonjesussantos063.workers.dev';
let igOn = false;
async function pede(path) {
  for (let i = 0; ; i++) {
    let r, b; try { r = await fetch(API + path); b = await r.json(); } catch { if (i < 3) { await new Promise(k => setTimeout(k, 2000)); continue; } throw Error('Sem resposta do conector. Verifique a internet.'); }
    if (r.ok) return b;
    if (r.status === 429 && i < 12 && igOn !== 'stop') { $('igst').textContent = 'O Instagram pediu uma pausa. Continuo em 30 segundos.'; await new Promise(k => setTimeout(k, 30000)); continue; }
    throw Error(b.erro || 'Falha na busca.');
  }
}
if (window.claude) $('igbox').hidden = true;
else pede('/status').then(s => { $('igst').textContent = s.conectado ? `Conectado a @${s.conta}` : 'Ainda não conectado. Falta o token do Instagram.'; $('igget').disabled = !s.conectado; }).catch(e => { $('igst').textContent = e.message; });
const igSync = () => { if (!window.claude) $('igbox').hidden = net() !== 'ig'; };
$('netig').addEventListener('change', igSync); $('nettt').addEventListener('change', igSync);
$('igstop').onclick = () => { igOn = 'stop'; };
$('igget').onclick = async () => {
  if (igOn || guard()) return;
  const code = /instagram\.com\/(?:[\w.]+\/)?(?:p|reels?|tv)\/([\w-]+)/.exec($('iglink').value)?.[1];
  if (!code) return say('Use o link que começa com instagram.com/p/ ou instagram.com/reel/. Links de “share” não funcionam: abra o post e copie o endereço.', true);
  igOn = true; $('igget').disabled = true; $('igstop').hidden = $('igbar').hidden = false; $('igbar').value = 0; say('');
  const all = new Map(), withRep = $('igrep').checked; let midia = '', total = null, after = '', nr = 0, more = 0, done = false;
  try {
    do {
      const r = await pede('/comentarios?' + new URLSearchParams(midia ? { midia, after } : { post: code }));
      midia = r.midia; total ??= r.total; const seen = all.size;
      for (const c of r.itens) { all.set(c.id, c); nr += c.r.length; if (c.rm) more++; if (withRep) for (const x of c.r) all.set(x.id, x); }
      const n = all.size + (withRep ? 0 : nr); $('igst').textContent = `${n}${total ? ' de ' + total : ''} comentários lidos`; if (total) $('igbar').value = Math.min(1, n / total);
      if (r.proximo && (r.proximo === after || (r.itens.length && all.size === seen))) break;
      after = r.proximo; if (!after) done = true;
    } while (after && igOn !== 'stop');
    const by = new Map(); let blank = 0;
    for (const c of all.values()) { if (!c.u) { blank++; continue; } if (!by.has(c.u)) by.set(c.u, { h: c.u, tags: [] }); by.get(c.u).tags.push(...Core.mentions(c.t)); }
    const n = all.size + (withRep ? 0 : nr), warn = [];
    if (!done) warn.push('A busca não chegou ao fim.');
    if (blank) warn.push(`${blank} vieram sem o nome de quem comentou.`);
    if (total && n < total * .97) warn.push(`Faltam ${total - n} do total informado pelo Instagram.`);
    if (withRep && more) warn.push(`${more} comentários têm mais de 50 respostas.`);
    if (!by.size) throw Error('Nenhum comentário com nome foi recebido. Confira a permissão de comentários no app da Meta.');
    mark(); const t = add([...by.values()], 'ig');
    say(`${t} Li ${n}${total ? ` de ${total}` : ''} comentários.${warn.length ? ' Atenção: ' + warn.join(' ') + ' Não feche a lista antes de resolver.' : ''}`, warn.length > 0);
  } catch (e) { say(e.message, true); }
  igOn = false; $('igget').disabled = false; $('igstop').hidden = $('igbar').hidden = true;
};

/* ---------- leitura de imagens e vídeo ---------- */
let worker = null, namer = null, missed = 0;
async function getWorker() {
  if (namer) return worker;
  $('progt').textContent = 'Carregando o leitor (cerca de 10 MB, só na primeira vez)';
  const get = async (u, how) => { const r = await fetch(u); if (!r.ok) throw Error(u); return r[how](); };
  const [core, wk, por, eng] = await Promise.all([get('ocr/core.js', 'text'), get('ocr/worker.min.js', 'text'), get('ocr/por.json', 'json'), get('ocr/eng.json', 'json')]);
  if (!window.Tesseract) await new Promise((ok, no) => document.head.append(el('script', { src: 'ocr/tesseract.min.js', onload: ok, onerror: () => no(Error('script')) })));
  // cada idioma vai embutido no próprio worker: nada é buscado fora desta página
  const make = (lang, b64) => {
    const shim = `const _f=self.fetch;self.fetch=(u,o)=>/traineddata/.test(String(u))?Promise.resolve(new Response(Uint8Array.from(atob("${b64}"),c=>c.charCodeAt(0)))):_f(u,o);`;
    const url = URL.createObjectURL(new Blob([shim, '\n;', core, '\n;', wk], { type: 'text/javascript' }));
    return Promise.race([window.Tesseract.createWorker(lang, 1, { workerPath: url, workerBlobURL: false, langPath: 'local', cacheMethod: 'none', errorHandler: e => console.error(e) }), new Promise((_, no) => setTimeout(() => no(Error('tempo')), 90000))]);
  };
  worker = await make('por', por.por);
  await worker.setParameters({ tessedit_pageseg_mode: '6' });
  const nm = await make('eng', eng.eng);
  await nm.setParameters({ tessedit_pageseg_mode: '7', tessedit_char_whitelist: 'abcdefghijklmnopqrstuvwxyz0123456789._' });
  namer = nm;
  return worker;
}
function prep(src, w, h) {
  const W = Math.min(1500, Math.max(1100, w)), H = Math.round(h * W / w);
  const c = el('canvas', { width: W, height: H }), x = c.getContext('2d', { willReadFrequently: true });
  x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, W, H);
  const col = el('canvas', { width: W, height: H }); col.getContext('2d', { willReadFrequently: true }).drawImage(c, 0, 0);
  const im = x.getImageData(0, 0, W, H), d = im.data; let sum = 0;
  for (let i = 0; i < d.length; i += 4) { const g = (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8; d[i] = g; sum += g; }
  const inv = sum / (d.length / 4) < 115;
  for (let i = 0; i < d.length; i += 4) { const g = inv ? 255 - d[i] : d[i]; d[i] = d[i + 1] = d[i + 2] = g; }
  x.putImageData(im, 0, 0); return [c, col];
}
function crop(c, r) {
  const p = 10, x = Math.max(0, r.x0 - p), y = Math.max(0, r.y0 - p), w = Math.min(c.width - x, r.x1 - r.x0 + 2 * p), h = r.y1 - r.y0 + 2 * p;
  const o = el('canvas', { width: Math.round(w / 1.6), height: Math.round(h / 1.6) }); o.getContext('2d').drawImage(c, x, y, w, h, 0, 0, o.width, o.height);
  return o.toDataURL('image/jpeg', .6);
}
// recorta só o nome (do tempo "2 h" para a esquerda até a foto) e lê duas vezes, em tamanhos diferentes
async function readName(c, l) {
  const tx = Core.timeX(l); if (!tx) return null;
  const sy = l.words.flatMap(w => w.symbols), mid = a => a.sort((p, q) => p - q)[a.length >> 1];
  const hs = sy.filter(z => /[aceomnrsuvxwz]/.test(z.text)).map(z => z.y1 - z.y0), xh = hs.length ? mid(hs) : (l.y1 - l.y0) * .5;
  const bs = sy.filter(z => /[a-fhik-or-xz0-9]/i.test(z.text)).map(z => z.y1), base = bs.length ? mid(bs) : l.y1;
  const y = Math.max(0, Math.round(base - xh * 1.75)), H = Math.min(c.height - y, Math.round(xh * 2.45)), x0 = Math.round(c.width * .08), W = Math.round(tx - 2 - x0);
  if (W < xh * 2 || H < 8) return null;
  const d = c.getContext('2d', { willReadFrequently: true }).getImageData(x0, y, W, H).data, sample = [];
  for (let i = 0; i < d.length; i += 52) sample.push(d[i]);
  const bg = mid(sample), ink = x => { for (let r = 0; r < H; r++) if (d[(r * W + x) * 4] < bg - 60) return true; return false; };
  const parts = []; let end = -1, blank = 0; // trechos com tinta, da direita para a esquerda
  for (let x = W - 1; x >= -1; x--) {
    if (x >= 0 && ink(x)) { if (end < 0) end = x; blank = 0; }
    else if (end >= 0 && (++blank > xh * .42 || x < 0)) { parts.push([x + blank, end]); end = -1; blank = 0; if (parts.length > 2) break; }
  }
  if (!parts.length) return null;
  let p = parts[0]; const nx = parts[1];
  if (nx && p[1] - p[0] < xh * 2.4 && p[0] - nx[1] < xh * 1.2) p = nx; // selo de verificado
  const left = parts[parts.indexOf(p) + 1];
  if (left && p[0] - left[1] < xh * .9) return { multi: true }; // há outra palavra antes: é texto do comentário, não nome
  if (p[1] - p[0] < xh) return null;
  const read = async h => {
    const w = p[1] - p[0] + 1, k = h / H, o = el('canvas', { width: Math.round(w * k) + 40, height: h + 30 }), g = o.getContext('2d');
    g.fillStyle = `rgb(${bg},${bg},${bg})`; g.fillRect(0, 0, o.width, o.height); g.imageSmoothingQuality = 'high'; g.drawImage(c, x0 + p[0], y, w, H, 20, 15, w * k, h);
    return (await namer.recognize(o)).data.text.replace(/\s/g, '').toLowerCase();
  };
  const one = await read(60), two = await read(88);
  return { text: one, agree: one === two, x0: x0 + p[0], x1: x0 + p[1] };
}
// o primeiro leitor acerta os "_"; o segundo acerta melhor os números no fim do nome
function pickTag(one, two) {
  const thin = one.replace(/[il1](?=[0-9])/, ''); if (thin !== one && thin.replace(/_/g, '') === two.replace(/_/g, '')) return thin;
  const tail = /[0-9][0-9_.]*$/.exec(two); if (!tail) return one;
  const n = tail[0].length, cand = one.slice(0, -n) + tail[0], flat = z => z.replace(/[il|]/g, '1').replace(/o/g, '0').replace(/s/g, '5');
  return one.length === two.length && flat(one) === flat(two) ? cand : one;
}
// amigos marcados aparecem em azul nos dois apps: isola só o azul do comentário e lê
async function readTags(c, col, r, n) {
  const x0 = Math.max(0, Math.round(r.x0 - 6)), W = Math.round(col.width * .9) - x0, y0 = Math.round(r.y1 + 1), H = Math.min(col.height, Math.round(r.end)) - y0;
  if (W < 20 || H < 12) return [];
  const d = col.getContext('2d', { willReadFrequently: true }).getImageData(x0, y0, W, H).data, blue = (x, y) => { const i = (y * W + x) * 4; return Math.min(d[i + 2] - d[i], (d[i + 2] - d[i + 1]) * 1.6); };
  const gr = c.getContext('2d', { willReadFrequently: true }).getImageData(x0, y0, W, H).data, hist = new Uint32Array(256);
  for (let i = 0; i < gr.length; i += 4) hist[gr[i]]++;
  const bg = hist.indexOf(Math.max(...hist)), rows = []; let s = -1;
  for (let y = 0; y <= H; y++) { let c = 0; if (y < H) for (let x = 0; x < W; x++) if (blue(x, y) > 45) c++; if (c > 1 && s < 0) s = y; else if (c <= 1 && s >= 0) { if (y - s > 11) rows.push([s, y]); s = -1; } }
  const out = [];
  for (let [a, b] of rows) {
    a = Math.max(0, a - 2); b = Math.min(H, b + 2);
    let l = W, q = 0, top = 1; for (let y = a; y < b; y++) for (let x = 0; x < W; x++) { const v = blue(x, y); if (v > 45) { l = Math.min(l, x); q = Math.max(q, x); top = Math.max(top, v); } }
    l = Math.max(0, l - 2); q = Math.min(W - 1, q + 2);
    const h = b - a, w = q - l + 1; if (w < h) continue; // emoji azul isolado
    // cada marcação começa por um "@". Contorna a forma dele, apaga e lê só o resto.
    const near = new Uint8Array(w * h), val = new Uint8Array(w * h).fill(255); let dark = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (blue(l + x, a + y) > 45) for (let j = -3; j < 4; j++) for (let i = -3; i < 4; i++) if (x + i >= 0 && x + i < w && y + j >= 0 && y + j < h) near[(y + j) * w + x + i] = 1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (near[y * w + x]) dark = Math.max(dark, bg - gr[((a + y) * W + l + x) * 4]);
    if (dark < 40) continue;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (near[y * w + x]) val[y * w + x] = 255 - 255 * Math.max(0, Math.min(1, (bg - gr[((a + y) * W + l + x) * 4]) / (dark * .9)));
    const on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && val[y * w + x] < 150;
    const gap = new Uint8Array(w + 1).fill(1); for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) if (on(x, y)) { gap[x] = 0; break; }
    const shape = x => { // forma ligada ao primeiro ponto com tinta na coluna x
      let y = 0; while (y < h && !on(x, y)) y++; const seen = new Set([y * w + x]), todo = [[x, y]], q = { x0: x, x1: x, y0: y, y1: y, seen };
      while (todo.length) { const [px, py] = todo.pop(); q.x0 = Math.min(q.x0, px); q.x1 = Math.max(q.x1, px); q.y0 = Math.min(q.y0, py); q.y1 = Math.max(q.y1, py);
        for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const k = (py + j) * w + px + i; if (on(px + i, py + j) && !seen.has(k)) { seen.add(k); todo.push([px + i, py + j]); } } }
      return q;
    };
    const wd = q => q.x1 - q.x0 + 1, ht = q => q.y1 - q.y0 + 1, x1st = gap.indexOf(0), ref = shape(Math.max(0, x1st)), hasAt = ht(ref) > h * .62 && wd(ref) > ht(ref) * .7 && wd(ref) < ht(ref) * 1.35, ats = hasAt ? [ref] : [];
    if (hasAt) for (let x = ref.x1 + 2, run = 0; x < w; x++) { if (gap[x]) { run++; continue; } if (run > h * .13) { const q = shape(x); if (Math.abs(q.y0 - ref.y0) < 3 && Math.abs(q.y1 - ref.y1) < 3 && Math.abs(wd(q) - wd(ref)) < 5) ats.push(q); } run = 0; }
    const wipe = (x, y) => ats.some(q => { if (x < q.x0 - 1 || x > q.x1 + 1) return false; if (y <= q.y1 && (x < q.x1 - wd(q) * .2 || y < q.y1 - ht(q) * .28)) return true; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (q.seen.has((y + j) * w + x + i)) return true; return false; });
    const m = el('canvas', { width: w, height: h }), g = m.getContext('2d'), im = g.createImageData(w, h), col1 = new Uint8Array(w);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, z = wipe(x, y); if (!z && on(x, y)) col1[x] = 1; im.data[i] = im.data[i + 1] = im.data[i + 2] = z ? 255 : val[y * w + x]; im.data[i + 3] = 255; }
    g.putImageData(im, 0, 0);
    const parts = (ats.length ? ats : [null]).map((q, i) => { let p = q ? q.x0 : 0, e = (ats[i + 1]?.x0 ?? w) - 1; while (p < e && !col1[p]) p++; while (e > p && !col1[e]) e--; return [p, e]; });
    const at = hasAt, cutoff = !r.closed;
    for (const [fx, fe] of parts) {
      const fw = fe - fx + 1, box = { y0: y0 + a, y1: y0 + b, x1: x0 + l + fe }; if (fw < h * .4) continue;
      const read = async (wk, k) => { const o = el('canvas', { width: Math.round(fw * k / h) + 40, height: k + 30 }), z = o.getContext('2d'); z.fillStyle = '#fff'; z.fillRect(0, 0, o.width, o.height); z.imageSmoothingQuality = 'high'; z.drawImage(m, fx, 0, fw, h, 20, 15, fw * k / h, k); return (await wk.recognize(o)).data; };
      if (n === 'ig') {
        const fix = t => t.toLowerCase().replace(/[^a-z0-9._]/g, '').replace(/^\.+|\.+$/g, '');
        const one = fix((await read(namer, 64)).text), two = fix((await read(worker, 64)).text);
        const t = pickTag(one, two); if (t.length > 1) out.push({ text: t, sure: at && !cutoff && Core.dist(Core.loose(one), Core.loose(two)) < 3, ...box });
      } else {
        const v = await read(worker, 64), t = Core.clean(v.text); if (t.length > 1) out.push({ text: t, sure: at && !cutoff && v.confidence > 60, ...box });
      }
    }
  }
  return out;
}
async function readImage(src, w, h, n) {
  // prints muito compridos são lidos em partes com sobreposição
  const step = Math.round(w * 2.4), over = Math.round(w * .3);
  for (let y = 0; y < h; y += step - over) {
    const ph = Math.min(step, h - y); let s = src;
    if (h > step) { s = el('canvas', { width: w, height: ph }); s.getContext('2d').drawImage(src, 0, y, w, ph, 0, 0, w, ph); }
    const [c, col] = prep(s, w, ph);
    const { data } = await (await getWorker()).recognize(c, {}, { blocks: true, text: false });
    const lines = (data.blocks || []).flatMap(b => b.paragraphs).flatMap(p => p.lines).map(l => ({ y0: l.bbox.y0, y1: l.bbox.y1, words: l.words.map(a => ({ text: a.text, conf: a.confidence, x0: a.bbox.x0, x1: a.bbox.x1, symbols: a.symbols.map(z => ({ text: z.text, x0: z.bbox.x0, x1: z.bbox.x1, y0: z.bbox.y0, y1: z.bbox.y1 })) })) }));
    if (n === 'ig') for (const l of lines) if (!Core.isAction(l)) l.name = await readName(c, l);
    const found = Core.parseScreen(lines, n, c.width);
    if (src instanceof ImageBitmap) missed += Math.max(0, lines.filter(Core.isAction).length - lines.filter(Core.isOwner).length - found.length - 1);
    for (const r of found) {
      const tags = await readTags(c, col, r, n);
      const pic = crop(col, { x0: r.x0, y0: r.y0, x1: Math.max(r.x1, ...tags.map(t => t.x1)), y1: Math.max(r.y1, ...tags.map(t => t.y1)) });
      for (const t of tags.length ? tags : [{ text: '', sure: r.closed }]) {
        const conf = r.conf, weak = r.weak || !t.sure, id = `${n}|${Core.key(r.text)}|${Core.key(t.text)}`, old = queue.find(q => q.k === id);
        if (old) { old.seen++; old.vid = old.vid && !(src instanceof ImageBitmap); if (conf > old.conf) { old.conf = conf; old.img = pic; } old.weak = old.weak && weak; }
        else queue.push({ id: uid(), k: id, net: n, text: r.text, tag: t.text, conf, weak, seen: 1, vid: !(src instanceof ImageBitmap), img: pic });
      }
    }
    if (y + ph >= h || busy === 'stop') break;
  }
}
const once = (t, ok) => new Promise((res, rej) => { const T = setTimeout(() => rej(Error('tempo')), 15000); t.addEventListener(ok, () => { clearTimeout(T); res(); }, { once: true }); t.addEventListener('error', () => { clearTimeout(T); rej(Error('mídia')); }, { once: true }); });
async function readVideo(f, n, tick) {
  const v = el('video', { muted: true, playsInline: true, preload: 'auto' }), url = URL.createObjectURL(f);
  try {
    const ready = once(v, 'loadeddata'); v.src = url; v.load(); await ready;
    if (!isFinite(v.duration)) { const k = once(v, 'seeked'); v.currentTime = 1e7; await k; }
    const dur = isFinite(v.duration) ? v.duration : v.currentTime, gap = Math.max(.7, dur / 400);
    let last = null; const t = el('canvas', { width: 24, height: 48 }), tx = t.getContext('2d', { willReadFrequently: true });
    for (let s = 0; s < dur && busy !== 'stop'; s += gap) {
      const k = once(v, 'seeked'); v.currentTime = Math.min(s + .01, dur - .01); await k;
      tick(s / dur, `Lendo o vídeo: ${Math.round(s)} de ${Math.round(dur)} segundos`);
      tx.drawImage(v, 0, 0, 24, 48); const d = tx.getImageData(0, 0, 24, 48).data;
      let diff = 99; if (last) { diff = 0; for (let i = 0; i < d.length; i += 4) diff += Math.abs(d[i] - last[i]); diff /= d.length / 4; }
      if (diff < .6) continue; last = d;
      await readImage(v, v.videoWidth, v.videoHeight, n);
    }
    return gap > 1.2;
  } finally { URL.revokeObjectURL(url); v.removeAttribute('src'); }
}
$('stop').onclick = () => { busy = 'stop'; $('progt').textContent = 'Parando'; };
$('media').onchange = async e => {
  const files = [...e.target.files]; e.target.value = '';
  if (!files.length || busy || guard()) return;
  const n = net(), fails = []; let long = false, wl = null; busy = true; missed = 0; $('media').disabled = true; $('prog').hidden = false; say('');
  try { wl = await navigator.wakeLock?.request('screen'); } catch { /* opcional */ }
  try {
    await getWorker();
    for (let i = 0; i < files.length && busy !== 'stop'; i++) {
      const f = files[i], tick = (p, t) => { $('bar').value = (i + p) / files.length; $('progt').textContent = `${t}. ${plural(queue.length, 'comentário lido', 'comentários lidos')}`; };
      tick(0, `Lendo arquivo ${i + 1} de ${files.length}`);
      try {
        if (f.type.startsWith('video') || /\.(mp4|mov|webm)$/i.test(f.name)) long = await readVideo(f, n, tick) || long;
        else { const b = await createImageBitmap(f); await readImage(b, b.width, b.height, n); b.close(); }
      } catch (err) { console.error(err); fails.push(f.name); }
    }
    const got = queue.filter(q => q.net === n).length; showSafe = false;
    say(fails.length ? `Não consegui ler: ${fails.join(', ')}. Tente prints em PNG ou JPG, ou vídeo MP4.` : !got ? `Nenhum nome encontrado. Confira se a rede escolhida é mesmo o ${NET[n]} e se os comentários aparecem inteiros.` : long ? 'O vídeo é longo e alguns trechos podem ter ficado de fora. Divida em gravações de até 4 minutos.' : 'Leitura concluída. Revise os nomes abaixo.', fails.length || !got || long);
    if (missed && !fails.length) say(`Leitura concluída, mas cerca de ${plural(missed, 'comentário ficou', 'comentários ficaram')} sem nome lido. Compare com os prints e complete colando o @.`, true);
  } catch (err) { console.error(err); say('O leitor não carregou. Verifique a internet e tente de novo, ou cole a lista.', true); }
  wl?.release?.(); busy = false; $('media').disabled = false; $('prog').hidden = true;
  const n0 = queue.length;
  queue = queue.filter(q => !(q.vid && q.seen === 1 && queue.some(o => o !== q && o.net === q.net && o.seen > 2 && Core.dist(bare(o.text), bare(q.text)) < 3 && (!q.tag ? bare(o.text) !== bare(q.text) : o.tag && (q.weak || o.k !== q.k && bare(o.text) !== bare(q.text)) && Core.dist(bare(o.tag), bare(q.tag)) <= bare(o.tag).length / 3))));
  if (n0 > queue.length) $('msg').append(` ${plural(n0 - queue.length, 'leitura borrada de vídeo foi descartada', 'leituras borradas de vídeo foram descartadas')} por repetir outra nítida.`);
  for (const q of queue) if (q.vid && q.seen < 2) q.weak = true;
  for (const q of queue) if (q.ok === undefined) q.ok = q.conf >= 80 && !q.weak;
  drawQueue(true);
};
const bare = s => Core.key(s);
function near(q) {
  for (const o of queue) {
    if (o === q || o.net !== q.net) continue;
    const a = bare(q.text), b = bare(o.text);
    if (a !== b) { if (Core.loose(a) === Core.loose(b)) return { o, what: o.text }; if (a.length > 4 && Math.abs(a.length - b.length) < 2 && Core.dist(a, b) < 2) return { o, what: o.text }; }
    else if (q.tag && o.tag) { const x = bare(q.tag), y = bare(o.tag); if (x !== y && x.length > 3 && Math.abs(x.length - y.length) < 3 && Core.dist(x, y) < (x.length > 7 ? 3 : 2)) return { o, what: o.tag }; }
  }
  return null;
}
let showSafe = false;
function drawQueue(fix) {
  // comentário sem marcação só interessa se a pessoa não tiver outro com marcação
  const tagged = new Set(queue.filter(q => q.tag).map(q => q.net + bare(q.text))); queue = queue.filter(q => q.tag || !tagged.has(q.net + bare(q.text)));
  $('revbox').hidden = !queue.length; if (!queue.length) return;
  if (fix) for (const q of queue) { const m = near(q); q.like = m ? m.what : ''; if (m && (q.seen < m.o.seen || (q.seen === m.o.seen && q.conf <= m.o.conf))) q.ok = false; q.risk = !q.ok || !!m; }
  const risk = queue.filter(q => q.risk), safe = queue.filter(q => !q.risk); sum();
  const row = q => {
    const c = el('input', { type: 'checkbox', checked: q.ok, onchange: () => { q.ok = c.checked; sum(); } }); c.setAttribute('aria-label', 'Incluir ' + q.text);
    const box = (k, name, ph) => { const t = el('input', { value: q[k], placeholder: ph, autocapitalize: 'none', spellcheck: false, oninput: () => { q[k] = t.value; q.ok = c.checked = true; sum(); } }); return el('label', { className: 'f small' }, name, t); };
    const x = el('button', { className: 'x', textContent: '×', onclick: () => { queue = queue.filter(o => o !== q); drawQueue(); } }); x.setAttribute('aria-label', 'Descartar leitura de ' + q.text);
    const why = q.like ? `${NET[q.net]}. Muito parecido com “${q.like}”: pode ser erro de leitura` : q.risk ? `${NET[q.net]}. Leitura incerta: compare com a imagem` : NET[q.net];
    return el('div', { className: 'rv' }, c, el('div', { className: 'pairin' }, box('text', 'Quem comentou', ''), box('tag', 'Amigo marcado', 'nenhum')), x, el('img', { src: q.img, alt: 'Trecho do print' }), el('small', { textContent: why, className: q.risk ? 'bad' : 'soft' }));
  };
  $('rev').replaceChildren(...risk.map(row), ...(safe.length ? [el('button', { textContent: showSafe ? 'Esconder leituras seguras' : `Mostrar ${plural(safe.length, 'leitura segura', 'leituras seguras')}`, style: 'margin-top:14px', onclick: () => { showSafe = !showSafe; drawQueue(); } })] : []), ...(showSafe ? safe.map(row) : []));
}
const sum = () => { const n = queue.filter(q => q.ok).length, r = queue.filter(q => q.risk).length; $('revsum').textContent = `${n} de ${queue.length} leituras marcadas. ${r ? `${plural(r, 'precisa', 'precisam')} da sua conferência e ${r === 1 ? 'aparece' : 'aparecem'} abaixo.` : 'Nenhuma dúvida encontrada.'}`; $('revadd').disabled = !n; };
$('revall').onclick = () => { queue.forEach(q => { q.ok = true; }); drawQueue(); };
$('revclr').onclick = () => { queue = []; drawQueue(); say('Leitura descartada.'); };
$('revadd').onclick = () => {
  if (guard()) return; mark(); const ok = queue.filter(q => q.ok), left = queue.filter(q => !q.ok), msg = [];
  for (const n of ['ig', 'tt']) { const l = ok.filter(q => q.net === n).map(q => ({ h: q.text, tags: q.tag.trim() ? [q.tag] : [] })); if (l.length) msg.push(add(l, n)); }
  queue = left; drawQueue(); say(msg.join(' ') + (left.length ? ` Faltam ${left.length} para revisar.` : ''));
};

/* ---------- conferência ---------- */
function pairs() {
  const tt = new Map(); for (const e of S.entries) if (e.net === 'tt') { const k = Core.loose(e.h); if (k.length > 2) (tt.get(k) || tt.set(k, []).get(k)).push(e); }
  const out = [], skip = new Set(S.diff);
  for (const a of S.entries) if (a.net === 'ig') for (const b of tt.get(Core.loose(a.h)) || []) { const id = Core.key(a.h) + '|' + Core.key(b.h); if (a.p !== b.p && !skip.has(id)) out.push({ a, b, id, same: Core.key(a.h) === Core.key(b.h) }); }
  return out;
}
const merge = ps => { const [to, ...rest] = ps; S.entries.forEach(e => { if (rest.includes(e.p)) e.p = to; }); };
const change = f => { if (guard()) return; mark(); f(); sel.clear(); save(); render(); };
$('allsame').onclick = () => change(() => pairs().filter(x => x.same).forEach(x => merge([x.a.p, x.b.p])));
$('join').onclick = () => change(() => merge([...sel]));
$('undo').onclick = () => { if (guard() || !undo.length) return; [S.entries, S.diff, S.repeats] = JSON.parse(undo.pop()); sel.clear(); save(); render(); };
$('wipe').onclick = () => { change(() => { S.entries = []; S.diff = []; S.repeats = 0; }); if (!S.lock) say('Lista apagada. Toque em Desfazer para recuperar.'); };
$('q').oninput = () => drawPeople();
for (const [id, v] of [['rtag', 'tags'], ['rone', 'person']]) $(id).onchange = () => { if (guard()) { ruleUI(); return; } S.rule = v; save(); render(); };
$('own').oninput = () => { if (guard()) { ruleUI(); return; } S.own = $('own').value; save(); head(); drawPeople(); };
function ruleUI() { $('rtag').checked = S.rule === 'tags'; $('rone').checked = S.rule === 'person'; if (document.activeElement !== $('own')) $('own').value = S.own; $('peoplet').textContent = byTag() ? 'Abra as chances de cada pessoa e toque em um amigo para anular a marcação (perfil falso, comercial ou famoso).' : ''; }
let lim = 200;
function drawPeople() {
  const q = Core.key($('q').value), all = people().map(p => ({ ...p, l: label(p) })).filter(p => !q || p.l.toLowerCase().includes(q)).sort((a, b) => a.l.localeCompare(b.l));
  $('join').disabled = sel.size < 2 || !!S.lock; $('undo').disabled = !undo.length || !!S.lock; $('wipe').disabled = !S.entries.length || !!S.lock;
  $('people').replaceChildren(...all.slice(0, lim).map(p => {
    const c = el('input', { type: 'checkbox', checked: sel.has(p.p), disabled: !!S.lock, onchange: () => { c.checked ? sel.add(p.p) : sel.delete(p.p); $('join').disabled = sel.size < 2; } }); c.setAttribute('aria-label', 'Marcar ' + p.l);
    const s = el('span'); for (const n of ['ig', 'tt']) for (const h of p[n]) s.append(el('span', { textContent: show(h) }), el('i', { textContent: NET[n] + ' ' }), ' ');
    const x = el('button', { className: 'x', textContent: '×', disabled: !!S.lock, onclick: () => change(() => { S.entries = S.entries.filter(e => e.p !== p.p); }) }); x.setAttribute('aria-label', 'Remover ' + p.l);
    if (byTag()) {
      const d = el('details', {}, el('summary', { textContent: p.tags.length ? plural(p.tags.length, 'chance', 'chances') : 'Fora do sorteio: não marcou amigo', className: p.tags.length ? '' : 'bad' }));
      for (const t of p.tags) { const b = el('button', { className: 'tag', textContent: show(t) + ' ×', disabled: !!S.lock, onclick: () => change(() => S.entries.forEach(e => { if (e.p === p.p) e.tags = e.tags.filter(z => Core.key(z) !== Core.key(t)); })) }); b.setAttribute('aria-label', `Anular marcação de ${show(t)}`); d.append(b); }
      s.append(d);
    }
    return el('div', { className: 'pp' }, c, s, x);
  }), ...(all.length > lim ? [el('button', { textContent: `Mostrar mais ${Math.min(200, all.length - lim)}`, onclick: () => { lim += 200; drawPeople(); } })] : []), ...(all.length ? [] : [el('p', { className: 'soft', textContent: q ? 'Ninguém encontrado.' : 'Ainda não há participantes. Comece pela etapa Coletar.' })]));
}
function drawPairs() {
  const l = pairs(); $('pairs').hidden = !l.length; if (!l.length) return;
  $('pairt').textContent = `${plural(l.length, 'par para decidir', 'pares para decidir')}. O mesmo @ não garante que seja a mesma pessoa: confira o perfil em caso de dúvida.`;
  $('allsame').disabled = !l.some(x => x.same) || !!S.lock;
  $('pairl').replaceChildren(...l.slice(0, 60).map(x => el('div', { className: 'pair' }, el('span', { textContent: `${show(x.a.h)} no Instagram e ${show(x.b.h)} no TikTok` }), el('div', { className: 'row' }, el('button', { textContent: 'Mesma pessoa', onclick: () => change(() => merge([x.a.p, x.b.p])) }), el('button', { textContent: 'Pessoas diferentes', onclick: () => change(() => S.diff.push(x.id)) })))));
}

/* ---------- sorteio ---------- */
for (let i = 1; i <= 5; i++) { const inp = el('input', { id: 'lp' + i, inputMode: 'numeric', maxLength: 6, placeholder: '00000' }); $('lots').append(el('label', { className: 'f', htmlFor: 'lp' + i }, `${i}º prêmio`, inp)); }
for (const k of ['name', 'prize']) $(k).oninput = e => { S[k] = e.target.value; save(); check(); head(); };
$('subs').oninput = () => { S.subs = Math.max(0, Math.min(20, parseInt($('subs').value, 10) || 0)); save(); check(); };
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
function problem() {
  if (!S.rule) return 'Escolha a regra das chances na etapa Conferir.';
  const n = playing().length;
  if (n < 2) return 'É preciso ter pelo menos 2 participantes com chance.';
  if (queue.length) return `Há ${plural(queue.length, 'nome lido', 'nomes lidos')} sem revisão na etapa Coletar. Adicione ou descarte.`;
  const p = pairs().length; if (p) return `Decida ${plural(p, 'par', 'pares')} na etapa Conferir: mesma pessoa ou pessoas diferentes?`;
  if (!Core.clean(S.name) || !Core.clean(S.prize)) return 'Preencha o nome do sorteio e o prêmio.';
  if (S.subs + 1 > n) return 'Há mais suplentes do que participantes.';
  return '';
}
const check = () => { const p = problem(); $('block').textContent = p; $('lock').disabled = !!p; };
$('lock').onclick = async () => {
  if (problem()) return check();
  const lines = Core.canon(playing(), byTag());
  S.lock = { rule: S.rule, people: playing().length, lines, code: await Core.listCode(lines), at: new Date().toISOString(), day: today() }; run = null; save(); render();
};
$('reopen').onclick = () => { if (run?.spin) return; S.lock = null; run = null; save(); render(); say('Lista reaberta. Ao fechar de novo, um novo código será gerado se algo mudar.'); };
const lineName = i => { const [, a, b] = S.lock.lines[i - 1].split('\t'); return [...new Set([a, b].filter(Boolean).join(',').split(',').map(show))].join(' / '); };
const lineNets = i => { const [, a, b] = S.lock.lines[i - 1].split('\t'); return [a && 'Instagram', b && 'TikTok'].filter(Boolean).join(' e '); };
const sizeOf = () => plural(S.lock.people ?? S.lock.lines.length, 'participante', 'participantes') + (S.lock.rule === 'tags' ? ` e ${plural(S.lock.lines.length, 'chance', 'chances')}` : '');
$('cpc').onclick = () => copy(`Lista fechada: ${S.name}\n${sizeOf()}\nCódigo SHA-256: ${S.lock.code}`);
$('dll').onclick = () => saveFile('lista-sorteio.csv', '\uFEFF' + [S.lock.rule === 'tags' ? 'chance;instagram;tiktok;amigo_marcado' : 'numero;instagram;tiktok', ...S.lock.lines.map(l => l.split('\t').map(c => /^[=+\-@]/.test(c) ? "'" + c : c).map(c => `"${c.replace(/"/g, '""')}"`).join(';'))].join('\n'), 'text/csv');
$('mlf').onchange = $('mrand').onchange = () => { $('lot').hidden = !$('mlf').checked; };

const cv = $('cv'), TAU = Math.PI * 2; let ang = 0, order = [];
function drawWheel() {
  const x = cv.getContext('2d'), n = order.length, R = 590, st = TAU / n; x.clearRect(0, 0, 1200, 1200); x.save(); x.translate(600, 600);
  const cols = ['#1557d6', '#ffffff', '#ff7a1a', '#0f3f9e'], ink = ['#fff', '#0b1526', '#0b1526', '#fff'];
  order.forEach((p, i) => {
    const c = i === n - 1 && n % 4 === 1 ? 2 : i % 4; x.fillStyle = cols[c]; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, R, i * st, (i + 1) * st + (n < 300 ? .001 : 0)); x.fill();
    if (n <= 90) { x.save(); x.rotate((i + .5) * st); x.fillStyle = ink[c]; x.textAlign = 'right'; x.textBaseline = 'middle'; x.font = `700 ${Math.min(38, Math.max(15, 560 * st * .72))}px "Red Hat Text",sans-serif`; let t = lineName(p); if (t.length > 20) t = t.slice(0, 19) + '…'; x.fillText(t, R - 22, 0, 380); x.restore(); }
  });
  x.restore(); x.lineWidth = 12; x.strokeStyle = '#fff'; x.beginPath(); x.arc(600, 600, R, 0, TAU); x.stroke();
}
const at = a => order[Math.floor((((-Math.PI / 2 - a) % TAU + TAU) % TAU) / (TAU / order.length)) % order.length];
const turn = a => { ang = a; cv.style.transform = `rotate(${a}rad)`; };
function spinTo(p) {
  const st = TAU / order.length, rnd = crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32, goal = -Math.PI / 2 - (order.indexOf(p) + .2 + .6 * rnd) * st;
  const from = ang, to = goal + TAU * (Math.ceil((from - goal) / TAU) + 7), ms = 7500;
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) { turn(to); return Promise.resolve(); }
  return new Promise(res => { let t0 = null; const f = t => { t0 ??= t; const k = Math.min(1, (t - t0) / ms); turn(from + (to - from) * (1 - (1 - k) ** 4)); $('now').textContent = lineName(at(ang)); k < 1 ? requestAnimationFrame(f) : res(); }; requestAnimationFrame(f); });
}
function seedNow() {
  if ($('mrand').checked) return { seed: [...crypto.getRandomValues(new Uint8Array(32))].map(b => b.toString(16).padStart(2, '0')).join(''), how: 'Aleatório gerado no aparelho' };
  const c = $('conc').value.trim(), d = $('cdate').value, pr = [1, 2, 3, 4, 5].map(i => $('lp' + i).value.trim());
  if (!/^\d{3,6}$/.test(c) || !d) throw Error('Informe o concurso e a data da extração.');
  if (pr.some(p => !/^\d{5,6}$/.test(p))) throw Error('Digite os cinco prêmios com 5 ou 6 algarismos, incluindo os zeros à esquerda.');
  if (d < S.lock.day) throw Error('Essa extração é anterior ao fechamento da lista. Use uma extração feita depois.');
  if (d > today()) throw Error('Essa extração ainda não aconteceu.');
  return { seed: ['LF', c, ...pr].join('|'), how: `Loteria Federal, concurso ${c}, extração de ${d.split('-').reverse().join('/')}, prêmios ${pr.join(', ')}` };
}
$('spin').onclick = async () => {
  if (run?.spin || (run && run.shown >= run.rec.sorteados.length)) return;
  if (!run) {
    let s; try { s = seedNow(); } catch (e) { say(e.message, true); $('msg').scrollIntoView({ block: 'center' }); return; }
    say(''); const L = S.lock; S.tries++;
    const win = await Core.draw(L.code, s.seed, L.lines, S.subs + 1);
    const rec = { tipo: 'comprovante-sorteio-novabyte', versao: 2, regra: L.rule === 'tags' ? 'Uma chance por amigo diferente marcado' : 'Uma chance por pessoa', participantes: L.people ?? L.lines.length, sorteio: Core.clean(S.name), premio: Core.clean(S.prize), listaFechadaEm: L.at, sorteadoEm: new Date().toISOString(), execucao: S.tries, metodo: s.how, codigo: L.code, semente: s.seed, sorteados: win, nomes: win.map(lineName), lista: L.lines };
    S.hist.unshift(rec); save(); run = { rec, shown: 0, spin: false };
  }
  run.spin = true; stage(); const p = run.rec.sorteados[run.shown]; $('now').className = '';
  { const gone = new Set(run.rec.sorteados.slice(0, run.shown).map(o => Core.who(S.lock.lines[o - 1]))); order = order.filter(o => !gone.has(Core.who(S.lock.lines[o - 1]))); } drawWheel();
  await spinTo(p); run.shown++; run.spin = false; $('now').textContent = lineName(p); $('now').className = 'won'; stage();
};
function stage() {
  const r = run?.rec, done = r && run.shown >= r.sorteados.length;
  $('stt').textContent = S.name; $('stp').textContent = `Prêmio: ${S.prize}. ${sizeOf()}.`; $('sth').textContent = 'Código da lista: ' + S.lock.code;
  $('spin').hidden = !!done; $('spin').disabled = !!run?.spin; $('spin').textContent = !run || (run.spin && !run.shown) ? 'Girar a roleta' : `Girar suplente ${run.shown}`;
  $('modebox').hidden = !!run; $('after').hidden = !done; $('reopen').disabled = !!run; $('cpc').disabled = false;
  $('wins').replaceChildren(...(r ? r.sorteados.slice(0, run.shown) : []).map((p, i) => el('li', {}, el('b', { textContent: `${i ? `Suplente ${i}` : 'Ganhador'}: ${lineName(p)}` }), el('span', { textContent: `${S.lock.rule === 'tags' ? 'chance ' : ''}nº ${p}, ${lineNets(p)}` }))));
}
$('full').onclick = async () => { try { document.fullscreenElement ? await document.exitFullscreen() : await $('stage').requestFullscreen(); } catch { say('Este aparelho não permite tela cheia aqui.', true); } };
const stamp = s => new Date(s).toLocaleString('pt-BR');
const text = r => [`Sorteio: ${r.sorteio}`, `Prêmio: ${r.premio}`, `Ganhador: ${r.nomes[0]}`, ...r.nomes.slice(1).map((n, i) => `Suplente ${i + 1}: ${n}`), `Participantes: ${r.participantes ?? r.lista.length}`, ...(r.regra ? [`Regra: ${r.regra}`, `Total de chances: ${r.lista.length}`] : []), `Lista fechada em: ${stamp(r.listaFechadaEm)}`, `Sorteado em: ${stamp(r.sorteadoEm)}`, `Execução nº ${r.execucao} neste aparelho`, `Método: ${r.metodo}`, `Número decisivo: ${r.semente}`, `Código da lista: ${r.codigo}`].join('\n');
const receipt = r => saveFile(`comprovante-sorteio-${r.sorteadoEm.slice(0, 10)}-${r.execucao}.json`, JSON.stringify(r, null, 1), 'application/json');
$('dlr').onclick = () => receipt(run.rec); $('cpr').onclick = () => copy(text(run.rec));
$('newd').onclick = () => { S.lock = null; run = null; S.entries = []; S.diff = []; S.repeats = 0; S.name = S.prize = ''; undo = []; save(); go('p1'); };

/* ---------- histórico ---------- */
function drawHist() {
  $('hist').replaceChildren(...(S.hist.length ? S.hist.map(r => el('article', {}, el('h3', { textContent: r.sorteio }), el('p', { textContent: `${r.nomes[0]} ganhou ${r.premio}` }), el('p', { className: 'small soft', textContent: `${stamp(r.sorteadoEm)}. ${r.participantes ?? r.lista.length} participantes. Execução nº ${r.execucao}. ${r.metodo}` }), ...(r.nomes.length > 1 ? [el('p', { className: 'small', textContent: 'Suplentes: ' + r.nomes.slice(1).join(', ') })] : []), el('div', { className: 'row' }, el('button', { textContent: 'Baixar comprovante', onclick: () => receipt(r) }), el('button', { textContent: 'Copiar resultado', onclick: () => copy(text(r)) })))) : [el('p', { textContent: 'Nenhum sorteio registrado ainda.' })]));
}
$('chk').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return; const o = $('chkr');
  try { const r = JSON.parse(await f.text()), v = await Core.verify(r), good = v.code && v.win; o.className = good ? '' : 'bad'; const nm = i => { const [, a, b] = r.lista[i - 1].split('\t'); return [a, b].filter(Boolean).map(show).join(' / '); }; o.textContent = good ? `Confere. Ganhador: ${nm(v.calc[0])}, nº ${v.calc[0]} de ${r.lista.length}. Compare o código ${r.codigo} com o que foi publicado antes do sorteio.` : !v.code ? 'Não confere: a lista foi alterada depois do sorteio.' : 'Não confere: o ganhador não corresponde à lista e ao número decisivo.'; }
  catch { o.className = 'bad'; o.textContent = 'Este arquivo não é um comprovante válido.'; }
};

function head() {
  const ps = people(), pl = playing(), out = ps.length - pl.length; $('ttl').textContent = Core.clean(S.name) || 'Sorteio Instagram + TikTok';
  $('count').replaceChildren(...[plural(pl.length, 'participante', 'participantes'), ...(byTag() ? [plural(pl.reduce((a, p) => a + p.tags.length, 0), 'chance', 'chances')] : []), ...(out ? [`${out} sem marcação`] : []), `${S.entries.filter(e => e.net === 'ig').length} contas do Instagram`, `${S.entries.filter(e => e.net === 'tt').length} do TikTok`].map(t => el('span', { textContent: t })));
}
function render() {
  head(); if (page === 'p2') { ruleUI(); drawPairs(); drawPeople(); } if (page === 'p4') drawHist();
  if (page === 'p3') {
    $('setup').hidden = !!S.lock; $('locked').hidden = !S.lock;
    if (!S.lock) { $('name').value = S.name; $('prize').value = S.prize; $('subs').value = S.subs; check(); }
    else { $('ln').textContent = sizeOf(); $('hash').textContent = S.lock.code; $('lot').hidden = !$('mlf').checked; if (!run) { order = S.lock.lines.map((_, i) => i + 1); turn(0); drawWheel(); $('now').textContent = ''; $('now').className = ''; } stage(); }
  }
}
go(S.lock ? 'p3' : 'p1');
document.fonts?.ready.then(() => { if (S.lock && !run && page === 'p3') drawWheel(); });
}
