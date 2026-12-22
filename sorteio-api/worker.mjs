/* Conector do sorteio: lê comentários de posts da conta conectada, pela API oficial do Instagram.
   Só leitura. O token fica no segredo IG_TOKEN da Cloudflare e nunca sai daqui. */
const ORIGENS = new Set(['https://novabytesolucoes.com.br', 'https://www.novabytesolucoes.com.br']);
const BASE = 'https://graph.instagram.com/v27.0/';
class Falha extends Error { constructor(status, msg) { super(msg); this.status = status; } }

async function meta(env, caminho, params) {
  const u = new URL(BASE + caminho); for (const [k, v] of Object.entries(params)) if (v) u.searchParams.set(k, v);
  let r, b;
  try { r = await fetch(u, { headers: { Authorization: 'Bearer ' + env.IG_TOKEN.trim(), Accept: 'application/json' }, signal: AbortSignal.timeout(20000) }); b = await r.json(); }
  catch { throw new Falha(502, 'O Instagram não respondeu. Tente de novo.'); }
  if (r.ok && !b.error) return b;
  const c = Number(b?.error?.code) || r.status; console.log('meta', caminho.replace(/\d{5,}/g, '#'), c, b?.error?.error_subcode || '');
  if (c === 190) throw new Falha(503, 'A conexão com o Instagram venceu ou é inválida. Gere um novo token.');
  if (c === 10 || c === 200 || c === 3) throw new Falha(503, 'O token não tem permissão para ler comentários.');
  if ([4, 17, 32, 613, 429].includes(c)) throw new Falha(429, 'O Instagram pediu uma pausa.');
  throw new Falha(502, 'O Instagram recusou a consulta (código ' + c + ').');
}
const nome = x => String(x?.username || x?.from?.username || '').toLowerCase().slice(0, 40);
const item = x => ({ id: String(x.id), u: nome(x), t: String(x.text || '').slice(0, 2500), em: x.timestamp || '' });

async function acharPost(env, codigo) {
  let after = '';
  for (let i = 0; i < 6; i++) {
    const r = await meta(env, 'me/media', { fields: 'id,permalink,comments_count', limit: '50', after });
    const m = (r.data || []).find(x => { try { return new URL(x.permalink).pathname.split('/').includes(codigo); } catch { return false; } });
    if (m) return m;
    after = r.paging?.next && r.paging?.cursors?.after; if (!after) break;
  }
  throw new Falha(404, 'Esse post não foi encontrado na conta conectada.');
}

export default {
  async fetch(req, env) {
    const origem = req.headers.get('Origin') || '', url = new URL(req.url);
    const cab = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', Vary: 'Origin', ...(ORIGENS.has(origem) ? { 'Access-Control-Allow-Origin': origem } : {}) };
    const sai = (d, status = 200) => Response.json(d, { status, headers: cab });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...cab, 'Access-Control-Allow-Methods': 'GET' } });
    if (req.method !== 'GET') return sai({ erro: 'Método não permitido.' }, 405);
    if (!ORIGENS.has(origem)) return sai({ erro: 'Abra pela página do sorteio.' }, 403);
    if (env.LIMITE && !(await env.LIMITE.limit({ key: req.headers.get('CF-Connecting-IP') || 'x' })).success) return sai({ erro: 'Muitas consultas seguidas.' }, 429);
    try {
      if (!env.IG_TOKEN) return sai({ conectado: false, erro: 'Falta conectar a conta do Instagram.' }, url.pathname === '/status' ? 200 : 503);
      if (url.pathname === '/status') { const r = await meta(env, 'me', { fields: 'user_id,username' }); return sai({ conectado: true, conta: r.username }); }
      if (url.pathname !== '/comentarios') return sai({ erro: 'Não encontrado.' }, 404);
      const q = url.searchParams, codigo = q.get('post') || '', midia = q.get('midia') || '', after = q.get('after') || '';
      if (after.length > 2000 || !/^[\w+=/.-]*$/.test(after) || (midia ? !/^\d{5,30}$/.test(midia) : !/^[\w-]{5,40}$/.test(codigo))) return sai({ erro: 'Link do post inválido.' }, 400);
      const post = midia ? { id: midia } : await acharPost(env, codigo);
      const r = await meta(env, post.id + '/comments', { fields: 'id,text,timestamp,username,from{username},replies.limit(50){id,text,timestamp,username,from{username}}', limit: '50', after });
      return sai({ midia: String(post.id), total: post.comments_count ?? null, itens: (r.data || []).map(x => ({ ...item(x), r: (x.replies?.data || []).map(item), rm: !!x.replies?.paging?.next })), proximo: (r.paging?.next && r.paging?.cursors?.after) || null });
    } catch (e) { return sai({ erro: e instanceof Falha ? e.message : 'Falha interna.' }, e instanceof Falha ? e.status : 500); }
  }
};
