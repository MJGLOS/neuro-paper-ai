// NeuroPaper AI — análisis de un PDF con Claude. Port de backend/analyze.py:
// si cambia el prompt, cambiarlo en los dos archivos a la vez y repetir la evaluación.
import type Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { z } from 'zod';

// ── Prompt ─────────────────────────────────────────
export const PROMPT = `Eres un tutor que ayuda a estudiantes universitarios a comprender el documento adjunto.
Responde en español aunque el documento esté en otro idioma.

Reglas:
- Usa SOLO información del documento. No añadas datos, cifras ni conclusiones que no estén en él.
- En cada campo "pages" pon el número de página del PDF donde se apoya la afirmación
  (la primera página del archivo es 1; NO uses el número impreso en la página).
- Si el documento no es un artículo científico, analízalo igual con lo que contenga.

Devuelve:
- summary: 4 a 6 afirmaciones clave (objetivo, método, resultados, limitaciones), cada una con sus páginas.
- simple: explicación de 3 a 4 oraciones para alguien sin formación en el área, con una analogía cotidiana.
- concepts: 5 a 8 conceptos clave con una definición breve según el documento.
- quiz: exactamente 3 preguntas de comprensión, 4 opciones cada una, "correct" = índice 0-3 de la correcta,
  y una explicación que cite el documento, sin mencionar letras ni posiciones de las opciones (se barajan).
- debate: exactamente 5 preguntas abiertas de pensamiento crítico (metodología, limitaciones, implicaciones).`;

// ── Esquema ────────────────────────────────────────
const Pages = z.array(z.number().int());

export const Analysis = z.object({
  summary: z.array(z.object({ text: z.string(), pages: Pages })),
  simple: z.string(),
  concepts: z.array(z.object({ term: z.string(), definition: z.string(), pages: Pages })),
  quiz: z.array(z.object({
    question: z.string(),
    options: z.array(z.string()),
    correct: z.number().int(),
    explanation: z.string(),
    pages: Pages,
  })),
  debate: z.array(z.string()),
});
export type Analysis = z.infer<typeof Analysis>;

// ── Llamada a Claude ───────────────────────────────
/** Devuelve [Analysis | null, respuesta]. null si el modelo se negó, se cortó o no cumplió el esquema. */
export async function analyze(
  client: Anthropic,
  model: string,
  pdfBase64: string,
): Promise<[Analysis | null, Anthropic.Message]> {
  // create + parseo propio en vez de messages.parse(): parse() lanza un error con el JSON cortado
  // y se pierde la respuesta (y con ella el uso de tokens para el costo).
  const response = await client.messages.create({
    model,
    max_tokens: 16000,
    output_config: { effort: 'medium', format: zodOutputFormat(Analysis) },
    messages: [{
      role: 'user',
      content: [
        { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: pdfBase64 } },
        { type: 'text', text: PROMPT },
      ],
    }],
  });
  if (response.stop_reason !== 'end_turn') return [null, response];
  const text = response.content.find((b) => b.type === 'text')?.text ?? '';
  try {
    return [Analysis.parse(JSON.parse(text)), response];
  } catch {
    return [null, response];
  }
}

// ── Validación ─────────────────────────────────────
/** Problemas que impiden mostrar el análisis. Lista vacía = válido. */
export function validate(a: Analysis, pageCount: number): string[] {
  const problems: string[] = [];
  const okPages = (ps: number[]) => ps.length > 0 && ps.every((p) => p >= 1 && p <= pageCount);
  if (a.summary.length < 4 || a.summary.length > 6) problems.push(`summary tiene ${a.summary.length} afirmaciones`);
  a.summary.forEach((c, i) => okPages(c.pages) || problems.push(`summary[${i}] páginas inválidas ${c.pages}`));
  if (a.concepts.length < 5 || a.concepts.length > 8) problems.push(`concepts tiene ${a.concepts.length}`);
  a.concepts.forEach((c, i) => okPages(c.pages) || problems.push(`concepts[${i}] páginas inválidas ${c.pages}`));
  if (a.quiz.length !== 3) problems.push(`quiz tiene ${a.quiz.length} preguntas`);
  a.quiz.forEach((q, i) => {
    if (q.options.length !== 4 || q.correct < 0 || q.correct > 3) problems.push(`quiz[${i}] opciones/correct inválidos`);
    if (!okPages(q.pages)) problems.push(`quiz[${i}] páginas inválidas ${q.pages}`);
  });
  if (a.debate.length !== 5) problems.push(`debate tiene ${a.debate.length} preguntas`);
  return problems;
}

// ── Barajado ───────────────────────────────────────
function shuffle<T>(xs: T[], rng: () => number): T[] {
  for (let i = xs.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [xs[i], xs[j]] = [xs[j], xs[i]];
  }
  return xs;
}

/** Baraja las opciones: el modelo tiende a poner la correcta siempre en el mismo lugar.
 *  Cada pregunta recibe una posición correcta distinta (requiere quiz válido: 3 preguntas, 4 opciones). */
export function shuffleQuiz(a: Analysis, rng: () => number = Math.random): Analysis {
  const targets = shuffle([0, 1, 2, 3], rng);
  a.quiz.forEach((q, i) => {
    const [right] = q.options.splice(q.correct, 1);
    shuffle(q.options, rng);
    q.options.splice(targets[i], 0, right);
    q.correct = targets[i];
  });
  return a;
}

// ── Análisis con reintento ─────────────────────────
/** analyze + validate, con reintento. Mostrar el análisis solo si problems está vacío (ahí el quiz ya
 *  viene barajado); si no, analysis es el último intento inválido. Sumar el uso de todas las respuestas. */
export async function analyzeChecked(
  client: Anthropic,
  model: string,
  pdfBase64: string,
  pageCount: number,
  attempts = 2,
): Promise<{ analysis: Analysis | null; problems: string[]; responses: Anthropic.Message[] }> {
  let analysis: Analysis | null = null;
  let problems: string[] = [];
  const responses: Anthropic.Message[] = [];
  for (let i = 0; i < attempts; i++) {
    const [result, resp] = await analyze(client, model, pdfBase64);
    responses.push(resp);
    analysis = result;
    if (result === null) {
      problems = [`sin resultado (${resp.stop_reason})`];
      if (resp.stop_reason === 'refusal') break; // reintentar no cambia una negativa
      continue;
    }
    problems = validate(result, pageCount);
    if (problems.length === 0) return { analysis: shuffleQuiz(result), problems, responses };
  }
  return { analysis, problems, responses };
}
