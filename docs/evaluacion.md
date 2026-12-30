# Evaluación de modelos — 2026-12-10

Costo total: $0.57. Resultados completos en eval/out/ (no versionado).

| PDF | Págs | Modelo | Estado | Tiempo | Tokens entrada / salida | Costo |
|---|---|---|---|---|---|---|
| real_ESCANEO_ayuno_horario.pdf | 10 | claude-haiku-5-5 | válido (1 intento/s) | 16 s | 17,050 / 2,357 | $0.003 |
| real_ESCANEO_ayuno_horario.pdf | 10 | claude-sonnet-5-5 | válido (1 intento/s) | 22 s | 17,050 / 2,878 | $0.063 |
| real_IA_bert.pdf | 16 | claude-haiku-5-5 | válido (1 intento/s) | 14 s | 51,672 / 2,456 | $0.006 |
| real_IA_bert.pdf | 16 | claude-sonnet-5-5 | válido (1 intento/s) | 21 s | 51,672 / 2,853 | $0.132 |
| real_IA_resnet.pdf | 12 | claude-haiku-5-5 | válido (1 intento/s) | 13 s | 44,234 / 2,369 | $0.006 |
| real_IA_resnet.pdf | 12 | claude-sonnet-5-5 | válido (1 intento/s) | 25 s | 44,234 / 3,123 | $0.120 |
| real_MED_ayuno_horario.pdf | 10 | claude-haiku-5-5 | válido (1 intento/s) | 13 s | 42,000 / 2,480 | $0.005 |
| real_MED_ayuno_horario.pdf | 10 | claude-sonnet-5-5 | válido (1 intento/s) | 21 s | 42,000 / 2,886 | $0.113 |
| real_MED_probiotico_depresion.pdf | 10 | claude-haiku-5-5 | válido (1 intento/s) | 16 s | 40,776 / 2,498 | $0.005 |
| real_MED_probiotico_depresion.pdf | 10 | claude-sonnet-5-5 | válido (1 intento/s) | 22 s | 40,776 / 3,136 | $0.113 |

## Verificación manual de fidelidad

Abre el PDF en la página indicada y marca [x] si la afirmación está ahí y es correcta.

