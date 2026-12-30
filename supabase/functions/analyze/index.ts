// Edge Function `analyze`: POST { pdf: base64, file_name } con la sesión del usuario
// → 200 { id, result } | 400 | 401 | 413 | 422 | 502. Guarda el análisis válido en `analyses`.
import Anthropic from '@anthropic-ai/sdk';
import { decodeBase64 } from '@std/encoding/base64';
import { PDFDocument } from 'pdf-lib';
import { analyzeChecked } from './analyze.ts';

const MAX_BYTES = 10 * 1024 * 1024;
const MAX_PAGES = 100; // 300 páginas son ~1,08M tokens: no caben en el contexto de 1M
const client = new Anthropic(); // lee ANTHROPIC_API_KEY de los secretos
const model = Deno.env.get('CLAUDE_MODEL') ?? 'claude-haiku-5-5';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!; // la pone Supabase; nunca sale de la función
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

// ── Supabase (REST, sin dependencias) ──────────────
/** id del usuario dueño del token, o null si no hay sesión válida (la clave anon no es una sesión). */
async function userId(req: Request): Promise<string | null> {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: { apikey: SERVICE_KEY, Authorization: req.headers.get('authorization') ?? '' },
  });
  return res.ok ? (await res.json()).id ?? null : null;
}

async function save(row: Record<string, unknown>): Promise<string | null> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/analyses?select=id`, {
    method: 'POST',
    headers: {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    body: JSON.stringify(row),
  });
  if (!res.ok) {
    console.error('no se guardó el análisis', res.status, await res.text());
    return null;
  }
  return (await res.json())[0].id;
}

async function handle(req: Request): Promise<Response> {
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const user = await userId(req);
  if (!user) return json({ error: 'unauthorized' }, 401);

  // ── Entrada ────────────────────────────────────────
  let bytes: Uint8Array;
  let pdf: string;
  let fileName: string;
  try {
    const body = await req.json();
    pdf = body.pdf;
    fileName = String(body.file_name ?? 'documento.pdf').slice(0, 200);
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
    // Si falla el guardado igual se muestra el análisis (ya se pagó); id null y queda en el log.
    const id = await save({
      user_id: user,
      file_name: fileName,
      page_count: pageCount,
      result: analysis,
      model,
      input_tokens: usage.input_tokens,
      output_tokens: usage.output_tokens,
    });
    return json({ id, result: analysis });
  } catch (e) {
    console.error(e);
    return json({ error: 'claude' }, 502);
  }
}
