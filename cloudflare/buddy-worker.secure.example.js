/**
 * Contrato de implantação segura da Buddy IA (Cloudflare Worker + Dify).
 *
 * Esta implementação DEVE rodar NO WORKER, não no GitHub Pages.
 * Configurar segredos usando wrangler secret put:
 *   DIFY_API_KEY, SUPABASE_URL, SUPABASE_ANON_KEY
 * O cliente deve fornecer um JWT de Supabase Auth válido (não um e-mail).
 *
 * Instalação: substitua o handler do Worker depois de configurar os segredos e
 * conferir o domínio GitHub Pages permitido.
 * Rate limiting de produção: configure um binding RATE_LIMITER do Cloudflare
 * Workers Rate Limiting, com limite definido pelo plano, ou Durable Object.
 * Sem RATE_LIMITER, este Worker responde 503 (falha fechada).
 *
 * Isolamento: o usuário Dify será o UUID assinado do Supabase (sub). A API do
 * Dify verifica que conversation_id pertence ao mesmo user. O cliente nunca
 * decide qual UUID usar.
 */
const ALLOWED_ORIGIN = "https://paribsantos-sketch.github.io";
const json = (value, status = 200, origin = ALLOWED_ORIGIN) =>
  new Response(JSON.stringify(value), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": origin,
      "Vary": "Origin",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin");
    if (origin && origin !== ALLOWED_ORIGIN)
      return json({ error: "Origem não permitida" }, 403);
    if (request.method === "OPTIONS")
      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
          "Access-Control-Allow-Methods": "POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type, Authorization",
          "Access-Control-Max-Age": "600",
          Vary: "Origin",
        },
      });
    if (request.method !== "POST") return json({ error: "Método não permitido" }, 405);
    const url = new URL(request.url);
    if (url.pathname !== "/" && url.pathname !== "/chat")
      return json({ error: "Rota não encontrada" }, 404);
    if (!env.DIFY_API_KEY || !env.SUPABASE_URL || !env.SUPABASE_ANON_KEY || !env.RATE_LIMITER)
      return json({ error: "Serviço ainda não configurado" }, 503);
    const auth = request.headers.get("Authorization") || "";
    if (!/^Bearer\s+\S+$/.test(auth)) return json({ error: "Faça login" }, 401);
    // Supabase Auth autentica o JWT; não confiar em e-mail/profile local.
    const authResponse = await fetch(env.SUPABASE_URL.replace(/\/$/, "") + "/auth/v1/user", {
      headers: { Authorization: auth, apikey: env.SUPABASE_ANON_KEY },
      signal: AbortSignal.timeout(8000),
    }).catch(() => null);
    if (!authResponse?.ok) return json({ error: "Sessão expirada ou inválida" }, 401);
    const user = await authResponse.json().catch(() => null);
    if (!/^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(user?.id || ""))
      return json({ error: "Identidade inválida" }, 401);
    // Limitar por usuário autenticado. Binding RATE_LIMITER em wrangler.toml.
    const limit = await env.RATE_LIMITER.limit({ key: user.id }).catch(() => null);
    if (!limit) return json({ error: "Proteção de tráfego indisponível" }, 503);
    if (!limit.success) return json({ error: "Muitas solicitações. Tente depois" }, 429);
    if (Number(request.headers.get("Content-Length") || 0) > 16000)
      return json({ error: "Mensagem grande demais" }, 413);
    let input;
    try {
      const raw = await request.text();
      if (raw.length > 16000) return json({ error: "Mensagem grande demais" }, 413);
      input = JSON.parse(raw);
    }
    catch { return json({ error: "JSON inválido" }, 400); }
    const message = input?.message;
    const conversation = input?.conversation_id || "";
    if (typeof message !== "string" || message.trim().length < 1 || message.length > 3600)
      return json({ error: "Mensagem inválida" }, 400);
    if (typeof conversation !== "string" || conversation.length > 120 ||
        (conversation && !/^[0-9a-zA-Z_-]+$/.test(conversation)))
      return json({ error: "Conversa inválida" }, 400);
    const dify = await fetch("https://api.dify.ai/v1/chat-messages", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + env.DIFY_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        inputs: {}, query: message.trim(), response_mode: "blocking",
        user: "supabase:" + user.id, conversation_id: conversation,
      }),
      signal: AbortSignal.timeout(25000),
    }).catch(() => null);
    if (!dify) return json({ error: "IA temporariamente indisponível" }, 502);
    if (!dify.ok) return json({ error: "Não foi possível consultar a Buddy" }, 502);
    const data = await dify.json().catch(() => null);
    if (typeof data?.answer !== "string" || typeof data?.conversation_id !== "string")
      return json({ error: "Resposta inesperada" }, 502);
    return json({ answer: data.answer, conversation_id: data.conversation_id });
  },
};
