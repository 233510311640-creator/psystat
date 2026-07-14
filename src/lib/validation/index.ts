export function isValidFileType(filename: string): boolean {
  const validExtensions = ['.csv', '.xlsx', '.xls'];
  const lowerFilename = filename.toLowerCase();
  
  return validExtensions.some(ext => lowerFilename.endsWith(ext));
}