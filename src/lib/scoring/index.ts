import type {
  ParticipantScore,
  QuestionnaireScoringState,
  ScoringConfiguration,
  ScoringResult,
  ScoringSummary,
  SubscaleDefinition,
} from '@/types/scoring';
import type { MissingValueCode } from '@/types/variables';
import type { VariableConfig } from '@/types/variables';

const NO_ITEMS_ERROR = 'Select at least one questionnaire item.';
const INVALID_SCALE_ERROR = 'Minimum score must be lower than maximum score.';

export function reverseScore(value: number, minimum: number, maximum: number): number {
  return minimum + maximum - value;
}

function isNumericLike(value: unknown): boolean {
  if (typeof value === 'number') {
    return Number.isFinite(value);
  }

  return typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value));
}

function missingCodesMatch(value: unknown, code: MissingValueCode): boolean {
  if (Object.is(value, code)) {
    return true;
  }

  if (isNumericLike(value) && isNumericLike(code)) {
    return Number(value) === Number(code);
  }

  return typeof value === 'string'
    && typeof code === 'string'
    && value.trim() === code.trim();
}

export function isMissingValue(
  value: unknown,
  missingValueCodes: MissingValueCode[] = []
): boolean {
  if (value === null || value === undefined) {
    return true;
  }

  if (typeof value === 'string' && value.trim() === '') {
    return true;
  }

  return missingValueCodes.some((code) => missingCodesMatch(value, code));
}

function hasRequiredResponses(
  values: Array<number | null>,
  minimumCompletionPercentage: number
): boolean {
  if (values.length === 0) {
    return false;
  }

  const presentCount = values.filter((value) => value !== null && Number.isFinite(value)).length;
  return (presentCount / values.length) * 100 >= minimumCompletionPercentage;
}

export function calculateTotalScore(
  values: Array<number | null>,
  minimumCompletionPercentage = 100
): number | null {
  if (!hasRequiredResponses(values, minimumCompletionPercentage)) {
    return null;
  }

  return values.reduce<number>((total, value) => total + (value ?? 0), 0);
}

export function calculateMeanScore(
  values: Array<number | null>,
  minimumCompletionPercentage = 100
): number | null {
  if (!hasRequiredResponses(values, minimumCompletionPercentage)) {
    return null;
  }

  const presentValues = values.filter((value): value is number => value !== null);
  return presentValues.reduce((total, value) => total + value, 0) / presentValues.length;
}

export function calculateSubscaleScores(
  itemValues: Record<string, number | null>,
  subscales: SubscaleDefinition[],
  minimumCompletionPercentage = 100
): Record<string, number | null> {
  return Object.fromEntries(
    subscales.map((subscale) => {
      const values = subscale.itemIds.map((itemId) => itemValues[itemId] ?? null);
      const score = subscale.method === 'total'
        ? calculateTotalScore(values, minimumCompletionPercentage)
        : calculateMeanScore(values, minimumCompletionPercentage);

      return [subscale.id, score];
    })
  );
}

export function validateScaleRange(minimum: number, maximum: number): boolean {
  return Number.isFinite(minimum) && Number.isFinite(maximum) && minimum < maximum;
}

function getMinimumCompletionPercentage(configuration: ScoringConfiguration): number {
  return configuration.missingDataRule.mode === 'require-all'
    ? 100
    : configuration.missingDataRule.minimumPercentage;
}

function validateConfiguration(configuration: ScoringConfiguration): string[] {
  const errors: string[] = [];

  if (configuration.items.length === 0) {
    errors.push(NO_ITEMS_ERROR);
  }

  if (!validateScaleRange(configuration.minimumScore, configuration.maximumScore)) {
    errors.push(INVALID_SCALE_ERROR);
  }

  if (
    configuration.missingDataRule.mode === 'minimum-percentage'
    && (
      !Number.isFinite(configuration.missingDataRule.minimumPercentage)
      || configuration.missingDataRule.minimumPercentage <= 0
      || configuration.missingDataRule.minimumPercentage > 100
    )
  ) {
    errors.push('Minimum completion percentage must be greater than 0 and no more than 100.');
  }

  if (
    !configuration.includeTotalScore
    && !configuration.includeMeanScore
    && configuration.subscales.length === 0
  ) {
    errors.push('Select at least one scale score or define a subscale.');
  }

  const normalizedNames = configuration.subscales
    .map((subscale) => subscale.name.trim().toLocaleLowerCase())
    .filter(Boolean);

  if (normalizedNames.length !== configuration.subscales.length) {
    errors.push('Every subscale must have a name.');
  }

  if (new Set(normalizedNames).size !== normalizedNames.length) {
    errors.push('Subscale names must be unique.');
  }

  const selectedItemIds = new Set(configuration.items.map((item) => item.id));
  if (configuration.subscales.some((subscale) => subscale.itemIds.length === 0)) {
    errors.push('Every subscale must include at least one selected item.');
  }

  if (
    configuration.subscales.some((subscale) => (
      subscale.itemIds.some((itemId) => !selectedItemIds.has(itemId))
    ))
  ) {
    errors.push('Subscales may only include selected questionnaire items.');
  }

  return errors;
}

