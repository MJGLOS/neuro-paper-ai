// Ejecutar: deno test supabase/functions/analyze/  (port de backend/test_analyze.py, sin gastar créditos)
import type Anthropic from '@anthropic-ai/sdk';
import { assert, assertEquals } from 'jsr:@std/assert@1.0.19';
import { type Analysis, analyzeChecked, PROMPT, shuffleQuiz, validate } from './analyze.ts';

function sample(over: Partial<Analysis> = {}): Analysis {
  return {
    summary: Array.from({ length: 4 }, () => ({ text: 't', pages: [1] })),
    simple: 's',
    concepts: Array.from({ length: 5 }, () => ({ term: 'c', definition: 'd', pages: [2] })),
    quiz: Array.from({ length: 3 }, () => ({ question: 'q', options: ['a', 'b', 'c', 'd'], correct: 0, explanation: 'e', pages: [3] })),
    debate: Array(5).fill('d'),
    ...over,
  };
}

Deno.test('validate', () => {
  assertEquals(validate(sample(), 10), []);
  assert(validate(sample(), 2).length); // quiz cita la página 3 de un PDF de 2
  assert(validate(sample({ summary: Array(4).fill({ text: 't', pages: [] }) }), 10).length); // afirmación sin página
  assert(validate(sample({ quiz: Array(3).fill({ question: 'q', options: ['a', 'b', 'c', 'd'], correct: 4, explanation: 'e', pages: [1] }) }), 10).length);
  assert(validate(sample({ debate: Array(4).fill('d') }), 10).length);
  assert(validate(sample({ concepts: [] }), 10).length);
});

Deno.test('el prompt es idéntico al de backend/analyze.py', async () => {
  const py = await Deno.readTextFile(new URL('../../../backend/analyze.py', import.meta.url));
  assertEquals(py.match(/PROMPT = """([\s\S]*?)"""/)![1], PROMPT);
});

// generador con semilla (mulberry32) para que el barajado sea reproducible
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

Deno.test('barajado: la correcta sigue en su texto y cambia de posición', () => {
  const positions = new Set<number>();
  for (let seed = 0; seed < 20; seed++) {
    const quiz = Array.from({ length: 3 }, () => ({ question: 'q', options: ['ok', 'x', 'y', 'z'], correct: 0, explanation: 'e', pages: [1] }));
    const a = shuffleQuiz(sample({ quiz }), seeded(seed));
    for (const q of a.quiz) {
      assertEquals(q.options[q.correct], 'ok');
      assertEquals([...q.options].sort(), ['ok', 'x', 'y', 'z']);
    }
    assertEquals(new Set(a.quiz.map((q) => q.correct)).size, 3); // nunca dos correctas en la misma posición
    a.quiz.forEach((q) => positions.add(q.correct));
  }
  assertEquals(positions, new Set([0, 1, 2, 3]));
});

/** Cliente falso: cada llamada a messages.create devuelve el siguiente [stop_reason, Analysis | texto]. */
function fakeClient(...outcomes: [string, Analysis | string][]) {
  let i = 0;
  const create = () => {
    const [stop_reason, out] = outcomes[i++];
    const text = typeof out === 'string' ? out : JSON.stringify(out);
    return Promise.resolve({ stop_reason, content: [{ type: 'text', text }] });
  };
  return { messages: { create } } as unknown as Anthropic;
}

Deno.test('analyzeChecked: reintento', async () => {
  const bad = sample({ debate: Array(4).fill('d') });
  let r = await analyzeChecked(fakeClient(['end_turn', bad], ['end_turn', sample()]), 'm', '', 10);
  assert(r.problems.length === 0 && r.responses.length === 2); // inválido -> reintenta -> válido

  r = await analyzeChecked(fakeClient(['end_turn', bad], ['end_turn', bad]), 'm', '', 10);
  assert(r.problems.length && r.analysis?.debate.length === 4 && r.responses.length === 2); // se rinde tras 2

  r = await analyzeChecked(fakeClient(['refusal', '']), 'm', '', 10);
  assert(r.analysis === null && r.responses.length === 1); // una negativa no se reintenta

  r = await analyzeChecked(fakeClient(['max_tokens', '{"summary": ['], ['end_turn', sample()]), 'm', '', 10);
  assert(r.problems.length === 0 && r.responses.length === 2); // cortado -> reintenta

  r = await analyzeChecked(fakeClient(['end_turn', '{"simple": 1}'], ['end_turn', sample()]), 'm', '', 10);
  assert(r.problems.length === 0 && r.responses.length === 2); // no cumple el esquema -> reintenta
});
