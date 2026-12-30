# Tareas — NeuroPaper AI MVP

Plan y riesgos: `tasks/plan.md`. Spec: `SPEC.md` v2.
Cada tarea va en su propia rama y PR contra `main` (el repo es de la fundadora).

---

## Tarea 1: Herramientas y proyecto de Supabase

**Descripción:** Instalar Deno y la CLI de Supabase, ejecutar `supabase init` en el repo y enlazarlo a un proyecto remoto en el plan gratis. Guardar `ANTHROPIC_API_KEY` y `CLAUDE_MODEL=claude-haiku-5-5` como secretos.

**Criterios de aceptación:**
- [x] `deno --version` y `supabase --version` funcionan
- [x] `supabase/config.jsonc` (la CLI 3.x ya no crea `config.toml`) en el repo y `supabase link` hecho contra el proyecto remoto
- [x] `supabase secrets list` muestra `ANTHROPIC_API_KEY` y `CLAUDE_MODEL` (y ninguna clave queda en git)

**Verificación:**
- [x] `git grep -n "sk-ant"` no encuentra nada
- [x] Manual: el proyecto aparece en el panel de Supabase

**Dependencias:** Ninguna. La fundadora crea el proyecto con su cuenta (plan gratis) e invita al colaborador como miembro.

**Archivos:** `supabase/config.jsonc`, `supabase/.gitignore`

**Tamaño:** XS

---

## Tarea 2: Núcleo `analyze.ts` en TypeScript con pruebas

**Descripción:** Portar `backend/analyze.py` a `supabase/functions/analyze/analyze.ts`: mismo prompt (literal), esquema `zod`, `validate`, `shuffleQuiz` (posición correcta distinta por pregunta) y `analyzeChecked` (un reintento, sin reintentar negativas), usando `client.messages.create()` + `zodOutputFormat` (ver SPEC: `parse()` lanza con JSON cortado). El cliente se recibe como parámetro.

**Criterios de aceptación:**
- [x] Las pruebas cubren lo mismo que `backend/test_analyze.py`: validación (páginas, conteos, `correct`), barajado y reintento con cliente falso
- [x] El prompt es idéntico al de `backend/analyze.py`
- [x] Dependencias con versión fija: `@anthropic-ai/sdk`, `zod`

**Verificación:**
- [x] `deno test -R supabase/functions/analyze/` pasa
- [x] `deno check supabase/functions/analyze/analyze.ts` sin errores

**Dependencias:** Tarea 1 (Deno)

**Archivos:** `supabase/functions/analyze/analyze.ts`, `supabase/functions/analyze/analyze_test.ts`, `supabase/functions/analyze/deno.json`

**Tamaño:** S

---

## Tarea 3: Edge Function `analyze` desplegada y medida con papers reales

**Descripción:** `index.ts` recibe `{ pdf: base64 }`, rechaza con `413` si pasa de 10 MB o de 100 páginas (contadas con `pdf-lib`), llama a `analyzeChecked` y responde `200 { result }`, `422` o `502`. Todavía sin login ni guardado. Se despliega y se mide: resuelve las preguntas abiertas 2 y 3 del spec.

**Criterios de aceptación:**
- [x] Los 4 papers reales de `eval/papers/` y el escaneado responden `200` en menos de 60 s cada uno desde la función desplegada
- [x] Un PDF de ~10 MB llega a la función (o se documenta el límite real y se aplica el plan B de `tasks/plan.md`)
- [x] Un PDF de 101 páginas recibe `413` sin llamar a Claude; se anota el tiempo de CPU de `pdf-lib`

**Verificación:**
- [x] `deno test -R supabase/functions/analyze/` pasa
- [x] Manual: `curl` a la función con cada PDF; resultados (tiempo, tokens, costo) añadidos a `docs/evaluacion.md`
- [x] Preguntas abiertas 2 y 3 de `SPEC.md` movidas a "Resueltas"

**Dependencias:** Tarea 2

**Archivos:** `supabase/functions/analyze/index.ts`, `supabase/functions/analyze/deno.json`, `docs/evaluacion.md`, `SPEC.md`

