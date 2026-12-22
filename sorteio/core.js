/* Regras do sorteio: leitura de nomes, normalização, código da lista e escolha verificável. Sem acesso à tela. */
const Core = (() => {
  const clean = s => String(s ?? '').replace(/[\t\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();
  const HANDLE = /^[a-z0-9._]{2,30}$/i;
  const isHandle = s => HANDLE.test(s) && /[a-z0-9]/i.test(s);
  // "@ana" vira "ana"; nome de exibição do TikTok é mantido como texto
  const tidy = s => { s = clean(s).replace(/^@+/, ''); return isHandle(s) ? s.toLowerCase() : s; };
  const key = s => tidy(s).toLowerCase();
  const loose = s => key(s).normalize('NFD').replace(/[^a-z0-9]/g, '');

  const TIME = /(?:^|\s)[\dlIoO]{1,3}\s?(?:seg|sem|min|s|m|h|d|w|a)\b/;
  const GLUED = /[\d?]{1,2}\s?(?:seg|sem|min|s|m|h|d|w)(?=$|\s.{0,3}$)/; // "oliveira3d": o OCR engoliu o espaço
  const findTime = t => { const m = TIME.exec(t); if (m) return m; const g = GLUED.exec(t); if (g && g.index) { g.glued = /[\d?]{2}/.test(g[0]); return g; } return null; };
  const TIME_ONLY = /^[•·\s]*\d{1,3}\s?(?:seg|sem|min|s|m|h|d|w|a)\b.{0,12}$/i;
  const ACTION = /respond(?:er|a)\b|\breply\b/i;
  const MORE = /^\W*(?:ver|view|ocultar|hide)\b.*(?:resposta|repl|coment|mais|tradu)/i;
  const HEAD = /coment[aá]rios?\b|^\W*comments\b/i;
  const NOISE = /adicion(?:e|ar) (?:um )?coment|add (?:a )?comment|participe da conversa|curtid[ao]s?\b|para voc[eê]$/i;
  const OWNER = /\b(?:autor|criador|creator|author)\b/i;

  /* linhas = [{words:[{text,conf,x0,x1}], y0,y1}], W = largura. Devolve [{text,conf,y0,y1,x0,x1,weak}] */
  function parseScreen(lines, net, W) {
    const out = readNames(lines, net, W), acts = lines.filter(isAction).map(l => l.y0).sort((a, b) => a - b);
    out.sort((a, b) => a.y0 - b.y0).forEach((r, i) => {
      const act = acts.find(y => y > r.y1), next = out[i + 1]?.y0 ?? Infinity;
      r.closed = act !== undefined && act < next; // "Responder" visível: comentário inteiro na tela
      r.end = Math.min(r.closed ? act : r.y1 + (r.y1 - r.y0) * 4, next);
    });
    return out;
  }
  function readNames(lines, net, W) {
    const L = [];
    for (const l of lines) {
      const words = l.words.filter(w => clean(w.text) && w.x0 >= W * .1 && w.x0 < W * .9);
      if (words.length) L.push({ ...l, words, text: clean(words.map(w => w.text).join(' ')) });
    }
    const out = [];
    const push = (l, text, conf, ws, weak) => {
      text = tidy(text);
      if (loose(text).length < 2 && clean(text).length < 2) return;
      out.push({ text, conf: Math.round(conf), y0: l.y0, y1: l.y1, x0: Math.min(...ws.map(w => w.x0)), x1: Math.max(...ws.map(w => w.x1)), weak: !!weak });
    };
    if (net === 'ig') {
      for (const l of L) {
        if (ACTION.test(l.text) || MORE.test(l.text) || NOISE.test(l.text) || OWNER.test(l.text)) continue;
        const m = findTime(l.text);
        if (!m || m.index === 0 || l.name?.multi) continue;
        if (l.text.length - (m.index + m[0].length) > 8) continue;
        if (l.name && isHandle(l.name.text)) { // segunda leitura, feita só na faixa do nome
          const t = l.name.text;
          const flat = z => loose(z).replace(/0/g, 'o').replace(/[1i]/g, 'l');
          const agree = l.name.agree && flat(l.text.slice(0, m.index)).endsWith(flat(t)); // a primeira leitura também precisa concordar
          push(l, t, agree ? 95 : 50, [l.name], !agree || m.glued || t.length < 3 || /[a-z][01]|[01][a-z]/i.test(t));
          continue;
        }
        const before = l.text.slice(0, m.index).split(' ').map(t => t.replace(/^[^a-z0-9_.]+|[^a-z0-9_.]+$/gi, '')).filter(isHandle);
        if (before.length) push(l, before.reduce((a, b) => b.length > a.length ? b : a), 40, l.words, true);
      }
      return out;
    }
    // TikTok: o nome é a primeira linha de cada bloco que termina em "Responder"
    const h = L.findIndex(l => HEAD.test(l.text) && !NOISE.test(l.text));
    const body = h >= 0 ? L.slice(h + 1) : L;
    let seg = [], first = h < 0;
    const flush = (closed) => {
      if (seg.length >= 2) {
        const l = { ...seg[0] }, lh = l.y1 - l.y0;
        const cut = l.words.findIndex((w, i) => i && w.x0 - l.words[i - 1].x1 > lh * 2); if (cut > 0) l.words = l.words.slice(0, cut);
        if (!OWNER.test(l.text)) {
          const ws = l.words.filter(w => w.conf > 25), use = ws.length ? ws : l.words;
          const avg = use.reduce((a, w) => a + w.conf, 0) / use.length;
          push(l, use.map(w => w.text).join(' ').replace(/[\s•·©®>|~-]+$/, ''), avg, use, first || !closed || use.length > 5);
        }
      }
      seg = []; first = false;
    };
    for (const l of body) {
      if (NOISE.test(l.text)) { flush(false); continue; }
      if (ACTION.test(l.text)) { flush(true); continue; }
      if (MORE.test(l.text)) { flush(false); continue; }
      seg.push(l);
    }
    flush(false);
    return out;
  }

  // posição horizontal onde começa o tempo ("2 h"), logo depois do nome
  function timeX(l) {
    let t = ''; const xs = [];
    l.words.forEach((w, i) => { if (i) { t += ' '; xs.push(w.x0); } const y = w.symbols?.length ? w.symbols : [{ text: w.text, x0: w.x0 }]; for (const z of y) for (const c of z.text) { t += c; xs.push(z.x0); } });
    const m = findTime(t); if (!m || !m.index) return 0;
    return xs[m.index + (m[0][0] === ' ' ? 1 : 0)];
  }
  const isAction = l => ACTION.test(l.words.map(w => w.text).join(' '));

  const isOwner = l => { const t = l.words.map(w => w.text).join(' '); return OWNER.test(t) && TIME.test(t); };

  function csvRows(t, sep) {
    const rows = []; let r = [], c = '', q = false;
    for (let i = 0; i < t.length; i++) {
      const x = t[i];
      if (q) { if (x === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += x; }
      else if (x === '"' && c === '') q = true;
      else if (x === sep) { r.push(c); c = ''; }
      else if (x === '\n') { r.push(c); rows.push(r); r = []; c = ''; }
      else if (x !== '\r') c += x;
    }
    r.push(c); rows.push(r);
    return rows.filter(r => r.some(c => clean(c)));
  }
  const COL = /^(?:user ?name|user_?name|usu[aá]rio|user|perfil|profile|handle|arroba|@|owner ?username|unique_?id|uniqueid|autor|author|nome|name)$/i;
  const TXT = /^(?:text|texto|comment|coment[aá]rio|message|mensagem|content|amigos?|marcad[oa]s?)$/i;
  const RANK = ['username', 'uniqueid', 'usuario', 'user', 'perfil', 'profile', 'handle', 'arroba', '@', 'ownerusername', 'autor', 'author', 'nome', 'name'];
  const rank = s => { const i = RANK.indexOf(key(s).normalize('NFD').replace(/[\u0300-\u036f_ ]/g, '')); return i < 0 ? 99 : i; };
  const mentions = s => [...String(s ?? '').matchAll(/(?:^|[^\w.@])@([a-z0-9._]{2,30})/gi)].map(m => tidy(m[1].replace(/\.+$/, ''))).filter(isHandle);

  /* Texto colado ou arquivo -> [{h, tags}]. Amigos marcados ficam em tags; nunca viram participantes. */
  function parseText(t) {
    t = String(t).replace(/^\uFEFF/, '');
    const mk = (h, txt) => ({ h: tidy(h), tags: mentions(txt) }), ok = l => l.filter(x => x.h);
    if (/^\s*[\[{]/.test(t)) {
      try {
        const got = [];
        const walk = o => {
          if (Array.isArray(o)) return o.forEach(walk);
          if (!o || typeof o !== 'object') return;
          const pick = q => Object.keys(q).filter(k => COL.test(k) && typeof q[k] === 'string').sort((a, b) => rank(a) - rank(b))[0];
          const txt = Object.keys(o).find(k => TXT.test(k) && typeof o[k] === 'string'), k = pick(o);
          const inner = !k && txt && Object.values(o).find(v => v && typeof v === 'object' && !Array.isArray(v) && pick(v));
          if (k) got.push(mk(o[k], txt && o[txt])); else if (inner) got.push(mk(inner[pick(inner)], o[txt]));
          Object.values(o).forEach(v => { if (v !== inner && Array.isArray(v) || (!k && !inner && v && typeof v === 'object')) walk(v); });
        };
        walk(JSON.parse(t));
        if (got.length) return ok(got);
      } catch { /* segue como texto */ }
    }
    const top = t.split('\n').find(l => l.trim()) || '';
    for (const sep of [';', ',', '\t']) {
      const heads = (csvRows(top, sep)[0] || []).map(clean);
      const cols = heads.map((h, i) => [h, i]).filter(([h]) => COL.test(h)).sort((a, b) => rank(a[0]) - rank(b[0])), tx = heads.findIndex(h => TXT.test(h));
      if (cols.length && (heads.length > 1 || /^(?:username|usu[aá]rio)$/i.test(clean(top))))
        return ok(csvRows(t, sep).slice(1).map(r => mk(r[cols[0][1]], tx < 0 ? '' : /amig|marcad/i.test(heads[tx]) ? clean(r[tx]).split(/[\s,;]+/).map(x => '@' + x.replace(/^@/, '')).join(' ') : r[tx])));
    }
    const lines = t.split('\n').map(clean).filter(l => l && !/^(?:verificado|verified|seguindo|seguir|·|•)$/i.test(l));
    // copiado do site: nome, tempo ("2 h") e depois o comentário
    const web = []; let mine = false, cur = null;
    lines.forEach((l, i) => {
      const same = /^([a-z0-9._]{2,30})\s*[•·]?\s*\d{1,3}\s?(?:seg|sem|min|s|m|h|d|w|a)$/i.exec(l), own = OWNER.test(lines[i + 1] || '') || OWNER.test(lines[i + 2] || '') && TIME_ONLY.test(lines[i + 1] || '');
      const name = same ? same[1] : isHandle(l) && TIME_ONLY.test(lines[i + 1] || '') && !ACTION.test(lines[i + 1]) ? l : '';
      if (name) { mine = own; cur = { h: tidy(name), tags: [] }; if (!mine) web.push(cur); }
      else if (cur && !mine) cur.tags.push(...mentions(l));
    });
    if (web.length) return web;
    if (lines.some(l => TIME_ONLY.test(l))) return []; // copiado num formato desconhecido: melhor avisar do que adivinhar
    const out = [];
    for (const l of lines) {
      if (ACTION.test(l) || MORE.test(l)) continue;
      const m = /^(?:\d{1,5}[.)\-]\s+)?@([a-z0-9._]{2,30})(?=$|[\s:;,|–-])/i.exec(l) || /^(?:\d{1,5}[.)\-]\s+)?([a-z0-9._]{2,30})(?:\s*[:;|]|\s+[–-]\s|$)/i.exec(l);
      if (m) out.push(mk(m[1], l.slice(m[0].length)));
      else if (l.length <= 40 && l.split(' ').length <= 4) out.push(mk(l, ''));
    }
    return ok(out);
  }

  function dist(a, b) {
    let p = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) { const r = [i]; for (let j = 1; j <= b.length; j++) r[j] = Math.min(p[j] + 1, r[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = r; }
    return p[b.length];
  }

  async function sha(text) {
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  }
  const cmp = (a, b) => a < b ? -1 : a > b ? 1 : 0;
  /* pessoas = [{ig:[..],tt:[..],tags:[..]}] -> uma linha numerada por chance, em ordem fixa */
  function canon(people, byTag) {
    return people.flatMap(p => { const r = [[...p.ig].sort(cmp).join(','), [...p.tt].sort(cmp).join(',')]; return byTag ? p.tags.map(t => [...r, t]) : [r]; })
      .sort((a, b) => cmp(a[0] || a[1], b[0] || b[1]) || cmp(a[1], b[1]) || cmp(a[2] || '', b[2] || ''))
      .map((r, i) => `${i + 1}\t${r.join('\t')}`);
  }
  const who = line => line.split('\t').slice(1, 3).join('\t');
  const listCode = lines => sha(lines.join('\n'));
  /* posição k: SHA-256("código|semente|k") como número inteiro, resto da divisão pelas chances restantes.
     Quem sai leva embora todas as suas chances, então ganhador e suplentes são sempre pessoas diferentes. */
  async function draw(code, seed, lines, qty) {
    let pool = lines.map((_, i) => i + 1); const out = [];
    for (let k = 1; k <= qty && pool.length; k++) {
      const x = BigInt('0x' + await sha(`${code}|${seed}|${k}`)), n = pool[Number(x % BigInt(pool.length))];
      out.push(n); pool = pool.filter(i => who(lines[i - 1]) !== who(lines[n - 1]));
    }
    return out;
  }
  async function verify(r) {
    const code = await listCode(r.lista), win = await draw(code, r.semente, r.lista, r.sorteados.length);
    return { code: code === r.codigo, win: JSON.stringify(win) === JSON.stringify(r.sorteados), calc: win, calcCode: code };
  }
  return { timeX, isAction, isOwner, clean, tidy, key, loose, isHandle, parseScreen, parseText, mentions, dist, who, sha, canon, listCode, draw, verify };
})();
if (typeof module !== 'undefined') module.exports = Core;
