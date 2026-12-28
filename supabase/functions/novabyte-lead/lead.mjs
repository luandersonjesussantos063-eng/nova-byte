// Validação compartilhada do lead (Edge Function e testes em Node). Sem dependências.
export const SERVICES = Object.freeze([
  'Sites e lojas virtuais', 'Aplicativos', 'Sistemas personalizados', 'Automações e integrações',
  'Design e identidade visual', 'Edição de vídeos', 'Marketing e conteúdo digital', 'Suporte ou outro assunto',
]);
export const CONSENT_TEXT = 'Li a Política de Privacidade e autorizo o registro destes dados para responder à minha solicitação.';
export const MIN_FILL_MS = 3000;

const EMAIL_RE = /^[^\s@<>()[\]\\,;:"]{1,64}@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const CONTROL_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

const clean = (value, max) => typeof value === 'string' ? value.replace(CONTROL_RE, '').trim().slice(0, max + 1) : '';

export function phoneDigits(value) {
  let digits = String(value || '').replace(/\D/g, '');
  if (digits.startsWith('55') && digits.length >= 12) digits = digits.slice(2);
  return digits;
}

/** Retorna {ok:true, lead} ou {ok:false, error, field}. Nunca lança. */
export function validateLead(body) {
  const fail = (error, field) => ({ ok: false, error, field });
  if (!body || typeof body !== 'object' || Array.isArray(body)) return fail('Dados inválidos.');
  if (typeof body.botcheck === 'string' && body.botcheck.trim()) return fail('Envio recusado.', 'botcheck');
  const f = body.fields && typeof body.fields === 'object' ? body.fields : {};
  const name = clean(f.name, 100);
  const email = clean(f.email, 160).toLowerCase();
  const phoneRaw = clean(f.phone, 30);
  const service = clean(f.service, 60);
  const message = clean(f.message, 5000);
  if (name.length < 2 || name.length > 100) return fail('Informe seu nome.', 'name');
  if (!email && !phoneRaw) return fail('Informe um e-mail ou um WhatsApp para retorno.', 'email');
  if (email && (email.length > 160 || !EMAIL_RE.test(email))) return fail('Confira o e-mail informado.', 'email');
  const phone = phoneRaw ? phoneDigits(phoneRaw) : '';
  if (phoneRaw && (phone.length < 10 || phone.length > 11)) return fail('Confira o WhatsApp com DDD.', 'phone');
  if (!SERVICES.includes(service)) return fail('Selecione o serviço.', 'service');
  if (message.length < 10 || message.length > 5000) return fail('Conte um pouco mais sobre o projeto.', 'message');
  if ((message.match(/https?:\/\//gi) || []).length > 3) return fail('A mensagem tem links demais.', 'message');
  if (body.consent !== true) return fail('É preciso aceitar a Política de Privacidade.', 'consent');
  if (typeof body.requestKey !== 'string' || !UUID_RE.test(body.requestKey)) return fail('Dados inválidos.');
  const elapsed = Number(body.elapsedMs);
  if (!Number.isFinite(elapsed) || elapsed < MIN_FILL_MS) return fail('Envio rápido demais. Tente novamente.', 'elapsed');
  const page = typeof body.page === 'string' && /^\/[\w\-./]{0,120}$/.test(body.page) ? body.page : null;
  return { ok: true, lead: {
    request_key: body.requestKey.toLowerCase(), name, email: email || null, phone: phone || null,
    service, message, consent: true, consent_text: CONSENT_TEXT, page,
  } };
}