| PDF | Modelo | Afirmación | Páginas | ¿Correcta? |
|---|---|---|---|---|
| real_ESCANEO_ayuno_horario.pdf | claude-haiku-5-5 | Objetivo: comparar los efectos de la alimentación con restricción horaria temprana (eTRF, comer en las primeras horas del día) frente a la de mitad del día (mTRF) en personas sanas sin obesidad. | [1, 2] | [ ] |
| real_ESCANEO_ayuno_horario.pdf | claude-haiku-5-5 | Método: ensayo controlado aleatorizado de cinco semanas con 90 participantes asignados a eTRF, mTRF o control (n=30 cada grupo); completaron el estudio 82 participantes (28 eTRF, 26 mTRF, 28 control). | [1, 3, 7] | [ ] |
| real_ESCANEO_ayuno_horario.pdf | claude-haiku-5-5 | Resultados secundarios: solo la eTRF redujo la glucosa en ayunas, el peso corporal y la grasa corporal frente al control, y se asoció a una menor inflamación (TNF-α) y a un aumento de la diversidad microbiana intestinal; no se reportaron eventos adversos graves. | [2, 3, 4] | [ ] |
| real_ESCANEO_ayuno_horario.pdf | claude-sonnet-5-5 | Ritmos diarios (análisis exploratorio): eTRF modificó los ritmos de grelina y resistina y aumentó la amplitud de SIRT1 en células PBMC; mTRF tuvo efectos más complejos sobre los genes del reloj (aumentó PER2 y redujo PER1). Estos datos provienen de solo 19 participantes. | [5, 6, 7] | [ ] |
| real_ESCANEO_ayuno_horario.pdf | claude-sonnet-5-5 | Objetivo: comparar durante cinco semanas dos regímenes de alimentación restringida en el tiempo (eTRF, comer entre 06:00 y 15:00, y mTRF, entre 11:00 y 20:00) frente a un grupo control con alimentación libre, en voluntarios sanos sin obesidad. El desenlace primario fue el cambio en la resistencia a la insulina. | [1, 2, 7] | [ ] |
| real_ESCANEO_ayuno_horario.pdf | claude-sonnet-5-5 | Limitaciones: los participantes no pudieron ser cegados; es posible que estuvieran ya interesados en cambiar su dieta; la mayoría eran mujeres; la muestra era pequeña; no se analizaron las barreras; el horario y la duración de las comidas variaron; y los parámetros de ritmos se midieron en pocos participantes y en pocos momentos. | [7] | [ ] |
| real_IA_bert.pdf | claude-haiku-5-5 | Las pruebas de ablación muestran que la bidireccionalidad y la tarea NSP son importantes: eliminar NSP empeora QNLI, MNLI y SQuAD 1.1, y el modelo de izquierda a derecha rinde peor que el MLM en todas las tareas; además, aumentar el tamaño del modelo mejora la precisión incluso en tareas pequeñas. | [8, 9] | [ ] |
| real_IA_bert.pdf | claude-haiku-5-5 | Limitaciones señaladas: el MLM predice solo el 15% de los tokens por lote, por lo que converge más lentamente; el preentrenamiento es costoso (4 días en TPUs); y en los resultados de SQuAD 2.0 y en la comparación con ELMo, los autores usan configuraciones específicas (p. ej., datos adicionales de TriviaQA) que condicionan la comparación. | [5, 7, 16] | [ ] |
| real_IA_bert.pdf | claude-haiku-5-5 | BERT (Bidirectional Encoder Representations from Transformers) es un modelo de representación del lenguaje preentrenado para aprender representaciones bidireccionales a partir de texto no etiquetado, condicionando en contexto izquierdo y derecho en todas las capas. | [1] | [ ] |
| real_IA_bert.pdf | claude-sonnet-5-5 | Limitaciones y alternativas: el MLM converge algo más lento que un modelo de izquierda a derecha porque solo predice el 15% de los tokens, y el token [MASK] no aparece en el fine-tuning (discrepancia que se mitiga con el reemplazo mixto); BERT también funciona como enfoque basado en características (solo 0,3 F1 por debajo del fine-tuning en NER). | [4, 9, 13] | [ ] |
| real_IA_bert.pdf | claude-sonnet-5-5 | Arquitectura y datos: es un codificador Transformer bidireccional multicapa; BERT-BASE (L=12, H=768, A=12, 110M parámetros) y BERT-LARGE (L=24, H=1024, A=16, 340M), preentrenados con BooksCorpus (800M palabras) y Wikipedia en inglés (2.500M palabras). | [3, 5] | [ ] |
| real_IA_bert.pdf | claude-sonnet-5-5 | Resultados: BERT obtiene estado del arte en once tareas de PLN, incluyendo GLUE 80,5% (+7,7 puntos), MultiNLI 86,7% (+4,6), SQuAD v1.1 F1 93,2 (+1,5) y SQuAD v2.0 F1 83,1 (+5,1). | [1, 6, 7] | [ ] |
| real_IA_resnet.pdf | claude-haiku-5-5 | Resultados en CIFAR-10 y detección: en CIFAR-10 se entrenaron redes de 110 y 1202 capas; la de 110 capas alcanza 6.43% de error, y la de 1202 capas, 7.93%, atribuido a sobreajuste. En COCO, ResNet-101 mejora mAP@[.5,.95] en 6.0 puntos respecto a VGG-16 (28% relativo). | [8] | [ ] |
| real_IA_resnet.pdf | claude-haiku-5-5 | Método: en lugar de que las capas aprendan directamente H(x), aprenden la función residual F(x) := H(x) − x, y la salida se reformula como F(x)+x mediante conexiones de atajo (shortcuts) de identidad que no añaden parámetros ni complejidad computacional. | [2, 3] | [ ] |
| real_IA_resnet.pdf | claude-haiku-5-5 | Limitaciones: los autores reconocen que el fenómeno de optimización no se explica completamente ('será estudiado en el futuro'), que la red de 1202 capas sufre sobreajuste en CIFAR-10 y que la mejora con proyecciones frente a atajos de identidad es pequeña. Además, las mejoras de detección y localización dependen de múltiples ajustes adicionales. | [5, 8, 6, 10, 11, 12] | [ ] |
| real_IA_resnet.pdf | claude-sonnet-5-5 | Método: en lugar de que las capas apiladas ajusten directamente el mapeo H(x), se les hace aprender el residuo F(x) := H(x) − x, de modo que la salida es F(x)+x mediante conexiones de atajo (shortcut) de identidad, que no añaden parámetros ni complejidad computacional. Para dimensiones distintas se usa relleno con ceros (opción A) o proyección (opción B/C), y se emplean bloques 'bottleneck' (1×1, 3×3, 1×1) en las versiones de 50/101/152 capas. | [2, 3, 4, 6] | [ ] |
| real_IA_resnet.pdf | claude-sonnet-5-5 | Objetivo: las redes más profundas son más difíciles de entrenar y sufren un problema de degradación (el error de entrenamiento aumenta al añadir capas, sin que se deba a sobreajuste). El artículo propone un marco de aprendizaje residual para facilitar el entrenamiento de redes sustancialmente más profundas. | [1, 2] | [ ] |
| real_IA_resnet.pdf | claude-sonnet-5-5 | Generalización: reemplazar VGG-16 por ResNet-101 en Faster R-CNN mejora mAP@[.5,.95] de COCO de 21.2 a 27.2 (28% de mejora relativa). Con estas redes ganaron además detección y localización en ImageNet, y detección y segmentación en COCO en 2015. | [8, 11, 12] | [ ] |
| real_MED_ayuno_horario.pdf | claude-haiku-5-5 | Objetivo: comparar los efectos de dos regímenes de alimentación con restricción horaria (TRF): eTRF (comer temprano en el día) y mTRF (comer a mitad del día) en adultos sanos sin obesidad, siendo la variable principal el cambio en la resistencia a la insulina (HOMA-IR). | [1] | [ ] |
| real_MED_ayuno_horario.pdf | claude-haiku-5-5 | Resultados: el grupo eTRF redujo más el HOMA-IR que el mTRF (Δ −1.08 frente a Δ 0.39) y que el control; eTRF también mostró reducción de glucosa en ayunas, peso corporal, grasa corporal, TNF-α e IL-8, y aumento de la diversidad alfa de la microbiota intestinal frente al control, mientras que mTRF no mostró estos efectos frente al control. | [2, 3, 4] | [ ] |
| real_MED_ayuno_horario.pdf | claude-haiku-5-5 | Ambos grupos TRF redujeron la ingesta energética de forma similar, por lo que los autores sugieren que las diferencias metabólicas no se explican solo por la energía ingerida; también se exploraron ritmos diarios de adipocinas y expresión de genes del reloj en PBMC, de carácter exploratorio. | [2, 5, 6] | [ ] |
| real_MED_ayuno_horario.pdf | claude-sonnet-5-5 | Limitaciones: no hubo cegamiento de los participantes, la muestra era pequeña y mayoritariamente femenina, con posible sesgo de voluntarios interesados en TRF. Además, el horario y la duración de las comidas variaron dentro de cada grupo, y los parámetros de ritmos se midieron en pocos participantes y en pocos momentos del día. | [7] | [ ] |
| real_MED_ayuno_horario.pdf | claude-sonnet-5-5 | Resultados principales: eTRF redujo el HOMA-IR más que mTRF (Δ = −1,08 vs 0,39) y que el control. Solo eTRF, y no mTRF, redujo la glucosa en ayunas, la masa corporal (−1,6 kg), la grasa corporal, TNF-α, IL-8 y AST, y aumentó los pTregs y la α-diversidad de la microbiota intestinal. | [2, 3, 4] | [ ] |
| real_MED_ayuno_horario.pdf | claude-sonnet-5-5 | Método: ensayo aleatorizado de 90 participantes (30 por grupo) mediante un generador informático de números aleatorios; 82 completaron el estudio y se analizaron (28 eTRF, 26 mTRF, 28 control). Los evaluadores de resultados estaban cegados, pero los participantes y los cuidadores no. La energía ingerida se estimó con fotos de las comidas. | [1, 3, 7] | [ ] |
| real_MED_probiotico_depresion.pdf | claude-haiku-5-5 | Método: ensayo controlado aleatorizado doble ciego de 31 días de intervención (probióticos frente a placebo de maltosa), con evaluaciones al inicio, al final y a las cuatro semanas posteriores; se combinaron análisis clínicos, microbiómicos y de neuroimagen funcional y estructural. | [2, 3] | [ ] |
| real_MED_probiotico_depresion.pdf | claude-haiku-5-5 | Conclusión de los autores: el probiótico añadido al tratamiento habitual mejora los síntomas depresivos y se asocia a cambios en la microbiota y en el cerebro, aunque estos hallazgos requieren confirmación en estudios de mayor tamaño. | [8] | [ ] |
| real_MED_probiotico_depresion.pdf | claude-haiku-5-5 | Limitaciones: tamaño muestral relativamente pequeño, abandono del 30% en el grupo probiótico, exclusión de pacientes con bajo cumplimiento, muestra con medicación heterogénea y periodo de intervención corto para cambios cerebrales; por ello los autores piden estudios más amplios para replicar los hallazgos. | [3, 8] | [ ] |
| real_MED_probiotico_depresion.pdf | claude-sonnet-5-5 | Método: pacientes hospitalizados con episodio depresivo tomaron Vivomixx (8 cepas, 900 mil millones de UFC/día) o placebo de maltosa durante 31 días. Se evaluó antes, justo después y cuatro semanas después. El resultado primario fue la HAM-D; además se usaron perfiles cuantitativos de microbioma, resonancia estructural y funcional con tarea de caras emocionales. | [2, 3] | [ ] |
| real_MED_probiotico_depresion.pdf | claude-sonnet-5-5 | Resultados cerebrales: en el grupo probiótico aumentó el volumen de materia gris en el surco calcarino frente al placebo y disminuyó la activación del putamen derecho e izquierdo ante caras neutras; sin embargo, no hubo diferencias significativas directas entre grupos en esa activación ni correlaciones entre cambios cerebrales y cambios clínicos o microbianos. Los pacientes mostraron mayor activación en esas regiones que los controles sanos. | [4, 5] | [ ] |
| real_MED_probiotico_depresion.pdf | claude-sonnet-5-5 | Resultados de microbiota: los probióticos mantuvieron la diversidad alfa (inverso de Simpson, equidad de Pielou, Shannon) mientras que en el placebo disminuyó; el género Lactobacillus aumentó solo en el grupo probiótico (única interacción tiempo*grupo significativa entre taxones) y se asoció con menores puntuaciones de HAM-D y BDI. En el placebo se perdió el enterotipo Prevotella y aumentó el de Ruminococcus. | [3, 4, 6, 7] | [ ] |

