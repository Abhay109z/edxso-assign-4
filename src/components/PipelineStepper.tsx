import { Check } from 'lucide-react';
import type { PipelineStage } from '../types/discovery.ts';

interface PipelineStepperProps {
  currentStage: PipelineStage;
  maxReachedStage: PipelineStage;
  isBusy: boolean;
  onSelectStage: (stage: PipelineStage) => void;
}

const STAGES: Array<{ id: PipelineStage; label: string }> = [
  { id: 1, label: 'Phrase Input' },
  { id: 2, label: 'Post Discovery' },
  { id: 3, label: 'Commenter Extraction' },
  { id: 4, label: 'AI Analysis' },
  { id: 5, label: 'Ranking' },
  { id: 6, label: 'Results' },
];

export function PipelineStepper({
  currentStage,
  maxReachedStage,
  isBusy,
  onSelectStage,
}: PipelineStepperProps) {
  return (
    <nav
      aria-label="Discovery pipeline stages"
      className="border-b border-white/[0.08] bg-[#0D0F14]"
    >
      <div className="max-w-[1360px] mx-auto">
        <ol className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-y sm:divide-y-0 sm:divide-x divide-white/[0.06]">
          {STAGES.map((stage) => {
            const isCurrent = currentStage === stage.id;
            const isCompleted =
              stage.id < currentStage || (stage.id <= maxReachedStage && !isCurrent);
            const isClickable = !isBusy && stage.id <= maxReachedStage && stage.id !== 4;

            return (
              <li key={stage.id}>
                <button
                  type="button"
                  disabled={!isClickable}
                  onClick={() => isClickable && onSelectStage(stage.id)}
                  className={`w-full flex items-center gap-2.5 px-4 py-3 text-left transition-colors duration-150 ${
                    isCurrent
                      ? 'bg-[#151821] text-[#F4F5F7]'
                      : isClickable
                      ? 'text-[#A1A8B3] hover:text-[#F4F5F7] hover:bg-white/[0.025] cursor-pointer'
                      : 'text-[#525866] cursor-default'
                  }`}
                >
                  <span
                    className={`flex items-center justify-center w-5 h-5 rounded text-[11px] font-mono tabular-nums shrink-0 border ${
                      isCurrent
                        ? 'bg-[#F4F5F7] border-[#F4F5F7] text-[#090A0D] font-semibold'
                        : isCompleted
                        ? 'bg-[#181C24] border-white/[0.16] text-[#D1D5DB]'
                        : 'border-white/[0.08] text-[#525866]'
                    }`}
                  >
                    {isCompleted && !isCurrent ? (
                      <Check className="w-3 h-3" strokeWidth={2.5} />
                    ) : (
                      stage.id
                    )}
                  </span>
                  <span className="text-xs font-medium whitespace-nowrap truncate">
                    {stage.label}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </nav>
  );
}
