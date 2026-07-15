# Development Log

## Task 001 — Dataset import and variable configuration

- Added browser-only CSV and Excel parsing.
- Added dataset preview and basic data-quality summaries.
- Added variable type, display-name, and exclusion controls.
- Established strict TypeScript, ESLint, and production-build verification.

## Task 002 — Questionnaire scoring and reverse-scored items

Implemented a guided scoring workflow in the existing Prepare Analysis step:

- Eligible-item selection is limited to included scale/numeric and ordinal variables.
- Variable configuration now persists in workspace state and supports per-variable custom missing-value codes.
- Numeric columns, likely participant identifiers, missing counts, unique counts, and examples are initialized from the imported dataset.
- Response-scale validation requires a finite minimum lower than the maximum.
- Out-of-range observations are identified before export and excluded from scoring.
- Reverse scoring uses `minimum + maximum - original score` and never transforms missing values.
- Missing-data rules support either all items or a configurable completion percentage, defaulting to 80%.
- Overall total and mean scores and named total/mean subscales are supported.
- Duplicate or blank subscale names and empty subscales are validation errors.
- The first 50 participants can be previewed with original items, derived item values, scores, missing counts, and status warnings.
- CSV export retains all original columns and appends clearly named `PsyStat_` derived columns.
- JSON export records the exact configuration and calculation rules.
- The original imported arrays are cloned and never changed in place.
- Added fixed-input automated tests for reverse scoring, missing data, thresholds, totals, means, subscales, range validation, and immutability.

### Deliberately deferred

Inferential statistics, imputation, normalization, and clinical interpretation remain out of scope for Task 002.

## Task 003 — Reliability analysis and statistical validation

- Added a pure TypeScript reliability library for sample means, sample variances, sample SDs, Pearson correlations, Cronbach's alpha, corrected item-total correlations, item-deleted alpha, item statistics, scale statistics, validation, and deterministic report generation.
- Reliability consumes immutable `scoredItemValues` from Task 002, preserving missing-code and reverse-scoring behavior without changing raw data or scoring formulas.
- Added listwise deletion and an available-case threshold option for item diagnostics. Alpha, alpha total-score descriptives, and average inter-item correlations remain listwise-complete under both options.
- Added warnings for insufficient items or participants, small samples, constant items, zero total variance, negative alpha, negative or unavailable item-total correlations, alpha increases after omission, excessive missingness, and out-of-range values.
- Added a responsive reliability workspace with overview statistics, warnings, item analysis, scale descriptives, an editable/copyable APA-style report, calculation transparency, CSV/JSON downloads, and print styling.
- Reliability navigation activates after item scoring is configured and preserves imported data, variable configuration, scoring state, scale name, and reliability missing-data strategy.
- Added 10 explicit benchmark fixtures covering high and moderate consistency, negative covariance, a constant item, missing values, two and one-item scales, zero total variance, a small sample, and a reverse-scored item.
- Added an independent Python standard-library validation script. All benchmark outputs agree at tolerance `1e-10`; no equivalence with SPSS or another named package is claimed.
- Expanded automated unit coverage and added Playwright coverage for fixed reliability output, exclusions, warnings, reports, downloads, preserved navigation state, mobile usability, console errors, and axe accessibility.

### Deliberately deferred

Confidence intervals, inferential statistics, pairwise covariance matrices for alpha, imputation, McDonald's omega, factor analysis, automated item deletion, norms, and clinical interpretation remain out of scope.
