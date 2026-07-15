export type ReliabilityMissingDataStrategy = 'listwise' | 'available-case-threshold';

export type ReliabilityUnavailableReason =
  | 'fewer-than-two-items'
  | 'fewer-than-two-participants'
  | 'zero-variance'
  | 'zero-total-variance';

export interface ReliabilityConfigurationState {
  scaleName: string;
  missingDataStrategy: ReliabilityMissingDataStrategy;
}

export interface ReliabilityItemInput {
  id: string;
  name: string;
  reverseScored: boolean;
  outOfRangeCount: number;
}

export interface ReliabilityParticipantInput {
  itemValues: Record<string, number | null>;
}

export interface ReliabilityInput {
  items: ReliabilityItemInput[];
  participants: ReliabilityParticipantInput[];
  minimumScore: number;
  maximumScore: number;
  completionThreshold: number;
  missingDataStrategy: ReliabilityMissingDataStrategy;
  scaleName?: string;
}

export interface CoefficientResult {
  value: number | null;
  participantCount: number;
  reason?: ReliabilityUnavailableReason;
}

export interface CorrelationResult {
  value: number | null;
  sampleSize: number;
  reason?: Extract<ReliabilityUnavailableReason, 'fewer-than-two-participants' | 'zero-variance'>;
}

export interface ReliabilityItemStatistics {
  id: string;
  name: string;
  validN: number;
  missingN: number;
  mean: number | null;
  standardDeviation: number | null;
  minimum: number | null;
  maximum: number | null;
  correctedItemTotalCorrelation: number | null;
  correctedItemTotalN: number;
  correctedItemTotalUnavailableReason?: CorrelationResult['reason'];
  alphaIfDeleted: number | null;
  alphaIfDeletedN: number;
  alphaIfDeletedUnavailableReason?: CoefficientResult['reason'];
  isConstant: boolean;
  outOfRangeCount: number;
  status: string[];
}

export interface ReliabilityScaleStatistics {
  itemCount: number;
  validParticipantCount: number;
  excludedParticipantCount: number;
  thresholdEligibleParticipantCount: number;
  meanTotalScore: number | null;
  standardDeviationTotalScore: number | null;
  minimumTotalScore: number | null;
  maximumTotalScore: number | null;
  cronbachAlpha: number | null;
  cronbachAlphaUnavailableReason?: CoefficientResult['reason'];
  averageInterItemCorrelation: number | null;
  missingDataStrategy: ReliabilityMissingDataStrategy;
}

export type ReliabilityWarningLevel = 'warning' | 'caution' | 'note';

export interface ReliabilityWarning {
  code: string;
  level: ReliabilityWarningLevel;
  message: string;
  itemId?: string;
}

export interface ReliabilityResult {
  scale: ReliabilityScaleStatistics;
  items: ReliabilityItemStatistics[];
  warnings: ReliabilityWarning[];
  report: string;
  errors: string[];
}

export function createDefaultReliabilityState(): ReliabilityConfigurationState {
  return {
    scaleName: '',
    missingDataStrategy: 'listwise',
  };
}
