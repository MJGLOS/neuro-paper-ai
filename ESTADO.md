# Estado de NeuroPaper AI — dónde quedamos

Última sesión: **2026-12-30** · PRs #1–#4 fusionados. Rama `rediseno` subida con un PR que trae las tareas 4, 5 y 6 y el rediseño.

## Hecho
- Auditoría del repo y del sitio: `docs/AUDITORIA-2026-10-27.md`. El sitio publicado no funciona (`app.js` da 404, sin backend ni clave).
- Intención confirmada (entrevista):
  - **Usuarios:** compañeros de sistemas de la fundadora que leen papers de IA (pruebas gratis) y estudiantes de medicina, a través de sus amigas (validar el pago).
  - **Éxito en ~6 semanas:** de 5 a 10 usuarios, la mitad vuelve por su cuenta, y de 1 a 3 pagos.
  - **Límites:** ~US$20 al mes y 5–10 h por semana por persona.
- Primer borrador de `SPEC.md`, desactualizado: hay que reescribirlo con las decisiones de abajo.
- Núcleo de análisis: `backend/analyze.py` (prompt, esquema, `validate`, `cost`) y `backend/test_analyze.py`, que pasa.
- `analyze_checked()`: reintenta una vez si `validate()` falla o la respuesta se corta (no reintenta una negativa) y baraja las opciones del quiz (cada pregunta con la correcta en una posición distinta). Lo usa `eval/run.py`, que suma el costo de cada intento.
- Evaluación con 4 papers **reales** (ResNet, BERT, ayuno en Nat Commun, probióticos en Transl Psychiatry) más un escaneo generado: los 10 análisis fueron válidos al primer intento y ~100 % de las cifras estaban en la página citada en los dos modelos. Costó US$0,57. Resultados en `docs/evaluacion.md`; la verificación de cifras es `eval/cifras.py`. Los PDFs ficticios están en `eval/papers/ficticios/`.
- Evaluación anterior (`eval/run.py`) con 5 PDFs ficticios costó US$1,76. Haiku 5.5 y Sonnet 5.5 tuvieron 100 % de cifras en la página citada. Haiku es entre 15 y 20 veces más barato.

- **Tarea 1 hecha (2026-12-29):** proyecto de Supabase **NeuroPaper AI** (ref `yfnszxyecqwsgncpswqi`, East US Ohio, plan gratis) en la organización NeuroPaper de la fundadora; el colaborador es Administrator. CLI 3.8.0, `supabase init` (crea `supabase/config.jsonc`) y `supabase link` hechos. Secretos `ANTHROPIC_API_KEY` (la misma del `.env`) y `CLAUDE_MODEL=claude-haiku-5-5` guardados desde la Terminal del usuario.
- **Tarea 2 hecha (2026-12-29):** `supabase/functions/analyze/analyze.ts` (port del núcleo) con `analyze_test.ts`; pasan `deno test -R supabase/functions/analyze/` y `deno check`. Prueba de humo real con ResNet en Haiku 5.5: válido al primer intento, 14 s, 44K/2,6K tokens (~US$0,006). Usa `messages.create` + `zodOutputFormat` en vez de `messages.parse` (este lanza con JSON cortado y se pierde el uso). Deno 2.9.10 instalado; versiones fijas: `@anthropic-ai/sdk@1.21.0`, `zod@4.6.7`.
- **Tarea 3 hecha (2026-12-29):** Edge Function `analyze` (`index.ts`) desplegada en Supabase, con `verify_jwt` activo (pide la clave anon del proyecto). Los 5 papers reales y uno de 9,8 MB (13 MB en base64) responden 200 en 11–15 s, válidos al primer intento, ~US$0,005 cada uno; 101 páginas → 413 sin llamar a Claude; `pdf-lib` tarda menos de 100 ms. No hace falta el plan B de Storage. Detalles en `docs/evaluacion.md`.
  - **Ojo:** la función todavía no pide login. Cualquiera con la clave anon puede gastar créditos; la clave aún no está publicada en ningún lado. Hay que poner el login (tarea 5) antes o junto con publicar el frontend con esa clave.
