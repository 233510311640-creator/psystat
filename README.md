# PsyStat

PsyStat is a browser-only psychology data preparation and questionnaire-scoring tool. CSV and Excel files are parsed locally; imported data and derived scores are never uploaded to a server.

## Current workflow

1. Import a `.csv`, `.xlsx`, or `.xls` dataset.
2. Review the first 50 rows and dataset-quality indicators.
3. Configure variable names, types, exclusions, and custom missing-value codes.
4. Select numeric or ordinal questionnaire items.
5. Define a response range and reverse-scored items.
6. Choose a missing-data threshold and create total, mean, or named subscale scores.
7. Preview the first 50 scored rows and export the scored dataset or scoring configuration.

All calculations are deterministic TypeScript functions. The original imported rows are copied into a derived dataset and are never modified in place.

## Questionnaire scoring rules

Reverse scoring uses:

```text
reversed score = minimum + maximum - original score
```

Blank strings, `null`, `undefined`, and each variable's configured missing-value codes are missing. Missing values are not reversed. A score is created only when its item set meets the selected completion rule. Partial total scores sum the available items without prorating; partial mean scores average the available items.

Values outside the configured response range are reported and are not scored. See [docs/STATISTICAL_VALIDATION.md](docs/STATISTICAL_VALIDATION.md) for the complete calculation contract and limitations.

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

- Questionnaire scoring only; Cronbach's alpha is not implemented.
- No inferential statistics, reliability tests, norms, or clinical interpretation.
- Excel import currently scores the first worksheet selected by the importer.
- Scoring configurations are downloaded as JSON but are not yet re-imported.