**Tamaño:** S

---

## Tarea 4: Frontend conectado a la función

**Descripción:** Renombrar `app (1).js` a `app.js`, cambiar `callAPI` para que llame a la función (no a Anthropic) y reescribir `renderResults` con `textContent` y `addEventListener` (hallazgo 9 de la auditoría). Mostrar las páginas ("p. 4") en el resumen, los conceptos y las explicaciones del quiz. Quitar la pestaña "Conexión con IA". Mensajes claros para `413`, `422` y `502`.

**Criterios de aceptación:**
- [x] Subir un paper real en `http://localhost:8000` muestra resumen, explicación sencilla, conceptos, quiz y debate con sus páginas
- [x] `git grep -n "innerHTML\|onclick=" app.js` no encuentra datos del modelo metidos en HTML
- [x] Un PDF de más de 100 páginas muestra el mensaje de límite

**Verificación:**
- [x] Manual: consola del navegador sin errores ni 404
- [x] Manual: el quiz marca bien la respuesta correcta tras el barajado

**Dependencias:** Tarea 3

**Archivos:** `app.js` (renombrado), `index.html`, `styles.css`

**Tamaño:** M

---

## Checkpoint 1 (tras las tareas 1 a 4)
- [x] `deno test` pasa
- [x] Un paper real de punta a punta desde el navegador local
- [ ] Revisión con el usuario antes de seguir

---

## Tarea 5: Esquema `profiles` + `analyses` con RLS

**Descripción:** Migración `0001_init.sql` con las tablas del spec, un trigger que crea el `profile` (plan `free`) al registrarse y políticas RLS: cada usuario lee y borra solo sus `analyses` y lee su `profile`; nadie cambia `plan` desde el cliente.

**Criterios de aceptación:**
- [x] `supabase db reset` aplica la migración sin errores
- [x] Con dos usuarios de prueba, A no puede leer ni borrar filas de B, ni cambiar su propio `plan`
- [x] Borrar un usuario de `auth.users` borra sus `analyses` (cascada)

**Verificación:**
- [x] Script SQL de verificación de RLS en `supabase/tests/rls.sql`, ejecutado en local

**Dependencias:** Tarea 1

**Archivos:** `supabase/migrations/0001_init.sql`, `supabase/tests/rls.sql`

**Tamaño:** S

---

## Tarea 6: Login con enlace mágico; la función exige sesión y guarda el análisis

**Descripción:** En el frontend, entrar con el correo (enlace mágico) y cerrar sesión. La función responde `401` sin sesión válida y, si el análisis es válido, lo inserta en `analyses` con `file_name`, `page_count`, `model` y tokens (sumados de todos los intentos), y responde `200 { id, result }`.

**Criterios de aceptación:**
- [ ] Sin sesión, la función responde `401` y el frontend pide entrar
- [ ] Tras un análisis válido hay una fila nueva en `analyses` con los tokens reales
- [ ] Un análisis inválido (`422`) o un fallo (`502`) no crea fila

**Verificación:**
- [ ] `deno test` pasa
- [ ] Manual: entrar con un correo real, analizar un paper y ver la fila en el panel

**Dependencias:** Tareas 4 y 5

**Archivos:** `supabase/functions/analyze/index.ts`, `app.js`, `index.html`

**Tamaño:** M

---

## Tarea 7: Historial: listar, abrir y borrar análisis

**Descripción:** Vista con los análisis del usuario (nombre del archivo y fecha). Abrir uno lo muestra sin llamar a la IA; borrar lo elimina tras confirmar. Todo directo con `supabase-js` y RLS.

**Criterios de aceptación:**
- [ ] Al volver a entrar se ven los análisis anteriores, del más reciente al más antiguo
- [ ] Abrir uno no genera ninguna llamada a la función
- [ ] Borrar uno pide confirmación y desaparece de la lista y de la base

**Verificación:**
- [ ] Manual: pestaña de red sin llamadas a `analyze` al abrir del historial

**Dependencias:** Tarea 6

**Archivos:** `app.js`, `index.html`, `styles.css`

