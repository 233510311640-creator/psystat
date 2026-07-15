# Reliability Validation

This document records the deterministic calculation contract and benchmark evidence for PsyStat Task 003. It validates the implemented formulas against fixed reference data; it does not establish questionnaire validity or equivalence with SPSS, JASP, jamovi, or any other package.

## Implemented statistics

For `k` selected items and `n` usable participants, Cronbach's alpha is:

```text
alpha = k / (k - 1) * (1 - sum(item sample variances) / sample variance(total score))
```

Each item variance and the variance of the participant total use the sample-variance denominator `n - 1`. Calculations retain full JavaScript floating-point precision. Rounding occurs only in the interface and formatted report; JSON exports retain full precision.

The corrected item-total correlation is the Pearson correlation between one scored item and the sum of the other scored items. The item is excluded from its own comparison total. The result includes the pairwise sample size. Correlation is unavailable with fewer than two usable pairs or zero variance in either variable.

Alpha if item deleted removes one item and recalculates the same alpha formula. It is unavailable when fewer than two items remain. An increase is reported as a neutral note and never triggers automatic item removal.

The average inter-item correlation is the arithmetic mean of the available Pearson correlations between item pairs among the rows used for alpha. Pairs involving a constant item are unavailable and are not treated as zero.

## Scored input and range handling

Reliability operates on `scoredItemValues` produced by the Task 002 scoring engine, not on raw cells. Consequently:

- Missing-value codes have already become missing values.
- Reverse-scored values have already been transformed with `minimum + maximum - original`.
- Non-numeric and out-of-range values have already become unavailable for scoring and are counted in warnings.
- Imported rows remain unchanged.

The reliability library accepts only finite JavaScript numbers as observed scores. It does not coerce arbitrary strings. `NaN` and positive or negative infinity are treated as unavailable and are never displayed as statistics.

## Missing-data behavior

Two interface strategies are available:

1. **Listwise deletion:** alpha, alpha total-score descriptives, inter-item correlations, corrected item-total correlations, and item-deleted alpha use complete rows for the item set involved.
2. **Available-case threshold for item diagnostics:** the Task 002 completion threshold determines eligibility for corrected item-total pairs and item-deleted recalculations. The corrected comparison total sums the available other items for each threshold-eligible participant.

Under both strategies, the reported scale alpha, its valid N, total-score descriptives, and average inter-item correlation use only rows complete on every selected item. Partially complete rows never contribute to the reported alpha. This is a deliberately conservative first implementation; PsyStat does not construct pairwise covariance matrices for alpha.

Item means, sample standard deviations, minima, maxima, valid N, and missing N use all finite scored observations for the individual item. Their N can therefore differ from the complete-response N used for alpha.

## Edge-case behavior

- Fewer than two items: alpha is unavailable.
- Fewer than two complete participants: alpha is unavailable.
- Zero total-score variance: alpha is unavailable.
- Constant item: item SD is zero, its affected correlations are unavailable, and a warning is shown.
- Negative alpha: the finite value is retained and a factual warning is shown.
- Negative corrected item-total correlation: the value is retained and a factual warning is shown.
- More than 20% unavailable observations for an item: a missingness caution is shown.
- Fewer than 10 complete participants: a very-small-sample warning is shown.
- Between 10 and 29 complete participants: a sample-size caution is shown.
- Out-of-range observations: they do not enter calculations and their counts are reported by item.

No warning silently excludes an item or supplies a qualitative label such as “good,” “acceptable,” or “poor.”

## Deterministic benchmark fixtures

The explicit fixture data and full-precision expected outputs are stored in [`tests/fixtures/reliability-benchmarks.json`](../tests/fixtures/reliability-benchmarks.json). Expected values were produced and are checked by the independent development script [`scripts/validate_reliability.py`](../scripts/validate_reliability.py).

| Fixture | Items | Complete N | Expected alpha | Principal edge case |
| --- | ---: | ---: | ---: | --- |
| high-consistency | 4 | 6 | 0.9793939393939395 | Strong positive covariance |
| moderate-consistency | 4 | 7 | 0.8253968253968254 | Uneven item relationships |
| negative-covariance | 3 | 5 | -3.0 | Negative alpha and item-total correlation |
| constant-item | 3 | 5 | 0.7352941176470587 | One zero-variance item |
| missing-values | 3 | 3 | 0.989010989010989 | Listwise exclusion with item-level available N |
| two-item-scale | 2 | 5 | 0.980392156862745 | Deleted alpha unavailable |
| single-item-invalid | 1 | 4 | unavailable | Fewer than two items |
| zero-total-variance | 2 | 3 | unavailable | Participant totals are constant |
| small-sample | 3 | 3 | 0.9868421052631577 | Very small complete N |
| reverse-scored-item | 3 | 5 | 1.0 | One item transformed from the opposite direction |

The fixture file also stores expected total-score means and SDs, item means and SDs, corrected item-total correlations, and alpha-if-deleted values.

## Independent comparison process

The Python script uses only Python 3 standard-library arithmetic and `statistics.variance`; its alpha and Pearson formulas were written independently from the TypeScript source. It:

1. Reads the fixed raw rows.
2. Applies any declared reverse scoring.
3. Selects listwise-complete rows.
4. Calculates reference alpha, total descriptives, item descriptives, corrected item-total correlations, and deleted-item alphas.
5. Compares every stored expected value using relative and absolute tolerance `1e-10`.

Development verification command:

```text
python scripts/validate_reliability.py
```

Current result: all 10 fixtures validate at tolerance `1e-10`. The TypeScript unit suite independently consumes the same explicit expected outputs. This is cross-implementation agreement, not a claim of equivalence with a named statistical package.

## Known limitations

- No confidence interval or inferential test is calculated for alpha.
- No pairwise covariance matrix, imputation, or prorating is used for alpha.
- Available-case corrected totals can contain different numbers of remaining items; their sample sizes are displayed and this option should be interpreted cautiously.
- Alpha does not establish validity, unidimensionality, test quality, diagnostic usefulness, or causation.
- McDonald's omega, factor analysis, test-retest reliability, inter-rater reliability, and split-half coefficients are not implemented.
- Benchmark agreement with Python has been established; formal comparison against R, JASP, jamovi, or SPSS remains future validation work.
