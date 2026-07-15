'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  BarChart3,
  CircleHelp,
  ClipboardCheck,
  Database,
  Download,
  FilePlus2,
  FileSpreadsheet,
  Menu,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  X,
  type LucideIcon,
} from 'lucide-react';
import { StepIndicator } from '@/components/ui/step-indicator';
import { Button } from '@/components/ui/button';
import { UploadScreen } from '@/components/upload/upload-screen';
import { DatasetPreview } from '@/components/dataset/dataset-preview';
import { VariableConfiguration } from '@/components/variables/variable-configuration';
import { QuestionnaireScoring } from '@/components/scoring/questionnaire-scoring';
import { ReliabilityAnalysis } from '@/components/reliability/reliability-analysis';
import {
  createVariableConfigurations,
  refreshVariableStatistics,
} from '@/lib/data-detection';
import { Steps } from '@/types/steps';
import { createDefaultScoringState } from '@/types/scoring';
import { createDefaultReliabilityState } from '@/types/reliability';
import { validateScaleRange } from '@/lib/scoring';
import type { ReliabilityConfigurationState } from '@/types/reliability';
import type { QuestionnaireScoringState } from '@/types/scoring';
import type { VariableConfig } from '@/types/variables';

type ScoringSectionRequest = {
  section: 'items' | 'preview' | 'export';
  nonce: number;
};

type NavigationItem = {
  label: string;
  icon: LucideIcon;
  target: 'new' | 'dataset' | 'variables' | 'scoring' | 'reliability' | 'results' | 'export' | 'help';
  badge?: string;
};

const steps = [
  { id: Steps.Upload, title: 'Upload data' },
  { id: Steps.Review, title: 'Review dataset' },
  { id: Steps.Configure, title: 'Configure variables' },
  { id: Steps.Prepare, title: 'Prepare analysis' },
];

const navigationItems: NavigationItem[] = [
  { label: 'New analysis', icon: FilePlus2, target: 'new' },
  { label: 'Dataset', icon: Database, target: 'dataset' },
  { label: 'Variables', icon: SlidersHorizontal, target: 'variables' },
  { label: 'Questionnaire scoring', icon: ClipboardCheck, target: 'scoring' },
  { label: 'Reliability', icon: BarChart3, target: 'reliability' },
  { label: 'Results', icon: FileSpreadsheet, target: 'results' },
  { label: 'Export', icon: Download, target: 'export' },
  { label: 'Help', icon: CircleHelp, target: 'help' },
];

