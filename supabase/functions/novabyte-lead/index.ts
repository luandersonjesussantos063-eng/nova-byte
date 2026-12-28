// Recebe o pedido do formulário de contato e grava em public.nb_leads.
// Segredos ficam só no servidor (variáveis da função): SUPABASE_SERVICE_ROLE_KEY (automática)
// e TURNSTILE_SECRET_KEY (definir com `supabase secrets set`). Nada disso vai para o front-end.
import { validateLead } from "./lead.mjs";

const ALLOWED_ORIGINS = new Set([
  "https://novabytesolucoes.com.br",
  "https://www.novabytesolucoes.com.br",
  "https://luandersonjesussantos063-eng.github.io",
]);
const ALLOWED_HOSTNAMES = new Set(["novabytesolucoes.com.br", "www.novabytesolucoes.com.br", "luandersonjesussantos063-eng.github.io"]);
const MAX_BODY = 12_000;

function cors(origin: string | null) {
  return {
    "Access-Control-Allow-Origin": origin && ALLOWED_ORIGINS.has(origin) ? origin : "https://novabytesolucoes.com.br",
    "Access-Control-Allow-Headers": "content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Max-Age": "600",
    "Vary": "Origin",
  };
}
function json(data: unknown, status: number, origin: string | null) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...cors(origin), "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer" },
  });
}
async function readBody(req: Request) {
  const reader = req.body?.getReader();
  if (!reader) return "";
  const decoder = new TextDecoder();
  let raw = "", size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BODY) { await reader.cancel(); throw new RangeError("too large"); }
    raw += decoder.decode(value, { stream: true });
  }
  return raw + decoder.decode();
}
async function hmacHex(secret: string, text: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(text));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(origin) });
  if (req.method !== "POST") return json({ success: false, error: "Método não permitido." }, 405, origin);
  if (!origin || !ALLOWED_ORIGINS.has(origin)) return json({ success: false, error: "Origem não autorizada." }, 403, origin);
  if (!req.headers.get("content-type")?.toLowerCase().startsWith("application/json")) return json({ success: false, error: "Envie os dados em JSON." }, 415, origin);

  const base = Deno.env.get("SUPABASE_URL"), service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"), turnstile = Deno.env.get("TURNSTILE_SECRET_KEY");
  if (!base || !service || !turnstile) return json({ success: false, error: "Serviço temporariamente indisponível." }, 503, origin);

  let body: Record<string, unknown>;
  try { body = JSON.parse(await readBody(req)); }
  catch (e) { return json({ success: false, error: e instanceof RangeError ? "Dados excessivos." : "Dados inválidos." }, e instanceof RangeError ? 413 : 400, origin); }

  type Checked = { ok: true; lead: Record<string, unknown> } | { ok: false; error: string; field?: string };
  const checked = validateLead(body) as Checked;
  if (!checked.ok) return json({ success: false, error: checked.error, field: checked.field }, 422, origin);

  const ip = req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const hashSecret = Deno.env.get("LEAD_HASH_SECRET") || service;
  const db = { apikey: service, Authorization: "Bearer " + service, "Content-Type": "application/json" };

  try {
    // 1) Antispam: Cloudflare Turnstile validado no servidor.
    const token = typeof body.captchaToken === "string" ? body.captchaToken : "";
    if (!token || token.length > 2048) return json({ success: false, error: "Aguarde a verificação automática e tente novamente." }, 400, origin);
    const form = new FormData();
    form.append("secret", turnstile); form.append("response", token); form.append("remoteip", ip);
    form.append("idempotency_key", String(body.requestKey));
    const verify = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: form, signal: AbortSignal.timeout(6000) });
    const outcome = verify.ok ? await verify.json() : null;
    if (!outcome?.success || outcome.action !== "contact" || !ALLOWED_HOSTNAMES.has(outcome.hostname)) {
      return json({ success: false, error: "Não foi possível confirmar a verificação de segurança." }, 403, origin);
    }

    // 2) Limite de envios: 5 por hora por IP e 200 por hora no total (função já existente no banco).
    const identity = await hmacHex(hashSecret, "contact:" + ip);
    const permit = await fetch(base + "/rest/v1/rpc/nb_security_reserve", { method: "POST", headers: db, body: JSON.stringify({ p_identity: identity, p_scope: "contact" }), signal: AbortSignal.timeout(5000) });
    if (!permit.ok) return json({ success: false, error: "Serviço temporariamente indisponível." }, 503, origin);
    if (await permit.json() !== true) return json({ success: false, error: "Muitos envios em pouco tempo. Continue pelo WhatsApp." }, 429, origin);

    // 3) Gravação. request_key único torna o reenvio idempotente.
    const row = { ...checked.lead, ip_hash: await hmacHex(hashSecret, "lead-ip:" + ip), user_agent: (req.headers.get("user-agent") || "").slice(0, 300) || null };
    const insert = await fetch(base + "/rest/v1/nb_leads?on_conflict=request_key", {
      method: "POST", headers: { ...db, Prefer: "resolution=ignore-duplicates,return=minimal" }, body: JSON.stringify(row), signal: AbortSignal.timeout(5000),
    });
    if (!insert.ok) return json({ success: false, error: "Não foi possível registrar agora." }, 502, origin);
    // Reforço da guarda de 12 meses: a limpeza diária roda no pg_cron; aqui é só um complemento e não afeta a resposta.
    await fetch(base + "/rest/v1/rpc/nb_leads_purge", { method: "POST", headers: db, body: "{}", signal: AbortSignal.timeout(3000) }).catch(() => {});
    return json({ success: true }, 201, origin);
  } catch {
    return json({ success: false, error: "Não foi possível registrar agora." }, 502, origin);
  }
});
