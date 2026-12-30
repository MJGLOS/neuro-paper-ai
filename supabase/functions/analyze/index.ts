// Edge Function `analyze`: POST { pdf: base64 } → 200 { result, usage } | 400 | 413 | 422 | 502.
// Todavía sin login ni guardado (tareas 5 y 6).
import Anthropic from '@anthropic-ai/sdk';
import { decodeBase64 } from '@std/encoding/base64';
import { PDFDocument } from 'pdf-lib';
import { analyzeChecked } from './analyze.ts';

const MAX_BYTES = 10 * 1024 * 1024;
const MAX_PAGES = 100; // 300 páginas son ~1,08M tokens: no caben en el contexto de 1M
const client = new Anthropic(); // lee ANTHROPIC_API_KEY de los secretos
const model = Deno.env.get('CLAUDE_MODEL') ?? 'claude-haiku-5-5';

const ORIGINS = ['http://localhost:8000', 'https://mjglos.github.io'];

const json = (body: unknown, status = 200) => Response.json(body, { status });

// CORS: el navegador solo puede llamar desde el sitio publicado o el servidor local.
Deno.serve(async (req) => {
  const origin = req.headers.get('origin') ?? '';
  const res = req.method === 'OPTIONS' ? new Response(null, { status: 204 }) : await handle(req);
  res.headers.set('Access-Control-Allow-Origin', ORIGINS.includes(origin) ? origin : ORIGINS[1]);
  res.headers.set('Access-Control-Allow-Headers', 'authorization, x-client-info, apikey, content-type');
  res.headers.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.headers.set('Vary', 'Origin');
  return res;
});

async function handle(req: Request): Promise<Response> {
  if (req.method !== 'POST') return json({ error: 'method' }, 405);

  // ── Entrada ────────────────────────────────────────
  let bytes: Uint8Array;
  let pdf: string;
  try {
    pdf = (await req.json()).pdf;
    bytes = decodeBase64(pdf);
  } catch {
    return json({ error: 'bad_request' }, 400);
  }
  if (bytes.length > MAX_BYTES) return json({ error: 'too_large' }, 413);

  const t0 = performance.now();
  let pageCount: number;
  try {
    pageCount = (await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false })).getPageCount();
  } catch {
    return json({ error: 'not_pdf' }, 400);
  }
  const pdfMs = Math.round(performance.now() - t0);
  if (pageCount > MAX_PAGES) return json({ error: 'too_many_pages', pages: pageCount, pdf_ms: pdfMs }, 413);

  // ── Análisis ───────────────────────────────────────
  try {
    const { analysis, problems, responses } = await analyzeChecked(client, model, pdf, pageCount);
    const usage = {
      pages: pageCount,
      pdf_ms: pdfMs,
      attempts: responses.length,
      input_tokens: responses.reduce((s, r) => s + r.usage.input_tokens, 0),
      output_tokens: responses.reduce((s, r) => s + r.usage.output_tokens, 0),
    };
    console.log(JSON.stringify({ model, ...usage, problems }));
    if (problems.length) return json({ error: 'invalid_output' }, 422);
    return json({ result: analysis, usage });
  } catch (e) {
    console.error(e);
    return json({ error: 'claude' }, 502);
  }
}
