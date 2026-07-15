'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { ArrowLeft, CheckCircle2, ShieldCheck, TriangleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { HelpLink } from '@/components/ui/help-link';
import { createCsv, downloadTextFile } from '@/lib/export';
import { buildScoringConfiguration, scoreDataset, validateScaleRange } from '@/lib/scoring';
import type {
  QuestionnaireScoringState,
  SubscaleDefinition,
} from '@/types/scoring';
import type { VariableConfig } from '@/types/variables';

type SectionKey = 'items' | 'scale' | 'reverse' | 'missing' | 'scores' | 'preview' | 'export';

interface QuestionnaireScoringProps {
  data: unknown[][];
  headers: string[];
  configurations: VariableConfig[];
  scoringState: QuestionnaireScoringState;
  onScoringStateChange: (state: QuestionnaireScoringState) => void;
  onBack: () => void;
  onReset: () => void;
  fileName: string;
  initialSection?: 'items' | 'preview' | 'export';
}

interface ScoringSectionProps {
  number: number;
  title: string;
  description: string;
  sectionKey: SectionKey;
  openSection: SectionKey;
  onOpen: (section: SectionKey) => void;
  disabled?: boolean;
  children: ReactNode;
}

function ScoringSection({
  number,
  title,
  description,
  sectionKey,
  openSection,
  onOpen,
  disabled = false,
  children,
}: ScoringSectionProps) {
  const isOpen = openSection === sectionKey;

  return (
    <section className={`overflow-hidden rounded-2xl border transition-colors ${disabled ? 'border-[var(--border)] bg-[rgba(17,28,46,0.45)] opacity-65' : isOpen ? 'border-[var(--border-hover)] bg-[var(--main-surface)] shadow-[0_18px_45px_rgba(1,6,15,0.14)]' : 'border-[var(--border)] bg-[var(--main-surface)]'}`}>
      <button
        type="button"
        className="flex w-full items-start gap-3 p-4 text-left transition-colors hover:bg-[rgba(22,36,58,0.5)] disabled:cursor-not-allowed sm:p-5"
        onClick={() => onOpen(sectionKey)}
        disabled={disabled}
        aria-expanded={isOpen}
      >
        <span className={`data-value flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border text-xs font-semibold ${disabled ? 'border-[var(--border)] bg-[var(--app-background)] text-[var(--muted-text)]' : 'border-[rgba(137,217,255,0.2)] bg-[rgba(137,217,255,0.08)] text-[var(--light-blue)]'}`}>
          {number}
        </span>
        <span className="flex-1">
          <span className={`block font-semibold ${disabled ? 'text-[var(--muted-text)]' : 'text-[var(--primary-text)]'}`}>{title}</span>
          <span className="mt-1 block text-sm text-[var(--secondary-text)]">{description}</span>
        </span>
        <span className="text-lg text-[var(--muted-text)]" aria-hidden="true">{isOpen ? '−' : '+'}</span>
      </button>
      {isOpen && !disabled && <div className="border-t border-[var(--border)] bg-[rgba(7,16,28,0.2)] p-4 sm:p-6">{children}</div>}
    </section>
  );
}

function formatValue(value: unknown): string {
  if (value === null || value === undefined || value === '') {
    return '—';
  }

  if (typeof value === 'number' && !Number.isInteger(value)) {
    return value.toFixed(3).replace(/0+$/, '').replace(/\.$/, '');
  }

  return String(value);
}

function formatVariableType(configuration: VariableConfig): string {
  return configuration.selectedType === 'scale' ? 'Scale / numeric' : 'Ordinal';
}

function makeDownloadBaseName(fileName: string): string {
  const withoutExtension = fileName.replace(/\.[^.]+$/, '');
  return withoutExtension.replace(/[^a-zA-Z0-9_-]+/g, '_') || 'psystat_dataset';
}

