import { Check } from 'lucide-react';

export interface Step {
  id: string;
  title: string;
}

interface StepIndicatorProps {
  steps: Step[];
  currentStep: string;
  onStepSelect?: (stepId: string) => void;
}

export function StepIndicator({ steps, currentStep, onStepSelect }: StepIndicatorProps) {
  const currentIndex = steps.findIndex((step) => step.id === currentStep);

  return (
    <nav aria-label="Analysis progress" className="overflow-x-auto">
      <ol className="flex min-w-max items-center gap-1 rounded-xl border border-[var(--border)] bg-[rgba(7,16,28,0.55)] p-1">
        {steps.map((step, index) => {
          const isActive = step.id === currentStep;
          const isCompleted = currentIndex > index;
          const isAvailable = index <= currentIndex;

          return (
            <li key={step.id}>
              <button
                type="button"
                onClick={() => isAvailable && onStepSelect?.(step.id)}
                disabled={!isAvailable || !onStepSelect}
                aria-current={isActive ? 'step' : undefined}
                className={`flex h-9 items-center gap-2 rounded-lg px-3 text-xs font-semibold transition-colors ${
                  isActive
                    ? 'bg-[var(--elevated-surface)] text-[var(--primary-text)] shadow-sm'
                    : isCompleted
                      ? 'text-[var(--secondary-text)] hover:bg-[var(--main-surface)] hover:text-[var(--primary-text)]'
                      : 'text-[var(--muted-text)]'
                }`}
              >
                <span className={`flex h-5 w-5 items-center justify-center rounded-md border text-[0.65rem] ${
                  isActive
                    ? 'border-[var(--primary-blue)] bg-[var(--primary-blue)] text-white'
                    : isCompleted
                      ? 'border-[rgba(99,250,142,0.3)] bg-[rgba(99,250,142,0.08)] text-[var(--success)]'
                      : 'border-[var(--border)]'
                }`}>
                  {isCompleted ? <Check aria-hidden="true" className="h-3 w-3" /> : index + 1}
                </span>
                <span>{step.title}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
