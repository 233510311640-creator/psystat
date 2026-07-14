import type { MissingValueCode, VariableType } from '@/types/variables';

export type ScoreMethod = 'total' | 'mean';
export type MissingDataMode = 'require-all' | 'minimum-percentage';
export type ScoringStatus = 'scored' | 'insufficient-responses' | 'out-of-range';

export interface MissingDataRule {
  mode: MissingDataMode;
  minimumPercentage: number;
}

export interface SubscaleDefinition {
  id: string;
  name: string;
  itemIds: string[];
  method: ScoreMethod;
}

export interface QuestionnaireScoringState {
  selectedItemIds: string[];
  minimumScore: number;
  maximumScore: number;
  reverseScoredItemIds: string[];
  missingDataRule: MissingDataRule;
  includeTotalScore: boolean;
  includeMeanScore: boolean;
  subscales: SubscaleDefinition[];
}

export interface ScoringItemConfig {
  id: string;
  columnIndex: number;
  name: string;
  type: Extract<VariableType, 'ordinal' | 'scale'>;
  missingValueCodes: MissingValueCode[];
}

export interface ScoringConfiguration {
  items: ScoringItemConfig[];
  minimumScore: number;
  maximumScore: number;
  reverseScoredItemIds: string[];
  missingDataRule: MissingDataRule;
  includeTotalScore: boolean;
  includeMeanScore: boolean;
  subscales: SubscaleDefinition[];
  identifierColumnIndex?: number;
  identifierName?: string;
}

export interface ParticipantScore {
  rowIndex: number;
  identifier: unknown;
  originalItemValues: Record<string, unknown>;
  scoredItemValues: Record<string, number | null>;
  totalScore: number | null;
  meanScore: number | null;
  subscaleScores: Record<string, number | null>;
  missingItemCount: number;
  completionPercentage: number;
  status: ScoringStatus;
  warnings: string[];
  outOfRangeItemIds: string[];
}

export interface ScoringSummary {
  participantCount: number;
  successfullyScoredCount: number;
  insufficientResponseCount: number;
  outOfRangeParticipantCount: number;
  outOfRangeCountsByItem: Record<string, number>;
}

export interface ScoredDataset {
  headers: string[];
  rows: unknown[][];
}

export interface ScoringResult {
  errors: string[];
  participants: ParticipantScore[];
  scoredDataset: ScoredDataset;
  summary: ScoringSummary;
}

export function createDefaultScoringState(): QuestionnaireScoringState {
  return {
    selectedItemIds: [],
    minimumScore: 1,
    maximumScore: 5,
    reverseScoredItemIds: [],
    missingDataRule: {
      mode: 'minimum-percentage',
      minimumPercentage: 80,
    },
    includeTotalScore: true,
    includeMeanScore: true,
    subscales: [],
  };
}
