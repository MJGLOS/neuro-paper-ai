# Spec: NeuroPaper AI — MVP de validación

Estado: **v2 aprobado por el colaborador** · 2026-12-10 · pendiente de revisión de la fundadora en el PR

Fuentes: intención confirmada en la entrevista, `docs/CONTEXTO.md`, `docs/AUDITORIA-2026-10-27.md` y la evaluación con papers reales (`docs/evaluacion.md`).

## Objetivo

Lograr que un estudiante suba un PDF real y reciba una ayuda que funcione para *entender* el paper: resumen, explicación sencilla, conceptos clave, quiz y preguntas de debate, con **el número de página donde se apoya cada afirmación**. Todo dentro de una cuenta que guarda su historial.

**Por qué ahora:** la fundadora quiere lanzar NeuroPaper como startup, y el sitio publicado no funciona (`app.js` da 404 y no hay backend ni clave).

**Usuarios de esta etapa**
- **Pruebas (gratis):** de 5 a 10 compañeros de ingeniería de sistemas de la fundadora que leen papers de IA.
- **Validación de pago:** de 1 a 3 estudiantes de medicina, contactadas a través de amigas de la fundadora.
- La visión de largo plazo son los universitarios en general, pero no se diseña para ellos todavía.

**Historias de usuario**
1. Como estudiante, entro con mi correo (enlace mágico, sin contraseña) y veo mi historial.
2. Subo un PDF de hasta 10 MB y 100 páginas y, en menos de 1 minuto (medido: ~15 s un paper de 10–16 páginas, ~30 s uno de 100), veo el resumen, la explicación sencilla, los conceptos, un quiz de 3 preguntas y 5 preguntas de debate.
3. Cada punto del resumen y cada explicación del quiz muestra la página o páginas de donde sale (ej.: "p. 4").
4. Si el PDF no se puede analizar (escaneado ilegible, demasiado largo, error de la IA), veo un mensaje claro y el intento no se descuenta de mi cuota.
5. Vuelvo otro día y abro un análisis anterior sin pagar otra llamada a la IA.
6. Con el plan gratis tengo **3 análisis al mes**. Al llegar al límite, veo cómo pasar a Pro (pago manual por Nequi o transferencia) y la fundadora activa mi cuenta a mano.
7. Puedo borrar un análisis o mi cuenta completa.

## Mapa de capacidades

Un solo spec. Los módulos están demasiado acoplados para justificar specs separados en un MVP de 2 a 3 semanas.

| Módulo | Responsabilidad | Depende de |
|---|---|---|
| `cuentas` | Login con enlace mágico, perfil con `plan` (`free` o `pro`) | — |
| `analisis` | Recibir el PDF, llamar a Claude, validar el JSON y guardar el resultado | `cuentas` |
| `historial` | Listar, abrir y borrar análisis | `analisis` |
| `cuota` | 3 por mes en `free`, ilimitado en `pro`, activación manual | `cuentas`, `analisis` |

Orden de construcción: `analisis` (primero sin login, para probar con PDFs reales) → `cuentas` → `historial` → `cuota`.

## Stack técnico

"Backend completo" significa autenticación, base de datos y lógica en el servidor, sin mantener servidores propios:

- **Frontend:** el HTML, CSS y JS sin framework que ya existe, servido en GitHub Pages. Sin paso de build.
- **Backend:** Supabase (plan gratis): Auth (enlace mágico), Postgres con Row Level Security y **una Edge Function** (`analyze`, TypeScript/Deno) que guarda la clave de Anthropic.
- **IA:** API de Claude con **Claude Haiku 5.5** (`claude-haiku-5-5`, effort `medium`), elegido en la evaluación con papers reales: ~100 % de cifras en la página citada, ~US$0,005 por paper normal. El modelo va en el secreto `CLAUDE_MODEL`; Sonnet 5.5 queda como posible "análisis profundo" (fuera de alcance del MVP). El PDF se envía como bloque `document`, así Claude lee texto, tablas y páginas escaneadas.
- **SDK en la función:** `@anthropic-ai/sdk` con `client.messages.create()` con `zodOutputFormat` y validación propia con el mismo esquema (`messages.parse()` lanza un error si el JSON viene cortado y se pierde el uso de tokens) (salida estructurada validada contra un esquema `zod`). Es un port directo de `backend/analyze.py`: mismo prompt, mismo esquema, `validate`, un reintento si la validación falla y barajado del quiz.
- **Límites medidos de la Edge Function (plan gratis):** 150 s de reloj, 2 s de CPU (esperar a Claude no cuenta), 256 MB de memoria. Un PDF de 100 páginas tarda ~30 s.
- **Cliente Supabase en el navegador:** `@supabase/supabase-js` desde CDN con la versión fija.
- **Se elimina:** `app.py` (Streamlit) y `app (1).js`, que se renombra a `app.js`.

