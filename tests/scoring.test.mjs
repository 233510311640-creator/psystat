import assert from 'node:assert/strict';
import test from 'node:test';

import {
  calculateMeanScore,
  calculateSubscaleScores,
  calculateTotalScore,
  isMissingValue,
  reverseScore,
  scoreDataset,
  validateScaleRange,
} from '../src/lib/scoring/index.ts';
import { createCsv } from '../src/lib/export/index.ts';

function makeConfiguration(overrides = {}) {
  return {
    items: [
      {
        id: 'item-1',
        columnIndex: 1,
        name: 'Item 1',
        type: 'ordinal',
        missingValueCodes: [99],
      },
      {
        id: 'item-2',
        columnIndex: 2,
        name: 'Item 2',
        type: 'ordinal',
        missingValueCodes: [99],
      },
    ],
    minimumScore: 1,
    maximumScore: 5,
    reverseScoredItemIds: [],
    missingDataRule: {
      mode: 'require-all',
      minimumPercentage: 80,
    },
    includeTotalScore: true,
    includeMeanScore: true,
    subscales: [],
    identifierColumnIndex: 0,
    identifierName: 'Participant ID',
    ...overrides,
  };
}

test('reverse scoring uses the 1-5 formula exactly', () => {
  assert.deepEqual(
    [1, 2, 3, 4, 5].map((value) => reverseScore(value, 1, 5)),
    [5, 4, 3, 2, 1]
  );
});

test('reverse scoring uses the 0-4 formula exactly', () => {
  assert.deepEqual(
    [0, 1, 2, 3, 4].map((value) => reverseScore(value, 0, 4)),
    [4, 3, 2, 1, 0]
  );
});

test('blank cells, null, and undefined are missing', () => {
  assert.equal(isMissingValue(''), true);
  assert.equal(isMissingValue('   '), true);
  assert.equal(isMissingValue(null), true);
  assert.equal(isMissingValue(undefined), true);
  assert.equal(isMissingValue(0), false);
});

test('custom missing code 99 matches numeric and numeric-string values', () => {
  assert.equal(isMissingValue(99, [99]), true);
  assert.equal(isMissingValue('99', [99]), true);
  assert.equal(isMissingValue(5, [99]), false);
});

test('total scoring sums available values after the threshold is met', () => {
  assert.equal(calculateTotalScore([1, 2, 3]), 6);
  assert.equal(calculateTotalScore([1, 2, null], 60), 3);
});

test('mean scoring averages available values after the threshold is met', () => {
  assert.equal(calculateMeanScore([1, 2, 3]), 2);
  assert.equal(calculateMeanScore([1, 3, null], 60), 2);
});

test('80 percent completion threshold accepts four of five items', () => {
  const values = [1, 2, 3, 4, null];
  assert.equal(calculateTotalScore(values, 80), 10);
  assert.equal(calculateTotalScore(values, 81), null);
});

test('subscale scoring applies total and mean methods independently', () => {
  const scores = calculateSubscaleScores(
    { a: 1, b: 3, c: 5 },
    [
      { id: 'negative', name: 'Negative affect', itemIds: ['a', 'b'], method: 'total' },
      { id: 'positive', name: 'Positive affect', itemIds: ['b', 'c'], method: 'mean' },
    ]
  );

  assert.deepEqual(scores, { negative: 4, positive: 4 });
});

test('out-of-range values are warned and are not scored', () => {
  const result = scoreDataset(
    [['P001', 1, 6]],
    ['Participant_ID', 'Item_1', 'Item_2'],
    makeConfiguration()
  );

  assert.equal(result.participants[0].status, 'out-of-range');
  assert.equal(result.participants[0].totalScore, null);
  assert.equal(result.participants[0].meanScore, null);
  assert.deepEqual(result.participants[0].outOfRangeItemIds, ['item-2']);
  assert.equal(result.summary.outOfRangeParticipantCount, 1);
});

test('scoreDataset preserves the imported dataset and never reverses missing values', () => {
  const data = [['P001', 1, 99]];
  const originalSnapshot = structuredClone(data);
  const result = scoreDataset(
    data,
    ['Participant_ID', 'Item_1', 'Item_2'],
    makeConfiguration({
      reverseScoredItemIds: ['item-1', 'item-2'],
      missingDataRule: { mode: 'minimum-percentage', minimumPercentage: 50 },
    })
  );

  assert.deepEqual(data, originalSnapshot);
  assert.deepEqual(result.scoredDataset.rows[0].slice(0, 3), originalSnapshot[0]);
  assert.equal(result.participants[0].scoredItemValues['item-1'], 5);
  assert.equal(result.participants[0].scoredItemValues['item-2'], null);
});

test('empty item selection returns an exact validation error', () => {
  const result = scoreDataset(
    [['P001', 1]],
    ['Participant_ID', 'Item_1'],
    makeConfiguration({ items: [] })
  );

  assert.deepEqual(result.errors, ['Select at least one questionnaire item.']);
});

test('invalid scale ranges are rejected', () => {
  assert.equal(validateScaleRange(5, 1), false);
  assert.equal(validateScaleRange(1, 1), false);
  assert.equal(validateScaleRange(1, 5), true);

  const result = scoreDataset(
    [['P001', 1, 2]],
    ['Participant_ID', 'Item_1', 'Item_2'],
    makeConfiguration({ minimumScore: 5, maximumScore: 1 })
  );

  assert.deepEqual(result.errors, ['Minimum score must be lower than maximum score.']);
});

test('CSV export includes original and clearly named derived columns', () => {
  const result = scoreDataset(
    [['P001', 1, 2]],
    ['Participant_ID', 'Item_1', 'Item_2'],
    makeConfiguration()
  );
  const csv = createCsv(result.scoredDataset.headers, result.scoredDataset.rows);

  assert.match(csv, /^Participant_ID,Item_1,Item_2,PsyStat_Item_1_Scored/);
  assert.match(csv, /PsyStat_Total_Score/);
  assert.match(csv, /PsyStat_Mean_Score/);
  assert.equal(csv.split('\r\n').length, 2);
});