export default function Workspace() {
  const [currentStep, setCurrentStep] = useState<Steps>(Steps.Upload);
  const [fileData, setFileData] = useState<File | null>(null);
  const [parsedData, setParsedData] = useState<unknown[][] | null>(null);
  const [columnHeaders, setColumnHeaders] = useState<string[]>([]);
  const [selectedSheet, setSelectedSheet] = useState<string>('');
  const [variableConfigurations, setVariableConfigurations] = useState<VariableConfig[]>([]);
  const [initialVariableConfigurations, setInitialVariableConfigurations] = useState<VariableConfig[]>([]);
  const [scoringState, setScoringState] = useState<QuestionnaireScoringState>(
    createDefaultScoringState
  );
  const [reliabilityState, setReliabilityState] = useState<ReliabilityConfigurationState>(
    createDefaultReliabilityState
  );
  const [mobileNavigationOpen, setMobileNavigationOpen] = useState(false);
  const [activeArea, setActiveArea] = useState<NavigationItem['target']>('new');
  const [scoringSectionRequest, setScoringSectionRequest] = useState<ScoringSectionRequest>();

  const handleFileUpload = (file: File, data: unknown[][], headers: string[], sheets?: string[]) => {
    const configurations = createVariableConfigurations(data, headers);

    setFileData(file);
    setParsedData(data);
    setColumnHeaders(headers);
    setVariableConfigurations(configurations);
    setInitialVariableConfigurations(configurations);
    setScoringState(createDefaultScoringState());
    setReliabilityState(createDefaultReliabilityState());
    setSelectedSheet(sheets && sheets.length > 0 ? sheets[0] : '');
    setCurrentStep(Steps.Review);
    setActiveArea('dataset');
  };

  const handleVariableConfigurationsChange = (configurations: VariableConfig[]) => {
    const updatedConfigurations = parsedData
      ? refreshVariableStatistics(parsedData, configurations)
      : configurations;
    const eligibleItemIds = new Set(
      updatedConfigurations
        .filter((configuration) => (
          !configuration.isExcluded
          && (configuration.selectedType === 'scale' || configuration.selectedType === 'ordinal')
        ))
        .map((configuration) => configuration.id)
    );

    setVariableConfigurations(updatedConfigurations);
    setScoringState((current) => ({
      ...current,
      selectedItemIds: current.selectedItemIds.filter((itemId) => eligibleItemIds.has(itemId)),
      reverseScoredItemIds: current.reverseScoredItemIds.filter((itemId) => eligibleItemIds.has(itemId)),
      subscales: current.subscales.map((subscale) => ({
        ...subscale,
        itemIds: subscale.itemIds.filter((itemId) => eligibleItemIds.has(itemId)),
      })),
    }));
  };

  const handleResetVariableConfigurations = () => {
    setVariableConfigurations(initialVariableConfigurations);
    setScoringState(createDefaultScoringState());
    setReliabilityState(createDefaultReliabilityState());
  };

  const moveToStep = (step: Steps) => {
    setCurrentStep(step);
    setActiveArea(
      step === Steps.Upload
        ? 'new'
        : step === Steps.Review
          ? 'dataset'
          : step === Steps.Configure
            ? 'variables'
            : 'scoring'
    );
  };

  const handleNext = () => {
    if (currentStep === Steps.Review) moveToStep(Steps.Configure);
    if (currentStep === Steps.Configure) moveToStep(Steps.Prepare);
  };

  const handleBack = () => {
    if (currentStep === Steps.Review) moveToStep(Steps.Upload);
    if (currentStep === Steps.Configure) moveToStep(Steps.Review);
    if (currentStep === Steps.Prepare) moveToStep(Steps.Configure);
  };

  const handleReset = () => {
    setFileData(null);
    setParsedData(null);
    setColumnHeaders([]);
    setSelectedSheet('');
    setVariableConfigurations([]);
    setInitialVariableConfigurations([]);
    setScoringState(createDefaultScoringState());
    setReliabilityState(createDefaultReliabilityState());
    setScoringSectionRequest(undefined);
    setCurrentStep(Steps.Upload);
    setActiveArea('new');
  };

  const requestScoringSection = (section: ScoringSectionRequest['section']) => {
    setScoringSectionRequest((current) => ({ section, nonce: (current?.nonce ?? 0) + 1 }));
  };

  const reliabilityIsReady = Boolean(
    parsedData
    && scoringState.selectedItemIds.length > 0
    && validateScaleRange(scoringState.minimumScore, scoringState.maximumScore)
  );

  const handleNavigation = (target: NavigationItem['target']) => {
    setMobileNavigationOpen(false);

    if (target === 'new') {
      handleReset();
      return;
    }
    if (target === 'help') {
      window.location.assign('/help');
      return;
    }
    if (!parsedData) return;

    if (target === 'dataset') moveToStep(Steps.Review);
    if (target === 'variables') moveToStep(Steps.Configure);
    if (target === 'reliability' && reliabilityIsReady) {
      setCurrentStep(Steps.Prepare);
      setActiveArea('reliability');
    }
    if (target === 'scoring' || target === 'results' || target === 'export') {
      setCurrentStep(Steps.Prepare);
      setActiveArea(target);
      requestScoringSection(target === 'results' ? 'preview' : target === 'export' ? 'export' : 'items');
    }
  };

  const handleStepSelect = (stepId: string) => {
    const step = stepId as Steps;
    if (step === Steps.Upload || parsedData) moveToStep(step);
  };

  const currentTitle = activeArea === 'reliability'
    ? 'Reliability analysis'
    : steps.find((step) => step.id === currentStep)?.title ?? 'Workspace';

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-18 items-center gap-3 border-b border-[var(--border)] px-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--primary-blue)] shadow-[0_10px_24px_rgba(34,52,255,0.24)]">
          <Sparkles aria-hidden="true" className="h-4 w-4 text-white" />
        </div>
        <div>
          <p className="text-base font-semibold tracking-[-0.03em] text-[var(--primary-text)]">PsyStat</p>
          <p className="text-[0.65rem] font-medium uppercase tracking-[0.12em] text-[var(--light-blue)]">Private Beta</p>
        </div>
      </div>

      <nav aria-label="Workspace" className="flex-1 space-y-1 overflow-y-auto px-3 py-5">
        {navigationItems.map((item) => {
          const Icon = item.icon;
          const requiresDataset = !['new', 'help'].includes(item.target);
          const isDisabled = (item.target === 'reliability' && !reliabilityIsReady)
            || (requiresDataset && !parsedData);
          const isActive = activeArea === item.target;

          return (
            <button
              key={item.target}
              type="button"
              onClick={() => handleNavigation(item.target)}
              disabled={isDisabled}
              aria-current={isActive ? 'page' : undefined}
              className={`group flex min-h-10 w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm transition-colors ${
                isActive
                  ? 'bg-[var(--elevated-surface)] text-[var(--primary-text)]'
                  : 'text-[var(--secondary-text)] hover:bg-[rgba(22,36,58,0.65)] hover:text-[var(--primary-text)] disabled:cursor-not-allowed disabled:opacity-45'
              }`}
            >
              <Icon aria-hidden="true" className={`h-4 w-4 shrink-0 ${isActive ? 'text-[var(--light-blue)]' : ''}`} />
              <span className="min-w-0 flex-1 truncate">{item.label}</span>
              {item.badge && (
                <span className="rounded-full border border-[var(--border)] px-1.5 py-0.5 text-[0.56rem] font-semibold uppercase tracking-wide text-[var(--muted-text)]">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="border-t border-[var(--border)] p-4">
        <div className="rounded-xl border border-[rgba(99,250,142,0.16)] bg-[rgba(99,250,142,0.05)] p-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--success)]">
            <ShieldCheck aria-hidden="true" className="h-4 w-4" />
            Processed locally
          </div>
          <p className="mt-1.5 text-[0.68rem] leading-4 text-[var(--muted-text)]">Your dataset never leaves this browser.</p>
        </div>
        <div className="mt-3 flex flex-wrap gap-x-3 gap-y-2">
          <Link href="/privacy" className="text-[0.68rem] text-[var(--secondary-text)] hover:text-[var(--light-blue)]">Privacy</Link>
          <Link href="/methodology" className="text-[0.68rem] text-[var(--secondary-text)] hover:text-[var(--light-blue)]">Methodology</Link>
          <Link href="/limitations" className="text-[0.68rem] text-[var(--secondary-text)] hover:text-[var(--light-blue)]">Limitations</Link>
          <Link href="/beta-feedback" className="text-[0.68rem] text-[var(--secondary-text)] hover:text-[var(--light-blue)]">Feedback</Link>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[var(--app-background)] text-[var(--primary-text)]">
      <aside aria-label="Desktop workspace navigation" className="fixed inset-y-0 left-0 z-30 hidden w-60 border-r border-[var(--border)] bg-[var(--sidebar-background)] lg:block">
        {sidebar}
      </aside>

      {mobileNavigationOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            className="absolute inset-0 bg-black/65 backdrop-blur-sm"
            onClick={() => setMobileNavigationOpen(false)}
          />
          <aside aria-label="Mobile workspace navigation" className="relative h-full w-[min(19rem,88vw)] border-r border-[var(--border)] bg-[var(--sidebar-background)] shadow-2xl">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Close navigation"
              onClick={() => setMobileNavigationOpen(false)}
              className="absolute right-3 top-3 z-10"
            >
              <X aria-hidden="true" className="h-4 w-4" />
            </Button>
            {sidebar}
          </aside>
        </div>
      )}

      <div className="lg:pl-60">
        <header className="sticky top-0 z-20 border-b border-[var(--border)] bg-[rgba(7,16,28,0.88)] backdrop-blur-xl">
          <div className="flex min-h-16 items-center gap-3 px-4 sm:px-6 xl:px-8">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Open navigation"
              onClick={() => setMobileNavigationOpen(true)}
              className="lg:hidden"
            >
              <Menu aria-hidden="true" className="h-5 w-5" />
            </Button>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-[var(--primary-text)]">{currentTitle}</p>
              <p className="truncate text-xs text-[var(--muted-text)]">{fileData?.name ?? 'Untitled analysis'}</p>
            </div>
            <div className="hidden items-center gap-2 sm:flex">
              <span className="status-badge">
                <span className={`h-1.5 w-1.5 rounded-full ${parsedData ? 'bg-[var(--success)]' : 'bg-[var(--muted-text)]'}`} />
                {parsedData ? `${parsedData.length} rows ready` : 'No dataset'}
              </span>
              <span className="status-badge hidden xl:inline-flex">
                <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5 text-[var(--success)]" />
                Processed locally
              </span>
            </div>
            <Button type="button" variant="ghost" size="sm" onClick={handleReset}>
              <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Reset analysis</span>
            </Button>
            <Button type="button" variant="ghost" size="icon" aria-label="Help" onClick={() => handleNavigation('help')}>
              <CircleHelp aria-hidden="true" className="h-4 w-4" />
            </Button>
          </div>
        </header>

        <main className="px-4 py-5 sm:px-6 sm:py-7 xl:px-8">
          <div className="mx-auto max-w-[96rem]">
            <StepIndicator steps={steps} currentStep={currentStep} onStepSelect={handleStepSelect} />

            <div className="mt-5">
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
                  onConfigurationsChange={handleVariableConfigurationsChange}
                  onResetChanges={handleResetVariableConfigurations}
                  onBack={handleBack}
                  onNext={handleNext}
                  onReset={handleReset}
                />
              )}

              {currentStep === Steps.Prepare && parsedData && activeArea !== 'reliability' && (
                <QuestionnaireScoring
                  key={scoringSectionRequest?.nonce ?? 0}
                  data={parsedData}
                  headers={columnHeaders}
                  configurations={variableConfigurations}
                  scoringState={scoringState}
                  onScoringStateChange={setScoringState}
                  onBack={handleBack}
                  onReset={handleReset}
                  fileName={fileData?.name || 'psystat_dataset'}
                  initialSection={scoringSectionRequest?.section}
                />
              )}

              {currentStep === Steps.Prepare && parsedData && activeArea === 'reliability' && (
                <ReliabilityAnalysis
                  data={parsedData}
                  headers={columnHeaders}
                  configurations={variableConfigurations}
                  scoringState={scoringState}
                  reliabilityState={reliabilityState}
                  onReliabilityStateChange={setReliabilityState}
                  onBackToScoring={() => handleNavigation('scoring')}
                  fileName={fileData?.name || 'psystat_dataset'}
                />
              )}
            </div>

            <aside className="mt-5 rounded-xl border border-[rgba(251,191,36,0.22)] bg-[rgba(251,191,36,0.05)] px-4 py-3 text-xs leading-5 text-[var(--secondary-text)]">
              <strong className="text-[var(--warning)]">Private beta:</strong> PsyStat is currently in private beta. Verify results before using them in submitted academic work.
            </aside>

            <section id="workspace-help" className="mt-5 flex flex-col gap-3 rounded-2xl border border-[var(--border)] bg-[rgba(17,28,46,0.55)] p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <ShieldCheck aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[var(--success)]" />
                <div>
                  <p className="text-sm font-medium text-[var(--primary-text)]">Private by design</p>
                  <p className="mt-0.5 text-xs leading-5 text-[var(--secondary-text)]">Files are parsed and scored locally. Nothing is uploaded to PsyStat.</p>
                </div>
              </div>
              <Link href="/help" className="text-xs font-semibold text-[var(--light-blue)]">Open the guided tutorial</Link>
            </section>
          </div>
        </main>
      </div>
    </div>
  );
}
