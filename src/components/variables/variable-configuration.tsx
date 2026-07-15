'use client';

import { useState } from 'react';
import { ArrowLeft, ArrowRight, Info, RotateCcw, TriangleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { HelpLink } from '@/components/ui/help-link';
import { variableTypes } from '@/types/variables';
import type { MissingValueCode, VariableConfig, VariableType } from '@/types/variables';

interface VariableConfigurationProps {
  configurations: VariableConfig[];
  onConfigurationsChange: (configurations: VariableConfig[]) => void;
  onResetChanges: () => void;
  onBack: () => void;
  onNext: () => void;
  onReset: () => void;
}

export function VariableConfiguration({
  configurations,
  onConfigurationsChange,
  onResetChanges,
  onBack,
  onNext,
  onReset,
}: VariableConfigurationProps) {
  const [sharedMissingCodes, setSharedMissingCodes] = useState('');
  const [missingCodeInputs, setMissingCodeInputs] = useState<Record<string, string>>({});

  const handleChange = <K extends keyof VariableConfig>(id: string, field: K, value: VariableConfig[K]) => {
    onConfigurationsChange(
      configurations.map((configuration) => configuration.id === id ? { ...configuration, [field]: value } : configuration)
    );
  };

  const parseMissingCodes = (value: string): MissingValueCode[] => (
    value
      .split(',')
      .map((code) => code.trim())
      .filter(Boolean)
      .map((code) => {
        if (code.toLocaleLowerCase() === 'true') return true;
        if (code.toLocaleLowerCase() === 'false') return false;
        return Number.isFinite(Number(code)) ? Number(code) : code;
      })
  );

  const handleTypeChange = (configuration: VariableConfig, selectedType: VariableType) => {
    onConfigurationsChange(
      configurations.map((candidate) => candidate.id === configuration.id
        ? { ...candidate, selectedType, isExcluded: selectedType === 'excluded' }
        : candidate)
    );
  };

  const applySharedMissingCodes = () => {
    const codes = parseMissingCodes(sharedMissingCodes);
    setMissingCodeInputs(Object.fromEntries(
      configurations.filter((configuration) => !configuration.isExcluded).map((configuration) => [configuration.id, codes.join(', ')])
    ));
    onConfigurationsChange(
      configurations.map((configuration) => configuration.isExcluded ? configuration : { ...configuration, missingValueCodes: codes })
    );
  };

  const includedCount = configurations.filter((configuration) => !configuration.isExcluded).length;
  const overrideCount = configurations.filter((configuration) => configuration.selectedType !== configuration.detectedType).length;
  const customMissingCount = configurations.filter((configuration) => configuration.missingValueCodes.length > 0).length;

  return (
    <section aria-labelledby="variables-title" className="space-y-5">
      <div className="surface-card overflow-hidden">
        <div className="flex flex-col gap-4 border-b border-[var(--border)] px-5 py-5 sm:flex-row sm:items-start sm:justify-between sm:px-7 sm:py-6">
          <div>
            <p className="eyebrow">Step 3 of 4</p>
            <h1 id="variables-title" className="page-title mt-2">Configure variables</h1>
            <p className="page-guidance">Review detected types, exclude columns you do not need, and define any values that should be treated as missing.</p>
            <div className="mt-2 flex flex-wrap gap-4"><HelpLink>Variable types</HelpLink><HelpLink>Missing-value codes</HelpLink></div>
          </div>
          <Button variant="outline" onClick={onReset}>Upload a different file</Button>
        </div>

        <div className="grid grid-cols-3 divide-x divide-[var(--border)] border-b border-[var(--border)] bg-[rgba(7,16,28,0.3)]">
          {[
            ['Included', includedCount],
            ['Type overrides', overrideCount],
            ['Custom missing', customMissingCount],
          ].map(([label, value]) => (
            <div key={label} className="px-4 py-3 text-center sm:text-left">
              <p className="text-[0.65rem] uppercase tracking-wide text-[var(--muted-text)]">{label}</p>
              <p className="metric-value mt-1 text-lg font-semibold text-[var(--primary-text)]">{value}</p>
            </div>
          ))}
        </div>

        <div className="p-5 sm:p-7">
          <div className="rounded-2xl border border-[rgba(137,217,255,0.18)] bg-[rgba(137,217,255,0.05)] p-4">
            <div className="flex items-start gap-3">
              <Info aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[var(--light-blue)]" />
              <div className="min-w-0 flex-1">
                <h2 className="text-sm font-semibold text-[var(--primary-text)]">Apply missing-value codes</h2>
                <p className="mt-1 text-xs leading-5 text-[var(--secondary-text)]">Enter comma-separated codes such as 99, -999, or NA. You can refine individual variables below.</p>
                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <Input
                    value={sharedMissingCodes}
                    onChange={(event) => setSharedMissingCodes(event.target.value)}
                    placeholder="99, -999, NA"
                    aria-label="Missing-value codes to apply"
                    className="max-w-xl"
                  />
                  <Button type="button" variant="secondary" onClick={applySharedMissingCodes} disabled={sharedMissingCodes.trim() === ''} className="shrink-0">
                    Apply to included variables
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="surface-card overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-sm font-semibold text-[var(--primary-text)]">Variable definitions</h2>
            <p className="mt-1 text-xs text-[var(--muted-text)]">Changes are reflected in questionnaire scoring immediately.</p>
          </div>
          {overrideCount > 0 && <span className="status-badge border-[rgba(251,191,36,0.25)] text-[var(--warning)]"><TriangleAlert aria-hidden="true" className="h-3 w-3" />{overrideCount} override{overrideCount === 1 ? '' : 's'}</span>}
        </div>

        <div className="max-h-[38rem] overflow-auto">
          <table className="data-table min-w-[78rem]">
            <thead>
              <tr>
                <th scope="col">Variable</th>
                <th scope="col">Display name</th>
                <th scope="col">Type</th>
                <th scope="col">Example values</th>
                <th scope="col">Missing codes</th>
                <th scope="col">Missing</th>
                <th scope="col">Include</th>
              </tr>
            </thead>
            <tbody>
              {configurations.map((config) => {
                const typeWasChanged = config.selectedType !== config.detectedType;
                return (
                  <tr key={config.id} className={config.isExcluded ? 'opacity-55' : ''}>
                    <td className="whitespace-nowrap">
                      <p className="font-semibold !text-[var(--primary-text)]">{config.originalName}</p>
                      <div className="mt-1 flex items-center gap-1.5">
                        <span className="text-[0.65rem] text-[var(--muted-text)]">Detected: {config.detectedType}</span>
                        {typeWasChanged && <span className="rounded-full bg-[rgba(251,191,36,0.08)] px-1.5 py-0.5 text-[0.6rem] font-semibold text-[var(--warning)]">Changed</span>}
                      </div>
                    </td>
                    <td className="min-w-52">
                      <Input value={config.displayName} onChange={(event) => handleChange(config.id, 'displayName', event.target.value)} placeholder="Display name" />
                    </td>
                    <td className="min-w-48">
                      <Select
                        value={config.selectedType}
                        onChange={(event) => handleTypeChange(config, event.target.value as VariableType)}
                        aria-label={`Variable type for ${config.displayName}`}
                      >
                        {variableTypes.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
                      </Select>
                    </td>
                    <td className="max-w-64">
                      <div className="flex flex-wrap gap-1.5">
                        {config.examples.length > 0
                          ? config.examples.map((value, index) => <span key={`${String(value)}-${index}`} className="status-badge data-value max-w-28 truncate">{String(value)}</span>)
                          : <span className="text-[var(--muted-text)]">—</span>}
                      </div>
                    </td>
                    <td className="min-w-44">
                      <Input
                        value={missingCodeInputs[config.id] ?? config.missingValueCodes.join(', ')}
                        onChange={(event) => setMissingCodeInputs((current) => ({ ...current, [config.id]: event.target.value }))}
                        onBlur={(event) => {
                          const codes = parseMissingCodes(event.target.value);
                          setMissingCodeInputs((current) => ({ ...current, [config.id]: codes.join(', ') }));
                          handleChange(config.id, 'missingValueCodes', codes);
                        }}
                        placeholder="None"
                        aria-label={`Missing-value codes for ${config.displayName}`}
                      />
                    </td>
                    <td className="data-value whitespace-nowrap">{config.missingValues}</td>
                    <td>
                      <div className="flex items-center gap-2">
                        <Switch checked={!config.isExcluded} onCheckedChange={(checked) => handleChange(config.id, 'isExcluded', !checked)} aria-label={`Include ${config.displayName}`} />
                        <span className="text-xs text-[var(--secondary-text)]">{config.isExcluded ? 'Excluded' : 'Included'}</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="sticky bottom-3 z-10 flex flex-col gap-3 rounded-2xl border border-[var(--border)] bg-[rgba(10,19,32,0.92)] p-3 shadow-2xl backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between">
        <Button variant="ghost" onClick={onBack}><ArrowLeft aria-hidden="true" className="h-4 w-4" />Back to dataset</Button>
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <Button
            variant="outline"
            onClick={() => {
              setSharedMissingCodes('');
              setMissingCodeInputs({});
              onResetChanges();
            }}
          >
            <RotateCcw aria-hidden="true" className="h-4 w-4" />Reset changes
          </Button>
          <Button onClick={onNext}>Prepare analysis<ArrowRight aria-hidden="true" className="h-4 w-4" /></Button>
        </div>
      </div>
    </section>
  );
}
