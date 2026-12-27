# Bancos de investigación

Fuente: relevamiento normativo + bancos adjuntos (2026-12-27).

| Carpeta | Jurisdicción | `recomendacion_simulador` | Notas para el motor |
|---|---|---|---|
| `nacional/` | ANSV / marco nacional | (sin campo; formato en `formatos-examen.json`) | 4 opciones en el banco de investigación; el sitio hoy usa `argentina-b1` editorial (3 opciones). |
| `caba/` | CABA | `propio` — 40 preg., **3 opciones**, 85 %, 45 min | Simulador propio. |
| `buenos-aires/` | PBA | `propio` — 40 preg., **5 eliminatorias**, 75 %, ≤120 min | Cableado como `buenos-aires-b1` + perfil `ar-pba-b1`. Pool explícito de 10 eliminatorias (pba-018 excluida del simulacro por `contradiccion_fuente`). |
| `santa-fe/` | Santa Fe | `mixto` — banco nacional + bloque provincial; **20 preg., 18 para aprobar** | Cableado en producción como `santa-fe-b1` + perfil `ar-santa-fe-b1` (split 10+10 no oficial, 40 min estimados). Incluye `centros_emisores.csv` y `fuentes.md`. |

## Cómo enchufarlos al simulacro

1. Normalizar al schema de producción (`data/*-b1.json`) **sin reescribir** el texto de las preguntas: mapear `pregunta→prompt`, `opciones→options` (con IDs estables), `respuesta_correcta→correctOptionId`, `eliminatoria_en_bateria→eliminatoria`, `alcance→blockId`.
2. Declarar `composition` en `data/exam-profiles.json` con `count` numérico por bloque.
3. Para PBA: `eliminatoriaRule: "all_must_be_correct"` + `eliminatoryQuota: 5` (la cuota viene del formato oficial; los flags vienen del banco).
4. Activar `enabled: true` y `jurisdictionId` solo cuando exista página/banco en el sitio.

Los tests del motor también leen estos JSON vía `researchBankAdapter`.