## Comandos

```bash
# Frontend local
python3 -m http.server 8000                      # http://localhost:8000

# Backend local (requiere Supabase CLI y Docker)
supabase start
supabase db reset                                # aplica supabase/migrations/
supabase functions serve analyze --env-file supabase/.env.local

# Pruebas
deno test supabase/functions/analyze/
.venv/bin/python backend/test_analyze.py      # núcleo Python (evaluación)

# Despliegue
supabase db push
supabase secrets set ANTHROPIC_API_KEY=... CLAUDE_MODEL=...
supabase functions deploy analyze
git push                                         # GitHub Pages publica el frontend
```

## Estructura del proyecto

```
index.html, styles.css, app.js     → frontend (lo actual, corregido)
supabase/migrations/0001_init.sql  → tablas profiles y analyses, más las políticas RLS
supabase/functions/analyze/
  index.ts                         → auth, cuota, límites, guardado
  analyze.ts                       → prompt, esquema zod, llamada a Claude, validate, reintento, barajado
  analyze_test.ts                  → pruebas (port de backend/test_analyze.py)
backend/analyze.py, eval/          → núcleo en Python, solo para evaluar modelos y prompts
docs/                              → contexto, auditoría, ADRs
SPEC.md                            → este documento
```

## Modelo de datos

```sql
profiles (id uuid PK → auth.users, plan text default 'free' check (plan in ('free','pro')), created_at)
analyses (id uuid PK, user_id uuid → auth.users on delete cascade,
          file_name text, page_count int, result jsonb, model text,
          input_tokens int, output_tokens int, created_at timestamptz)
```

- RLS: cada usuario solo lee y borra sus propios `analyses`. Solo la Edge Function (con la service role key) inserta registros y cambia el `plan`.
- **El PDF no se guarda.** Se procesa en memoria y se descarta. Solo se guarda el JSON del resultado.
- Los tokens se guardan para calcular el costo real por análisis.

## Contrato de la Edge Function `analyze`

`POST /functions/v1/analyze` con el JWT del usuario y el PDF en base64.

| Respuesta | Cuándo |
|---|---|
| `200 { id, result }` | Análisis válido y guardado |
| `401` | Sin sesión |
| `402 { error: "quota" }` | `free` con 3 análisis o más en el mes actual |
| `413` | PDF de más de 10 MB o de más de 100 páginas (300 páginas son ~1,08M tokens y no caben en el contexto de 1M) |
| `422 { error: "invalid_output" }` | El modelo devolvió algo que no pasa la validación tras 1 reintento. No cuenta en la cuota |
| `502` | Falló la API de Claude. No cuenta en la cuota |

Forma del `result` (validada en `analyze.ts`):

```json
{
  "summary":  [{ "text": "…", "pages": [3, 4] }],
  "simple":   "…",
  "concepts": [{ "term": "…", "definition": "…", "pages": [2] }],
  "quiz":     [{ "question": "…", "options": ["…","…","…","…"], "correct": 0,
                 "explanation": "…", "pages": [5] }],
  "debate":   ["…", "…", "…", "…", "…"]
}
```

Reglas de validación: `summary` tiene entre 4 y 6 afirmaciones. `quiz` tiene exactamente 3 preguntas, cada una con 4 opciones y `correct` entre 0 y 3. `debate` tiene 5 preguntas. `concepts` tiene entre 5 y 8. Cada `pages` tiene al menos un número y todos están entre 1 y `page_count`. Lo que no cumpla se rechaza, no se repara a medias: se reintenta una vez (no si el modelo se negó) y, si vuelve a fallar, `422`.

Barajado: el modelo tiende a poner la correcta siempre en la misma letra, así que la función baraja las opciones y da a cada pregunta una posición correcta distinta.

Prompt: el de `backend/analyze.py` (ya sin "de neurociencia" ni "Conexión con IA", y pidiendo que todo salga solo del documento).

`page_count` se obtiene en la función con `pdf-lib` (única dependencia nueva además de `zod`; ver Preguntas abiertas).

## Estilo de código

Seguir el idioma del `app.js` actual: `'use strict'`, funciones pequeñas con nombre, comentarios de sección `// ── X ──` e interfaz en español.

```ts
// ── Validación ─────────────────────────────────────
export function validate(r: unknown, pageCount: number): Result {
  const ok = (p: unknown) => Array.isArray(p) && p.every(n => Number.isInteger(n) && n >= 1 && n <= pageCount);
  if (!Array.isArray(r?.quiz) || r.quiz.length !== 3) throw new Error('quiz');
  // …
  return r as Result;
}
```

- Nunca se meten datos del modelo en HTML con `innerHTML` ni en atributos `onclick`. Se usa `textContent` y `addEventListener`, lo que corrige el hallazgo 9 de la auditoría.
- Sin dependencias nuevas sin preguntar. Las únicas previstas son `supabase-js` en el navegador y, en la función, `@anthropic-ai/sdk`, `zod` y `pdf-lib`, todas con versión fija.

