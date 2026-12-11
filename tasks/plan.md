# Plan de implementación: NeuroPaper AI — MVP de validación

Basado en `SPEC.md` v2 (2026-12-10). Lista de tareas: `tasks/todo.md`.

## Resumen

Pasar del sitio estático roto (llama a Anthropic desde el navegador, sin clave) a: frontend actual corregido + Supabase (Auth con enlace mágico, Postgres con RLS y una Edge Function `analyze` en TypeScript con Claude Haiku 5.5). Primero el análisis sin login, porque ahí están los riesgos; después cuentas, historial, cuota y limpieza para lanzar.

## Decisiones de arquitectura

- **Lo riesgoso primero.** La tarea 3 despliega la función y resuelve las dos incógnitas del spec (tamaño máximo de petición y CPU de `pdf-lib`) antes de construir login o base de datos encima.
- **Núcleo en un archivo puro** (`analyze.ts`) con el cliente de Anthropic inyectable, para probarlo con `deno test` sin gastar créditos (igual que `backend/test_analyze.py`).
- **La cuota se cuenta con los análisis guardados del mes.** Solo se guarda un análisis si fue válido, así que los fallos no cuentan sin lógica extra.
- **Pro se activa a mano** cambiando `profiles.plan` en el panel de Supabase. Sin pasarela.
- **Frontend sin build:** `supabase-js` desde CDN con versión fija.

## Lista de tareas

### Fase 0: Preparación
- [ ] Tarea 1: Herramientas y proyecto de Supabase

### Fase 1: Análisis sin login (riesgo primero)
- [ ] Tarea 2: Núcleo `analyze.ts` en TypeScript con pruebas
- [ ] Tarea 3: Edge Function `analyze` desplegada y medida con papers reales
- [ ] Tarea 4: Frontend conectado a la función

### Checkpoint 1
- [ ] Un paper real subido desde el navegador muestra el análisis con páginas, sin errores en consola

### Fase 2: Cuentas e historial
- [ ] Tarea 5: Esquema `profiles` + `analyses` con RLS
- [ ] Tarea 6: Login con enlace mágico; la función exige sesión y guarda el análisis
- [ ] Tarea 7: Historial: listar, abrir y borrar análisis
- [ ] Tarea 8: Borrar la cuenta

### Checkpoint 2
- [ ] Con dos cuentas, A no ve ni borra los análisis de B

### Fase 3: Cuota y lanzamiento
- [ ] Tarea 9: Cuota de 3 análisis al mes en `free`
- [ ] Tarea 10: Limpieza de la página, precios y aviso de privacidad
- [ ] Tarea 11: Despliegue y verificación de los criterios técnicos

### Checkpoint final
- [ ] Todos los criterios técnicos de `SPEC.md` marcados
- [ ] Revisión con la fundadora antes de invitar usuarios

## Riesgos y mitigaciones

| Riesgo | Impacto | Mitigación |
|---|---|---|
| La función rechaza peticiones de ~13,5 MB (10 MB en base64) | Alto | Se mide en la tarea 3. Plan B: el navegador sube el PDF a Storage y la función lo lee y lo borra |
| `pdf-lib` supera los 2 s de CPU con PDFs grandes | Medio | Se mide en la tarea 3. Plan B: bajar el límite a 5 MB o contar páginas sin parsear todo el PDF |
| La función queda pública antes de exigir sesión (tarea 3 y 4) y alguien gasta la clave | Medio | `verify_jwt` activo (pide al menos la anon key), el frontend no se publica hasta la tarea 11 y la cuenta de Anthropic tiene un límite de gasto mensual |
| El plan gratis de Supabase se pausa tras 7 días sin uso | Bajo | Se reactiva a mano; se anota en `ESTADO.md` |
| Prompt distinto entre `analyze.ts` y `backend/analyze.py` | Bajo | Regla del spec: cambiar ambos a la vez; la tarea 2 copia el prompt literal |

## Preguntas abiertas (necesitan a una persona)

- **¿A nombre de quién se crea el proyecto de Supabase?** Propuesta: de la fundadora (el repo y GitHub Pages son suyos), con el colaborador invitado. Bloquea la tarea 1.
- **Precio de Pro** y **texto del aviso de privacidad:** los decide la fundadora. Bloquean solo la tarea 10.
- **Límite de gasto en la consola de Anthropic** (p. ej., US$20 al mes): ¿ya está puesto? Lo revisa quien administre la cuenta antes de la tarea 3.
