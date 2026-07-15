export const FILE_LIMITS = Object.freeze({
  maximumBytes: 10 * 1024 * 1024,
  maximumWorksheets: 20,
  maximumRows: 50_000,
  maximumColumns: 500,
  maximumCellLength: 10_000,
  maximumParseMilliseconds: 15_000,
});

export type SupportedFileExtension = 'csv' | 'xlsx' | 'xls';

const allowedMimeTypes: Record<SupportedFileExtension, ReadonlySet<string>> = {
  csv: new Set(['', 'text/csv', 'application/csv', 'text/plain', 'application/vnd.ms-excel']),
  xlsx: new Set(['', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']),
  xls: new Set(['', 'application/vnd.ms-excel']),
};

export class FileSecurityError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'FileSecurityError';
    this.code = code;
  }
}

export function getSupportedExtension(filename: string): SupportedFileExtension | null {
  const match = filename.toLocaleLowerCase().match(/\.([a-z0-9]+)$/);
  const extension = match?.[1];
  return extension === 'csv' || extension === 'xlsx' || extension === 'xls' ? extension : null;
}

export function isValidFileType(filename: string): boolean {
  return getSupportedExtension(filename) !== null;
}

function hasZipSignature(bytes: Uint8Array): boolean {
  return bytes.length >= 4
    && bytes[0] === 0x50
    && bytes[1] === 0x4b
    && ((bytes[2] === 0x03 && bytes[3] === 0x04)
      || (bytes[2] === 0x05 && bytes[3] === 0x06)
      || (bytes[2] === 0x07 && bytes[3] === 0x08));
}

function hasCompoundFileSignature(bytes: Uint8Array): boolean {
  const signature = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1];
  return bytes.length >= signature.length && signature.every((value, index) => bytes[index] === value);
}

function looksBinary(bytes: Uint8Array): boolean {
  return bytes.some((value) => value === 0 || (value < 0x09) || (value > 0x0d && value < 0x20));
}

export function validateFileDescriptor(input: {
  name: string;
  type: string;
  size: number;
  signature: Uint8Array;
}): SupportedFileExtension {
  if (input.size === 0) {
    throw new FileSecurityError('empty-file', 'The file is empty. Add a header row and participant data, then try again.');
  }
  if (input.size > FILE_LIMITS.maximumBytes) {
    throw new FileSecurityError('file-too-large', 'The file is larger than the 10 MB safety limit. Reduce it before trying again.');
  }

  const extension = getSupportedExtension(input.name);
  if (!extension) {
    throw new FileSecurityError('unsupported-extension', 'The filename must end in .csv, .xlsx, or .xls.');
  }

  const normalizedMime = input.type.trim().toLocaleLowerCase();
  if (!allowedMimeTypes[extension].has(normalizedMime)) {
    throw new FileSecurityError('mime-mismatch', `The browser reported a file type that does not match .${extension}.`);
  }

  if (extension === 'xlsx' && !hasZipSignature(input.signature)) {
    throw new FileSecurityError('signature-mismatch', 'This is not a valid ZIP-based XLSX workbook.');
  }
  if (extension === 'xls' && !hasCompoundFileSignature(input.signature)) {
    throw new FileSecurityError('signature-mismatch', 'This is not a valid legacy XLS workbook.');
  }
  if (extension === 'csv' && looksBinary(input.signature)) {
    throw new FileSecurityError('binary-csv', 'The CSV appears to contain binary data.');
  }

  return extension;
}

export async function validateFileBeforeParsing(file: File): Promise<SupportedFileExtension> {
  const signature = new Uint8Array(await file.slice(0, 512).arrayBuffer());
  return validateFileDescriptor({ name: file.name, type: file.type, size: file.size, signature });
}

export function validateTableDimensions(data: unknown[][]): void {
  if (data.length === 0) {
    throw new FileSecurityError('empty-sheet', 'The first worksheet has no readable rows.');
  }
  if (data.length - 1 > FILE_LIMITS.maximumRows) {
    throw new FileSecurityError('too-many-rows', `The dataset exceeds the ${FILE_LIMITS.maximumRows.toLocaleString()}-row safety limit.`);
  }

  const columnCount = data.reduce((maximum, row) => Math.max(maximum, row.length), 0);
  if (columnCount > FILE_LIMITS.maximumColumns) {
    throw new FileSecurityError('too-many-columns', `The dataset exceeds the ${FILE_LIMITS.maximumColumns}-column safety limit.`);
  }

  for (const row of data) {
    for (const cell of row) {
      if (typeof cell === 'string' && cell.length > FILE_LIMITS.maximumCellLength) {
        throw new FileSecurityError('cell-too-long', `A cell exceeds the ${FILE_LIMITS.maximumCellLength.toLocaleString()}-character safety limit.`);
      }
    }
  }
}
