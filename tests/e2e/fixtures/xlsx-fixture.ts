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
