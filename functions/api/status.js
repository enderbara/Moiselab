// Cloudflare Pages Function: /api/status
// Usado pelo aviso "API funciona / API não funciona" embaixo do campo.
// Só pergunta ao Google a lista de modelos (não gasta cota).

const json = (obj, status) => new Response(JSON.stringify(obj), {
  status,
  headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
});

export async function onRequestGet({ env }) {
  if (!env.GEMINI_KEY) return json({ ok: false, error: 'GEMINI_KEY não configurada no Cloudflare.' }, 500);
  try {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1', {
      headers: { 'x-goog-api-key': env.GEMINI_KEY }
    });
    return json({ ok: r.ok }, r.ok ? 200 : r.status);
  } catch (e) {
    return json({ ok: false }, 502);
  }
}