- **Tarea 4 hecha (2026-12-29):** `app (1).js` → `app.js`; llama a la función (no a Anthropic), todo con `textContent`/`addEventListener`, páginas ("p. 4") en resumen, conceptos y explicaciones del quiz, sin la pestaña "Conexión con IA", mensajes para 400/413/422/502. La función ahora responde CORS solo a `http://localhost:8000` y `https://mjglos.github.io`. Probado en Chrome con Playwright (ResNet de punta a punta, quiz, 101 páginas, consola sin errores). Se cambió una línea del prompt (explicaciones sin letras de opción); evaluación repetida en `docs/evaluacion.md`.
  - El sitio de GitHub Pages (https://mjglos.github.io/neuro-paper-ai/) publica `main`: fusionar la tarea 4 publica la clave anon y deja la función abierta hasta el login (tarea 6).
- **Tarea 5 hecha (2026-12-29):** `supabase/migrations/0001_init.sql` (profiles, analyses, trigger de perfil free, RLS) y `supabase/tests/rls.sql`, que pasa en local (y falla si se abre un hueco). **Falta aplicarla al proyecto remoto** (`supabase db push --remote`, lo corre el usuario).
- **Tarea 6 en curso (2026-12-29):** login con enlace mágico (supabase-js 2.120.0 desde jsDelivr con hash SRI). La función exige sesión (la clave anon ya recibe 401, desplegada) y guarda el análisis con la service role vía REST (sin dependencias nuevas); responde `{ id, result }`. Migración aplicada en remoto y URLs de Auth configuradas por el usuario; el login funcionó. Falta ver una fila guardada en `analyses` (el correo de Supabase llegó a su límite por hora).
  - El correo de Supabase por defecto solo envía a miembros de la organización y pocos por hora: para usuarios reales hace falta un SMTP propio (por ejemplo Resend) antes de publicar.
- **Rediseño (2026-12-29/30, rama `rediseno`):** pasó por varias versiones con el usuario (sobria → azul y lima → oscura). La final sigue las dos imágenes de referencia que mandó (estilo "laboratorio de noche"), sin los elementos que delatan IA:
  - Tema único oscuro, violeta + cian, Plus Jakarta Sans (cursiva real) + Geist Mono, íconos Phosphor.
  - Imágenes: dibujos de **Santiago Ramón y Cajal** (dominio público, Wikimedia Commons) convertidos en líneas luminosas en `img/` (~1,4 MB en total). Crédito en el pie.
  - Inicio: marco redondeado, menú en píldora, neurona con órbitas, 5 tarjetas de vidrio. Ejemplo real de ResNet en su propia sección. Logo nuevo (`logo.svg`, N de neuronas sobre una hoja).
  - Resultados: barra lateral con las pestañas y anillo con el puntaje real del quiz.
  - Parallax con scroll (CSS `animation-timeline`, sin JS) y con el mouse en el inicio; todo se detiene con "reducir movimiento".
  - Sin buscador, sin cifras inventadas, sin avatares falsos.
  - Falta: aprobación de la fundadora y un contacto real para pedir Pro ("Pronto publicamos cómo pedirlo").

## Punto de pausa (2026-12-30, tarde)
0. PR #6 (`tarea-6b/medir-y-cerebro`, base `rediseno`) abierto: cerebro de la referencia, título «Beyond the Paper. Into the Mind.», parallax en toda la app, secciones a todo el ancho, medir_funcion.sh con NP_TOKEN. Fusionar después del #5.
1. Que la fundadora revise y fusione el PR de `rediseno` (tareas 4–6 + rediseño). Al fusionarlo, GitHub Pages publica el sitio nuevo; la clave anon ya no es un riesgo porque la función exige sesión.
2. Terminar la tarea 6: entrar (cuando el correo de Supabase deje), analizar un paper y ver la fila en `analyses` con tokens reales; comprobar que 422/502 no guardan fila.
3. ~~Actualizar `eval/medir_funcion.sh`~~ hecho (rama `tarea-6b/medir-y-cerebro`): usa `NP_TOKEN` (token de sesión). Misma rama: cerebro como imagen (`img/brain.jpg`, recortado de la referencia que eligió el usuario) en inicio y resultados, con destellos y "respiración" en CSS (se descartó el canvas `brain.js`); título «Beyond the Paper. Into the Mind.»; parallax en toda la app (puntero en :root, fondo de neuronas fijo, tarjetas a distinta profundidad).
4. SMTP propio antes de usuarios reales. Luego tareas 7+ (historial, cuota con backfill de `profiles`).

## Decisiones tomadas
- **Backend en Supabase** (decidido el 2026-12-10; antes era Azure o AWS sin Supabase, y la fundadora no tiene Azure for Students activado).
- Repo de la fundadora (MJGLOS/neuro-paper-ai). El usuario es colaborador: trabajar con ramas y PRs.
- Límite de **100 páginas** por documento (2026-12-10; antes 300). Con ~3.600 tokens por página, 300 páginas son 1,08M tokens y no caben en el contexto de 1M de Haiku. 100 páginas: ~360K tokens, ~30 s, ~US$0,18.
- Modelo: **Haiku 5.5** (fijado tras la evaluación con papers reales: unos US$0,005 por paper). Sonnet 5.5 queda como "análisis profundo".
- Se quita la pestaña "Conexión con IA". Cada afirmación lleva su número de página.

## Pendiente (en este orden)
1. Arquitectura en Supabase: el núcleo pasa a **TypeScript en una Edge Function** (`messages.parse` + `zodOutputFormat`); el Python queda para la evaluación. Plan gratis para empezar (se pausa tras 7 días sin uso; Pro cuesta US$25 al mes).
2. Decidir el **precio de Pro**: la fundadora propone US$15.99. Yo propuse COP 24.900 / US$9.99. Con Haiku hay margen para cualquiera de los dos.
3. `SPEC.md` v2 aprobado por el usuario (2026-12-10) y PR #1 abierto; falta la revisión de la fundadora.
4. Plan en `tasks/plan.md` y tareas en `tasks/todo.md` (11 tareas, 3 fases). El proyecto de Supabase va **a nombre de la fundadora** (ella lo crea y nos invita). La cuenta de Anthropic **tiene límite de gasto mensual** (confirmado el 2026-12-29).

## Cómo correr
```bash
NP_TOKEN=... eval/medir_funcion.sh archivo.pdf...   # mide la función desplegada (gasta créditos)
supabase functions deploy analyze   # desplegar
deno test -R supabase/functions/analyze/   # pruebas del núcleo TS
uv venv .venv && uv pip install --python .venv/bin/python -r requirements.txt
.venv/bin/python backend/test_analyze.py   # pruebas
.venv/bin/python eval/run.py               # estimación gratis
.venv/bin/python eval/run.py --run         # análisis real (gasta créditos)
```
`.env` tiene `ANTHROPIC_API_KEY` (no versionado). El script ignora a propósito el proxy local OmniRoute (`ANTHROPIC_BASE_URL`).
