import * as XLSX from 'xlsx';
import {
  FILE_LIMITS,
  FileSecurityError,
  validateTableDimensions,
} from '@/lib/validation';

export interface FileParseResult {
  data: unknown[][];
  headers: string[];
  sheets?: string[];
}

type ReadMode = 'text' | 'array-buffer';

function readFile(file: File, mode: ReadMode, signal?: AbortSignal): Promise<string | ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    const abort = () => reader.abort();
    signal?.addEventListener('abort', abort, { once: true });

    reader.onload = () => {
      signal?.removeEventListener('abort', abort);
      if (signal?.aborted) {
        reject(new DOMException('File parsing cancelled.', 'AbortError'));
        return;
      }
      resolve(reader.result as string | ArrayBuffer);
    };
    reader.onerror = () => reject(new FileSecurityError('read-failed', 'The browser could not read this file.'));
    reader.onabort = () => reject(new DOMException('File parsing cancelled.', 'AbortError'));

    if (mode === 'text') reader.readAsText(file);
    else reader.readAsArrayBuffer(file);
  });
}

function checkElapsed(startedAt: number): void {
  if (performance.now() - startedAt > FILE_LIMITS.maximumParseMilliseconds) {
    throw new FileSecurityError('parse-timeout', 'Parsing exceeded the 15-second safety budget.');
  }
}

function normalizeSheet(sheet: XLSX.WorkSheet): unknown[][] {
  const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: null,
    raw: true,
    blankrows: false,
  });
  validateTableDimensions(rows);
  return rows;
}

function toResult(rows: unknown[][], sheets?: string[]): FileParseResult {
  const headers = rows[0].map((header) => String(header ?? ''));
  const data = rows.slice(1);
  if (headers.length === 0 || headers.every((header) => header.trim() === '') || data.length === 0) {
    throw new FileSecurityError('empty-dataset', 'A header row and at least one participant row are required.');
  }
  return { data, headers, ...(sheets ? { sheets } : {}) };
}

const safeReadOptions: XLSX.ParsingOptions = {
  cellFormula: false,
  cellHTML: false,
  cellNF: false,
  cellStyles: false,
  bookVBA: false,
  bookFiles: false,
  dense: true,
};

export async function parseCSVFile(file: File, signal?: AbortSignal): Promise<FileParseResult> {
  const startedAt = performance.now();
  const text = await readFile(file, 'text', signal) as string;
  checkElapsed(startedAt);
  signal?.throwIfAborted();

  try {
    const workbook = XLSX.read(text, { ...safeReadOptions, type: 'string' });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName || !workbook.Sheets[firstSheetName]) {
      throw new FileSecurityError('empty-csv', 'The CSV has no readable worksheet.');
    }
    const rows = normalizeSheet(workbook.Sheets[firstSheetName]);
    checkElapsed(startedAt);
    return toResult(rows);
  } catch (error) {
    if (error instanceof FileSecurityError) throw error;
    throw new FileSecurityError('corrupted-csv', 'The CSV is malformed or could not be parsed safely.');
  }
}

export async function parseExcelFile(file: File, signal?: AbortSignal): Promise<FileParseResult> {
  const startedAt = performance.now();
  const buffer = await readFile(file, 'array-buffer', signal) as ArrayBuffer;
  checkElapsed(startedAt);
  signal?.throwIfAborted();

  try {
    const workbook = XLSX.read(new Uint8Array(buffer), { ...safeReadOptions, type: 'array' });
    const sheets = workbook.SheetNames;
    if (sheets.length === 0) throw new FileSecurityError('empty-workbook', 'The workbook has no worksheets.');
    if (sheets.length > FILE_LIMITS.maximumWorksheets) {
      throw new FileSecurityError('too-many-sheets', `The workbook exceeds the ${FILE_LIMITS.maximumWorksheets}-worksheet safety limit.`);
    }

    const firstSheet = workbook.Sheets[sheets[0]];
    if (!firstSheet) throw new FileSecurityError('empty-workbook', 'The first worksheet is unavailable.');
    const range = firstSheet['!ref'] ? XLSX.utils.decode_range(firstSheet['!ref']) : null;
    if (range && range.e.r - range.s.r > FILE_LIMITS.maximumRows) {
      throw new FileSecurityError('too-many-rows', `The dataset exceeds the ${FILE_LIMITS.maximumRows.toLocaleString()}-row safety limit.`);
    }
    if (range && range.e.c - range.s.c + 1 > FILE_LIMITS.maximumColumns) {
      throw new FileSecurityError('too-many-columns', `The dataset exceeds the ${FILE_LIMITS.maximumColumns}-column safety limit.`);
    }

    const rows = normalizeSheet(firstSheet);
    checkElapsed(startedAt);
    return toResult(rows, sheets);
  } catch (error) {
    if (error instanceof FileSecurityError) throw error;
    throw new FileSecurityError('corrupted-workbook', 'The workbook is corrupted, encrypted, or unsupported.');
  }
}
