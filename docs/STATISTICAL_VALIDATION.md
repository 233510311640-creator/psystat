# Statistical Validation Contract

This document defines the deterministic scoring behavior implemented in Task 002 and the scored-data boundary used by Task 003. It is a calculation contract, not evidence that a questionnaire is psychometrically valid.

## Eligible variables

Only variables that are included and configured as `scale` or `ordinal` can be selected as questionnaire items. An included `identifier` variable is displayed in the scoring preview but is never included in a score.

## Reverse scoring

For a configured minimum `L`, maximum `U`, and observed item value `x`:

```text
reverse(x) = L + U - x
```

Examples:

- On a 1–5 scale: `1 → 5`, `2 → 4`, `3 → 3`, `4 → 2`, `5 → 1`.
- On a 0–4 scale: `0 → 4`, `1 → 3`, `2 → 2`, `3 → 1`, `4 → 0`.

Missing values are checked before reversal and remain missing. The original cell is retained unchanged; the transformed value is written to a derived `PsyStat_<item>_Scored` column.

## Missing values

The following values are missing:

- `null`
- `undefined`
- Empty or whitespace-only strings
- Per-variable custom codes configured by the user, such as `99`, `-999`, or `NA`

Numeric custom codes also match numeric-string cells, so a configured numeric code `99` treats both `99` and `"99"` as missing.

Two completion rules are available:

1. **Require all items:** 100% of the items for that score must be present.
2. **Minimum percentage:** present items divided by items in that score must meet or exceed the configured percentage. The default is 80%.

The threshold is evaluated independently for the overall scale and each subscale.

## Total scores

When the completion rule is met:

```text
total = sum of available scored item values
```

Partial totals are not prorated and missing items do not contribute zero; they are omitted from the sum after the completion rule is checked.

## Mean scores

When the completion rule is met:

```text
mean = sum of available scored item values / number of available items
```

## Subscales

Each named subscale contains one or more selected items and uses either the total or mean rule above. Names are required and are unique under case-insensitive comparison. An item may belong to more than one subscale.

## Out-of-range and non-numeric values

Every non-missing selected item must be numeric and within the inclusive configured range `[minimum, maximum]`. If any selected item for a participant is non-numeric or out of range:

- The invalid item is not reverse scored.
- No requested score is produced for that participant.
- The participant receives an `out-of-range` status warning.
- The original value remains in the exported original column.

## Derived dataset and reproducibility

The scoring engine clones every imported row before appending derived values. Exported CSV files contain:

- All original columns in their original order
- One scored value column per selected item
- Requested overall total and/or mean columns
- Requested subscale columns
- Missing-item count
- Scoring status and warnings

The JSON export records the selected items, item column indexes and names, custom missing codes, range, reverse-scored items, completion rule, score types, subscales, and exact formula text.

## Reliability boundary

Task 003 consumes the derived per-item values from this scoring engine. It does not reparse raw cells or repeat reverse-scoring decisions. Missing and out-of-range cells remain unavailable, while finite reversed values enter reliability analysis in their scored direction. The complete reliability formula, missing-data contract, warnings, benchmark fixtures, and independent comparison process are recorded in [RELIABILITY_VALIDATION.md](RELIABILITY_VALIDATION.md).

## Limitations

- Cronbach's alpha is implemented in Task 003; other reliability coefficients and alpha confidence intervals are not.
- No inferential tests, factor analysis, norms, cut scores, or clinical interpretation are provided.
- PsyStat does not validate whether selected items form a legitimate questionnaire or whether reverse-scored items were chosen correctly.
- Partial total scores are not prorated or imputed.
- Out-of-range values require correction or an adjusted response range; they are not winsorized or coerced.
- Downloaded scoring configuration JSON cannot yet be imported back into the application.
