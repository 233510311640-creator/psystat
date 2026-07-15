/**
 * Prevent spreadsheet programs from interpreting untrusted text as a formula.
 * Numeric values and strings containing only a finite negative number remain numeric.
 */
export function neutralizeSpreadsheetFormula(value: unknown): string {
  if (value === null || value === undefined) {
    return '';
  }

  const text = String(value);
  const isFiniteNegativeNumber = text.startsWith('-')
    && text.trim() === text
    && text.length > 1
    && Number.isFinite(Number(text));
  return /^[=+@\t\r-]/.test(text) && !isFiniteNegativeNumber ? `'${text}` : text;
}

function escapeCsvCell(value: unknown): string {
  const text = neutralizeSpreadsheetFormula(value);
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function createCsv(headers: string[], rows: unknown[][]): string {
  return [headers, ...rows]
    .map((row) => row.map(escapeCsvCell).join(','))
    .join('\r\n');
}

export function downloadTextFile(content: string, fileName: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  queueMicrotask(() => URL.revokeObjectURL(url));
}
