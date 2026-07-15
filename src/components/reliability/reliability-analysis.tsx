'use client';

import { useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, Download, ShieldCheck, TriangleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { createCsv, downloadTextFile } from '@/lib/export';
import { HelpLink } from '@/components/ui/help-link';
import {
  buildReliabilityCsvRows,
  buildReliabilityExport,
  calculateReliability,
  formatApaCoefficient,
} from '@/lib/reliability';
import { buildScoringConfiguration, scoreDataset } from '@/lib/scoring';
import type {
  ReliabilityConfigurationState,
  ReliabilityInput,
  ReliabilityMissingDataStrategy,
} from '@/types/reliability';
import type { QuestionnaireScoringState } from '@/types/scoring';
import type { VariableConfig } from '@/types/variables';

interface ReliabilityAnalysisProps {
  data: unknown[][];
  headers: string[];
  configurations: VariableConfig[];
  scoringState: QuestionnaireScoringState;
  reliabilityState: ReliabilityConfigurationState;
  onReliabilityStateChange: (state: ReliabilityConfigurationState) => void;
  onBackToScoring: () => void;
  fileName: string;
}

function makeDownloadBaseName(fileName: string): string {
  const withoutExtension = fileName.replace(/\.[^.]+$/, '');
  return withoutExtension.replace(/[^a-zA-Z0-9_-]+/g, '_') || 'psystat_dataset';
}

function formatNumber(value: number | null, digits = 2): string {
  if (value === null || !Number.isFinite(value)) return 'Unavailable';
  return value.toFixed(digits);
}

function strategyLabel(strategy: ReliabilityMissingDataStrategy): string {
  return strategy === 'listwise'
    ? 'Listwise deletion'
    : 'Available-case threshold for item diagnostics';
}

export function ReliabilityAnalysis({
  data,
  headers,
  configurations,
  scoringState,
  reliabilityState,
  onReliabilityStateChange,
  onBackToScoring,
  fileName,
}: ReliabilityAnalysisProps) {
  const [copied, setCopied] = useState(false);
  const [reportDraft, setReportDraft] = useState({ generated: '', draft: '' });
  const scoringConfiguration = useMemo(
    () => buildScoringConfiguration(configurations, scoringState),
    [configurations, scoringState]
  );
  const scoringResult = useMemo(
    () => scoreDataset(data, headers, scoringConfiguration),
    [data, headers, scoringConfiguration]
  );
  const completionThreshold = scoringState.missingDataRule.mode === 'require-all'
    ? 100
    : scoringState.missingDataRule.minimumPercentage;
  const reliabilityInput = useMemo<ReliabilityInput>(() => ({
    items: scoringConfiguration.items.map((item) => ({
      id: item.id,
      name: item.name,
      reverseScored: scoringConfiguration.reverseScoredItemIds.includes(item.id),
      outOfRangeCount: scoringResult.summary.outOfRangeCountsByItem[item.id] ?? 0,
    })),
    participants: scoringResult.participants.map((participant) => ({
      itemValues: participant.scoredItemValues,
    })),
    minimumScore: scoringConfiguration.minimumScore,
    maximumScore: scoringConfiguration.maximumScore,
    completionThreshold,
    missingDataStrategy: reliabilityState.missingDataStrategy,
    scaleName: reliabilityState.scaleName,
  }), [completionThreshold, reliabilityState, scoringConfiguration, scoringResult]);
  const result = useMemo(() => calculateReliability(reliabilityInput), [reliabilityInput]);
  const generatedReport = result.report;
  const editableReport = reportDraft.generated === generatedReport
    ? reportDraft.draft
    : generatedReport;
  const reverseScoredNames = scoringConfiguration.items
    .filter((item) => scoringConfiguration.reverseScoredItemIds.includes(item.id))
    .map((item) => item.name);
  const missingCodes = Array.from(new Set(
    scoringConfiguration.items.flatMap((item) => item.missingValueCodes.map(String))
  ));
  const errors = Array.from(new Set([...scoringResult.errors, ...result.errors]));

  const updateReliabilityState = (patch: Partial<ReliabilityConfigurationState>) => {
    onReliabilityStateChange({ ...reliabilityState, ...patch });
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(editableReport);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleCsvExport = () => {
    const csvRows = buildReliabilityCsvRows(result);
    downloadTextFile(
      `\uFEFF${createCsv(csvRows.headers, csvRows.rows)}`,
      `${makeDownloadBaseName(fileName)}_reliability-results.csv`,
      'text/csv;charset=utf-8'
    );
  };

  const handleJsonExport = () => {
    downloadTextFile(
      JSON.stringify(buildReliabilityExport(reliabilityInput, result), null, 2),
      `${makeDownloadBaseName(fileName)}_reliability-results.json`,
      'application/json;charset=utf-8'
    );
  };

  return (
    <section aria-labelledby="reliability-title" className="reliability-workspace min-w-0 space-y-5">
      <div className="surface-card flex flex-col gap-4 px-5 py-5 sm:flex-row sm:items-start sm:justify-between sm:px-7 sm:py-6">
        <div>
          <p className="eyebrow">Reliability analysis</p>
          <h1 id="reliability-title" className="page-title mt-2">Internal consistency results</h1>
          <p className="page-guidance">
            Review deterministic reliability statistics calculated from the scored item values. The imported dataset remains unchanged.
          </p>
          <div className="mt-2"><HelpLink>Reliability missing-data strategy</HelpLink></div>
        </div>
        <Button variant="outline" onClick={onBackToScoring}>
          <ArrowLeft aria-hidden="true" className="h-4 w-4" />Questionnaire scoring
        </Button>
      </div>

      {errors.length > 0 ? (
        <section role="alert" className="surface-card border-[rgba(248,113,113,0.3)] p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--error)]">
            <TriangleAlert aria-hidden="true" className="h-4 w-4" />Reliability input needs attention
          </div>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-[var(--secondary-text)]">
            {errors.map((error) => <li key={error}>{error}</li>)}
          </ul>
          <p className="mt-3 text-sm text-[var(--secondary-text)]">Reliability cannot be calculated from the current settings. Return to questionnaire scoring, correct the item selection or response range, and try again.</p>
        </section>
      ) : (
        <div className="grid min-w-0 items-start gap-5 2xl:grid-cols-[minmax(0,1fr)_19rem]">
          <div className="min-w-0 space-y-5">
            <section aria-labelledby="reliability-overview-title" className="surface-card p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="eyebrow">Overview</p>
                  <h2 id="reliability-overview-title" className="mt-2 text-lg font-semibold text-[var(--primary-text)]">Reliability overview</h2>
                </div>
                {result.scale.cronbachAlpha === null
                  ? <TriangleAlert aria-label="Alpha unavailable" className="h-5 w-5 text-[var(--warning)]" />
                  : <CheckCircle2 aria-label="Alpha calculated" className="h-5 w-5 text-[var(--success)]" />}
              </div>
              <dl className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  ['Cronbach’s alpha', formatApaCoefficient(result.scale.cronbachAlpha)],
                  ['Valid participants', String(result.scale.validParticipantCount)],
                  ['Number of items', String(result.scale.itemCount)],
                  ['Excluded participants', String(result.scale.excludedParticipantCount)],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-xl border border-[var(--border)] bg-[rgba(7,16,28,0.38)] p-4">
                    <dt className="text-xs font-medium uppercase tracking-wide text-[var(--muted-text)]">{label}</dt>
                    <dd className="data-value mt-2 text-2xl font-semibold text-[var(--primary-text)]">{value}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-3 text-xs leading-5 text-[var(--muted-text)]">
                Scale scoring may allow partial responses, but reliability analysis uses listwise-complete responses.
              </p>
              <div className="mt-4 rounded-xl border border-[rgba(137,217,255,0.18)] bg-[rgba(137,217,255,0.05)] p-4 text-sm leading-6 text-[var(--secondary-text)]">
                {result.scale.cronbachAlpha === null
                  ? 'Cronbach’s alpha is unavailable because there are too few complete responses, too few items, or no variation in total scores. Review the warnings, confirm missing codes and item settings, and use enough varying complete responses.'
                  : `Cronbach’s alpha for the selected items was ${formatApaCoefficient(result.scale.cronbachAlpha)}.`}{' '}
                This coefficient summarizes internal consistency for this dataset. Reliability should be interpreted alongside item content, dimensionality, sample characteristics, and study design.
              </div>
            </section>

            <section aria-labelledby="reliability-warnings-title" className="surface-card p-5 sm:p-6">
              <p className="eyebrow">Data quality</p>
              <h2 id="reliability-warnings-title" className="mt-2 text-lg font-semibold text-[var(--primary-text)]">Warnings and notes</h2>
              {result.warnings.length === 0 ? (
                <p className="mt-4 rounded-xl border border-[rgba(99,250,142,0.16)] bg-[rgba(99,250,142,0.05)] p-4 text-sm text-[var(--success)]">
                  No configured reliability warnings were detected.
                </p>
              ) : (
                <ul className="mt-4 space-y-2">
                  {result.warnings.map((warning, index) => (
                    <li
                      key={`${warning.code}-${warning.itemId ?? 'scale'}-${index}`}
                      className={`rounded-xl border p-3 text-sm leading-5 ${warning.level === 'warning' ? 'border-[rgba(248,113,113,0.24)] bg-[rgba(248,113,113,0.06)] text-[var(--error)]' : warning.level === 'caution' ? 'border-[rgba(251,191,36,0.22)] bg-[rgba(251,191,36,0.06)] text-[var(--warning)]' : 'border-[rgba(137,217,255,0.18)] bg-[rgba(137,217,255,0.05)] text-[var(--light-blue)]'}`}
                    >
                      {warning.message}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section aria-labelledby="item-analysis-title" className="surface-card min-w-0 overflow-hidden">
              <div className="p-5 sm:p-6">
                <p className="eyebrow">Item diagnostics</p>
                <h2 id="item-analysis-title" className="mt-2 text-lg font-semibold text-[var(--primary-text)]">Item analysis</h2>
                <p className="mt-2 text-sm text-[var(--secondary-text)]">Item descriptives use every finite scored observation. Correlation N and deleted-alpha N are shown separately because missingness can change the usable sample.</p>
              </div>
              <div
                className="overflow-x-auto border-t border-[var(--border)]"
                role="region"
                aria-label="Scrollable item analysis table"
                tabIndex={0}
              >
                <table className="min-w-[64rem] w-full">
                  <thead>
                    <tr>
                      {['Item', 'Valid N', 'Mean', 'SD', 'Range', 'Corrected item-total r', 'Alpha if deleted', 'Status'].map((heading) => (
                        <th key={heading} scope="col" className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide">{heading}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {result.items.map((item) => (
                      <tr key={item.id} className="border-t border-[var(--border)]">
                        <th scope="row" className="px-4 py-3 text-left text-sm font-semibold text-[var(--primary-text)]">{item.name}</th>
                        <td className="px-4 py-3 text-sm text-[var(--secondary-text)]">{item.validN}<span className="block text-xs text-[var(--muted-text)]">{item.missingN} unavailable</span></td>
                        <td className="data-value px-4 py-3 text-sm text-[var(--secondary-text)]">{formatNumber(item.mean)}</td>
                        <td className="data-value px-4 py-3 text-sm text-[var(--secondary-text)]">{formatNumber(item.standardDeviation)}</td>
                        <td className="data-value px-4 py-3 text-sm text-[var(--secondary-text)]">{item.minimum === null ? 'Unavailable' : `${formatNumber(item.minimum)}–${formatNumber(item.maximum)}`}</td>
                        <td className="data-value px-4 py-3 text-sm text-[var(--secondary-text)]">
                          {formatApaCoefficient(item.correctedItemTotalCorrelation)}
                          <span className="block text-xs text-[var(--muted-text)]">N = {item.correctedItemTotalN}</span>
                        </td>
                        <td className="data-value px-4 py-3 text-sm text-[var(--secondary-text)]">
                          {formatApaCoefficient(item.alphaIfDeleted)}
                          <span className="block text-xs text-[var(--muted-text)]">N = {item.alphaIfDeletedN}</span>
                        </td>
                        <td className="max-w-64 px-4 py-3 text-xs leading-5 text-[var(--secondary-text)]">{item.status.length > 0 ? item.status.join('; ') : 'No item-level warning'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section aria-labelledby="scale-statistics-title" className="surface-card p-5 sm:p-6">
              <p className="eyebrow">Scale descriptives</p>
              <h2 id="scale-statistics-title" className="mt-2 text-lg font-semibold text-[var(--primary-text)]">Complete-response total scores</h2>
              <dl className="mt-4 grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  ['Mean total score', formatNumber(result.scale.meanTotalScore)],
                  ['Total-score SD', formatNumber(result.scale.standardDeviationTotalScore)],
                  ['Minimum total', formatNumber(result.scale.minimumTotalScore)],
                  ['Maximum total', formatNumber(result.scale.maximumTotalScore)],
                  ['Average inter-item correlation', formatApaCoefficient(result.scale.averageInterItemCorrelation)],
                  ['Threshold-eligible participants', String(result.scale.thresholdEligibleParticipantCount)],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-xs text-[var(--muted-text)]">{label}</dt>
                    <dd className="data-value mt-1 text-sm font-semibold text-[var(--primary-text)]">{value}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <section aria-labelledby="apa-report-title" className="surface-card p-5 sm:p-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="eyebrow">Reporting</p>
                  <h2 id="apa-report-title" className="mt-2 text-lg font-semibold text-[var(--primary-text)]">APA-style reliability report</h2>
                  <p className="mt-2 text-sm text-[var(--secondary-text)]">This deterministic template is editable. Warnings remain listed separately above.</p>
                </div>
                <Button type="button" variant="outline" size="sm" onClick={handleCopy}>{copied ? 'Copied' : 'Copy report'}</Button>
              </div>
              <label className="mt-4 block text-sm font-medium text-[var(--secondary-text)]">
                Editable report text
                <textarea
                  value={editableReport}
                  onChange={(event) => setReportDraft({ generated: generatedReport, draft: event.target.value })}
                  rows={8}
                  className="mt-2 w-full resize-y rounded-xl border border-[var(--border)] bg-[var(--app-background)] px-3 py-3 text-sm leading-6 text-[var(--primary-text)] focus:border-[var(--light-blue)] focus:outline-none"
                />
              </label>
            </section>

            <section aria-labelledby="reliability-method-title" className="surface-card p-5 sm:p-6">
              <p className="eyebrow">Transparency</p>
              <h2 id="reliability-method-title" className="mt-2 text-lg font-semibold text-[var(--primary-text)]">Method and formula</h2>
              <div className="mt-4 space-y-3 text-sm leading-6 text-[var(--secondary-text)]">
                <p><span className="font-semibold text-[var(--primary-text)]">Cronbach’s alpha:</span> α = k / (k − 1) × [1 − Σ(item sample variances) / sample variance(total score)].</p>
                <p><span className="font-semibold text-[var(--primary-text)]">Variance convention:</span> Sample variance uses n − 1. Internal calculations retain full floating-point precision; rounding occurs only for display.</p>
                <p><span className="font-semibold text-[var(--primary-text)]">Corrected item-total correlation:</span> Pearson correlation between an item and the total of all other scored items; the item is never included in its own total.</p>
                <p><span className="font-semibold text-[var(--primary-text)]">Alpha missing data:</span> Alpha, total-score descriptives, and inter-item correlations use listwise-complete scored rows under both options. Partial-score rows never contribute to alpha.</p>
                <p><span className="font-semibold text-[var(--primary-text)]">Interpretive boundary:</span> Alpha does not establish validity, unidimensionality, test quality, diagnostic usefulness, or causation.</p>
              </div>
            </section>

            <section aria-labelledby="reliability-export-title" className="surface-card p-5 sm:p-6">
              <p className="eyebrow">Export</p>
              <h2 id="reliability-export-title" className="mt-2 text-lg font-semibold text-[var(--primary-text)]">Reliability results</h2>
              <p className="mt-2 text-sm text-[var(--secondary-text)]">CSV contains scale and item statistics. JSON records the configuration, formulas, full-precision results, warnings, and report.</p>
              <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <Button type="button" onClick={handleCsvExport}><Download aria-hidden="true" className="h-4 w-4" />Download reliability CSV</Button>
                <Button type="button" variant="outline" onClick={handleJsonExport}>Download reliability JSON</Button>
                <Button type="button" variant="ghost" onClick={() => window.print()}>Print report</Button>
              </div>
            </section>
          </div>

          <aside aria-label="Reliability summary" className="surface-card p-5 2xl:sticky 2xl:top-21">
            <p className="eyebrow">Analysis setup</p>
            <h2 className="mt-2 text-base font-semibold text-[var(--primary-text)]">Reliability configuration</h2>

            <label className="mt-5 block text-xs font-medium text-[var(--secondary-text)]">
              Scale name (optional)
              <Input
                value={reliabilityState.scaleName}
                onChange={(event) => updateReliabilityState({ scaleName: event.target.value })}
                placeholder="No scale name entered"
                className="mt-2"
              />
            </label>
            <label className="mt-4 block text-xs font-medium text-[var(--secondary-text)]">
              Reliability missing-data strategy
              <Select
                value={reliabilityState.missingDataStrategy}
                onChange={(event) => updateReliabilityState({
                  missingDataStrategy: event.target.value as ReliabilityMissingDataStrategy,
                })}
                className="mt-2"
              >
                <option value="listwise">Listwise deletion</option>
                <option value="available-case-threshold">Available-case item diagnostics</option>
              </Select>
            </label>
            <p className="mt-2 text-[0.68rem] leading-4 text-[var(--muted-text)]">Overall alpha always uses listwise-complete rows. The available-case option affects item diagnostics only. <a href="/methodology" className="text-[var(--light-blue)] underline underline-offset-2">Review methodology</a>.</p>

            <dl className="mt-5 divide-y divide-[var(--border)]">
              {[
                ['Scale name', reliabilityState.scaleName.trim() || 'Not entered'],
                ['Selected items', scoringConfiguration.items.map((item) => item.name).join(', ')],
                ['Reverse scored', reverseScoredNames.length > 0 ? reverseScoredNames.join(', ') : 'None'],
                ['Response scale', `${scoringConfiguration.minimumScore}–${scoringConfiguration.maximumScore}`],
                ['Missing code', missingCodes.length > 0 ? missingCodes.join(', ') : 'Blank / null only'],
                ['Completion threshold', `${completionThreshold}%`],
                ['Reliability strategy', strategyLabel(reliabilityState.missingDataStrategy)],
                ['Valid N for alpha', String(result.scale.validParticipantCount)],
                ['Excluded N', String(result.scale.excludedParticipantCount)],
              ].map(([label, value]) => (
                <div key={label} className="py-3 first:pt-0 last:pb-0">
                  <dt className="text-xs text-[var(--muted-text)]">{label}</dt>
                  <dd className="data-value mt-1 break-words text-xs font-semibold leading-5 text-[var(--primary-text)]">{value}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-5 rounded-xl border border-[rgba(99,250,142,0.16)] bg-[rgba(99,250,142,0.05)] p-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--success)]">
                <ShieldCheck aria-hidden="true" className="h-4 w-4" />Local deterministic calculation
              </div>
              <p className="mt-1.5 text-[0.68rem] leading-4 text-[var(--muted-text)]">No item is removed automatically, and no dataset value is changed.</p>
            </div>
          </aside>
        </div>
      )}
    </section>
  );
}
