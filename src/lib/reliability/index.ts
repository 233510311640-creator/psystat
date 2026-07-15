import type {
  CoefficientResult,
  CorrelationResult,
  ReliabilityInput,
  ReliabilityItemStatistics,
  ReliabilityMissingDataStrategy,
  ReliabilityResult,
  ReliabilityScaleStatistics,
  ReliabilityWarning,
} from '@/types/reliability';

const ZERO_TOLERANCE = 1e-12;
const COMPARISON_TOLERANCE = 1e-10;

type ReliabilityValue = number | null;
type ReliabilityMatrix = ReliabilityValue[][];

interface ItemTotalOptions {
  missingDataStrategy?: ReliabilityMissingDataStrategy;
  completionThreshold?: number;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function finiteOrNull(value: unknown): number | null {
  return isFiniteNumber(value) ? value : null;
}

function getCompleteRows(matrix: ReliabilityMatrix, itemCount: number): number[][] {
  return matrix.flatMap((row) => {
    const values = row.slice(0, itemCount);
    return values.length === itemCount && values.every(isFiniteNumber)
      ? [values]
      : [];
  });
}

function meetsCompletionThreshold(row: ReliabilityValue[], threshold: number): boolean {
  if (row.length === 0 || !Number.isFinite(threshold)) return false;
  const validCount = row.filter(isFiniteNumber).length;
  return ((validCount / row.length) * 100) + ZERO_TOLERANCE >= threshold;
}

function sum(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

function coefficientUnavailable(
  participantCount: number,
  reason: CoefficientResult['reason']
): CoefficientResult {
  return { value: null, participantCount, reason };
}

export function sampleMean(values: readonly number[]): number | null {
  if (values.length === 0 || values.some((value) => !Number.isFinite(value))) return null;
  const mean = sum(values) / values.length;
  return Number.isFinite(mean) ? mean : null;
}

export function sampleVariance(values: readonly number[]): number | null {
  if (values.length < 2 || values.some((value) => !Number.isFinite(value))) return null;
  const mean = sampleMean(values);
  if (mean === null) return null;

  const squaredDeviations = values.reduce(
    (total, value) => total + ((value - mean) ** 2),
    0
  );
  const variance = squaredDeviations / (values.length - 1);
  if (!Number.isFinite(variance)) return null;
  return Math.abs(variance) <= ZERO_TOLERANCE ? 0 : variance;
}

export function sampleStandardDeviation(values: readonly number[]): number | null {
  const variance = sampleVariance(values);
  return variance === null ? null : Math.sqrt(variance);
}

export function pearsonCorrelation(
  firstValues: readonly ReliabilityValue[],
  secondValues: readonly ReliabilityValue[]
): CorrelationResult {
  const first: number[] = [];
  const second: number[] = [];
  const pairCount = Math.min(firstValues.length, secondValues.length);

  for (let index = 0; index < pairCount; index += 1) {
    const firstValue = firstValues[index];
    const secondValue = secondValues[index];
    if (isFiniteNumber(firstValue) && isFiniteNumber(secondValue)) {
      first.push(firstValue);
      second.push(secondValue);
    }
  }

  if (first.length < 2) {
    return {
      value: null,
      sampleSize: first.length,
      reason: 'fewer-than-two-participants',
    };
  }

  const firstMean = sampleMean(first);
  const secondMean = sampleMean(second);
  if (firstMean === null || secondMean === null) {
    return {
      value: null,
      sampleSize: first.length,
      reason: 'zero-variance',
    };
  }

  let crossProduct = 0;
  let firstSquares = 0;
  let secondSquares = 0;
  for (let index = 0; index < first.length; index += 1) {
    const firstDifference = first[index] - firstMean;
    const secondDifference = second[index] - secondMean;
    crossProduct += firstDifference * secondDifference;
    firstSquares += firstDifference ** 2;
    secondSquares += secondDifference ** 2;
  }

  const denominator = Math.sqrt(firstSquares * secondSquares);
  if (!Number.isFinite(denominator) || denominator <= ZERO_TOLERANCE) {
    return {
      value: null,
      sampleSize: first.length,
      reason: 'zero-variance',
    };
  }

  const correlation = crossProduct / denominator;
  return {
    value: Number.isFinite(correlation)
      ? Math.max(-1, Math.min(1, correlation))
      : null,
    sampleSize: first.length,
    ...(!Number.isFinite(correlation) ? { reason: 'zero-variance' as const } : {}),
  };
}

export function calculateCronbachAlpha(
  matrix: ReliabilityMatrix,
  includedItemCount?: number
): CoefficientResult {
  const itemCount = includedItemCount ?? matrix[0]?.length ?? 0;
  if (itemCount < 2) return coefficientUnavailable(0, 'fewer-than-two-items');

  const completeRows = getCompleteRows(matrix, itemCount);
  if (completeRows.length < 2) {
    return coefficientUnavailable(completeRows.length, 'fewer-than-two-participants');
  }

  const itemVarianceSum = Array.from({ length: itemCount }, (_, itemIndex) => (
    sampleVariance(completeRows.map((row) => row[itemIndex])) ?? 0
  )).reduce((total, variance) => total + variance, 0);
  const totalScores = completeRows.map((row) => sum(row));
  const totalVariance = sampleVariance(totalScores);

  if (totalVariance === null || totalVariance <= ZERO_TOLERANCE) {
    return coefficientUnavailable(completeRows.length, 'zero-total-variance');
  }

  const alpha = (itemCount / (itemCount - 1)) * (1 - (itemVarianceSum / totalVariance));
  return Number.isFinite(alpha)
    ? { value: alpha, participantCount: completeRows.length }
    : coefficientUnavailable(completeRows.length, 'zero-total-variance');
}

export function calculateCorrectedItemTotalCorrelation(
  matrix: ReliabilityMatrix,
  itemIndex: number,
  options: ItemTotalOptions = {}
): CorrelationResult {
  const itemCount = matrix[0]?.length ?? 0;
  if (itemCount < 2 || itemIndex < 0 || itemIndex >= itemCount) {
    return { value: null, sampleSize: 0, reason: 'fewer-than-two-participants' };
  }

  const missingDataStrategy = options.missingDataStrategy ?? 'listwise';
  const completionThreshold = options.completionThreshold ?? 100;
  const itemValues: number[] = [];
  const otherItemTotals: number[] = [];

  matrix.forEach((row) => {
    if (row.length < itemCount) return;
    const itemValue = row[itemIndex];
    if (!isFiniteNumber(itemValue)) return;

    if (missingDataStrategy === 'listwise' && !row.every(isFiniteNumber)) return;
    if (
      missingDataStrategy === 'available-case-threshold'
      && !meetsCompletionThreshold(row, completionThreshold)
    ) return;

    const otherValues = row.filter((_, index) => index !== itemIndex).filter(isFiniteNumber);
    if (otherValues.length === 0) return;

    itemValues.push(itemValue);
    otherItemTotals.push(sum(otherValues));
  });

  return pearsonCorrelation(itemValues, otherItemTotals);
}

export function calculateAlphaIfItemDeleted(
  matrix: ReliabilityMatrix,
  itemIndex: number,
  options: ItemTotalOptions = {}
): CoefficientResult {
  const itemCount = matrix[0]?.length ?? 0;
  if (itemCount - 1 < 2 || itemIndex < 0 || itemIndex >= itemCount) {
    return coefficientUnavailable(0, 'fewer-than-two-items');
  }

  const missingDataStrategy = options.missingDataStrategy ?? 'listwise';
  const completionThreshold = options.completionThreshold ?? 100;
  const eligibleRows = missingDataStrategy === 'available-case-threshold'
    ? matrix.filter((row) => meetsCompletionThreshold(row, completionThreshold))
    : matrix;
  const reducedMatrix = eligibleRows.map((row) => row.filter((_, index) => index !== itemIndex));
  return calculateCronbachAlpha(reducedMatrix, itemCount - 1);
}

function createMatrix(input: ReliabilityInput): ReliabilityMatrix {
  return input.participants.map((participant) => (
    input.items.map((item) => finiteOrNull(participant.itemValues[item.id]))
  ));
}

function calculateThresholdEligibleCount(input: ReliabilityInput, matrix: ReliabilityMatrix): number {
  if (input.missingDataStrategy === 'listwise') {
    return getCompleteRows(matrix, input.items.length).length;
  }
  return matrix.filter((row) => meetsCompletionThreshold(row, input.completionThreshold)).length;
}

export function calculateItemStatistics(input: ReliabilityInput): ReliabilityItemStatistics[] {
  const matrix = createMatrix(input);
  const alpha = calculateCronbachAlpha(matrix, input.items.length);

  return input.items.map((item, itemIndex) => {
    const values = matrix.map((row) => row[itemIndex]).filter(isFiniteNumber);
    const variance = sampleVariance(values);
    const correctedCorrelation = calculateCorrectedItemTotalCorrelation(matrix, itemIndex, {
      missingDataStrategy: input.missingDataStrategy,
      completionThreshold: input.completionThreshold,
    });
    const deletedAlpha = calculateAlphaIfItemDeleted(matrix, itemIndex, {
      missingDataStrategy: input.missingDataStrategy,
      completionThreshold: input.completionThreshold,
    });
    const missingN = input.participants.length - values.length;
    const isConstant = values.length >= 2 && variance === 0;
    const status: string[] = [];

    if (isConstant) status.push('Constant item');
    if (item.outOfRangeCount > 0) {
      status.push(`${item.outOfRangeCount} out-of-range value${item.outOfRangeCount === 1 ? '' : 's'}`);
    }
    if (input.participants.length > 0 && (missingN / input.participants.length) > 0.2) {
      status.push('More than 20% unavailable');
    }
    if (correctedCorrelation.value === null) status.push('Item-total correlation unavailable');
    if (correctedCorrelation.value !== null && correctedCorrelation.value < 0) {
      status.push('Negative item-total correlation');
    }
    if (
      alpha.value !== null
      && deletedAlpha.value !== null
      && deletedAlpha.value > alpha.value + COMPARISON_TOLERANCE
    ) {
      status.push('Alpha is higher with this item omitted');
    }

    return {
      id: item.id,
      name: item.name,
      validN: values.length,
      missingN,
      mean: sampleMean(values),
      standardDeviation: sampleStandardDeviation(values),
      minimum: values.length > 0 ? Math.min(...values) : null,
      maximum: values.length > 0 ? Math.max(...values) : null,
      correctedItemTotalCorrelation: correctedCorrelation.value,
      correctedItemTotalN: correctedCorrelation.sampleSize,
      correctedItemTotalUnavailableReason: correctedCorrelation.reason,
      alphaIfDeleted: deletedAlpha.value,
      alphaIfDeletedN: deletedAlpha.participantCount,
      alphaIfDeletedUnavailableReason: deletedAlpha.reason,
      isConstant,
      outOfRangeCount: item.outOfRangeCount,
      status,
    };
  });
}

export function calculateScaleStatistics(input: ReliabilityInput): ReliabilityScaleStatistics {
  const matrix = createMatrix(input);
  const alpha = calculateCronbachAlpha(matrix, input.items.length);
  const completeRows = getCompleteRows(matrix, input.items.length);
  const totalScores = completeRows.map((row) => sum(row));
  const correlations: number[] = [];

  for (let firstItem = 0; firstItem < input.items.length; firstItem += 1) {
    for (let secondItem = firstItem + 1; secondItem < input.items.length; secondItem += 1) {
      const correlation = pearsonCorrelation(
        completeRows.map((row) => row[firstItem]),
        completeRows.map((row) => row[secondItem])
      );
      if (correlation.value !== null) correlations.push(correlation.value);
    }
  }

  return {
    itemCount: input.items.length,
    validParticipantCount: completeRows.length,
    excludedParticipantCount: input.participants.length - completeRows.length,
    thresholdEligibleParticipantCount: calculateThresholdEligibleCount(input, matrix),
    meanTotalScore: sampleMean(totalScores),
    standardDeviationTotalScore: sampleStandardDeviation(totalScores),
    minimumTotalScore: totalScores.length > 0 ? Math.min(...totalScores) : null,
    maximumTotalScore: totalScores.length > 0 ? Math.max(...totalScores) : null,
    cronbachAlpha: alpha.value,
    cronbachAlphaUnavailableReason: alpha.reason,
    averageInterItemCorrelation: sampleMean(correlations),
    missingDataStrategy: input.missingDataStrategy,
  };
}

export function validateReliabilityInput(input: ReliabilityInput): string[] {
  const errors: string[] = [];
  if (input.items.length === 0) errors.push('Select at least one questionnaire item.');
  if (new Set(input.items.map((item) => item.id)).size !== input.items.length) {
    errors.push('Questionnaire item identifiers must be unique.');
  }
  if (
    !Number.isFinite(input.minimumScore)
    || !Number.isFinite(input.maximumScore)
    || input.minimumScore >= input.maximumScore
  ) {
    errors.push('Minimum score must be lower than maximum score.');
  }
  if (
    !Number.isFinite(input.completionThreshold)
    || input.completionThreshold <= 0
    || input.completionThreshold > 100
  ) {
    errors.push('Completion threshold must be greater than 0 and no more than 100.');
  }
  return errors;
}

function buildWarnings(
  input: ReliabilityInput,
  scale: ReliabilityScaleStatistics,
  items: ReliabilityItemStatistics[]
): ReliabilityWarning[] {
  const warnings: ReliabilityWarning[] = [];

  if (scale.itemCount < 2) {
    warnings.push({
      code: 'fewer-than-two-items',
      level: 'warning',
      message: 'Cronbach’s alpha is unavailable because fewer than two items are selected. Select at least two questionnaire items and run reliability again.',
    });
  }
  if (scale.itemCount >= 2 && scale.validParticipantCount < 2) {
    warnings.push({
      code: 'fewer-than-two-participants',
      level: 'warning',
      message: 'Cronbach’s alpha is unavailable because fewer than two participants have complete responses. Confirm missing codes and the response range, or use a dataset with at least two complete varying responses.',
    });
  } else if (scale.validParticipantCount < 10) {
    warnings.push({
      code: 'fewer-than-ten-participants',
      level: 'warning',
      message: `Only ${scale.validParticipantCount} complete participants contributed to alpha; this is a very small sample.`,
    });
  } else if (scale.validParticipantCount < 30) {
    warnings.push({
      code: 'fewer-than-thirty-participants',
      level: 'caution',
      message: `${scale.validParticipantCount} complete participants contributed to alpha; estimates from samples below 30 can be unstable.`,
    });
  }
  if (scale.cronbachAlphaUnavailableReason === 'zero-total-variance') {
    warnings.push({
      code: 'zero-total-variance',
      level: 'warning',
      message: 'Cronbach’s alpha is unavailable because every complete participant has the same total score. Confirm item coding and reverse scoring; if the data are correct, reliability cannot be estimated from this sample.',
    });
  }
  if (scale.cronbachAlpha !== null && scale.cronbachAlpha < 0) {
    warnings.push({
      code: 'negative-alpha',
      level: 'warning',
      message: `Cronbach’s alpha is negative (${formatApaCoefficient(scale.cronbachAlpha)}), reflecting negative average covariance among these scored items.`,
    });
  }

  items.forEach((item) => {
    if (item.isConstant) {
      warnings.push({
        code: 'constant-item',
        level: 'warning',
        itemId: item.id,
        message: `${item.name} is constant across its valid observations, so it cannot contribute covariance information. Confirm its coding and missing values before interpreting reliability.`,
      });
    }
    if (item.outOfRangeCount > 0) {
      warnings.push({
        code: 'out-of-range',
        level: 'warning',
        itemId: item.id,
        message: `${item.name} has ${item.outOfRangeCount} value${item.outOfRangeCount === 1 ? '' : 's'} outside the configured ${input.minimumScore}–${input.maximumScore} response range; those values did not enter the calculations.`,
      });
    }
    if (input.participants.length > 0 && (item.missingN / input.participants.length) > 0.2) {
      warnings.push({
        code: 'excessive-missingness',
        level: 'caution',
        itemId: item.id,
        message: `${item.name} is unavailable for ${item.missingN} of ${input.participants.length} participants (more than 20%), which reduces usable sample size. Confirm missing codes and inspect the source column before interpreting results.`,
      });
    }
    if (item.correctedItemTotalCorrelation === null) {
      warnings.push({
        code: 'item-total-unavailable',
        level: 'warning',
        itemId: item.id,
        message: `The corrected item-total correlation for ${item.name} is unavailable because there are too few usable pairs or one variable has zero variance. Confirm coding and missingness; do not interpret this diagnostic until enough varying pairs are available.`,
      });
    } else if (item.correctedItemTotalCorrelation < 0) {
      warnings.push({
        code: 'negative-item-total',
        level: 'warning',
        itemId: item.id,
        message: `${item.name} has a negative corrected item-total correlation (${formatApaCoefficient(item.correctedItemTotalCorrelation)}).`,
      });
    }
    if (
      scale.cronbachAlpha !== null
      && item.alphaIfDeleted !== null
      && item.alphaIfDeleted > scale.cronbachAlpha + COMPARISON_TOLERANCE
    ) {
      warnings.push({
        code: 'alpha-increases-if-deleted',
        level: 'note',
        itemId: item.id,
        message: `Alpha is higher when ${item.name} is omitted (${formatApaCoefficient(item.alphaIfDeleted)} versus ${formatApaCoefficient(scale.cronbachAlpha)}); this alone is not a basis for deleting the item.`,
      });
    }
  });

  if (input.missingDataStrategy === 'available-case-threshold') {
    warnings.push({
      code: 'conservative-alpha-missingness',
      level: 'note',
      message: `The ${input.completionThreshold}% threshold is used for item-total pairs and deleted-item eligibility. Alpha, total-score descriptives, and inter-item correlations still use only listwise-complete responses.`,
    });
  }

  return warnings;
}

export function formatApaCoefficient(value: number | null, digits = 2): string {
  if (value === null || !Number.isFinite(value)) return 'Unavailable';
  const rounded = value.toFixed(digits);
  if (Number(rounded) === 0) return `.${'0'.repeat(digits)}`;
  if (rounded.startsWith('-0')) return `−${rounded.slice(2)}`;
  return rounded.startsWith('0') ? rounded.slice(1) : rounded;
}

export function buildReliabilityReport(
  scale: ReliabilityScaleStatistics,
  items: ReliabilityItemStatistics[],
  scaleName = ''
): string {
  const cleanScaleName = scaleName.trim();
  const scaleDescription = cleanScaleName
    ? `${cleanScaleName} ${scale.itemCount}-item scale`
    : `${scale.itemCount}-item scale`;
  const responseWord = scale.validParticipantCount === 1 ? 'response' : 'responses';
  const sentences: string[] = [];

  if (scale.cronbachAlpha === null) {
    sentences.push(`Cronbach’s alpha could not be calculated for the ${scaleDescription} based on ${scale.validParticipantCount} complete ${responseWord}.`);
  } else {
    sentences.push(`The ${scaleDescription} demonstrated a Cronbach’s alpha of α = ${formatApaCoefficient(scale.cronbachAlpha)} based on ${scale.validParticipantCount} complete ${responseWord}.`);
  }

  const validItemTotalCorrelations = items
    .map((item) => item.correctedItemTotalCorrelation)
    .filter(isFiniteNumber);
  if (validItemTotalCorrelations.length === 1) {
    sentences.push(`The corrected item-total correlation was ${formatApaCoefficient(validItemTotalCorrelations[0])}.`);
  } else if (validItemTotalCorrelations.length > 1) {
    sentences.push(`Corrected item-total correlations ranged from ${formatApaCoefficient(Math.min(...validItemTotalCorrelations))} to ${formatApaCoefficient(Math.max(...validItemTotalCorrelations))}.`);
  } else {
    sentences.push('Corrected item-total correlations were unavailable for all items.');
  }

  if (scale.excludedParticipantCount === 0) {
    sentences.push('No participants were excluded from the reliability analysis because of incomplete item responses.');
  } else {
    const participantWord = scale.excludedParticipantCount === 1 ? 'participant was' : 'participants were';
    sentences.push(`${scale.excludedParticipantCount} ${participantWord} excluded from the reliability analysis because of incomplete item responses.`);
  }

  sentences.push('This coefficient summarizes internal consistency for this dataset.');
  sentences.push('Reliability should be interpreted alongside item content, dimensionality, sample characteristics, and study design.');
  return sentences.join(' ');
}

export function calculateReliability(input: ReliabilityInput): ReliabilityResult {
  const errors = validateReliabilityInput(input);
  const scale = calculateScaleStatistics(input);
  const items = calculateItemStatistics(input);
  return {
    scale,
    items,
    warnings: buildWarnings(input, scale, items),
    report: buildReliabilityReport(scale, items, input.scaleName),
    errors,
  };
}

export function buildReliabilityCsvRows(result: ReliabilityResult): {
  headers: string[];
  rows: unknown[][];
} {
  const headers = [
    'Record type',
    'Item',
    'Valid N',
    'Missing N',
    'Mean',
    'Sample SD',
    'Minimum',
    'Maximum',
    'Corrected item-total correlation',
    'Correlation N',
    'Alpha if deleted',
    'Alpha if deleted N',
    'Status',
    'Scale alpha',
    'Scale valid N',
    'Scale excluded N',
    'Average inter-item correlation',
    'Missing-data strategy',
  ];
  const scaleRow = [
    'Scale summary', '', '', '', result.scale.meanTotalScore,
    result.scale.standardDeviationTotalScore, result.scale.minimumTotalScore,
    result.scale.maximumTotalScore, '', '', '', '', '', result.scale.cronbachAlpha,
    result.scale.validParticipantCount, result.scale.excludedParticipantCount,
    result.scale.averageInterItemCorrelation, result.scale.missingDataStrategy,
  ];
  const itemRows = result.items.map((item) => [
    'Item', item.name, item.validN, item.missingN, item.mean, item.standardDeviation,
    item.minimum, item.maximum, item.correctedItemTotalCorrelation,
    item.correctedItemTotalN, item.alphaIfDeleted, item.alphaIfDeletedN,
    item.status.length > 0 ? item.status.join('; ') : 'No item-level warning',
    '', '', '', '', result.scale.missingDataStrategy,
  ]);
  return { headers, rows: [scaleRow, ...itemRows] };
}

export function buildReliabilityExport(input: ReliabilityInput, result: ReliabilityResult): object {
  return {
    version: 1,
    generatedBy: 'PsyStat browser-only deterministic reliability module',
    methods: {
      cronbachAlpha: 'k / (k - 1) * (1 - sum(sample item variances) / sample variance of total score)',
      varianceDenominator: 'n - 1',
      correctedItemTotalCorrelation: 'Pearson correlation of each item with the sum of the other scored items',
      alphaMissingData: 'Listwise-complete rows only, including under the available-case threshold option',
      rounding: 'Full precision is retained in this JSON export; display values are rounded separately.',
    },
    configuration: {
      scaleName: input.scaleName?.trim() || null,
      itemIds: input.items.map((item) => item.id),
      itemNames: input.items.map((item) => item.name),
      reverseScoredItemIds: input.items.filter((item) => item.reverseScored).map((item) => item.id),
      responseRange: { minimum: input.minimumScore, maximum: input.maximumScore },
      completionThreshold: input.completionThreshold,
      reliabilityMissingDataStrategy: input.missingDataStrategy,
    },
    result,
  };
}
