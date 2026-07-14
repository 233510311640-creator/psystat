'use client';

import { useState } from 'react';
import { StepIndicator } from '@/components/ui/step-indicator';
import { UploadScreen } from '@/components/upload/upload-screen';
import { DatasetPreview } from '@/components/dataset/dataset-preview';
import { VariableConfiguration } from '@/components/variables/variable-configuration';
import { Button } from '@/components/ui/button';
import { Steps } from '@/types/steps';
import type { VariableConfig } from '@/types/variables';

export default function Workspace() {
  const [currentStep, setCurrentStep] = useState<Steps>(Steps.Upload);
  const [fileData, setFileData] = useState<File | null>(null);
  const [parsedData, setParsedData] = useState<unknown[][] | null>(null);
  const [columnHeaders, setColumnHeaders] = useState<string[]>([]);
  const [selectedSheet, setSelectedSheet] = useState<string>('');
  const [variableConfigurations, setVariableConfigurations] = useState<VariableConfig[]>([]);

  const handleFileUpload = (file: File, data: unknown[][], headers: string[], sheets?: string[]) => {
    const configurations: VariableConfig[] = headers.map((header, index) => ({
      id: `col-${index}`,
      originalName: header,
      displayName: header,
      detectedType: 'nominal',
      selectedType: 'nominal',
      isExcluded: false,
      missingValues: 0,
      uniqueValues: 0,
      examples: [],
    }));

    setFileData(file);
    setParsedData(data);
    setColumnHeaders(headers);
    setVariableConfigurations(configurations);
    
    if (sheets && sheets.length > 0) {
      setSelectedSheet(sheets[0]);
    } else {
      setSelectedSheet('');
    }
    
    setCurrentStep(Steps.Review);
  };

  const handleNext = () => {
    if (currentStep === Steps.Upload) {
      // We handled the navigation in handleFileUpload already
      return;
    } else if (currentStep === Steps.Review) {
      setCurrentStep(Steps.Configure);
    } else if (currentStep === Steps.Configure) {
      setCurrentStep(Steps.Prepare); 
    }
  };

  const handleBack = () => {
    if (currentStep === Steps.Review) {
      setCurrentStep(Steps.Upload);
    } else if (currentStep === Steps.Configure) {
      setCurrentStep(Steps.Review);
    } else if (currentStep === Steps.Prepare) {
      setCurrentStep(Steps.Configure);
    }
  };

  const handleReset = () => {
    setFileData(null);
    setParsedData(null);
    setColumnHeaders([]);
    setSelectedSheet('');
    setVariableConfigurations([]);
    setCurrentStep(Steps.Upload);
  };

  const steps = [
    { id: Steps.Upload, title: 'Upload data' },
    { id: Steps.Review, title: 'Review dataset' },
    { id: Steps.Configure, title: 'Configure variables' },
    { id: Steps.Prepare, title: 'Prepare analysis' },
  ];

  return (
    <div className="min-h-screen bg-white">
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">PsyStat Workspace</h1>
        
        <StepIndicator steps={steps} currentStep={currentStep} />
        
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-8">
          {currentStep === Steps.Upload && (
            <UploadScreen onFileUploaded={handleFileUpload} />
          )}
          
          {currentStep === Steps.Review && parsedData && columnHeaders.length > 0 && (
            <DatasetPreview 
              data={parsedData} 
              headers={columnHeaders} 
              fileName={fileData?.name || 'Unknown'}
              fileSize={fileData?.size || 0}
              sheetName={selectedSheet}
              onBack={handleBack}
              onNext={handleNext}
              onReset={handleReset}
            />
          )}
          
          {currentStep === Steps.Configure && variableConfigurations.length > 0 && (
            <VariableConfiguration 
              configurations={variableConfigurations} 
              onBack={handleBack}
              onNext={handleNext}
              onReset={handleReset}
            />
          )}
          
          {currentStep === Steps.Prepare && (
            <div className="text-center py-12">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Prepare Analysis</h2>
              <p className="text-gray-600 mb-6">
                Questionnaire scoring and reliability analysis will be added in the next task.
              </p>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 max-w-md mx-auto">
                <p className="text-sm text-blue-800">
                  This step is a placeholder. Questionnaire scoring and reliability analysis will be implemented in Task 002.
                </p>
              </div>
              <Button 
                variant="outline" 
                className="mt-6"
                onClick={() => setCurrentStep(Steps.Configure)}
              >
                Go Back to Variable Configuration
              </Button>
            </div>
          )}
        </div>
        
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 text-center">
          <p className="text-sm text-gray-600">
            Your dataset is processed locally and is not uploaded to PsyStat.
          </p>
        </div>
      </div>
    </div>
  );
}
