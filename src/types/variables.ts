export type VariableType = 
  | 'identifier'
  | 'nominal' 
  | 'ordinal'
  | 'scale'
  | 'text'
  | 'date'
  | 'excluded';

export type MissingValueCode = string | number | boolean;

export interface VariableTypeOption {
  value: VariableType;
  label: string;
}

export const variableTypes: VariableTypeOption[] = [
  { value: 'identifier', label: 'Identifier' },
  { value: 'nominal', label: 'Nominal' },
  { value: 'ordinal', label: 'Ordinal' },
  { value: 'scale', label: 'Scale/Continuous' },
  { value: 'text', label: 'Text' },
  { value: 'date', label: 'Date' },
  { value: 'excluded', label: 'Excluded' },
];

export interface VariableConfig {
  id: string;
  originalName: string;
  displayName: string;
  detectedType: VariableType;
  selectedType: VariableType;
  isExcluded: boolean;
  missingValues: number;
  uniqueValues: number;
  examples: unknown[];
  missingValueCodes: MissingValueCode[];
}