## Estrategia de pruebas

- **Unitarias (`deno test`):** `analyze.ts` (port de `backend/test_analyze.py`), con salidas buenas, salidas con un campo faltante, `correct` fuera de rango, páginas inexistentes y número equivocado de preguntas, más el barajado y el reintento con un cliente falso. Es la lógica con más ramas, así que se prueba primero.
- **Set de papers reales (antes de cambiar prompt o modelo):** ya existe. `eval/run.py` analiza los PDFs de `eval/papers/` (ignorado por git, por derechos de autor) y `eval/cifras.py` comprueba que cada cifra esté en la página citada. Resultados en `docs/evaluacion.md`.
- **RLS:** verificar a mano con dos cuentas que A no ve los análisis de B.

## Fronteras

- **Siempre:** ramas y PRs (el repo es de la fundadora; nunca hacer push directo a `main`). Correr `deno test` antes de cada commit. Si cambia el prompt, cambiarlo en `analyze.ts` y `backend/analyze.py` a la vez y repetir la evaluación. Validar en el servidor el tamaño, el tipo y la salida del modelo. Registrar los tokens de cada análisis.
- **Preguntar antes:** cambios al esquema de la base de datos, dependencias nuevas, cambiar de modelo, cambiar precios o límites, cualquier cosa que guarde el PDF.
- **Nunca:** poner la clave de API o la service role key en el frontend o en git. Anunciar en la página una función que no exista. Mostrar afirmaciones sin página como si estuvieran respaldadas.

## Criterios de éxito

**Técnicos (al cerrar las 2 o 3 semanas)**
- [ ] El sitio público carga sin errores 404 ni errores en la consola.
- [ ] Los PDFs reales del set se analizan bien desde la función desplegada, en menos de 60 s cada uno.
- [x] Al menos el 80 % de las cifras aparecen en la página citada (medido: ~100 % con Haiku 5.5, `docs/evaluacion.md`). Repetir tras cualquier cambio de prompt o modelo.
- [ ] La clave no aparece en ningún archivo del frontend ni del historial de git.
- [ ] La cuota bloquea el 4.º análisis del mes en `free` y no lo bloquea en `pro`.
- [x] El costo cabe en US$20 al mes con el uso esperado: 10 usuarios × 3 análisis cuestan ~US$0,15 con papers normales y ~US$5,40 en el peor caso (todos de 100 páginas a ~US$0,18).

**De producto (unas 6 semanas, medidos con SQL sobre `analyses`)**
- [ ] De 5 a 10 compañeros completan al menos 1 análisis.
- [ ] Al menos la mitad hace un 2.º análisis otro día, sin que nadie se lo pida.
- [ ] De 1 a 3 estudiantes de medicina pagan Pro (registro manual).

## Fuera de alcance

Pasarela de pagos automática, plan Institución, chatbot, comparación de papers, exportaciones, app móvil, adaptación por carrera, seguimiento de errores del quiz y repaso espaciado (P2). En la sección de precios queda solo "Gratis: 3/mes" y "Pro: acceso anticipado, escríbenos". El resto se quita.

## Preguntas abiertas

1. **Precio Pro:** la fundadora propone US$15,99 al mes; la alternativa es COP 24.900 / US$9,99. Con Haiku el costo de IA no limita ninguno de los dos (un usuario Pro tendría que analizar ~55 documentos de 100 páginas al mes para costar US$9,99). Lo decide la fundadora y no bloquea el desarrollo.
2. **Tamaño máximo de la petición a la Edge Function:** la documentación de Supabase no lo publica. Un PDF de 10 MB en base64 son ~13,5 MB. Se prueba en la tarea 1; si falla, el navegador sube el PDF a Supabase Storage, la función lo lee y lo borra al terminar.
3. **`pdf-lib` y los 2 s de CPU:** contar páginas de un PDF de 10 MB debería tardar mucho menos, pero se mide en la tarea 1.
4. **Aviso de privacidad:** el texto exacto (qué se guarda, que el PDF se envía a Anthropic, cómo borrar los datos) lo revisa la fundadora.
5. **Plan gratis de Supabase:** el proyecto se pausa tras 7 días sin actividad (se reactiva a mano). Pro cuesta US$25 al mes, más que el presupuesto; se revisa si hay usuarios reales.

### Resueltas
- **Modelo:** Claude Haiku 5.5 (evaluación del 2026-12-10).
- **Límite de páginas:** 100 (300 no caben en el contexto; 100 tardan ~30 s, dentro de los 150 s).
- **Citas:** las páginas van dentro del JSON. La API de Citations de Claude no se puede combinar con salida estructurada, y la evaluación dio ~100 % de cifras en la página citada sin ella.
