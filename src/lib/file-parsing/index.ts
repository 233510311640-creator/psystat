import * as XLSX from 'xlsx';
import { WorkSheet } from 'xlsx';

export interface FileParseResult {
  data: unknown[][];
  headers: string[];
  sheets?: string[];
}

/**
 * Parse a CSV file
 */
export async function parseCSVFile(file: File): Promise<FileParseResult> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        const lines = text.split('\n').filter(line => line.trim() !== '');
        
        if (lines.length === 0) {
          resolve({ data: [], headers: [] });
          return;
        }
        
        // Parse CSV using XLSX library for better handling
        const worksheet: WorkSheet = XLSX.read(text, { type: 'string' }).Sheets['Sheet1'];
        const data = XLSX.utils.sheet_to_json<unknown[]>(worksheet, { header: 1, defval: null });
        const headers = data[0].map((header) => String(header ?? ''));
        const rowData = data.slice(1);
        
        resolve({ 
          data: rowData, 
          headers 
        });
      } catch (error) {
        reject(error);
      }
    };
    
    reader.onerror = () => {
      reject(new Error('Failed to read file'));
    };
    
    reader.readAsText(file);
  });
}

/**
 * Parse an Excel file (.xlsx or .xls)
 */
export async function parseExcelFile(file: File): Promise<FileParseResult> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        
        // Get all sheet names
        const sheets = workbook.SheetNames;
        
        // For now, just get the first sheet data 
        const firstSheet = workbook.Sheets[sheets[0]];
        const dataAsJson = XLSX.utils.sheet_to_json<unknown[]>(firstSheet, { header: 1, defval: null });
        
        if (dataAsJson.length === 0) {
          resolve({ data: [], headers: [], sheets });
          return;
        }
        
        const headers = dataAsJson[0].map((header) => String(header ?? ''));
        const rowData = dataAsJson.slice(1);
        
        resolve({ 
          data: rowData, 
          headers,
          sheets
        });
      } catch (error) {
        reject(error);
      }
    };
    
    reader.onerror = () => {
      reject(new Error('Failed to read file'));
    };
    
    reader.readAsArrayBuffer(file);
  });
}
