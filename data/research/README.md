# Bancos de investigación (no cableados al sitio aún)

Fuente: relevamiento normativo + bancos adjuntos (2026-12-27).

| Carpeta | Jurisdicción | `recomendacion_simulador` | Notas para el motor |
|---|---|---|---|
| `nacional/` | ANSV / marco nacional | (sin campo; formato en `formatos-examen.json`) | 4 opciones en el banco de investigación; el sitio hoy usa `argentina-b1` editorial (3 opciones). |
| `caba/` | CABA | `propio` — 40 preg., **3 opciones**, 85 %, 45 min | Simulador propio. |
| `buenos-aires/` | PBA | `propio` — ≥40 preg., **5 eliminatorias**, 75 %, ≤120 min | Flag `eliminatoria_en_bateria` en preguntas (no inventar). |
| `santa-fe/` | Santa Fe | `mixto` — banco nacional + bloque provincial + Rosario; **20 preg., 18 para aprobar** | Campo `alcance`: `provincial` / `municipal-rosario` / … |

## Cómo enchufarlos al simulacro

1. Normalizar al schema de producción (`data/*-b1.json`) **sin reescribir** el texto de las preguntas: mapear `pregunta→prompt`, `opciones→options` (con IDs estables), `respuesta_correcta→correctOptionId`, `eliminatoria_en_bateria→eliminatoria`, `alcance→blockId`.
2. Declarar `composition` en `data/exam-profiles.json` (bloques con `count` numérico cuando el producto lo defina; hoy Santa Fe deja `count: null` a propósito).
3. Para PBA: `eliminatoriaRule: "all_must_be_correct"` + `eliminatoryQuota: 5` (la cuota viene del formato oficial; los flags vienen del banco).
4. Activar `enabled: true` y `jurisdictionId` solo cuando exista página/banco en el sitio.

Los tests del motor leen estos JSON vía `researchBankAdapter` sin publicarlos en rutas indexables.
