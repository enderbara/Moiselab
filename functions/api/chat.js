// Cloudflare Pages Function: /api/chat
// Recebe a conversa do site, chama o Gemini com a chave guardada no Cloudflare
// (variável secreta GEMINI_KEY) e devolve a resposta. A chave nunca vai para o navegador.

const MAX_BYTES = 4 * 1024 * 1024;   // tamanho máximo do pedido
const MAX_OUT = 3000;                // teto de tokens de resposta

const json = (obj, status) => new Response(JSON.stringify(obj), {
  status,
  headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
});

export async function onRequestPost({ request, env }) {
  if (!env.GEMINI_KEY) return json({ error: { message: 'GEMINI_KEY não configurada no Cloudflare.' } }, 500);

  // só aceita pedidos vindos do próprio site
  const origin = request.headers.get('Origin');
  if (origin && new URL(origin).host !== new URL(request.url).host) {
    return json({ error: { message: 'Origem não permitida.' } }, 403);
  }

  let body;
  try {
    const raw = await request.text();
    if (raw.length > MAX_BYTES) return json({ error: { message: 'Mensagem grande demais.' } }, 413);
    body = JSON.parse(raw);
  } catch (e) {
    return json({ error: { message: 'Pedido inválido.' } }, 400);
  }

  const model = /^gemini-[\w.\-]+$/.test(String(body.model || '')) ? body.model : (env.GEMINI_MODEL || 'gemini-3.5-flash-lite');
  const payload = {
    systemInstruction: body.systemInstruction,
    contents: body.contents,
    generationConfig: body.generationConfig
  };
  if (payload.generationConfig && payload.generationConfig.maxOutputTokens > MAX_OUT) {
    payload.generationConfig.maxOutputTokens = MAX_OUT;
  }

  try {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_KEY },
      body: JSON.stringify(payload)
    });
    return new Response(await r.text(), {
      status: r.status,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
    });
  } catch (e) {
    return json({ error: { message: 'Falha ao falar com o Google.' } }, 502);
  }
}
