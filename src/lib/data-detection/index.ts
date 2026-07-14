export interface DatasetSummary {
  totalRows: number;
  totalColumns: number;
  missingCells: number;
  duplicateColumns: number;
  emptyColumns: number;
  mixedTypesColumns: string[];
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
