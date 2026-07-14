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

Cronbach's alpha, reliability analysis, inferential statistics, imputation, normalization, and clinical interpretation remain out of scope.