**Tamaño:** S

---

## Tarea 8: Borrar la cuenta

**Descripción:** Botón "Borrar mi cuenta" con confirmación. Una función `delete-account` (con la service role key) borra el usuario de `auth.users`; la cascada borra sus análisis.

**Criterios de aceptación:**
- [ ] Tras borrar, la sesión se cierra y el correo puede registrarse de nuevo desde cero
- [ ] No quedan filas en `analyses` ni `profiles` de ese usuario
- [ ] La función solo borra al usuario del JWT, nunca a otro

**Verificación:**
- [ ] Manual con una cuenta de prueba; consulta SQL que confirma 0 filas

**Dependencias:** Tarea 6

**Archivos:** `supabase/functions/delete-account/index.ts`, `app.js`

**Tamaño:** S

---

## Checkpoint 2 (tras las tareas 5 a 8)
- [ ] `supabase/tests/rls.sql` pasa
- [ ] Con dos cuentas reales, A no ve los análisis de B
- [ ] Revisión con el usuario

---

## Tarea 9: Cuota de 3 análisis al mes en `free`

**Descripción:** Antes de llamar a Claude, la función cuenta los análisis del mes actual; si el plan es `free` y hay 3 o más, responde `402 { error: "quota" }`. El frontend muestra cuántos quedan y, al llegar al límite, cómo pasar a Pro (pago manual).

**Criterios de aceptación:**
- [ ] El 4.º análisis del mes en `free` recibe `402` sin llamar a Claude
- [ ] Con `plan = 'pro'` (cambiado en el panel) no hay límite
- [ ] Los análisis fallidos no cuentan

**Verificación:**
- [ ] `deno test` pasa (lógica de la cuota como función pura con prueba)
- [ ] Manual: cuenta de prueba con 3 análisis → 4.º bloqueado → cambiar a `pro` → permitido

**Dependencias:** Tarea 6

**Archivos:** `supabase/functions/analyze/index.ts`, `supabase/functions/analyze/analyze.ts`, `app.js`

**Tamaño:** S

---

## Tarea 10: Limpieza de la página, precios y aviso de privacidad

**Descripción:** Precios: "Gratis: 3 al mes" y "Pro: acceso anticipado, escríbenos" (con el precio que decida la fundadora). Quitar todo lo que anuncie funciones que no existen. Aviso de privacidad (qué se guarda, que el PDF se envía a Anthropic y no se guarda, cómo borrar los datos). Borrar `app.py`.

**Criterios de aceptación:**
- [ ] Ninguna sección anuncia algo fuera del alcance del spec
- [ ] El aviso de privacidad está enlazado desde la página y lo aprobó la fundadora
- [ ] `app.py` ya no está en el repo

**Verificación:**
- [ ] Manual: lectura completa de la página con la fundadora

**Dependencias:** Tarea 9; precio y texto de privacidad decididos por la fundadora

**Archivos:** `index.html`, `styles.css`, `app.py` (borrado), `privacidad.html`

**Tamaño:** M

---

## Tarea 11: Despliegue y verificación de los criterios técnicos

**Descripción:** Publicar el frontend en GitHub Pages, desplegar las funciones y migraciones al proyecto remoto, configurar la URL del sitio para los enlaces mágicos y recorrer los criterios técnicos de `SPEC.md`.

**Criterios de aceptación:**
- [ ] El sitio público carga sin 404 ni errores en consola y completa un análisis con una cuenta real
- [ ] La clave de Anthropic y la service role key no aparecen en el frontend ni en el historial de git
- [ ] Criterios técnicos de `SPEC.md` marcados

**Verificación:**
- [ ] `git log -p | grep -c "sk-ant"` da 0
- [ ] Manual: flujo completo en el móvil y en el computador

**Dependencias:** Tareas 1 a 10

**Archivos:** `supabase/config.toml`, `SPEC.md`, `ESTADO.md`

**Tamaño:** S

---

## Checkpoint final
- [ ] Todos los criterios técnicos de `SPEC.md` cumplidos
- [ ] Revisión con la fundadora antes de invitar a los primeros usuarios