export function QuestionnaireScoring({
  data,
  headers,
  configurations,
  scoringState,
  onScoringStateChange,
  onBack,
  onReset,
  fileName,
  initialSection,
}: QuestionnaireScoringProps) {
  const [openSection, setOpenSection] = useState<SectionKey>(initialSection ?? 'items');

  const eligibleVariables = useMemo(
    () => configurations.filter((configuration) => (
      !configuration.isExcluded
      && (configuration.selectedType === 'scale' || configuration.selectedType === 'ordinal')
    )),
    [configurations]
  );

  const selectedItems = useMemo(
    () => eligibleVariables.filter((configuration) => (
      scoringState.selectedItemIds.includes(configuration.id)
    )),
    [eligibleVariables, scoringState.selectedItemIds]
  );
  const selectedItemIds = useMemo(
    () => new Set(selectedItems.map((item) => item.id)),
    [selectedItems]
  );

  const scoringConfiguration = useMemo(
    () => buildScoringConfiguration(configurations, scoringState),
    [configurations, scoringState]
  );

  const scoringResult = useMemo(
    () => scoreDataset(data, headers, scoringConfiguration),
    [data, headers, scoringConfiguration]
  );

  const scaleRangeIsValid = validateScaleRange(
    scoringState.minimumScore,
    scoringState.maximumScore
  );
  const configurationIsValid = scoringResult.errors.length === 0;
  const reverseScoredNames = selectedItems
    .filter((item) => scoringState.reverseScoredItemIds.includes(item.id))
    .map((item) => item.displayName);
  const outOfRangeEntries = Object.entries(scoringResult.summary.outOfRangeCountsByItem)
    .filter(([, count]) => count > 0);
  const missingCodeSummary = Array.from(new Set(
    selectedItems.flatMap((item) => item.missingValueCodes.map(String))
  ));

  const updateState = (patch: Partial<QuestionnaireScoringState>) => {
    onScoringStateChange({ ...scoringState, ...patch });
  };

  const toggleItem = (itemId: string, checked: boolean) => {
    if (checked) {
      updateState({ selectedItemIds: [...scoringState.selectedItemIds, itemId] });
      return;
    }

    updateState({
      selectedItemIds: scoringState.selectedItemIds.filter((id) => id !== itemId),
      reverseScoredItemIds: scoringState.reverseScoredItemIds.filter((id) => id !== itemId),
      subscales: scoringState.subscales.map((subscale) => ({
        ...subscale,
        itemIds: subscale.itemIds.filter((id) => id !== itemId),
      })),
    });
  };

  const toggleReverseScoring = (itemId: string, checked: boolean) => {
    updateState({
      reverseScoredItemIds: checked
        ? [...scoringState.reverseScoredItemIds, itemId]
        : scoringState.reverseScoredItemIds.filter((id) => id !== itemId),
    });
  };

  const addSubscale = () => {
    let index = 1;
    while (scoringState.subscales.some((subscale) => subscale.id === `subscale-${index}`)) {
      index += 1;
    }

    updateState({
      subscales: [
        ...scoringState.subscales,
        {
          id: `subscale-${index}`,
          name: '',
          itemIds: [],
          method: 'mean',
        },
      ],
    });
  };

  const updateSubscale = (id: string, patch: Partial<SubscaleDefinition>) => {
    updateState({
      subscales: scoringState.subscales.map((subscale) => (
        subscale.id === id ? { ...subscale, ...patch } : subscale
      )),
    });
  };

  const removeSubscale = (id: string) => {
    updateState({
      subscales: scoringState.subscales.filter((subscale) => subscale.id !== id),
    });
  };

  const handleCsvExport = () => {
    const csv = createCsv(
      scoringResult.scoredDataset.headers,
      scoringResult.scoredDataset.rows
    );
    downloadTextFile(
      `\uFEFF${csv}`,
      `${makeDownloadBaseName(fileName)}_scored.csv`,
      'text/csv;charset=utf-8'
    );
  };

  const handleConfigurationExport = () => {
    const exportConfiguration = {
      version: 1,
      reverseScoringFormula: 'minimum + maximum - original score',
      totalScoreRule: 'Sum available item scores when the completion threshold is met; no prorating.',
      meanScoreRule: 'Arithmetic mean of available item scores when the completion threshold is met.',
      configuration: scoringConfiguration,
    };
    downloadTextFile(
      JSON.stringify(exportConfiguration, null, 2),
      `${makeDownloadBaseName(fileName)}_scoring-configuration.json`,
      'application/json;charset=utf-8'
    );
  };

  return (
    <section aria-labelledby="scoring-title" className="min-w-0 space-y-5">
      <div className="surface-card flex flex-col gap-4 px-5 py-5 sm:flex-row sm:items-start sm:justify-between sm:px-7 sm:py-6">
        <div>
          <p className="eyebrow">Step 4 of 4</p>
          <h1 id="scoring-title" className="page-title mt-2">Questionnaire scoring</h1>
          <p className="page-guidance">
            Select items, define the response scale, and preview deterministic scores before exporting. Changes recalculate immediately in your browser.
          </p>
          <div className="mt-2 flex flex-wrap gap-4"><HelpLink>Reverse scoring</HelpLink><HelpLink>Completion threshold</HelpLink></div>
        </div>
        <Button variant="outline" onClick={onReset}>Upload a different file</Button>
      </div>

      <div className="grid min-w-0 items-start gap-5 2xl:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="scoring-workspace min-w-0 space-y-3">
        <ScoringSection
          number={1}
          title="Select items"
          description="Choose included scale/numeric or ordinal variables to score."
          sectionKey="items"
          openSection={openSection}
          onOpen={setOpenSection}
        >
          {eligibleVariables.length === 0 ? (
            <div className="rounded-md border border-yellow-200 bg-yellow-50 p-4 text-sm text-yellow-800">
              <strong>No questionnaire variables are available.</strong> PsyStat needs numeric or ordinal columns to create scores. Go back to variable configuration, set the questionnaire columns to Scale/Continuous or Ordinal, include them, and return here.
            </div>
          ) : (
            <>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-gray-600">{selectedItems.length} of {eligibleVariables.length} eligible variables selected</p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => updateState({
                    selectedItemIds: selectedItems.length === eligibleVariables.length
                      ? []
                      : eligibleVariables.map((item) => item.id),
                    reverseScoredItemIds: selectedItems.length === eligibleVariables.length
                      ? []
                      : scoringState.reverseScoredItemIds,
                    subscales: selectedItems.length === eligibleVariables.length
                      ? scoringState.subscales.map((subscale) => ({ ...subscale, itemIds: [] }))
                      : scoringState.subscales,
                  })}
                >
                  {selectedItems.length === eligibleVariables.length ? 'Clear selection' : 'Select all eligible'}
                </Button>
              </div>
              {selectedItems.length === 0 && (
                <p role="status" className="mb-4 rounded-md border border-yellow-200 bg-yellow-50 p-3 text-sm text-yellow-800">
                  <strong>No questionnaire items are selected.</strong> PsyStat cannot create or export a score without items. Select the columns belonging to one questionnaire, then continue to the response scale.
                </p>
              )}
              <div className="overflow-x-auto rounded-lg border">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Select</th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Item</th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Type</th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Missing</th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Examples</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 bg-white">
                    {eligibleVariables.map((item) => (
                      <tr key={item.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            checked={selectedItemIds.has(item.id)}
                            onChange={(event) => toggleItem(item.id, event.target.checked)}
                            aria-label={`Select ${item.displayName}`}
                            className="h-4 w-4 rounded border-gray-300 text-indigo-600"
                          />
                        </td>
                        <td className="px-4 py-3 text-sm font-medium text-gray-900">{item.displayName}</td>
                        <td className="px-4 py-3 text-sm text-gray-600">{formatVariableType(item)}</td>
                        <td className="px-4 py-3 text-sm text-gray-600">{item.missingValues}</td>
                        <td className="px-4 py-3 text-sm text-gray-600">
                          {item.examples.length > 0 ? item.examples.map(formatValue).join(', ') : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mt-4 flex justify-end">
                <Button type="button" onClick={() => setOpenSection('scale')} disabled={selectedItems.length === 0}>
                  Continue to response scale
                </Button>
              </div>
            </>
          )}
        </ScoringSection>

        <ScoringSection
          number={2}
          title="Configure response scale"
          description="Set the lowest and highest valid response values."
          sectionKey="scale"
          openSection={openSection}
          onOpen={setOpenSection}
          disabled={selectedItems.length === 0}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium text-gray-700">
              Minimum score
              <Input
                type="number"
                value={scoringState.minimumScore}
                onChange={(event) => updateState({ minimumScore: Number(event.target.value) })}
                className="mt-1"
              />
            </label>
            <label className="text-sm font-medium text-gray-700">
              Maximum score
              <Input
                type="number"
                value={scoringState.maximumScore}
                onChange={(event) => updateState({ maximumScore: Number(event.target.value) })}
                className="mt-1"
              />
            </label>
          </div>
          {!scaleRangeIsValid && (
            <p className="mt-3 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              <strong>The response range is invalid.</strong> PsyStat cannot identify valid responses or reverse items unless the minimum is lower than the maximum. Enter the questionnaire&apos;s lowest and highest permitted response values.
            </p>
          )}
          {scaleRangeIsValid && outOfRangeEntries.length > 0 && (
            <div className="mt-3 rounded-md border border-yellow-200 bg-yellow-50 p-3 text-sm text-yellow-800">
              <p className="font-medium">Some responses fall outside this scale, so they will be treated as unavailable and may prevent scores. Confirm the scale range and missing-value codes, then correct the source data or settings if needed:</p>
              <ul className="mt-1 list-disc pl-5">
                {outOfRangeEntries.map(([itemId, count]) => (
                  <li key={itemId}>
                    {selectedItems.find((item) => item.id === itemId)?.displayName ?? itemId}: {count}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="mt-4 flex justify-end">
            <Button type="button" onClick={() => setOpenSection('reverse')} disabled={!scaleRangeIsValid}>
              Continue to reverse scoring
            </Button>
          </div>
        </ScoringSection>

        <ScoringSection
          number={3}
          title="Reverse scoring"
          description="Mark items whose direction should be reversed before scores are created."
          sectionKey="reverse"
          openSection={openSection}
          onOpen={setOpenSection}
          disabled={selectedItems.length === 0 || !scaleRangeIsValid}
        >
          <div className="rounded-md border border-blue-200 bg-blue-50 p-3 text-sm text-blue-800">
            Formula: reversed score = minimum + maximum − original score. Missing values are never reversed.
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {selectedItems.map((item) => (
              <div key={item.id} className="flex items-center justify-between rounded-md border border-gray-200 p-3">
                <span className="text-sm font-medium text-gray-800">{item.displayName}</span>
                <Switch
                  checked={scoringState.reverseScoredItemIds.includes(item.id)}
                  onCheckedChange={(checked) => toggleReverseScoring(item.id, checked)}
                  aria-label={`Reverse score ${item.displayName}`}
                />
              </div>
            ))}
          </div>
          <div className="mt-4 flex justify-end">
            <Button type="button" onClick={() => setOpenSection('missing')}>Continue to missing-data rule</Button>
          </div>
        </ScoringSection>

        <ScoringSection
          number={4}
          title="Missing-data rule"
          description="Choose how many selected items a participant must answer."
          sectionKey="missing"
          openSection={openSection}
          onOpen={setOpenSection}
          disabled={selectedItems.length === 0 || !scaleRangeIsValid}
        >
          <div className="space-y-3">
            <label className="flex items-start gap-3 rounded-md border border-gray-200 p-3">
              <input
                type="radio"
                name="missing-rule"
                checked={scoringState.missingDataRule.mode === 'require-all'}
                onChange={() => updateState({
                  missingDataRule: { ...scoringState.missingDataRule, mode: 'require-all' },
                })}
                className="mt-1"
              />
              <span>
                <span className="block text-sm font-medium text-gray-900">Require all items</span>
                <span className="block text-sm text-gray-600">A score is created only when every item for that score is present.</span>
              </span>
            </label>
            <label className="flex items-start gap-3 rounded-md border border-gray-200 p-3">
              <input
                type="radio"
                name="missing-rule"
                checked={scoringState.missingDataRule.mode === 'minimum-percentage'}
                onChange={() => updateState({
                  missingDataRule: { ...scoringState.missingDataRule, mode: 'minimum-percentage' },
                })}
                className="mt-1"
              />
              <span className="flex-1">
                <span className="block text-sm font-medium text-gray-900">Allow partial scoring</span>
                <span className="block text-sm text-gray-600">Create a score when at least this percentage of its items is present.</span>
                <span className="mt-2 flex max-w-xs items-center gap-2">
                  <Input
                    type="number"
                    min={1}
                    max={100}
                    value={scoringState.missingDataRule.minimumPercentage}
                    disabled={scoringState.missingDataRule.mode !== 'minimum-percentage'}
                    onChange={(event) => updateState({
                      missingDataRule: {
                        ...scoringState.missingDataRule,
                        minimumPercentage: Number(event.target.value),
                      },
                    })}
                    aria-label="Minimum completion percentage"
                  />
                  <span className="text-sm text-gray-600">%</span>
                </span>
              </span>
            </label>
          </div>
          <div className="mt-4 rounded-md border border-gray-200 bg-gray-50 p-3 text-sm text-gray-700">
            <p className="font-medium">Missing codes carried from variable configuration</p>
            <ul className="mt-1 list-disc pl-5">
              {selectedItems.some((item) => item.missingValueCodes.length > 0) ? (
                selectedItems
                  .filter((item) => item.missingValueCodes.length > 0)
                  .map((item) => (
                    <li key={item.id}>{item.displayName}: {item.missingValueCodes.join(', ')}</li>
                  ))
              ) : (
                <li>No custom codes; blank, null, and undefined cells are still missing.</li>
              )}
            </ul>
          </div>
          <div className="mt-4 flex justify-end">
            <Button type="button" onClick={() => setOpenSection('scores')}>Continue to score definitions</Button>
          </div>
        </ScoringSection>

        <ScoringSection
          number={5}
          title="Scale and subscale scores"
          description="Create total, mean, and named subscale scores."
          sectionKey="scores"
          openSection={openSection}
          onOpen={setOpenSection}
          disabled={selectedItems.length === 0 || !scaleRangeIsValid}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex items-center gap-3 rounded-md border border-gray-200 p-3 text-sm font-medium text-gray-800">
              <input
                type="checkbox"
                checked={scoringState.includeTotalScore}
                onChange={(event) => updateState({ includeTotalScore: event.target.checked })}
                className="h-4 w-4 rounded border-gray-300 text-indigo-600"
              />
              Create total score
            </label>
            <label className="flex items-center gap-3 rounded-md border border-gray-200 p-3 text-sm font-medium text-gray-800">
              <input
                type="checkbox"
                checked={scoringState.includeMeanScore}
                onChange={(event) => updateState({ includeMeanScore: event.target.checked })}
                className="h-4 w-4 rounded border-gray-300 text-indigo-600"
              />
              Create mean score
            </label>
          </div>

          <div className="mt-6 flex items-center justify-between gap-3">
            <div>
              <h3 className="font-semibold text-gray-900">Named subscales</h3>
              <p className="text-sm text-gray-600">Each subscale name must be unique.</p>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={addSubscale}>Add subscale</Button>
          </div>

          <div className="mt-3 space-y-4">
            {scoringState.subscales.length === 0 && (
              <p className="rounded-md border border-dashed border-gray-300 p-4 text-sm text-gray-500">No subscales defined.</p>
            )}
            {scoringState.subscales.map((subscale) => (
              <div key={subscale.id} className="rounded-lg border border-gray-200 p-4">
                <div className="grid gap-3 sm:grid-cols-[1fr_12rem_auto]">
                  <label className="text-sm font-medium text-gray-700">
                    Subscale name
                    <Input
                      value={subscale.name}
                      onChange={(event) => updateSubscale(subscale.id, { name: event.target.value })}
                      placeholder="e.g. Emotional stress"
                      className="mt-1"
                    />
                  </label>
                  <label className="text-sm font-medium text-gray-700">
                    Scoring method
                    <Select
                      value={subscale.method}
                      onChange={(event) => updateSubscale(subscale.id, {
                        method: event.target.value as SubscaleDefinition['method'],
                      })}
                      className="mt-1"
                    >
                      <option value="total">Total</option>
                      <option value="mean">Mean</option>
                    </Select>
                  </label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeSubscale(subscale.id)}
                    className="self-end text-red-600 hover:text-red-700"
                  >
                    Remove
                  </Button>
                </div>
                <fieldset className="mt-4">
                  <legend className="text-sm font-medium text-gray-700">Included items</legend>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {selectedItems.map((item) => (
                      <label key={item.id} className="flex items-center gap-2 text-sm text-gray-700">
                        <input
                          type="checkbox"
                          checked={subscale.itemIds.includes(item.id)}
                          onChange={(event) => updateSubscale(subscale.id, {
                            itemIds: event.target.checked
                              ? [...subscale.itemIds, item.id]
                              : subscale.itemIds.filter((itemId) => itemId !== item.id),
                          })}
                          className="h-4 w-4 rounded border-gray-300 text-indigo-600"
                        />
                        {item.displayName}
                      </label>
                    ))}
                  </div>
                </fieldset>
              </div>
            ))}
          </div>

          {scoringResult.errors.length > 0 && (
            <div className="mt-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              <p className="font-semibold">Scores and export are unavailable because the configuration is incomplete. Review the points below, make the requested change, and preview again.</p>
              <ul className="list-disc pl-5">
                {scoringResult.errors.map((error) => <li key={error}>{error}</li>)}
              </ul>
            </div>
          )}
          <div className="mt-4 flex justify-end">
            <Button type="button" onClick={() => setOpenSection('preview')} disabled={!configurationIsValid}>
              Preview scores
            </Button>
          </div>
        </ScoringSection>

        <ScoringSection
          number={6}
          title="Preview"
          description="Review original values, transformed items, scores, and warnings for the first 50 rows."
          sectionKey="preview"
          openSection={openSection}
          onOpen={setOpenSection}
          disabled={!configurationIsValid}
        >
          <div className="mb-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded-md border border-green-200 bg-green-50 p-3">
              <p className="text-xs font-medium uppercase tracking-wide text-green-700">Successfully scored</p>
              <p className="mt-1 text-2xl font-semibold text-green-900">{scoringResult.summary.successfullyScoredCount}</p>
            </div>
            <div className="rounded-md border border-yellow-200 bg-yellow-50 p-3">
              <p className="text-xs font-medium uppercase tracking-wide text-yellow-700">Insufficient responses</p>
              <p className="mt-1 text-2xl font-semibold text-yellow-900">{scoringResult.summary.insufficientResponseCount}</p>
            </div>
            <div className="rounded-md border border-red-200 bg-red-50 p-3">
              <p className="text-xs font-medium uppercase tracking-wide text-red-700">Out-of-range rows</p>
              <p className="mt-1 text-2xl font-semibold text-red-900">{scoringResult.summary.outOfRangeParticipantCount}</p>
            </div>
          </div>

          <div className="overflow-x-auto rounded-lg border">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                    {scoringConfiguration.identifierName ?? 'Row'}
                  </th>
                  {selectedItems.map((item) => (
                    <th key={`${item.id}-original`} className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                      {item.displayName} original
                    </th>
                  ))}
                  {selectedItems.map((item) => (
                    <th key={`${item.id}-scored`} className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                      {item.displayName} scored{scoringState.reverseScoredItemIds.includes(item.id) ? ' (reversed)' : ''}
                    </th>
                  ))}
                  {scoringState.includeTotalScore && <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Total</th>}
                  {scoringState.includeMeanScore && <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Mean</th>}
                  {scoringState.subscales.map((subscale) => (
                    <th key={subscale.id} className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-gray-500">{subscale.name || 'Unnamed subscale'}</th>
                  ))}
                  <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Missing items</th>
                  <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 bg-white">
                {scoringResult.participants.slice(0, 50).map((participant) => (
                  <tr key={participant.rowIndex}>
                    <td className="whitespace-nowrap px-3 py-2 text-sm font-medium text-gray-900">{formatValue(participant.identifier)}</td>
                    {selectedItems.map((item) => (
                      <td key={`${participant.rowIndex}-${item.id}-original`} className="whitespace-nowrap px-3 py-2 text-sm text-gray-600">
                        {formatValue(participant.originalItemValues[item.id])}
                      </td>
                    ))}
                    {selectedItems.map((item) => (
                      <td key={`${participant.rowIndex}-${item.id}-scored`} className="whitespace-nowrap px-3 py-2 text-sm text-gray-600">
                        {formatValue(participant.scoredItemValues[item.id])}
                      </td>
                    ))}
                    {scoringState.includeTotalScore && <td className="whitespace-nowrap px-3 py-2 text-sm text-gray-700">{formatValue(participant.totalScore)}</td>}
                    {scoringState.includeMeanScore && <td className="whitespace-nowrap px-3 py-2 text-sm text-gray-700">{formatValue(participant.meanScore)}</td>}
                    {scoringState.subscales.map((subscale) => (
                      <td key={`${participant.rowIndex}-${subscale.id}`} className="whitespace-nowrap px-3 py-2 text-sm text-gray-700">
                        {formatValue(participant.subscaleScores[subscale.id])}
                      </td>
                    ))}
                    <td className="whitespace-nowrap px-3 py-2 text-sm text-gray-600">{participant.missingItemCount}</td>
                    <td className="min-w-52 px-3 py-2 text-sm">
                      <span className={`font-medium ${participant.status === 'scored' ? 'text-green-700' : participant.status === 'out-of-range' ? 'text-red-700' : 'text-yellow-700'}`}>
                        {participant.status}
                      </span>
                      {participant.warnings.length > 0 && <span className="mt-1 block text-xs text-gray-600">{participant.warnings.join(' ')}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs text-gray-500">Preview limited to the first 50 rows.</p>

          <div className="mt-6 rounded-lg border border-indigo-200 bg-indigo-50 p-4">
            <h3 className="font-semibold text-indigo-950">Scoring transparency</h3>
            <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
              <div><dt className="font-medium text-indigo-900">Scale range</dt><dd className="text-indigo-800">{scoringState.minimumScore} to {scoringState.maximumScore}</dd></div>
              <div><dt className="font-medium text-indigo-900">Reverse-scored items</dt><dd className="text-indigo-800">{reverseScoredNames.length > 0 ? reverseScoredNames.join(', ') : 'None'}</dd></div>
              <div><dt className="font-medium text-indigo-900">Reverse formula</dt><dd className="text-indigo-800">minimum + maximum − original score</dd></div>
              <div>
                <dt className="font-medium text-indigo-900">Missing-data rule</dt>
                <dd className="text-indigo-800">
                  {scoringState.missingDataRule.mode === 'require-all'
                    ? 'Require all items'
                    : `Require at least ${scoringState.missingDataRule.minimumPercentage}% of items`}
                </dd>
              </div>
              <div>
                <dt className="font-medium text-indigo-900">Scale scoring</dt>
                <dd className="text-indigo-800">
                  {[
                    scoringState.includeTotalScore ? 'Total = sum of available items (no prorating)' : null,
                    scoringState.includeMeanScore ? 'Mean = arithmetic mean of available items' : null,
                  ].filter(Boolean).join('; ') || 'No overall scale score'}
                </dd>
              </div>
              <div>
                <dt className="font-medium text-indigo-900">Subscales</dt>
                <dd className="text-indigo-800">
                  {scoringState.subscales.length > 0
                    ? scoringState.subscales.map((subscale) => `${subscale.name}: ${subscale.method}, ${subscale.itemIds.length} items`).join('; ')
                    : 'None'}
                </dd>
              </div>
              <div><dt className="font-medium text-indigo-900">Successfully scored</dt><dd className="text-indigo-800">{scoringResult.summary.successfullyScoredCount} participants</dd></div>
              <div><dt className="font-medium text-indigo-900">Excluded for insufficient responses</dt><dd className="text-indigo-800">{scoringResult.summary.insufficientResponseCount} participants</dd></div>
            </dl>
          </div>

          <div className="mt-4 flex justify-end">
            <Button type="button" onClick={() => setOpenSection('export')}>Continue to export</Button>
          </div>
        </ScoringSection>

        <ScoringSection
          number={7}
          title="Export"
          description="Download the scored data and the exact reusable scoring configuration."
          sectionKey="export"
          openSection={openSection}
          onOpen={setOpenSection}
          disabled={!configurationIsValid}
        >
          <p className="text-sm text-gray-600">
            The CSV contains every original column followed by derived item, scale, subscale, missing-count, and status columns. The imported dataset remains unchanged.
          </p>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <Button type="button" onClick={handleCsvExport}>Download scored CSV</Button>
            <Button type="button" variant="outline" onClick={handleConfigurationExport}>Download scoring configuration JSON</Button>
          </div>
        </ScoringSection>
        </div>

        <aside aria-label="Scoring summary" className="surface-card p-5 2xl:sticky 2xl:top-21">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="eyebrow">Live summary</p>
              <h2 className="mt-2 text-base font-semibold text-[var(--primary-text)]">Scoring setup</h2>
            </div>
            <span className={`flex h-8 w-8 items-center justify-center rounded-xl border ${configurationIsValid ? 'border-[rgba(99,250,142,0.2)] bg-[rgba(99,250,142,0.07)] text-[var(--success)]' : 'border-[rgba(251,191,36,0.2)] bg-[rgba(251,191,36,0.07)] text-[var(--warning)]'}`}>
              {configurationIsValid
                ? <CheckCircle2 aria-label="Configuration valid" className="h-4 w-4" />
                : <TriangleAlert aria-label="Configuration needs attention" className="h-4 w-4" />}
            </span>
          </div>

          <dl className="mt-5 divide-y divide-[var(--border)]">
            {[
              ['Selected items', `${selectedItems.length}`],
              ['Scale range', `${scoringState.minimumScore}–${scoringState.maximumScore}`],
              ['Reverse scored', `${reverseScoredNames.length}`],
              ['Missing codes', missingCodeSummary.length > 0 ? missingCodeSummary.join(', ') : 'Default blanks'],
              ['Completion', scoringState.missingDataRule.mode === 'require-all' ? 'All items' : `${scoringState.missingDataRule.minimumPercentage}% minimum`],
              ['Scored', `${scoringResult.summary.successfullyScoredCount} of ${scoringResult.summary.participantCount}`],
              ['Excluded', `${scoringResult.summary.insufficientResponseCount}`],
            ].map(([label, value]) => (
              <div key={label} className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0">
                <dt className="text-xs text-[var(--muted-text)]">{label}</dt>
                <dd className="data-value max-w-40 text-right text-xs font-semibold text-[var(--primary-text)]">{value}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-5 rounded-xl border border-[rgba(99,250,142,0.16)] bg-[rgba(99,250,142,0.05)] p-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--success)]">
              <ShieldCheck aria-hidden="true" className="h-4 w-4" />Local calculation
            </div>
            <p className="mt-1.5 text-[0.68rem] leading-4 text-[var(--muted-text)]">Scores update in this browser without changing the imported dataset.</p>
          </div>
        </aside>
      </div>

      <div className="sticky bottom-3 z-10 flex flex-col-reverse gap-3 rounded-2xl border border-[var(--border)] bg-[rgba(10,19,32,0.92)] p-3 shadow-2xl backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between">
        <Button variant="ghost" onClick={onBack}><ArrowLeft aria-hidden="true" className="h-4 w-4" />Back to variables</Button>
        <p className="flex items-center gap-2 text-xs text-[var(--muted-text)]"><ShieldCheck aria-hidden="true" className="h-3.5 w-3.5 text-[var(--success)]" />All calculations remain in this browser.</p>
      </div>
    </section>
  );
}
