'use client';

import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { CheckCircle2, FileSpreadsheet, FileText, LockKeyhole, Upload, X } from 'lucide-react';
import { parseExcelFile, parseCSVFile } from '@/lib/file-parsing';
import { FileSecurityError, validateFileBeforeParsing } from '@/lib/validation';
import { formatFileSize } from '@/lib/utils';

interface UploadScreenProps {
  onFileUploaded: (file: File, data: unknown[][], headers: string[], sheets?: string[]) => void;
}

export function UploadScreen({ onFileUploaded }: UploadScreenProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const handleFile = async (file: File) => {
    abortControllerRef.current?.abort();
    const abortController = new AbortController();
    abortControllerRef.current = abortController;
    setError(null);
    setIsParsing(true);

    try {
      const extension = await validateFileBeforeParsing(file);
      let data: unknown[][];
      let headers: string[] = [];
      let sheets: string[] = [];

      if (extension === 'csv') {
        const csvData = await parseCSVFile(file, abortController.signal);
        data = csvData.data;
        headers = csvData.headers;
      } else {
        const excelData = await parseExcelFile(file, abortController.signal);
        data = excelData.data;
        headers = excelData.headers;
        sheets = excelData.sheets || [];
      }

      if (headers.length === 0) {
        setError('The file is empty or has no readable header row, so PsyStat cannot identify variables. Add one header row and at least one participant row, save the file, and try again.');
        return;
      }

      onFileUploaded(file, data, headers, sheets);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setError('Parsing was cancelled. No dataset was loaded; choose a file when you are ready to try again.');
      } else if (err instanceof FileSecurityError) {
        setError(`${err.message} PsyStat rejected the file before analysis to protect this browser session. Check the source file or save a smaller, unencrypted CSV/XLSX copy and try again.`);
      } else {
        setError('PsyStat could not safely read this file. It may be corrupted, encrypted, or unsupported. Save a clean, unencrypted CSV or XLSX copy and try again.');
      }
    } finally {
      if (abortControllerRef.current === abortController) {
        abortControllerRef.current = null;
        setIsParsing(false);
      }
    }
  };

  const acceptFile = (file: File) => {
    setSelectedFile(file);
    void handleFile(file);
  };

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault();
    setIsDragging(false);
    if (event.dataTransfer.files?.[0]) acceptFile(event.dataTransfer.files[0]);
  };

  const triggerFileSelect = () => fileInputRef.current?.click();

  return (
    <section aria-labelledby="upload-title" className="surface-card mx-auto max-w-5xl overflow-hidden">
      <div className="border-b border-[var(--border)] px-5 py-5 sm:px-7 sm:py-6">
        <p className="eyebrow">Step 1 of 4</p>
        <h1 id="upload-title" className="page-title mt-2">Upload your dataset</h1>
        <p className="page-guidance">Start with a CSV or Excel file. PsyStat reads it locally and guides you through validation before any scoring begins.</p>
      </div>

      <div className="p-5 sm:p-7">
        <div
          onDragEnter={(event) => { event.preventDefault(); setIsDragging(true); }}
          onDragOver={(event) => event.preventDefault()}
          onDragLeave={(event) => { event.preventDefault(); setIsDragging(false); }}
          onDrop={handleDrop}
          className={`group flex min-h-72 flex-col items-center justify-center rounded-2xl border border-dashed px-6 py-10 text-center transition-colors ${
            isDragging
              ? 'border-[var(--light-blue)] bg-[rgba(137,217,255,0.08)]'
              : 'border-[var(--border-hover)] bg-[rgba(7,16,28,0.48)] hover:border-[var(--light-blue)] hover:bg-[rgba(22,36,58,0.44)]'
          }`}
        >
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[rgba(137,217,255,0.2)] bg-[rgba(137,217,255,0.08)] text-[var(--light-blue)] transition-transform group-hover:-translate-y-0.5">
            <Upload aria-hidden="true" className="h-6 w-6" />
          </div>
          <h2 className="mt-5 text-lg font-semibold tracking-[-0.02em] text-[var(--primary-text)]">Drop your dataset here</h2>
          <p className="mt-2 max-w-md text-sm leading-6 text-[var(--secondary-text)]">Drag and drop a file, or browse from your device. Maximum file size is 10 MB.</p>
          <Button type="button" className="mt-5" onClick={triggerFileSelect} disabled={isParsing}>{isParsing ? 'Reading file…' : 'Browse files'}</Button>
          <input
            type="file"
            ref={fileInputRef}
            onChange={(event) => event.target.files?.[0] && acceptFile(event.target.files[0])}
            className="hidden"
            accept=".csv,.xlsx,.xls"
          />
          <div className="mt-5 flex flex-wrap justify-center gap-2" aria-label="Supported formats">
            {['CSV', 'XLSX', 'XLS'].map((format) => <span key={format} className="status-badge">{format}</span>)}
          </div>
        </div>

        {selectedFile && (
          <div className="surface-elevated mt-4 flex items-center gap-3 p-4" aria-live="polite">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[rgba(137,217,255,0.08)] text-[var(--light-blue)]">
              {selectedFile.name.toLowerCase().endsWith('.csv')
                ? <FileText aria-hidden="true" className="h-5 w-5" />
                : <FileSpreadsheet aria-hidden="true" className="h-5 w-5" />}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-[var(--primary-text)]">{selectedFile.name}</p>
              <p className="data-value mt-0.5 text-xs text-[var(--muted-text)]">{formatFileSize(selectedFile.size)}</p>
            </div>
            {isParsing
              ? <Button type="button" variant="outline" size="sm" onClick={() => abortControllerRef.current?.abort()}>Cancel</Button>
              : <CheckCircle2 aria-label="File selected" className="h-4 w-4 text-[var(--success)]" />}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => { abortControllerRef.current?.abort(); setSelectedFile(null); setError(null); }}
              aria-label={`Remove ${selectedFile.name}`}
            >
              <X aria-hidden="true" className="h-4 w-4" />
            </Button>
          </div>
        )}

        {error && (
          <div role="alert" className="mt-4 rounded-xl border border-[rgba(248,113,113,0.3)] bg-[rgba(248,113,113,0.08)] p-4 text-sm text-[var(--error)]">
            <span className="font-semibold">File not accepted. </span>{error}
          </div>
        )}

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <div className="flex items-start gap-3 rounded-xl border border-[var(--border)] bg-[rgba(7,16,28,0.3)] p-4">
            <LockKeyhole aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[var(--success)]" />
            <div>
              <p className="text-sm font-medium text-[var(--primary-text)]">Private processing</p>
              <p className="mt-1 text-xs leading-5 text-[var(--secondary-text)]">The file is processed in this browser and is not uploaded.</p>
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-xl border border-[var(--border)] bg-[rgba(7,16,28,0.3)] p-4">
            <FileSpreadsheet aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[var(--light-blue)]" />
            <div>
              <p className="text-sm font-medium text-[var(--primary-text)]">Structured data works best</p>
              <p className="mt-1 text-xs leading-5 text-[var(--secondary-text)]">Use one header row and one participant per row.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
