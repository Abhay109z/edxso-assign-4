import { useState } from 'react';
import { AnalysisProgressStage } from './components/AnalysisProgressStage.tsx';
import { ExtractionStage } from './components/ExtractionStage.tsx';
import { PhraseInputStage } from './components/PhraseInputStage.tsx';
import { PipelineStepper } from './components/PipelineStepper.tsx';
import { PostsStage } from './components/PostsStage.tsx';
import { RankedResultsView } from './components/RankedResultsView.tsx';
import { ResultsExportStage } from './components/ResultsExportStage.tsx';
import { TechnicalNoteView } from './components/TechnicalNoteView.tsx';
import { BENCHMARK_PHRASE } from './data/benchmarkDataset.ts';
import type {
  AnalyzeResponse,
  DataSourceMode,
  DeduplicatedCommenter,
  DiscoverResponse,
  LinkedInPost,
  PipelineRun,
  PipelineStage,
  RankingWeights,
  RawCommentEvent,
} from './types/discovery.ts';
import {
  applyWeightsAndRank,
  buildCsvExport,
  buildJsonExport,
  deduplicateCommenters,
  DEFAULT_WEIGHTS,
  downloadTextFile,
} from './utils/pipelineUtils.ts';

type AppView = 'pipeline' | 'technical_note';