function toFiniteNumber(value: unknown): number | null {
  if (!isNumericLike(value)) {
    return null;
  }

  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? numericValue : null;
}

function makeSafeColumnPart(value: string): string {
  const safeValue = value.trim().replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  return safeValue || 'Unnamed';
}

function makeUniqueHeader(baseHeader: string, usedHeaders: Set<string>): string {
  let candidate = baseHeader;
  let suffix = 2;

  while (usedHeaders.has(candidate)) {
    candidate = `${baseHeader}_${suffix}`;
    suffix += 1;
  }

  usedHeaders.add(candidate);
  return candidate;
}

function createEmptySummary(participantCount: number): ScoringSummary {
  return {
    participantCount,
    successfullyScoredCount: 0,
    insufficientResponseCount: 0,
    outOfRangeParticipantCount: 0,
    outOfRangeCountsByItem: {},
  };
}

export function buildScoringConfiguration(
  configurations: VariableConfig[],
  scoringState: QuestionnaireScoringState
): ScoringConfiguration {
  const selectedItemIds = new Set(scoringState.selectedItemIds);
  const selectedItems = configurations.filter((configuration) => (
    selectedItemIds.has(configuration.id)
    && !configuration.isExcluded
    && (configuration.selectedType === 'scale' || configuration.selectedType === 'ordinal')
  ));
  const includedItemIds = new Set(selectedItems.map((item) => item.id));
  const identifier = configurations.find((configuration) => (
    !configuration.isExcluded && configuration.selectedType === 'identifier'
  ));

  return {
    items: selectedItems.map((item) => ({
      id: item.id,
      columnIndex: configurations.indexOf(item),
      name: item.displayName,
      type: item.selectedType as 'ordinal' | 'scale',
      missingValueCodes: item.missingValueCodes,
    })),
    minimumScore: scoringState.minimumScore,
    maximumScore: scoringState.maximumScore,
    reverseScoredItemIds: scoringState.reverseScoredItemIds.filter((itemId) => (
      includedItemIds.has(itemId)
    )),
    missingDataRule: scoringState.missingDataRule,
    includeTotalScore: scoringState.includeTotalScore,
    includeMeanScore: scoringState.includeMeanScore,
    subscales: scoringState.subscales.map((subscale) => ({
      ...subscale,
      itemIds: subscale.itemIds.filter((itemId) => includedItemIds.has(itemId)),
    })),
    identifierColumnIndex: identifier ? configurations.indexOf(identifier) : undefined,
    identifierName: identifier?.displayName,
  };
}

