export interface Step {
  id: string;
  title: string;
}

interface StepIndicatorProps {
  steps: Step[];
  currentStep: string;
}

export function StepIndicator({ steps, currentStep }: StepIndicatorProps) {
  return (
    <div className="flex items-center justify-between mb-10 relative">
      {/* Progress line */}
      <div className="absolute top-4 left-0 right-0 h-0.5 bg-gray-200 z-0"></div>
      
      <div className="flex items-center justify-between w-full relative z-10">
        {steps.map((step, index) => {
          const isActive = step.id === currentStep;
          const isCompleted = steps.findIndex(s => s.id === currentStep) > index;
          
          return (
            <div key={step.id} className="flex flex-col items-center relative">
              {/* Step circle */}
              <div 
                className={`w-8 h-8 rounded-full flex items-center justify-center z-10 border-2 ${
                  isCompleted 
                    ? "bg-indigo-600 border-indigo-600 text-white" 
                    : isActive 
                      ? "bg-indigo-50 border-indigo-600 text-indigo-600" 
                      : "bg-white border-gray-300 text-gray-500"
                }`}
              >
                {isCompleted ? (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
                  </svg>
                ) : (
                  <span className="font-medium">{index + 1}</span>
                )}
              </div>
              
              {/* Step title */}
              <span 
                className={`mt-2 text-center text-sm font-medium ${
                  isActive ? "text-indigo-600" : "text-gray-500"
                }`}
              >
                {step.title}
              </span>
              
              {/* Vertical separator (except for last step) */}
              {index < steps.length - 1 && (
                <div className="absolute top-4 left-full w-16 h-0.5 bg-gray-200 z-0"></div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