## Verificación automática de cifras (`eval/cifras.py`)

Cada número del resumen, conceptos y explicaciones del quiz, buscado en el texto de la página citada.

| PDF | Haiku 5.5 | Sonnet 5.5 |
|---|---|---|
| ResNet (arXiv, 2 columnas, 12 págs) | 28/29 | 42/42 |
| BERT (arXiv, 2 columnas, 16 págs) | 22/22 | 36/36 |
| Ayuno (Nat Commun, 10 págs) | 18/19 | 26/26 |
| Probióticos en depresión (Transl Psychiatry, 10 págs) | 5/5 | 17/17 |
| Ayuno escaneado (solo imágenes, sin texto) | 24/24 | 23/23 |

Las dos "faltas" de Haiku son falsos positivos: "90" aparece en el PDF como "Ninety" (pág. 1, la citada)
y "4.1" es un número de sección; la cifra real de esa afirmación (3.57 %) sí está en la página citada.
Además, en ResNet y ayuno 3 cifras de Haiku estaban en una página vecina a la citada (una de diferencia).

## Conclusión

- Los 10 análisis fueron válidos al primer intento (no hizo falta el reintento).
- Fidelidad de cifras: ~100 % en ambos modelos, también con el PDF escaneado.
- Haiku: ~US$0,005 por paper y ~14 s. Sonnet: ~US$0,11 y ~22 s (≈20 veces más caro) y algo más detallado
  (más cifras por análisis).
