'use client';

import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Upload, FileText, X } from 'lucide-react';
import { parseExcelFile, parseCSVFile } from '@/lib/file-parsing';
import { isValidFileType } from '@/lib/validation';

interface UploadScreenProps {
  onFileUploaded: (file: File, data: unknown[][], headers: string[], sheets?: string[]) => void;
}

export function UploadScreen({ onFileUploaded }: UploadScreenProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Define handleFile at the top so it's available when needed
  const handleFile = async (file: File) => {
    // Check if file size is within limit (10 MB)
    const maxSize = 10 * 1024 * 1024; // 10 MB in bytes
    if (file.size > maxSize) {
      setError('File size exceeds 10MB limit');
      return;
    }

    // Check file type
    if (!isValidFileType(file.name)) {
      setError('Unsupported file type. Please upload a CSV or Excel file (.csv, .xlsx, .xls)');
      return;
    }

    // Clear error when valid file is selected
    setError(null);

    try {
      let data: unknown[][];
      let headers: string[] = [];
      let sheets: string[] = [];

      if (file.name.toLowerCase().endsWith('.csv')) {
        const csvData = await parseCSVFile(file);
        data = csvData.data;
        headers = csvData.headers;
      } else {
        // Excel file
        const excelData = await parseExcelFile(file);
        data = excelData.data;
        headers = excelData.headers;
        sheets = excelData.sheets || [];
      }

      onFileUploaded(file, data, headers, sheets);
    } catch (err) {
      console.error('Error parsing file:', err);
      setError('Failed to process file. Please try another file.');
    }
  };

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      setSelectedFile(e.dataTransfer.files[0]);
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setSelectedFile(e.target.files[0]);
      handleFile(e.target.files[0]);
    }
  };

  const triggerFileSelect = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const removeFile = () => {
    setSelectedFile(null);
    setError(null);
  };

  return (
    <div className="max-w-3xl mx-auto">
      <h2 className="text-xl font-semibold text-gray-900 mb-6">Upload your dataset</h2>
      
      <div 
        className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${isDragging ? 'border-indigo-500 bg-indigo-50' : 'border-gray-300 hover:border-gray-400'}`}
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={triggerFileSelect}
      >
        <Upload className="mx-auto h-12 w-12 text-gray-400 mb-4" />
        <p className="text-lg font-medium text-gray-900 mb-2">Drag and drop your file here</p>
        <p className="text-gray-500 mb-4">or</p>
        <Button variant="outline">Browse files</Button>
        
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          className="hidden"
          accept=".csv,.xlsx,.xls"
        />
      </div>

      {selectedFile && (
        <div className="mt-4 flex items-center justify-between bg-gray-50 rounded-lg p-4">
          <div className="flex items-center">
            <FileText className="h-5 w-5 text-gray-500 mr-2" />
            <div>
              <p className="text-sm font-medium text-gray-900">{selectedFile.name}</p>
              <p className="text-xs text-gray-500">
                {Math.round(selectedFile.size / 1024)} KB
              </p>
            </div>
          </div>
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={removeFile}
            className="text-gray-500 hover:text-gray-700"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      )}

      {error && (
        <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      <div className="mt-8 text-sm text-gray-600">
        <p className="mb-2">Supported file formats:</p>
        <ul className="list-disc list-inside space-y-1">
          <li>CSV files (.csv)</li>
          <li>Excel files (.xlsx, .xls)</li>
        </ul>
        
        <p className="mt-4">
          Large datasets may take longer to process locally in your browser.
        </p>
      </div>
    </div>
  );
}
