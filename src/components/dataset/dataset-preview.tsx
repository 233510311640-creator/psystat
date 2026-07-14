'use client';

import { Button } from '@/components/ui/button';
import { useMemo } from 'react';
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
  onReset
}: DatasetPreviewProps) {
  // Show only first 50 rows for preview
  const previewData = useMemo(() => {
    return data.slice(0, 50);
  }, [data]);

  // Calculate summary statistics
  const datasetSummary = useMemo(() => {
    return calculateDatasetSummary(data, headers);
  }, [data, headers]);

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-semibold text-gray-900">Review Dataset</h2>
        <Button variant="outline" onClick={onReset}>
          Upload New File
        </Button>
      </div>

      {/* File Information */}
      <div className="bg-gray-50 rounded-lg p-4 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <p className="text-sm font-medium text-gray-500">File Name</p>
            <p className="text-gray-900 truncate">{fileName}</p>
          </div>
          <div>
            <p className="text-sm font-medium text-gray-500">File Size</p>
            <p className="text-gray-900">{formatFileSize(fileSize)}</p>
          </div>
          {sheetName && (
            <div>
              <p className="text-sm font-medium text-gray-500">Sheet Name</p>
              <p className="text-gray-900">{sheetName}</p>
            </div>
          )}
        </div>

        {/* Dataset Summary */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-4">
          <div className="bg-white rounded border p-3">
            <p className="text-sm font-medium text-gray-500">Total Rows</p>
            <p className="text-lg font-semibold text-gray-900">{datasetSummary.totalRows}</p>
          </div>
          <div className="bg-white rounded border p-3">
            <p className="text-sm font-medium text-gray-500">Total Columns</p>
            <p className="text-lg font-semibold text-gray-900">{datasetSummary.totalColumns}</p>
          </div>
          <div className="bg-white rounded border p-3">
            <p className="text-sm font-medium text-gray-500">Missing Cells</p>
            <p className="text-lg font-semibold text-gray-900">{datasetSummary.missingCells}</p>
          </div>
          <div className="bg-white rounded border p-3">
            <p className="text-sm font-medium text-gray-500">Duplicate Column Names</p>
            <p className="text-lg font-semibold text-gray-900">{datasetSummary.duplicateColumns}</p>
          </div>
        </div>

        {datasetSummary.emptyColumns > 0 && (
          <div className="mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded">
            <p className="text-sm text-yellow-700">
              {datasetSummary.emptyColumns} empty column{datasetSummary.emptyColumns !== 1 ? 's' : ''} found.
            </p>
          </div>
        )}

        {datasetSummary.mixedTypesColumns.length > 0 && (
          <div className="mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded">
            <p className="text-sm text-yellow-700">
              Column{datasetSummary.mixedTypesColumns.length !== 1 ? 's' : ''} with mixed data types: 
              {datasetSummary.mixedTypesColumns.map((col, idx) => (
                <span key={idx} className="font-medium ml-1">{col}</span>
              ))}
            </p>
          </div>
        )}
      </div>

      {/* Data Preview Table */}
      <div className="mb-6 overflow-x-auto border rounded-lg">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Row</th>
              {headers.map((header, index) => (
                <th 
                  key={index} 
                  className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {previewData.map((row, rowIndex) => (
              <tr key={rowIndex} className={rowIndex % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900">{rowIndex + 1}</td>
                {row.map((cell, cellIndex) => (
                  <td key={cellIndex} className="px-4 py-3 whitespace-nowrap text-sm text-gray-500">
                    {String(cell ?? '')}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex justify-between">
        <Button variant="outline" onClick={onBack}>
          Back
        </Button>
        <Button onClick={onNext}>
          Configure Variables
        </Button>
      </div>
    </div>
  );
}