- **Modelo: Haiku 5.5 por defecto**; Sonnet 5.5 como "análisis profundo".
- Quiz: con el barajado al azar, 3 de 10 quizzes tuvieron las 3 correctas en la misma posición (1/16 por azar).
  Ahora cada pregunta recibe una posición distinta.

## PDFs largos (2026-12-10)

Papers reales concatenados; los tokens se contaron con `count_tokens` (gratis).

| Páginas | Tokens de entrada | Resultado con Haiku 5.5 |
|---|---|---|
| 100 | 359K | válido, 30 s, US$0,185 |
| 200 | 718K | no ejecutado (~US$0,36) |
| 300 | 1,08M | no cabe en el contexto de 1M |

Conclusión: límite de 100 páginas. 30 s queda muy por debajo del tope de 150 s de una Edge Function de Supabase (plan gratis).

## Edge Function desplegada (2026-12-29)

`curl` a `POST /functions/v1/analyze` en el proyecto de Supabase (East US Ohio, plan gratis), con Haiku 5.5. Tiempo total medido desde Colombia; `pdf-lib` = tiempo de contar páginas dentro de la función.

| PDF | Petición | Páginas | Respuesta | Tiempo | `pdf-lib` | Tokens (entrada/salida) | Costo |
|---|---|---|---|---|---|---|---|
| ResNet | 1,1 MB | 12 | 200, 1 intento | 14,7 s | 64 ms | 44.041 / 2.654 | US$0,0057 |
| BERT | 1,0 MB | 16 | 200, 1 intento | 11,2 s | 95 ms | 51.479 / 2.263 | US$0,0063 |
| Ayuno (Nat Commun) | 1,3 MB | 10 | 200, 1 intento | 11,6 s | 35 ms | 41.807 / 2.311 | US$0,0053 |
| Probióticos | 2,3 MB | 10 | 200, 1 intento | 14,7 s | 47 ms | 40.583 / 2.422 | US$0,0053 |
| Ayuno escaneado | 4,8 MB | 10 | 200, 1 intento | 11,1 s | 7 ms | 16.857 / 2.228 | US$0,0028 |
| ResNet + 9 MB de relleno (9,8 MB) | 13,1 MB | 12 | 200, 1 intento | 13,8 s | 50 ms | 44.041 / 2.519 | US$0,0057 |
| 101 páginas en blanco | 29 KB | 101 | 413 sin llamar a Claude | 1,1 s | 29 ms | — | — |
| Texto que no es PDF | 19 B | — | 400 sin llamar a Claude | 0,2 s | — | — | — |

Conclusiones: una petición de 13 MB (10 MB en base64) llega sin problema, así que no hace falta el plan B de Storage. Contar páginas tarda menos de 100 ms (tiempo de reloj, que incluye la CPU), muy lejos de los 2 s de CPU. Todo costó unos US$0,03.

## Prompt: explicaciones sin letras (2026-12-29)

En la prueba del navegador, una explicación del quiz decía "(opción A)", pero como las opciones se barajan, esa letra podía no corresponder. Se cambió una línea del prompt (en `backend/analyze.py` y `analyze.ts` a la vez): la explicación no debe mencionar letras ni posiciones de las opciones. Antes, 0 de 61 explicaciones guardadas tenían el problema, así que era raro, pero pasaba.

Evaluación repetida con Haiku 5.5 a través de la función desplegada (los 5 papers reales, ~US$0,03; los resultados anteriores están en `eval/out/2026-12-10/`):
- 5 de 5 válidos al primer intento, en 12–13 s.
- `eval/cifras.py`: 67 de 68 cifras en la página citada; la otra, en la página vecina (BERT); ninguna sin encontrar.
- 0 de 15 explicaciones mencionan letras o posiciones.
