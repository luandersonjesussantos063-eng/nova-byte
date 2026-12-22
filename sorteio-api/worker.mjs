/* Conector do sorteio: lê comentários de posts da conta conectada, pela API oficial do Instagram.
   Só leitura. O token fica no segredo IG_TOKEN da Cloudflare e nunca sai daqui.
   Aceita token do login unificado ou do Facebook (graph.facebook.com) e do login do Instagram (começa com IG). */
const ORIGENS = new Set(['https://novabytesolucoes.com.br', 'https://www.novabytesolucoes.com.br']);
const PERFIL = 'usekaiaglow';
class Falha extends Error { constructor(status, msg) { super(msg); this.status = status; } }

const doInstagram = env => /^IG/.test(env.IG_TOKEN.trim());
async function meta(env, caminho, params) {
  const u = new URL((doInstagram(env) ? 'https://graph.instagram.com' : 'https://graph.facebook.com') + '/v27.0/' + caminho); for (const [k, v] of Object.entries(params)) if (v) u.searchParams.set(k, v);
  if (env.APP_SECRET && !doInstagram(env)) {
    const enc = new TextEncoder(), k = await crypto.subtle.importKey('raw', enc.encode(env.APP_SECRET.trim()), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    u.searchParams.set('appsecret_proof', [...new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(env.IG_TOKEN.trim())))].map(x => x.toString(16).padStart(2, '0')).join(''));
  }
  let r, b;
  try { r = await fetch(u, { headers: { Authorization: 'Bearer ' + env.IG_TOKEN.trim(), Accept: 'application/json' }, signal: AbortSignal.timeout(20000) }); b = await r.json(); }
  catch { throw new Falha(502, 'O Instagram não respondeu. Tente de novo.'); }
  if (r.ok && !b.error) return b;
  const c = Number(b?.error?.code) || r.status; console.log('meta', caminho.replace(/\d{5,}/g, '#'), c, b?.error?.error_subcode || '');
  if (/appsecret_proof/i.test(b?.error?.message || '')) throw new Falha(503, 'O app da Meta exige a chave secreta. Cadastre o segredo APP_SECRET.');
  if (c === 190) throw new Falha(503, 'A conexão com o Instagram venceu ou é inválida. Gere um novo token.');
  if (c === 10 || c === 200 || c === 3) throw new Falha(503, 'O token não tem permissão para ler comentários.');
  if ([4, 17, 32, 613, 429].includes(c)) throw new Falha(429, 'O Instagram pediu uma pausa.');
  throw new Falha(502, 'O Instagram recusou a consulta (código ' + c + ').');
}
const nome = x => String(x?.username || x?.from?.username || '').toLowerCase().slice(0, 40);
const item = x => ({ id: String(x.id), u: nome(x), t: String(x.text || '').slice(0, 2500), em: x.timestamp || '' });

async function conta(env) {
  if (doInstagram(env)) { const r = await meta(env, 'me', { fields: 'user_id,username' }); return { id: 'me', username: String(r.username || '') }; }
  const achadas = []; let erro = null, vazio = false;
  for (const [caminho, fields] of [['me/assigned_instagram_accounts', 'id,username'], ['me/accounts', 'instagram_business_account{id,username}']]) {
    try { const r = await meta(env, caminho, { fields, limit: '100' }); vazio = true; for (const x of r.data || []) { const a = x.instagram_business_account || x; if (a.username) achadas.push({ id: String(a.id), username: String(a.username) }); } } catch (e) { erro = e; }
    const certa = achadas.find(a => a.username.toLowerCase() === PERFIL); if (certa) return certa;
  }
  // sem lista de contas: vê no próprio token quais contas do Instagram foram liberadas
  const info = (await meta(env, 'debug_token', { input_token: env.IG_TOKEN.trim() }).catch(() => ({}))).data || {}, ids = new Set();
  for (const g of info.granular_scopes || []) if (/^instagram_/.test(g.scope)) for (const id of g.target_ids || []) ids.add(String(id));
  for (const id of [...ids].slice(0, 15)) {
    const a = await meta(env, id, { fields: 'id,username' }).catch(() => null); if (!a?.username) continue;
    achadas.push({ id: String(a.id), username: String(a.username) }); if (a.username.toLowerCase() === PERFIL) return achadas[achadas.length - 1];
  }
  if (!vazio && erro) throw erro;
  throw new Falha(503, 'O token é válido, mas não dá acesso ao Instagram @' + PERFIL + '. ' + (achadas.length ? 'Contas liberadas: ' + achadas.map(a => '@' + a.username).join(', ') + '.' : 'Nenhuma conta do Instagram foi liberada.') + ' Tipo: ' + (info.type || 'não informado') + '. Permissões: ' + ((info.scopes || []).join(', ') || 'não informadas') + '.');
}
async function acharPost(env, codigo) {
  const c = await conta(env); let after = '';
  for (let i = 0; i < 6; i++) {
    const r = await meta(env, c.id + '/media', { fields: 'id,permalink,comments_count', limit: '50', after });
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
      if (url.pathname === '/status') { const c = await conta(env); if (!doInstagram(env)) { const p = await meta(env, 'me/permissions', {}).catch(() => null); if (p && !(p.data || []).some(x => x.permission === 'instagram_manage_comments' && x.status === 'granted')) throw new Falha(503, 'Conectado a @' + c.username + ', mas o token está sem a permissão instagram_manage_comments. Gere outro token com ela marcada.'); } return sai({ conectado: true, conta: c.username }); }
      if (url.pathname !== '/comentarios') return sai({ erro: 'Não encontrado.' }, 404);
      const q = url.searchParams, codigo = q.get('post') || '', midia = q.get('midia') || '', after = q.get('after') || '';
      if (after.length > 2000 || !/^[\w+=/.-]*$/.test(after) || (midia ? !/^\d{5,30}$/.test(midia) : !/^[\w-]{5,40}$/.test(codigo))) return sai({ erro: 'Link do post inválido.' }, 400);
      const post = midia ? { id: midia } : await acharPost(env, codigo);
      const r = await meta(env, post.id + '/comments', { fields: 'id,text,timestamp,username,from{username},replies.limit(50){id,text,timestamp,username,from{username}}', limit: '50', after });
      return sai({ midia: String(post.id), total: post.comments_count ?? null, itens: (r.data || []).map(x => ({ ...item(x), r: (x.replies?.data || []).map(item), rm: !!x.replies?.paging?.next })), proximo: (r.paging?.next && r.paging?.cursors?.after) || null });
    } catch (e) { return sai({ erro: e instanceof Falha ? e.message : 'Falha interna.' }, e instanceof Falha ? e.status : 500); }
  }
};
