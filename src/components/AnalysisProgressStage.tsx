import { AlertCircle, Check, Loader2, RefreshCw } from 'lucide-react';

interface AnalysisProgressStageProps {
  phrase: string;
  commenterCount: number;
  postCount: number;
  isAnalyzing: boolean;
  error: string | null;
  onRetry: () => void;
  onBack: () => void;
}

export function AnalysisProgressStage({
  phrase,
  commenterCount,
  postCount,
  isAnalyzing,
  error,
  onRetry,
  onBack,
}: AnalysisProgressStageProps) {
  const steps = [
    {
      number: '01',
      title: 'Semantic Vector Embeddings (gemini-embedding-2)',
      detail: `Encoding 5 EDXSO target persona anchors and ${commenterCount} unique commenter contexts to compute cosine similarity beyond keyword matching.`,
    },
    {
      number: '02',
      title: 'Contextual Profile Classification (gemini-4-hydrogen)',
      detail: `Evaluating role authority, multi-school reach, school-ecosystem indicators, and comment context across ${postCount} posts for "${phrase}".`,
    },
    {
      number: '03',
      title: 'Composite Weighted Ranking',
      detail:
        'Combining embedding similarity (35%), LLM contextual score (50%), and cross-post engagement signal (15%) with full post traceability.',
    },
  ];

  return (
    <div className="max-w-3xl mx-auto px-6 py-12 space-y-8">
      <div className="space-y-2">
        <p className="text-xs font-medium text-[#7C9BF5]">Stage 4 of 6 · AI Analysis</p>
        <h1 className="text-2xl font-semibold tracking-tight text-[#F4F5F7]">
          {error
            ? 'AI analysis failed'
            : isAnalyzing
            ? 'Analyzing commenter relevance with Gemini'
            : 'Analysis complete'}
        </h1>
        <p className="text-sm text-[#9CA3AF]">
          {error
            ? 'The server encountered an error during embedding or contextual classification.'
            : `Scoring ${commenterCount} unique profiles from ${postCount} posts on "${phrase}".`}
        </p>
      </div>

      <div className="bg-[#111318] border border-white/[0.08] rounded-lg divide-y divide-white/[0.08]">
        {steps.map((step) => (
          <div key={step.number} className="p-5 flex items-start gap-4">
            <div className="w-6 h-6 rounded flex items-center justify-center shrink-0 mt-0.5 border border-white/[0.1] bg-[#090A0D]">
              {error ? (
                <AlertCircle className="w-3.5 h-3.5 text-[#F87171]" />
              ) : isAnalyzing ? (
                <Loader2 className="w-3.5 h-3.5 text-[#7C9BF5] animate-spin" />
              ) : (
                <Check className="w-3.5 h-3.5 text-[#34D399]" />
              )}
            </div>
            <div className="space-y-1">
              <div className="text-sm font-medium text-[#F4F5F7]">
                <span className="font-mono text-xs text-[#6B7280] mr-2 tabular-nums">
                  {step.number}
                </span>
                {step.title}
              </div>
              <p className="text-xs text-[#9CA3AF] leading-relaxed">{step.detail}</p>
            </div>
          </div>
        ))}
      </div>

      {error && (
        <div className="space-y-4">
          <div
            role="alert"
            className="p-4 rounded-md bg-[#251316] border border-[#DC2626]/40 text-sm text-[#FCA5A5]"
          >
            {error}
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#F4F5F7] hover:bg-white text-[#090A0D] text-sm font-semibold rounded-md transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Retry AI Analysis</span>
            </button>
            <button
              type="button"
              onClick={onBack}
              className="px-4 py-2 text-sm text-[#D1D5DB] hover:text-white border border-white/[0.12] rounded-md transition-colors cursor-pointer"
            >
              Back to Commenters
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
