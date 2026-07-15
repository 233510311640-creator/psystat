import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

import { createCsv } from '../src/lib/export/index.ts';
import {
  buildReliabilityReport,
  buildReliabilityCsvRows,
  buildReliabilityExport,
  calculateAlphaIfItemDeleted,
  calculateCorrectedItemTotalCorrelation,
  calculateCronbachAlpha,
  calculateItemStatistics,
  calculateReliability,
  calculateScaleStatistics,
  pearsonCorrelation,
  sampleMean,
  sampleStandardDeviation,
  sampleVariance,
  validateReliabilityInput,
} from '../src/lib/reliability/index.ts';
import { scoreDataset } from '../src/lib/scoring/index.ts';

const benchmarkPayload = JSON.parse(
  await readFile(new URL('./fixtures/reliability-benchmarks.json', import.meta.url), 'utf8')
);
const tolerance = benchmarkPayload.tolerance;

function approximate(actual, expected, message = '') {
  if (expected === null) {
    assert.equal(actual, null, message);
    return;
  }
  assert.equal(typeof actual, 'number', message);
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${message} expected ${expected}, received ${actual}`
  );
}

function transformBenchmarkRows(fixture) {
  const reverseColumns = new Set(fixture.reverseScoredColumns ?? []);
  const minimum = fixture.minimumScore ?? 1;
  const maximum = fixture.maximumScore ?? 5;
  return fixture.rows.map((row) => row.map((value, index) => (
    value === null || !reverseColumns.has(index) ? value : minimum + maximum - value
  )));
}

function makeInput(rows, overrides = {}) {
  const itemCount = overrides.items?.length ?? rows[0]?.length ?? 0;
  const items = overrides.items ?? Array.from({ length: itemCount }, (_, index) => ({
    id: `item-${index + 1}`,
    name: `Item ${index + 1}`,
    reverseScored: false,
    outOfRangeCount: 0,
  }));
  return {
    items,
    participants: rows.map((row) => ({
      itemValues: Object.fromEntries(items.map((item, index) => [item.id, row[index] ?? null])),
    })),
    minimumScore: 1,
    maximumScore: 5,
    completionThreshold: 80,
    missingDataStrategy: 'listwise',
    scaleName: '',
    ...overrides,
    items,
  };
}

function makeReportScale(overrides = {}) {
  return {
    itemCount: 3,
    validParticipantCount: 10,
    excludedParticipantCount: 0,
    cronbachAlpha: 0.8,
    ...overrides,
  };
}

function makeReportItems(correlations) {
  return correlations.map((correlation, index) => ({
    id: `item-${index + 1}`,
    correctedItemTotalCorrelation: correlation,
  }));
}

test('sample mean, variance, and standard deviation use the n - 1 convention', () => {
  assert.equal(sampleMean([1, 2, 3, 4]), 2.5);
  approximate(sampleVariance([1, 2, 3, 4]), 5 / 3);
  approximate(sampleStandardDeviation([1, 2, 3, 4]), Math.sqrt(5 / 3));
  assert.equal(sampleVariance([1]), null);
  assert.equal(sampleMean([1, Number.NaN]), null);
});

test('Pearson correlation returns perfect positive and negative relationships', () => {
  const positive = pearsonCorrelation([1, 2, 3], [2, 4, 6]);
  const negative = pearsonCorrelation([1, 2, 3], [6, 4, 2]);
  approximate(positive.value, 1);
  approximate(negative.value, -1);
  assert.equal(positive.sampleSize, 3);
});

test('Pearson correlation uses pairwise-complete observations and rejects zero variance', () => {
  const pairwise = pearsonCorrelation([1, 2, null, 4], [2, 4, 9, null]);
  approximate(pairwise.value, 1);
  assert.equal(pairwise.sampleSize, 2);
  const unavailable = pearsonCorrelation([1, 1, 1], [2, 3, 4]);
  assert.equal(unavailable.value, null);
  assert.equal(unavailable.reason, 'zero-variance');
});

for (const fixture of benchmarkPayload.fixtures) {
  test(`matches independent benchmark: ${fixture.name}`, () => {
    const rows = transformBenchmarkRows(fixture);
    const input = makeInput(rows, {
      items: fixture.items.map((name, index) => ({
        id: `item-${index + 1}`,
        name,
        reverseScored: (fixture.reverseScoredColumns ?? []).includes(index),
        outOfRangeCount: 0,
      })),
      minimumScore: fixture.minimumScore ?? 1,
      maximumScore: fixture.maximumScore ?? 5,
    });
    const result = calculateReliability(input);

    approximate(result.scale.cronbachAlpha, fixture.expected.alpha, `${fixture.name} alpha`);
    assert.equal(result.scale.validParticipantCount, fixture.expected.validN);
    approximate(result.scale.meanTotalScore, fixture.expected.meanTotal, `${fixture.name} total mean`);
    approximate(result.scale.standardDeviationTotalScore, fixture.expected.sdTotal, `${fixture.name} total SD`);
    result.items.forEach((item, index) => {
      approximate(item.mean, fixture.expected.itemMeans[index], `${fixture.name} item ${index + 1} mean`);
      approximate(item.standardDeviation, fixture.expected.itemSDs[index], `${fixture.name} item ${index + 1} SD`);
      approximate(item.correctedItemTotalCorrelation, fixture.expected.correctedItemTotalCorrelations[index], `${fixture.name} item ${index + 1} corrected correlation`);
      approximate(item.alphaIfDeleted, fixture.expected.alphaIfDeleted[index], `${fixture.name} item ${index + 1} alpha deleted`);
    });
  });
}

test('Cronbach alpha and corrected item-total calculations expose exact edge-case reasons', () => {
  assert.deepEqual(calculateCronbachAlpha([[1], [2]]), {
    value: null,
    participantCount: 0,
    reason: 'fewer-than-two-items',
  });
  assert.deepEqual(calculateCronbachAlpha([[1, 2]], 2), {
    value: null,
    participantCount: 1,
    reason: 'fewer-than-two-participants',
  });
  assert.equal(calculateCorrectedItemTotalCorrelation([[1, 1], [2, 2]], 0).value, 1);
  assert.equal(calculateAlphaIfItemDeleted([[1, 1], [2, 2]], 0).reason, 'fewer-than-two-items');
});

test('available-case threshold broadens item-total pairs without allowing partial rows into alpha', () => {
  const input = makeInput([
    [1, 1, 1, 1, 1],
    [2, 2, 2, 2, null],
    [3, 3, 3, 3, 3],
    [4, 4, 4, 4, null],
  ], { missingDataStrategy: 'available-case-threshold', completionThreshold: 80 });
  const result = calculateReliability(input);

  assert.equal(result.scale.validParticipantCount, 2);
  assert.equal(result.scale.thresholdEligibleParticipantCount, 4);
  assert.equal(result.items[0].correctedItemTotalN, 4);
  assert.ok(result.warnings.some((warning) => warning.code === 'conservative-alpha-missingness'));
});

test('item statistics detect constants, excessive missingness, negative item-total values, and range issues', () => {
  const items = [
    { id: 'a', name: 'Positive item', reverseScored: false, outOfRangeCount: 0 },
    { id: 'b', name: 'Opposing item', reverseScored: false, outOfRangeCount: 1 },
    { id: 'c', name: 'Constant item', reverseScored: false, outOfRangeCount: 0 },
  ];
  const result = calculateReliability(makeInput([
    [1, 5, 2],
    [2, 4, 2],
    [3, 3, 2],
    [4, 2, null],
    [5, 1, null],
  ], { items }));

  assert.ok(result.warnings.some((warning) => warning.code === 'constant-item'));
  assert.ok(result.warnings.some((warning) => warning.code === 'negative-item-total'));
  assert.ok(result.warnings.some((warning) => warning.code === 'out-of-range'));
  assert.ok(result.warnings.some((warning) => warning.code === 'excessive-missingness'));
});

test('input validation rejects empty selections and invalid ranges without coercing strings', () => {
  const empty = makeInput([], { items: [] });
  empty.minimumScore = 5;
  empty.maximumScore = 1;
  assert.deepEqual(validateReliabilityInput(empty), [
    'Select at least one questionnaire item.',
    'Minimum score must be lower than maximum score.',
  ]);

  const input = makeInput([[1, 2], [2, 3]]);
  input.participants[0].itemValues['item-1'] = '4';
  const stats = calculateItemStatistics(input);
  assert.equal(stats[0].validN, 1);
  assert.equal(stats[0].missingN, 1);
});

test('reliability analysis never mutates its scored-item input', () => {
  const input = makeInput([[1, 2, 3], [2, null, 4], [3, 4, 5]]);
  const snapshot = structuredClone(input);
  calculateScaleStatistics(input);
  calculateItemStatistics(input);
  calculateReliability(input);
  assert.deepEqual(input, snapshot);
});

test('reverse-scored Task 002 values feed a perfect reliability result', () => {
  const data = [
    ['P1', 1, 5, 1],
    ['P2', 2, 4, 2],
    ['P3', 3, 3, 3],
    ['P4', 4, 2, 4],
    ['P5', 5, 1, 5],
  ];
  const configuration = {
    items: [
      { id: 'a', columnIndex: 1, name: 'A', type: 'ordinal', missingValueCodes: [] },
      { id: 'b', columnIndex: 2, name: 'B', type: 'ordinal', missingValueCodes: [] },
      { id: 'c', columnIndex: 3, name: 'C', type: 'ordinal', missingValueCodes: [] },
    ],
    minimumScore: 1,
    maximumScore: 5,
    reverseScoredItemIds: ['b'],
    missingDataRule: { mode: 'require-all', minimumPercentage: 100 },
    includeTotalScore: true,
    includeMeanScore: true,
    subscales: [],
  };
  const scored = scoreDataset(data, ['ID', 'A', 'B', 'C'], configuration);
  const input = {
    ...makeInput([],
      { items: configuration.items.map((item) => ({ ...item, reverseScored: item.id === 'b', outOfRangeCount: 0 })) }),
    participants: scored.participants.map((participant) => ({ itemValues: participant.scoredItemValues })),
  };
  approximate(calculateReliability(input).scale.cronbachAlpha, 1);
  assert.deepEqual(data[0], ['P1', 1, 5, 1]);
});

test('APA report uses exact calculated values, alpha notation, exclusions, and no invented scale name', () => {
  const result = calculateReliability(makeInput([
    [1, 1, 1],
    [2, 2, 2],
    [3, 3, 3],
    [4, null, 4],
  ]));
  assert.match(result.report, /^The 3-item scale demonstrated a Cronbach’s alpha of α = 1\.00 based on 3 complete responses\./);
  assert.match(result.report, /1 participant was excluded/);
  assert.doesNotMatch(result.report, /unnamed/i);
});

test('APA report formats a positive-only item-total correlation range to two decimals', () => {
  const report = buildReliabilityReport(
    makeReportScale(),
    makeReportItems([0.126, 0.294, 0.201])
  );
  assert.match(report, /Corrected item-total correlations ranged from \.13 to \.29\./);
});

test('APA report formats a negative-to-positive correlation range with a Unicode minus', () => {
  const report = buildReliabilityReport(
    makeReportScale(),
    makeReportItems([-0.126, 0.294, 0.1])
  );
  assert.match(report, /Corrected item-total correlations ranged from −\.13 to \.29\./);
  assert.doesNotMatch(report, /-\.13/);
});

test('APA report states when no valid item-total correlations are available', () => {
  const report = buildReliabilityReport(
    makeReportScale(),
    makeReportItems([null, null, null])
  );
  assert.match(report, /Corrected item-total correlations were unavailable for all items\./);
  assert.doesNotMatch(report, /ranged from/);
});

test('APA report uses singular grammar for one excluded participant', () => {
  const report = buildReliabilityReport(
    makeReportScale({ excludedParticipantCount: 1 }),
    makeReportItems([0.1, 0.2])
  );
  assert.match(report, /\. 1 participant was excluded from the reliability analysis because of incomplete item responses\./);
});

test('APA report uses plural grammar for multiple excluded participants', () => {
  const report = buildReliabilityReport(
    makeReportScale({ excludedParticipantCount: 5 }),
    makeReportItems([-0.126, 0.294])
  );
  assert.match(report, /−\.13 to \.29\. 5 participants were excluded from the reliability analysis because of incomplete item responses\./);
});

test('APA report gives zero exclusions its own complete sentence', () => {
  const report = buildReliabilityReport(
    makeReportScale({ excludedParticipantCount: 0 }),
    makeReportItems([0.1, 0.2])
  );
  assert.match(report, /\. No participants were excluded from the reliability analysis because of incomplete item responses\./);
});

test('CSV and JSON exports include formulas, configuration, item results, and no NaN or Infinity', () => {
  const input = makeInput([[1, 1], [2, 2], [3, 3]], { scaleName: 'Stress' });
  const result = calculateReliability(input);
  const csvRows = buildReliabilityCsvRows(result);
  const csv = createCsv(csvRows.headers, csvRows.rows);
  const json = JSON.stringify(buildReliabilityExport(input, result));

  assert.match(csv, /Corrected item-total correlation/);
  assert.match(csv, /Scale summary/);
  assert.match(json, /sample item variances/);
  assert.match(json, /Stress/);
  assert.doesNotMatch(`${csv}${json}`, /NaN|Infinity/);
});