export default function App() {
  const [view, setView] = useState<AppView>('pipeline');

  // 6-Stage Pipeline State
  const [currentStage, setCurrentStage] = useState<PipelineStage>(1);
  const [maxReachedStage, setMaxReachedStage] = useState<PipelineStage>(1);
  const [phrase, setPhrase] = useState<string>(BENCHMARK_PHRASE);
  const [sourceMode, setSourceMode] = useState<DataSourceMode>('test_dataset');
  const [sourceDisclosure, setSourceDisclosure] = useState<string>('');
  const [discoveryMethod, setDiscoveryMethod] = useState<string>('');
  const [posts, setPosts] = useState<LinkedInPost[]>([]);
  const [rawCommentCount, setRawCommentCount] = useState<number>(0);
  const [deduplicatedCommenters, setDeduplicatedCommenters] = useState<DeduplicatedCommenter[]>(
    []
  );
  const [activeRun, setActiveRun] = useState<PipelineRun | null>(null);

  // Async Execution State
  const [isDiscovering, setIsDiscovering] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function runAiAnalysis(params: {
    targetPhrase: string;
    targetMode: DataSourceMode;
    targetDisclosure: string;
    targetMethod: string;
    targetPosts: LinkedInPost[];
    targetRawCount: number;
    targetCommenters: DeduplicatedCommenter[];
    weights?: RankingWeights;
  }) {
    setErrorMessage(null);
    setIsAnalyzing(true);
    setCurrentStage(4);
    setMaxReachedStage((prev) => (prev < 4 ? 4 : prev));

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phrase: params.targetPhrase,
          posts: params.targetPosts,
          commenters: params.targetCommenters,
          weights: params.weights || DEFAULT_WEIGHTS,
          discoveryMethod: params.targetMethod,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'AI analysis failed on the server.');
      }

      const analyzed = data as AnalyzeResponse;
      const newRun: PipelineRun = {
        runId: `RUN-${Date.now().toString(36).toUpperCase()}`,
        phrase: params.targetPhrase,
        sourceMode: params.targetMode,
        sourceDisclosure: params.targetDisclosure,
        createdAt: analyzed.analyzedAt || new Date().toISOString(),
        modelInfo: analyzed.modelInfo,
        posts: params.targetPosts,
        rawCommentCount: params.targetRawCount,
        deduplicatedCommenters: params.targetCommenters,
        rankedCommenters: analyzed.rankedCommenters,
        weights: analyzed.weights || DEFAULT_WEIGHTS,
      };

      setActiveRun(newRun);
      setCurrentStage(5);
      setMaxReachedStage(6);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to complete Gemini AI analysis.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  }

  async function handleStartDiscovery(params: {
    phrase: string;
    sourceMode: DataSourceMode;
    runFullPipeline: boolean;
    suppliedPosts?: LinkedInPost[];
    suppliedComments?: RawCommentEvent[];
  }) {
    setErrorMessage(null);
    setIsDiscovering(true);
    setPhrase(params.phrase);
    setSourceMode(params.sourceMode);

    try {
      const response = await fetch('/api/discover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phrase: params.phrase,
          sourceMode: params.sourceMode,
          suppliedPosts: params.suppliedPosts,
          suppliedComments: params.suppliedComments,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Failed to retrieve posts.');
      }

      const discovered = data as DiscoverResponse;
      const deduped = deduplicateCommenters(discovered.posts, discovered.rawComments);

      setSourceDisclosure(discovered.sourceDisclosure);
      setDiscoveryMethod(discovered.discoveryMethod);
      setPosts(discovered.posts);
      setRawCommentCount(discovered.rawComments.length);
      setDeduplicatedCommenters(deduped);
      setActiveRun(null);

      if (params.runFullPipeline && deduped.length > 0) {
        setMaxReachedStage(4);
        await runAiAnalysis({
          targetPhrase: discovered.phrase,
          targetMode: discovered.sourceMode,
          targetDisclosure: discovered.sourceDisclosure,
          targetMethod: discovered.discoveryMethod,
          targetPosts: discovered.posts,
          targetRawCount: discovered.rawComments.length,
          targetCommenters: deduped,
        });
      } else {
        setCurrentStage(2);
        setMaxReachedStage(deduped.length > 0 ? 3 : 2);
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Discovery request failed.');
    } finally {
      setIsDiscovering(false);
    }
  }

  function handleUpdateWeights(weights: RankingWeights) {
    if (!activeRun) return;
    const reranked = applyWeightsAndRank(activeRun.rankedCommenters, weights);
    setActiveRun({
      ...activeRun,
      weights,
      rankedCommenters: reranked,
    });
  }

  function handleExportCsv() {
    if (!activeRun) return;
    const slug = activeRun.phrase
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    downloadTextFile(
      `edxso-ranked-${slug || 'results'}.csv`,
      buildCsvExport(activeRun),
      'text/csv;charset=utf-8'
    );
  }

  function handleExportJson() {
    if (!activeRun) return;
    const slug = activeRun.phrase
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    downloadTextFile(
      `edxso-ranked-${slug || 'results'}.json`,
      buildJsonExport(activeRun),
      'application/json;charset=utf-8'
    );
  }

  function handleResetRun() {
    setView('pipeline');
    setCurrentStage(1);
    setErrorMessage(null);
  }

  return (
    <div className="min-h-screen bg-[#090A0D] text-[#F4F5F7] flex flex-col">
      {/* Clean 3-Zone Top Bar Contract */}
      <header className="h-14 border-b border-white/[0.08] bg-[#090A0D]/95 backdrop-blur sticky top-0 z-30">
        <div className="max-w-[1360px] mx-auto h-full px-6 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setView('pipeline')}
            className="text-base font-bold tracking-tight text-[#F4F5F7] font-['Plus_Jakarta_Sans'] whitespace-nowrap shrink-0 cursor-pointer"
          >
            EDXSO Discovery
          </button>

          <nav aria-label="Primary navigation" className="flex items-center gap-7 text-sm">
            <button
              type="button"
              onClick={() => setView('pipeline')}
              className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'pipeline'
                  ? 'text-[#F4F5F7] font-medium'
                  : 'text-[#8B949E] hover:text-[#F4F5F7]'
              }`}
            >
              Discovery Pipeline
            </button>
            <button
              type="button"
              onClick={() => setView('technical_note')}
              className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'technical_note'
                  ? 'text-[#F4F5F7] font-medium'
                  : 'text-[#8B949E] hover:text-[#F4F5F7]'
              }`}
            >
              Technical Note
            </button>
          </nav>

          <div className="shrink-0">
            {activeRun ? (
              <button
                type="button"
                onClick={handleExportCsv}
                className="px-3.5 py-1.5 text-xs font-semibold bg-[#F4F5F7] hover:bg-white text-[#090A0D] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Export CSV
              </button>
            ) : (
              <button
                type="button"
                onClick={handleResetRun}
                className="px-3.5 py-1.5 text-xs font-medium text-[#D1D5DB] hover:text-white border border-white/[0.12] hover:border-white/[0.24] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                New Search
              </button>
            )}
          </div>
        </div>
      </header>

      {/* 6-Stage Horizontal Pipeline Stepper */}
      {view === 'pipeline' && (
        <PipelineStepper
          currentStage={currentStage}
          maxReachedStage={maxReachedStage}
          isBusy={isDiscovering || isAnalyzing}
          onSelectStage={(stage) => {
            if ((stage === 5 || stage === 6) && !activeRun) return;
            setCurrentStage(stage);
          }}
        />
      )}

      {/* Active Workspace Viewport */}
      <main className="flex-1">
        {view === 'pipeline' ? (
          <>
            {currentStage === 1 && (
              <PhraseInputStage
                initialPhrase={phrase}
                initialMode={sourceMode}
                isLoading={isDiscovering || isAnalyzing}
                error={errorMessage}
                onStartDiscovery={handleStartDiscovery}
              />
            )}

            {currentStage === 2 && (
              <PostsStage
                phrase={phrase}
                sourceDisclosure={sourceDisclosure}
                discoveryMethod={discoveryMethod}
                posts={posts}
                onProceedToExtraction={() => {
                  setCurrentStage(3);
                  setMaxReachedStage((prev) => (prev < 3 ? 3 : prev));
                }}
              />
            )}

            {currentStage === 3 && (
              <ExtractionStage
                posts={posts}
                rawCommentCount={rawCommentCount}
                commenters={deduplicatedCommenters}
                isAnalyzing={isAnalyzing}
                error={errorMessage}
                onRunAnalysis={() =>
                  runAiAnalysis({
                    targetPhrase: phrase,
                    targetMode: sourceMode,
                    targetDisclosure: sourceDisclosure,
                    targetMethod: discoveryMethod,
                    targetPosts: posts,
                    targetRawCount: rawCommentCount,
                    targetCommenters: deduplicatedCommenters,
                  })
                }
              />
            )}

            {currentStage === 4 && (
              <AnalysisProgressStage
                phrase={phrase}
                commenterCount={deduplicatedCommenters.length}
                postCount={posts.length}
                isAnalyzing={isAnalyzing}
                error={errorMessage}
                onRetry={() =>
                  runAiAnalysis({
                    targetPhrase: phrase,
                    targetMode: sourceMode,
                    targetDisclosure: sourceDisclosure,
                    targetMethod: discoveryMethod,
                    targetPosts: posts,
                    targetRawCount: rawCommentCount,
                    targetCommenters: deduplicatedCommenters,
                  })
                }
                onBack={() => {
                  setErrorMessage(null);
                  setCurrentStage(3);
                }}
              />
            )}

            {currentStage === 5 && activeRun && (
              <RankedResultsView
                run={activeRun}
                onUpdateWeights={handleUpdateWeights}
                onProceedToResults={() => setCurrentStage(6)}
              />
            )}

            {currentStage === 6 && activeRun && (
              <ResultsExportStage
                run={activeRun}
                onExportCsv={handleExportCsv}
                onExportJson={handleExportJson}
                onBackToRanking={() => setCurrentStage(5)}
                onNewRun={handleResetRun}
              />
            )}
          </>
        ) : (
          <TechnicalNoteView />
        )}
      </main>
    </div>
  );
}
