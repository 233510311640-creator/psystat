import * as XLSX from 'xlsx';

export function createXlsxFixture(): Buffer {
  const workbook = XLSX.utils.book_new();
  const worksheet = XLSX.utils.aoa_to_sheet([
    ['Participant_ID', 'Stress_1', 'Stress_2', 'Cohort'],
    ['X001', 1, 2, 'A'],
    ['X002', 3, null, 'B'],
    ['X003', 5, 4, 'A'],
  ]);

  XLSX.utils.book_append_sheet(workbook, worksheet, 'Responses');
  return XLSX.write(workbook, { bookType: 'xlsx', type: 'buffer' }) as Buffer;
}

export function createAdversarialXlsxFixture(): Buffer {
  const workbook = XLSX.utils.book_new();
  const worksheet = XLSX.utils.aoa_to_sheet([
    ['Participant_ID', '<img src=x onerror=window.__psystatXss=1>', 'Link'],
    ['<script>window.__psystatXss=1</script>', 3, 'javascript:alert(1)'],
    ['Unicode_\u202E_control', 4, '<svg onload=window.__psystatXss=1>'],
  ]);
  XLSX.utils.book_append_sheet(workbook, worksheet, '<img onerror=__xss=1>');
  return XLSX.write(workbook, { bookType: 'xlsx', type: 'buffer' }) as Buffer;
}

export function createManySheetXlsxFixture(sheetCount = 21): Buffer {
  const workbook = XLSX.utils.book_new();
  for (let index = 0; index < sheetCount; index += 1) {
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([['ID'], [index + 1]]), `Sheet_${index + 1}`);
  }
  return XLSX.write(workbook, { bookType: 'xlsx', type: 'buffer' }) as Buffer;
}
