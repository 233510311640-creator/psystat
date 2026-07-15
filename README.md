# PsyStat

PsyStat is a browser-only psychology data preparation, questionnaire-scoring, and reliability-analysis tool. CSV and Excel files are parsed locally; imported data and derived scores are never uploaded to a server.

## Current workflow

1. Import a `.csv`, `.xlsx`, or `.xls` dataset.
2. Review the first 50 rows and dataset-quality indicators.
3. Configure variable names, types, exclusions, and custom missing-value codes.
4. Select numeric or ordinal questionnaire items.
5. Define a response range and reverse-scored items.
6. Choose a missing-data threshold and create total, mean, or named subscale scores.
7. Preview the first 50 scored rows and export the scored dataset or scoring configuration.
8. Open Reliability to review Cronbach's alpha, item diagnostics, scale descriptives, warnings, and an editable APA-style report.

All calculations are deterministic TypeScript functions. The original imported rows are copied into a derived dataset and are never modified in place.

## Questionnaire scoring rules

Reverse scoring uses:

```text
reversed score = minimum + maximum - original score
```

Blank strings, `null`, `undefined`, and each variable's configured missing-value codes are missing. Missing values are not reversed. A score is created only when its item set meets the selected completion rule. Partial total scores sum the available items without prorating; partial mean scores average the available items.

Values outside the configured response range are reported and are not scored. See [docs/STATISTICAL_VALIDATION.md](docs/STATISTICAL_VALIDATION.md) for the complete calculation contract and limitations.

## Reliability analysis

Reliability analysis uses the scored item values produced by questionnaire scoring, including configured reverse scoring and missing-value codes. Cronbach's alpha uses sample variances and listwise-complete responses. Partially complete rows never contribute to alpha, even when the optional completion-threshold strategy is used for item diagnostics.

The reliability workspace reports corrected item-total correlations, alpha if each item is deleted, item and scale descriptive statistics, complete and excluded N, neutral data-quality warnings, and a deterministic editable report. CSV and JSON exports remain browser-only. Alpha summarizes internal consistency in the current data; it does not establish validity, unidimensionality, test quality, diagnostic usefulness, or causation.

Formula details, edge cases, the 10 fixed benchmark datasets, independent Python comparison process, and known limitations are documented in [docs/RELIABILITY_VALIDATION.md](docs/RELIABILITY_VALIDATION.md).

## Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Run all verification checks before committing:

```bash
npm run test:all
```

Playwright runs the end-to-end suite in Chromium, Firefox, and WebKit. Use `npm run test:e2e:ui` for Playwright's interactive runner.

Workspace state is intentionally in-memory. Backward and forward workflow navigation preserves the imported data, variable configuration, and scoring configuration, while a full browser refresh starts a new session at the upload step.

## Current limitations

- Cronbach's alpha is the only implemented reliability coefficient; confidence intervals, omega, factor analysis, and inferential statistics are not included.
- Benchmark agreement is established against an independent Python implementation, not as a claim of SPSS, JASP, or jamovi equivalence.
- No norms, clinical interpretation, or automated item-deletion recommendations are provided.
- Excel import currently scores the first worksheet selected by the importer.
- Scoring configurations are downloaded as JSON but are not yet re-imported.