export function scoreDataset(
  data: unknown[][],
  headers: string[],
  configuration: ScoringConfiguration
): ScoringResult {
  const errors = validateConfiguration(configuration);
  const originalRows = data.map((row) => [...row]);

  if (errors.length > 0) {
    return {
      errors,
      participants: [],
      scoredDataset: {
        headers: [...headers],
        rows: originalRows,
      },
      summary: createEmptySummary(data.length),
    };
  }

  const usedHeaders = new Set(headers);
  const itemScoreHeaders = Object.fromEntries(
    configuration.items.map((item) => [
      item.id,
      makeUniqueHeader(`PsyStat_${makeSafeColumnPart(item.name)}_Scored`, usedHeaders),
    ])
  );
  const totalScoreHeader = configuration.includeTotalScore
    ? makeUniqueHeader('PsyStat_Total_Score', usedHeaders)
    : null;
  const meanScoreHeader = configuration.includeMeanScore
    ? makeUniqueHeader('PsyStat_Mean_Score', usedHeaders)
    : null;
  const subscaleHeaders = Object.fromEntries(
    configuration.subscales.map((subscale) => [
      subscale.id,
      makeUniqueHeader(
        `PsyStat_Subscale_${makeSafeColumnPart(subscale.name)}_${subscale.method === 'total' ? 'Total' : 'Mean'}`,
        usedHeaders
      ),
    ])
  );
  const missingCountHeader = makeUniqueHeader('PsyStat_Missing_Item_Count', usedHeaders);
  const statusHeader = makeUniqueHeader('PsyStat_Scoring_Status', usedHeaders);

  const derivedHeaders = [
    ...configuration.items.map((item) => itemScoreHeaders[item.id]),
    ...(totalScoreHeader ? [totalScoreHeader] : []),
    ...(meanScoreHeader ? [meanScoreHeader] : []),
    ...configuration.subscales.map((subscale) => subscaleHeaders[subscale.id]),
    missingCountHeader,
    statusHeader,
  ];

  const reverseScoredItemIds = new Set(configuration.reverseScoredItemIds);
  const minimumCompletionPercentage = getMinimumCompletionPercentage(configuration);
  const summary = createEmptySummary(data.length);
  const participants: ParticipantScore[] = [];
  const scoredRows: unknown[][] = [];

  data.forEach((row, rowIndex) => {
    const originalItemValues: Record<string, unknown> = {};
    const scoredItemValues: Record<string, number | null> = {};
    const outOfRangeItemIds: string[] = [];
    let missingItemCount = 0;

    configuration.items.forEach((item) => {
      const originalValue = row[item.columnIndex];
      originalItemValues[item.id] = originalValue;

      if (isMissingValue(originalValue, item.missingValueCodes)) {
        scoredItemValues[item.id] = null;
        missingItemCount += 1;
        return;
      }

      const numericValue = toFiniteNumber(originalValue);
      if (
        numericValue === null
        || numericValue < configuration.minimumScore
        || numericValue > configuration.maximumScore
      ) {
        scoredItemValues[item.id] = null;
        outOfRangeItemIds.push(item.id);
        summary.outOfRangeCountsByItem[item.id] = (summary.outOfRangeCountsByItem[item.id] ?? 0) + 1;
        return;
      }

      scoredItemValues[item.id] = reverseScoredItemIds.has(item.id)
        ? reverseScore(numericValue, configuration.minimumScore, configuration.maximumScore)
        : numericValue;
    });

    const scaleValues = configuration.items.map((item) => scoredItemValues[item.id]);
    const completionPercentage = ((configuration.items.length - missingItemCount - outOfRangeItemIds.length)
      / configuration.items.length) * 100;

    let totalScore: number | null = null;
    let meanScore: number | null = null;
    let subscaleScores: Record<string, number | null> = Object.fromEntries(
      configuration.subscales.map((subscale) => [subscale.id, null])
    );
    let status: ParticipantScore['status'];
    const warnings: string[] = [];

    if (outOfRangeItemIds.length > 0) {
      status = 'out-of-range';
      warnings.push('One or more item values are non-numeric or outside the configured response scale.');
      summary.outOfRangeParticipantCount += 1;
    } else {
      totalScore = configuration.includeTotalScore
        ? calculateTotalScore(scaleValues, minimumCompletionPercentage)
        : null;
      meanScore = configuration.includeMeanScore
        ? calculateMeanScore(scaleValues, minimumCompletionPercentage)
        : null;
      subscaleScores = calculateSubscaleScores(
        scoredItemValues,
        configuration.subscales,
        minimumCompletionPercentage
      );

      const requestedScores = [
        ...(configuration.includeTotalScore ? [totalScore] : []),
        ...(configuration.includeMeanScore ? [meanScore] : []),
        ...configuration.subscales.map((subscale) => subscaleScores[subscale.id]),
      ];

      if (requestedScores.some((score) => score !== null)) {
        status = 'scored';
        summary.successfullyScoredCount += 1;

        if (requestedScores.some((score) => score === null)) {
          warnings.push('At least one requested score was not created because its completion threshold was not met.');
        }
      } else {
        status = 'insufficient-responses';
        warnings.push('Insufficient item responses for the configured missing-data rule.');
        summary.insufficientResponseCount += 1;
      }
    }

    const statusText = warnings.length > 0
      ? `${status}: ${warnings.join(' ')}`
      : status;
    const derivedValues = [
      ...configuration.items.map((item) => scoredItemValues[item.id]),
      ...(configuration.includeTotalScore ? [totalScore] : []),
      ...(configuration.includeMeanScore ? [meanScore] : []),
      ...configuration.subscales.map((subscale) => subscaleScores[subscale.id]),
      missingItemCount,
      statusText,
    ];

    participants.push({
      rowIndex,
      identifier: configuration.identifierColumnIndex === undefined
        ? rowIndex + 1
        : row[configuration.identifierColumnIndex],
      originalItemValues,
      scoredItemValues,
      totalScore,
      meanScore,
      subscaleScores,
      missingItemCount,
      completionPercentage,
      status,
      warnings,
      outOfRangeItemIds,
    });
    scoredRows.push([...row, ...derivedValues]);
  });

  return {
    errors: [],
    participants,
    scoredDataset: {
      headers: [...headers, ...derivedHeaders],
      rows: scoredRows,
    },
    summary,
  };
}
