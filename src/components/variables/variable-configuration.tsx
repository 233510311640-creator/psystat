'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { variableTypes } from '@/types/variables';
import type { VariableConfig, VariableType } from '@/types/variables';

interface VariableConfigurationProps {
  configurations: VariableConfig[];
  onBack: () => void;
  onNext: () => void;
  onReset: () => void;
}

export function VariableConfiguration({ 
  configurations, 
  onBack,
  onNext,
  onReset
}: VariableConfigurationProps) {
  const [configs, setConfigs] = useState<VariableConfig[]>(configurations);

  const handleChange = <K extends keyof VariableConfig>(
    id: string,
    field: K,
    value: VariableConfig[K]
  ) => {
    setConfigs(prev => 
      prev.map(config => 
        config.id === id ? { ...config, [field]: value } : config
      )
    );
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-semibold text-gray-900">Configure Variables</h2>
        <Button variant="outline" onClick={onReset}>
          Upload New File
        </Button>
      </div>

      {/* Configuration Table */}
      <div className="overflow-x-auto border rounded-lg mb-6">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Variable</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Display Name</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Detected Type</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Selected Type</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Missing Values</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Exclude</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {configs.map((config) => (
              <tr key={config.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900">
                  {config.originalName}
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-sm">
                  <Input
                    value={config.displayName}
                    onChange={(e) => handleChange(config.id, 'displayName', e.target.value)}
                    placeholder="Display name"
                  />
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500">
                  {config.detectedType} (suggested)
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-sm">
                  <Select
                    value={config.selectedType}
                    onChange={(e) => handleChange(config.id, 'selectedType', e.target.value as VariableType)}
                  >
                    {variableTypes.map((type) => (
                      <option key={type.value} value={type.value}>
                        {type.label}
                      </option>
                    ))}
                  </Select>
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500">
                  {config.missingValues}
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-sm">
                  <Switch
                    checked={config.isExcluded}
                    onCheckedChange={(checked) => handleChange(config.id, 'isExcluded', checked)}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Action Buttons */}
      <div className="flex justify-between">
        <Button variant="outline" onClick={onBack}>
          Back
        </Button>
        <div className="space-x-2">
          <Button variant="outline" onClick={() => setConfigs(configurations)}>
            Reset Changes
          </Button>
          <Button onClick={onNext}>
            Prepare Analysis
          </Button>
        </div>
      </div>
    </div>
  );
}
