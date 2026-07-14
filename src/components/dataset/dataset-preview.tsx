'use client';

import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, FileSpreadsheet, Search, TriangleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { calculateDatasetSummary } from '@/lib/data-detection';
import { formatFileSize } from '@/lib/utils';

interface DatasetPreviewProps {
  data: unknown[][];
  headers: string[];
  fileName: string;
  fileSize: number;
  sheetName?: string;
  onBack: () => void;
  onNext: () => void;
  onReset: () => void;
}

export function DatasetPreview({
  data,
  headers,
  fileName,
  fileSize,
  sheetName,
  onBack,
  onNext,
  onReset,
}: DatasetPreviewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const datasetSummary = useMemo(() => calculateDatasetSummary(data, headers), [data, headers]);
  const previewData = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLocaleLowerCase();
    const rows = normalizedQuery
      ? data.filter((row) => row.some((cell) => String(cell ?? '').toLocaleLowerCase().includes(normalizedQuery)))
      : data;
    return rows.slice(0, 50);
  }, [data, searchQuery]);
  const warningCount = datasetSummary.duplicateColumns
    + datasetSummary.emptyColumns
    + datasetSummary.mixedTypesColumns.length;

  const metrics = [
    { label: 'Rows', value: datasetSummary.totalRows, detail: 'Participants' },
    { label: 'Columns', value: datasetSummary.totalColumns, detail: 'Variables' },
    { label: 'Missing', value: datasetSummary.missingCells, detail: 'Empty cells' },
    { label: 'Warnings', value: warningCount, detail: warningCount === 0 ? 'No structural issues' : 'Review before continuing' },
  ];

  return (
    <section aria-labelledby="dataset-title" className="space-y-5">
      <div className="surface-card overflow-hidden">
        <div className="flex flex-col gap-4 border-b border-[var(--border)] px-5 py-5 sm:flex-row sm:items-start sm:justify-between sm:px-7 sm:py-6">
          <div>
            <p className="eyebrow">Step 2 of 4</p>
            <h1 id="dataset-title" className="page-title mt-2">Review dataset</h1>
            <p className="page-guidance">Confirm the file structure, scan data-quality warnings, and inspect a sample before configuring variable types.</p>
          </div>
          <Button variant="outline" onClick={onReset}>Upload a different file</Button>
        </div>

        <div className="p-5 sm:p-7">
          <div className="flex flex-col gap-4 rounded-2xl border border-[var(--border)] bg-[rgba(7,16,28,0.4)] p-4 sm:flex-row sm:items-center">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[rgba(137,217,255,0.08)] text-[var(--light-blue)]">
              <FileSpreadsheet aria-hidden="true" className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-[var(--primary-text)]">{fileName}</p>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--muted-text)]">
                <span className="data-value">{formatFileSize(fileSize)}</span>
                {sheetName && <span>Sheet: <span className="text-[var(--secondary-text)]">{sheetName}</span></span>}
              </div>
            </div>
            <span className="status-badge"><span className="h-1.5 w-1.5 rounded-full bg-[var(--success)]" />Ready</span>
          </div>

          <dl className="mt-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
            {metrics.map((metric) => (
              <div key={metric.label} className="rounded-2xl border border-[var(--border)] bg-[var(--elevated-surface)] p-4">
                <dt className="text-xs font-medium text-[var(--secondary-text)]">{metric.label}</dt>
                <dd className="metric-value mt-2 text-2xl font-semibold tracking-[-0.04em] text-[var(--primary-text)]">{metric.value.toLocaleString()}</dd>
                <p className="mt-1 text-[0.68rem] text-[var(--muted-text)]">{metric.detail}</p>
              </div>
            ))}
          </dl>

          {warningCount > 0 ? (
            <div className="mt-4 rounded-2xl border border-[rgba(251,191,36,0.25)] bg-[rgba(251,191,36,0.06)] p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-[var(--warning)]">
                <TriangleAlert aria-hidden="true" className="h-4 w-4" />
                Data-quality checks need attention
              </div>
              <div className="mt-3 flex flex-wrap gap-2 text-xs">
                {datasetSummary.duplicateColumns > 0 && <span className="status-badge border-[rgba(251,191,36,0.28)] text-[var(--warning)]">Duplicate names · {datasetSummary.duplicateColumns}</span>}
                {datasetSummary.emptyColumns > 0 && <span className="status-badge border-[rgba(251,191,36,0.28)] text-[var(--warning)]">Empty columns · {datasetSummary.emptyColumns}</span>}
                {datasetSummary.mixedTypesColumns.map((column) => <span key={column} className="status-badge border-[rgba(251,191,36,0.28)] text-[var(--warning)]">Mixed types · {column}</span>)}
              </div>
            </div>
          ) : (
            <div className="mt-4 rounded-xl border border-[rgba(99,250,142,0.18)] bg-[rgba(99,250,142,0.05)] px-4 py-3 text-sm text-[var(--success)]">
              No duplicate names, empty columns, or mixed-type columns were detected.
            </div>
          )}
        </div>
      </div>

      <div className="surface-card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-[var(--border)] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <h2 className="text-sm font-semibold text-[var(--primary-text)]">Data preview</h2>
            <p className="mt-1 text-xs text-[var(--muted-text)]">Showing up to 50 rows. Horizontal scrolling is available for wide datasets.</p>
          </div>
          <label className="relative block w-full sm:w-72">
            <span className="sr-only">Search preview rows</span>
            <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-text)]" />
            <Input value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Search visible values" className="pl-9" />
          </label>
        </div>
        <div className="max-h-[32rem] overflow-auto">
          <table className="data-table min-w-max">
            <thead>
              <tr>
                <th scope="col">Row</th>
                {headers.map((header, index) => <th scope="col" key={`${header}-${index}`}>{header}</th>)}
              </tr>
            </thead>
            <tbody>
              {previewData.map((row, rowIndex) => (
                <tr key={rowIndex}>
                  <td className="data-value whitespace-nowrap font-semibold !text-[var(--primary-text)]">{rowIndex + 1}</td>
                  {headers.map((_, cellIndex) => (
                    <td key={cellIndex} className="max-w-72 truncate whitespace-nowrap" title={String(row[cellIndex] ?? '')}>
                      {String(row[cellIndex] ?? '') || <span className="text-[var(--muted-text)]">—</span>}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {previewData.length === 0 && <p className="p-8 text-center text-sm text-[var(--muted-text)]">No rows match “{searchQuery}”.</p>}
        </div>
      </div>

      <div className="sticky bottom-3 z-10 flex flex-col-reverse gap-3 rounded-2xl border border-[var(--border)] bg-[rgba(10,19,32,0.92)] p-3 shadow-2xl backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between">
        <Button variant="ghost" onClick={onBack}><ArrowLeft aria-hidden="true" className="h-4 w-4" />Back to upload</Button>
        <Button onClick={onNext}>Configure variables<ArrowRight aria-hidden="true" className="h-4 w-4" /></Button>
      </div>
    </section>
  );
}
