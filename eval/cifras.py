"""Verifica que cada cifra del análisis aparezca en la página que cita.

  .venv/bin/python -I eval/cifras.py    (después de eval/run.py --run)

Falsos positivos conocidos: cifras escritas en palabras en el PDF ("Ninety") y números de sección.
Los PDFs con ESCANEO en el nombre se comparan con su original MED (mismas páginas, sin capa de texto).
"""
import json, re, sys, glob, collections, logging
logging.disable(logging.WARNING)
from pypdf import PdfReader
num = lambda s: {n.rstrip('.') for n in re.findall(r'\d+(?:\.\d+)?', re.sub(r'(\d),(\d)', r'\1.\2', s)) if len(n.rstrip('.')) > 1 or '.' in n}
texts = {}
def page_text(pdf):
    if pdf not in texts:
        texts[pdf] = [re.sub(r'\s+', ' ', p.extract_text() or '').replace('−', '-') for p in PdfReader(pdf).pages]
    return texts[pdf]
for f in sorted(glob.glob('eval/out/real_*.json')):
    stem, model = f.split('/')[-1].rsplit('.', 1)[0].split('.', 1)
    pdf = 'eval/papers/' + stem.replace('ESCANEO', 'MED') + '.pdf'
    pt = page_text(pdf); a = json.load(open(f))
    ok = near = miss = 0; misses = []
    items = [(c['text'], c['pages']) for c in a['summary']] + [(q['explanation'], q['pages']) for q in a['quiz']] + [(c['definition'], c['pages']) for c in a['concepts']]
    for text, pages in items:
        for n in num(text):
            exact = ' '.join(pt[p-1] for p in pages if 1 <= p <= len(pt))
            around = ' '.join(pt[max(p-2,0):p+1][i] for p in pages for i in range(len(pt[max(p-2,0):p+1])))
            if n in num(exact): ok += 1
            elif n in num(around): near += 1
            else:
                miss += 1; misses.append(f'{n} (págs {pages}): {text[:90]}')
    pos = collections.Counter(q['correct'] for q in a['quiz'])
    tot = ok + near + miss
    print(f'{stem:36} {model:18} cifras {tot:3}  en pág citada {ok/tot:5.0%}  pág vecina {near:2}  no encontradas {miss:2}  correctas en {dict(pos)}')
    for m in misses: print('     ✗', m)
