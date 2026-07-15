import assert from 'node:assert/strict';
import test from 'node:test';

import nextConfig from '../next.config.ts';
import { createCsv, neutralizeSpreadsheetFormula } from '../src/lib/export/index.ts';
import {
  FILE_LIMITS,
  FileSecurityError,
  validateFileDescriptor,
  validateTableDimensions,
} from '../src/lib/validation/index.ts';

test('CSV export neutralises formula prefixes while preserving negative numbers', () => {
  const payloads = ['=1+1', '+SUM(A1:A2)', '-cmd|calc', '@HYPERLINK("https://example.invalid")', '\t=1', '\r=1'];
  for (const payload of payloads) assert.equal(neutralizeSpreadsheetFormula(payload), `'${payload}`);
  assert.equal(neutralizeSpreadsheetFormula(-12.5), '-12.5');
  assert.equal(neutralizeSpreadsheetFormula('-12.5'), '-12.5');
  assert.equal(neutralizeSpreadsheetFormula('-1e3'), '-1e3');

  const csv = createCsv(['=unsafe header', 'Value'], [[payloads[0], -4]]);
  assert.match(csv, /^'=unsafe header,Value\r\n'=1\+1,-4$/);
});

test('file descriptors enforce extension, MIME, size, and workbook signatures', () => {
  const csv = { name: 'safe.csv', type: 'text/csv', size: 10, signature: new Uint8Array([0x41, 0x2c, 0x42]) };
  assert.equal(validateFileDescriptor(csv), 'csv');
  assert.throws(() => validateFileDescriptor({ ...csv, name: 'safe.txt' }), FileSecurityError);
  assert.throws(() => validateFileDescriptor({ ...csv, type: 'application/pdf' }), /does not match/);
  assert.throws(() => validateFileDescriptor({ ...csv, size: FILE_LIMITS.maximumBytes + 1 }), /10 MB/);
  assert.throws(() => validateFileDescriptor({ ...csv, signature: new Uint8Array([0]) }), /binary/);
  assert.equal(validateFileDescriptor({
    name: 'safe.xlsx',
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    size: 20,
    signature: new Uint8Array([0x50, 0x4b, 0x03, 0x04]),
  }), 'xlsx');
  assert.throws(() => validateFileDescriptor({ ...csv, name: 'fake.xlsx', type: '', signature: csv.signature }), /not a valid/);
});

test('table limits reject excessive rows, columns, and cell length', () => {
  assert.throws(() => validateTableDimensions(new Array(FILE_LIMITS.maximumRows + 2)), /row safety limit/);
  assert.throws(() => validateTableDimensions([new Array(FILE_LIMITS.maximumColumns + 1)]), /column safety limit/);
  assert.throws(() => validateTableDimensions([['x'.repeat(FILE_LIMITS.maximumCellLength + 1)]]), /character safety limit/);
  assert.doesNotThrow(() => validateTableDimensions([['Header'], ['value']]));
});

test('production header policy includes required controls and excludes unsafe-eval', async () => {
  const rules = await nextConfig.headers?.();
  assert.ok(rules);
  const headers = Object.fromEntries(rules[0].headers.map(({ key, value }) => [key.toLocaleLowerCase(), value]));
  const csp = headers['content-security-policy'];
  for (const directive of ["object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'"]) {
    assert.match(csp, new RegExp(directive.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  }
  assert.doesNotMatch(csp, /unsafe-eval/);
  assert.equal(headers['x-content-type-options'], 'nosniff');
  assert.equal(headers['referrer-policy'], 'no-referrer');
  assert.match(headers['strict-transport-security'], /max-age=63072000/);
  assert.match(headers['permissions-policy'], /camera=\(\)/);
});
