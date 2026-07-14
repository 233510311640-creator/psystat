import { isMissingValue } from '@/lib/scoring';
import type { VariableConfig, VariableType } from '@/types/variables';

export interface DatasetSummary {
  totalRows: number;
  totalColumns: number;
  missingCells: number;
  duplicateColumns: number;
  emptyColumns: number;
  mixedTypesColumns: string[];
}

function isBlankValue(value: unknown): boolean {
  return value === null
    || value === undefined
    || (typeof value === 'string' && value.trim() === '');
}

function isNumericValue(value: unknown): boolean {
  return (typeof value === 'number' && Number.isFinite(value))
    || (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value)));
}

function getValueKey(value: unknown): string {
  return `${typeof value}:${String(value)}`;
}

function inferVariableType(header: string, values: unknown[]): VariableType {
  if (/^(participant|subject|respondent|case)?_?id$/i.test(header.trim())) {
    return 'identifier';
  }

  return values.length > 0 && values.every(isNumericValue) ? 'scale' : 'nominal';
}

function summarizeValues(values: unknown[], missingValueCodes: VariableConfig['missingValueCodes']) {
  const observedValues = values.filter((value) => !isMissingValue(value, missingValueCodes));
  const uniqueValues = Array.from(
    new Map(observedValues.map((value) => [getValueKey(value), value])).values()
  );

  return {
    missingValues: values.length - observedValues.length,
    uniqueValues: uniqueValues.length,
    examples: uniqueValues.slice(0, 3),
  };
}

export function createVariableConfigurations(
  data: unknown[][],
  headers: string[]
): VariableConfig[] {
  return headers.map((header, columnIndex) => {
    const values = data.map((row) => row[columnIndex]);
    const observedValues = values.filter((value) => !isBlankValue(value));
    const detectedType = inferVariableType(header, observedValues);
    const summary = summarizeValues(values, []);

    return {
      id: `col-${columnIndex}`,
      originalName: header,
      displayName: header,
      detectedType,
      selectedType: detectedType,
      isExcluded: false,
      missingValueCodes: [],
      ...summary,
    };
  });
}

export function refreshVariableStatistics(
  data: unknown[][],
  configurations: VariableConfig[]
): VariableConfig[] {
  return configurations.map((configuration, columnIndex) => ({
    ...configuration,
    ...summarizeValues(
      data.map((row) => row[columnIndex]),
      configuration.missingValueCodes
    ),
  }));
}

/**
 * Calculate summary statistics for a dataset
 */
export function calculateDatasetSummary(data: unknown[][], headers: string[]): DatasetSummary {
  if (!data || data.length === 0) {
    return {
      totalRows: 0,
      totalColumns: 0,
      missingCells: 0,
      duplicateColumns: 0,
      emptyColumns: 0,
      mixedTypesColumns: []
    };
  }

  const totalRows = data.length;
  const totalColumns = headers.length;

  // Count missing cells
  let missingCells = 0;
  for (let i = 0; i < data.length; i++) {
    for (let j = 0; j < data[i].length; j++) {
      if (data[i][j] === null || data[i][j] === undefined || data[i][j] === '') {
        missingCells++;
      }
    }
  }

  // Check for duplicate column names
  const uniqueColumns = new Set(headers);
  const duplicateColumns = headers.length - uniqueColumns.size;

  // Check for empty columns
  let emptyColumns = 0;
  const columnData: unknown[][] = [];
  
  for (let i = 0; i < totalColumns; i++) {
    const columnValues = data.map(row => row[i]);
    columnData.push(columnValues);
    
    // Count cells that are truly empty
    const nonEmptyCount = columnValues.filter(val => val !== null && val !== undefined && val !== '').length;
    if (nonEmptyCount === 0) {
      emptyColumns++;
    }
  }

  // Check for mixed data types in columns
  const mixedTypesColumns: string[] = [];
  
  columnData.forEach((values, index) => {
    const header = headers[index];
    // Skip already-empty columns 
    if (values.length > 0 && values.every(val => val === null || val === undefined || val === '')) {
      return;
    }
    
    // Count data type variations 
    const types = new Set<string>();
    values.forEach(val => {
      if (val !== null && val !== undefined && val !== '') {
        if (typeof val === 'string' && !isNaN(parseFloat(val))) {
          types.add('number');
        } else {
          types.add(typeof val);
        }
      }
    });
    
    if (types.size > 1) {
      mixedTypesColumns.push(header);
    }
  });

  return {
    totalRows,
    totalColumns,
    missingCells,
    duplicateColumns,
    emptyColumns,
    mixedTypesColumns
  };
}
