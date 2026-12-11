"""Ejecutar: .venv/bin/python backend/test_analyze.py"""

import random
from types import SimpleNamespace

from analyze import Analysis, analyze_checked, cost, shuffle_quiz, validate


def sample(**over):
    base = {
        'summary': [{'text': 't', 'pages': [1]}] * 4,
        'simple': 's',
        'concepts': [{'term': 'c', 'definition': 'd', 'pages': [2]}] * 5,
        'quiz': [{'question': 'q', 'options': ['a', 'b', 'c', 'd'], 'correct': 0, 'explanation': 'e', 'pages': [3]}] * 3,
        'debate': ['d'] * 5,
    }
    return Analysis.model_validate(base | over)


assert validate(sample(), page_count=10) == []
assert validate(sample(), page_count=2)  # quiz cita la página 3 de un PDF de 2
assert validate(sample(summary=[{'text': 't', 'pages': []}] * 4), 10)  # afirmación sin página
assert validate(sample(quiz=[{'question': 'q', 'options': ['a', 'b', 'c', 'd'], 'correct': 4, 'explanation': 'e', 'pages': [1]}] * 3), 10)
assert validate(sample(debate=['d'] * 4), 10)
assert abs(cost('claude-haiku-5-5', 50_000, 5_000) - 0.0075) < 1e-9
assert abs(cost('claude-haiku-5-5', 200_000, 5_000) - 0.1125) < 1e-9  # tramo largo
assert abs(cost('claude-sonnet-5-5', 50_000, 5_000) - 0.15) < 1e-9

# barajado: la correcta sigue apuntando al mismo texto y deja de estar siempre en la misma posición
qs = [{'question': 'q', 'options': ['ok', 'x', 'y', 'z'], 'correct': 0, 'explanation': 'e', 'pages': [1]} for _ in range(3)]
positions = set()
for seed in range(20):
    a = shuffle_quiz(sample(quiz=[dict(q, options=list(q['options'])) for q in qs]), random.Random(seed))
    assert all(q.options[q.correct] == 'ok' and sorted(q.options) == ['ok', 'x', 'y', 'z'] for q in a.quiz)
    assert len({q.correct for q in a.quiz}) == 3  # nunca dos correctas en la misma posición
    positions |= {q.correct for q in a.quiz}
assert positions == {0, 1, 2, 3}


def fake_client(*outcomes):
    """Cliente falso: cada llamada a messages.parse devuelve el siguiente (stop_reason, Analysis | None)."""
    it = iter(outcomes)
    parse = lambda **kw: SimpleNamespace(stop_reason=(o := next(it))[0], parsed_output=o[1])
    return SimpleNamespace(messages=SimpleNamespace(parse=parse))


bad = sample(debate=['d'] * 4)
a, problems, rs = analyze_checked(fake_client(('end_turn', bad), ('end_turn', sample())), 'm', b'', 10)
assert problems == [] and len(rs) == 2  # inválido -> reintenta -> válido
a, problems, rs = analyze_checked(fake_client(('end_turn', bad), ('end_turn', bad)), 'm', b'', 10)
assert problems and a is bad and len(rs) == 2  # se rinde tras 2 intentos
a, problems, rs = analyze_checked(fake_client(('refusal', None)), 'm', b'', 10)
assert a is None and len(rs) == 1  # una negativa no se reintenta
a, problems, rs = analyze_checked(fake_client(('max_tokens', None), ('end_turn', sample())), 'm', b'', 10)
assert problems == [] and len(rs) == 2
print('ok')
