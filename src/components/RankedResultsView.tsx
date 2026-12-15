import {
  ArrowRight,
  ExternalLink,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type {
  PipelineRun,
  RankedCommenter,
  RankingWeights,
  RelevanceTier,
} from '../types/discovery.ts';
import { DEFAULT_WEIGHTS, isValidHttpUrl } from '../utils/pipelineUtils.ts';

interface RankedResultsViewProps {
  run: PipelineRun;
  onUpdateWeights: (weights: RankingWeights) => void;
  onProceedToResults: () => void;
}

function tierTextColor(tier: RelevanceTier): string {
  if (tier === 'High') return 'text-[#34D399]';
  if (tier === 'Moderate') return 'text-[#EAB308]';
  return 'text-[#8B949E]';
}

function scoreBarColor(score: number): string {
  if (score >= 75) return 'bg-[#34D399]';
  if (score >= 50) return 'bg-[#EAB308]';
  return 'bg-[#6B7280]';
}

export function RankedResultsView({
  run,
  onUpdateWeights,
  onProceedToResults,
}: RankedResultsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [tierFilter, setTierFilter] = useState<'ALL' | RelevanceTier>('ALL');
  const [postFilter, setPostFilter] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'relevance' | 'embedding' | 'llm' | 'posts'>('relevance');
  const [showWeights, setShowWeights] = useState(false);
  const [selectedId, setSelectedId] = useState<string>(
    run.rankedCommenters[0]?.id ?? ''
  );

  const filteredCommenters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = run.rankedCommenters.filter((c) => {
      if (tierFilter !== 'ALL' && c.relevanceTier !== tierFilter) return false;
      if (postFilter !== 'ALL' && !c.postIds.includes(postFilter)) return false;
      if (q) {
        const haystack = [
          c.name,
          c.currentRole,
          c.organisation,
          c.location,
          c.headline,
          c.matchedTargetPersona,
          c.explanation,
          ...c.ecosystemIndicators,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'embedding') return b.embeddingScore - a.embeddingScore;
      if (sortBy === 'llm') return b.llmContextScore - a.llmContextScore;
      if (sortBy === 'posts') return b.postIds.length - a.postIds.length;
      return a.rank - b.rank;
    });
  }, [run.rankedCommenters, searchQuery, tierFilter, postFilter, sortBy]);

  const selectedProfile: RankedCommenter | undefined = useMemo(() => {
    return (
      filteredCommenters.find((c) => c.id === selectedId) ||
      filteredCommenters[0] ||
      run.rankedCommenters[0]
    );
  }, [filteredCommenters, run.rankedCommenters, selectedId]);

  const highCount = run.rankedCommenters.filter((c) => c.relevanceTier === 'High').length;
  const moderateCount = run.rankedCommenters.filter((c) => c.relevanceTier === 'Moderate').length;
  const multiPostCount = run.rankedCommenters.filter((c) => c.postIds.length > 1).length;

  const weightSum =
    run.weights.embedding + run.weights.llmContext + run.weights.engagement || 1;
  const embPct = Math.round((run.weights.embedding / weightSum) * 100);
  const llmPct = Math.round((run.weights.llmContext / weightSum) * 100);
  const engPct = Math.max(0, 100 - embPct - llmPct);

  return (
    <div className="max-w-[1360px] mx-auto px-6 py-8 space-y-6">
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-[#7C9BF5]">
            Stage 5 of 6 · Semantic Ranking &amp; Profile Inspection
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-[#F4F5F7]">
            Ranked school-ecosystem profiles for &ldquo;{run.phrase}&rdquo;
          </h1>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#9CA3AF]">
            <span>{run.modelInfo.embeddingModel}</span>
            <span aria-hidden="true">·</span>
            <span>{run.modelInfo.classificationModel}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              Weights {embPct}/{llmPct}/{engPct}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowWeights((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showWeights
                ? 'bg-[#181C24] border-white/[0.26] text-[#F4F5F7]'
                : 'bg-[#111318] border-white/[0.1] text-[#D1D5DB] hover:text-white hover:border-white/[0.2]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Ranking Weights</span>
          </button>

          <button
            type="button"
            onClick={onProceedToResults}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#F4F5F7] hover:bg-white text-[#090A0D] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Results &amp; Export</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 4-Column Flat KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-[#111318] border border-white/[0.08] rounded-lg divide-y lg:divide-y-0 lg:divide-x divide-white/[0.08]">
        <div className="p-4 space-y-1">
          <div className="text-xs text-[#9CA3AF]">Posts Analysed</div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-[#F4F5F7]">
            {run.posts.length}
          </div>
          <div className="text-xs text-[#6B7280] font-mono tabular-nums">
            {run.rawCommentCount} raw comments
          </div>
        </div>

        <div className="p-4 space-y-1">
          <div className="text-xs text-[#9CA3AF]">Unique Commenters</div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-[#F4F5F7]">
            {run.rankedCommenters.length}
          </div>
          <div className="text-xs text-[#6B7280] font-mono tabular-nums">
            {Math.max(0, run.rawCommentCount - run.rankedCommenters.length)} duplicates merged
          </div>
        </div>

        <div className="p-4 space-y-1">
          <div className="text-xs text-[#9CA3AF]">High-Relevance Matches</div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-[#34D399]">
            {highCount}
          </div>
          <div className="text-xs text-[#6B7280] font-mono tabular-nums">
            Score 75+ · {moderateCount} moderate
          </div>
        </div>

        <div className="p-4 space-y-1">
          <div className="text-xs text-[#9CA3AF]">Multi-Post Connectors</div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-[#7C9BF5]">
            {multiPostCount}
          </div>
          <div className="text-xs text-[#6B7280]">Engaged across 2+ posts</div>
        </div>
      </div>

      {/* Collapsible Live Ranking Weights Tuner */}
      {showWeights && (
        <div className="bg-[#111318] border border-white/[0.08] rounded-lg p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-medium text-[#F4F5F7]">Composite ranking weights</h2>
              <p className="text-xs text-[#9CA3AF]">
                Re-rank profiles instantaneously without re-calling Gemini.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onUpdateWeights(DEFAULT_WEIGHTS)}
              className="inline-flex items-center gap-1.5 text-xs text-[#9CA3AF] hover:text-white cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset defaults (35 / 50 / 15)</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-1">
            <label className="space-y-2 block">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#D1D5DB]">Embedding Similarity</span>
                <span className="font-mono tabular-nums text-[#F4F5F7]">{embPct}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={Math.round(run.weights.embedding * 100)}
                onChange={(e) =>
                  onUpdateWeights({
                    ...run.weights,
                    embedding: Number(e.target.value) / 100,
                  })
                }
                className="w-full accent-[#F4F5F7] cursor-pointer"
              />
            </label>

            <label className="space-y-2 block">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#D1D5DB]">LLM Contextual Fit</span>
                <span className="font-mono tabular-nums text-[#F4F5F7]">{llmPct}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={Math.round(run.weights.llmContext * 100)}
                onChange={(e) =>
                  onUpdateWeights({
                    ...run.weights,
                    llmContext: Number(e.target.value) / 100,
                  })
                }
                className="w-full accent-[#F4F5F7] cursor-pointer"
              />
            </label>

            <label className="space-y-2 block">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#D1D5DB]">Multi-Post Engagement</span>
                <span className="font-mono tabular-nums text-[#F4F5F7]">{engPct}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={Math.round(run.weights.engagement * 100)}
                onChange={(e) =>
                  onUpdateWeights({
                    ...run.weights,
                    engagement: Number(e.target.value) / 100,
                  })
                }
                className="w-full accent-[#F4F5F7] cursor-pointer"
              />
            </label>
          </div>
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter by name, role, org, location, or indicator..."
              className="w-full pl-9 pr-3 py-2 bg-[#111318] border border-white/[0.1] rounded-md text-xs text-[#F4F5F7] placeholder:text-[#6B7280] focus:border-[#7C9BF5] focus:outline-none"
            />
          </div>

          <div
            role="group"
            aria-label="Filter by relevance tier"
            className="inline-flex items-center p-0.5 bg-[#111318] border border-white/[0.08] rounded-md"
          >
            {(['ALL', 'High', 'Moderate', 'Low'] as const).map((tier) => (
              <button
                key={tier}
                type="button"
                onClick={() => setTierFilter(tier)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tierFilter === tier
                    ? 'bg-[#222630] text-[#F4F5F7]'
                    : 'text-[#9CA3AF] hover:text-[#F4F5F7]'
                }`}
              >
                {tier === 'ALL' ? 'All Tiers' : tier}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter by source post"
            value={postFilter}
            onChange={(e) => setPostFilter(e.target.value)}
            className="px-3 py-2 bg-[#111318] border border-white/[0.1] rounded-md text-xs text-[#D1D5DB] focus:border-[#7C9BF5] focus:outline-none cursor-pointer"
          >
            <option value="ALL">All {run.posts.length} Posts</option>
            {run.posts.map((p) => (
              <option key={p.id} value={p.id}>
                {p.id} · {p.authorName}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort ranked profiles"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="px-3 py-2 bg-[#111318] border border-white/[0.1] rounded-md text-xs text-[#D1D5DB] focus:border-[#7C9BF5] focus:outline-none cursor-pointer"
          >
            <option value="relevance">Sort: Composite Score</option>
            <option value="embedding">Sort: Embedding Similarity</option>
            <option value="llm">Sort: LLM Contextual Fit</option>
            <option value="posts">Sort: Posts Engaged</option>
          </select>
        </div>
      </div>

      {/* Main Split Workspace: Ranked Table + Docked Profile Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_430px] gap-6 items-start">
        <div className="bg-[#111318] border border-white/[0.08] rounded-lg overflow-hidden">
          {filteredCommenters.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <p className="text-sm font-medium text-[#E5E7EB]">
                No profiles match your active filters.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setTierFilter('ALL');
                  setPostFilter('ALL');
                  setSortBy('relevance');
                }}
                className="text-xs text-[#7C9BF5] hover:text-[#A5BBFA] cursor-pointer"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/[0.08] text-xs font-medium text-[#9CA3AF] bg-[#0D0F14]">
                    <th className="py-3 px-4 w-14">Rank</th>
                    <th className="py-3 px-4">Profile, Role &amp; Match Rationale</th>
                    <th className="py-3 px-4 hidden md:table-cell">Ecosystem Indicators</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Posts</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] text-sm">
                  {filteredCommenters.map((profile) => {
                    const isSelected = selectedProfile?.id === profile.id;
                    const safeUrl = isValidHttpUrl(profile.profileUrl) ? profile.profileUrl : '';
                    return (
                      <tr
                        key={profile.id}
                        onClick={() => setSelectedId(profile.id)}
                        className={`cursor-pointer transition-colors align-top ${
                          isSelected ? 'bg-[#181C25]' : 'hover:bg-white/[0.02]'
                        }`}
                      >
                        <td className="py-3.5 px-4 font-mono text-xs text-[#9CA3AF] tabular-nums whitespace-nowrap">
                          #{String(profile.rank).padStart(2, '0')}
                        </td>

                        <td className="py-3.5 px-4 max-w-md">
                          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                            <span className="font-medium text-[#F4F5F7]">{profile.name}</span>
                            {safeUrl && (
                              <a
                                href={safeUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="inline-flex items-center gap-1 text-[11px] font-mono text-[#7C9BF5] hover:text-[#A5BBFA]"
                              >
                                <span>LinkedIn</span>
                                <ExternalLink className="w-2.5 h-2.5" />
                              </a>
                            )}
                          </div>
                          <div className="text-xs text-[#D1D5DB] mt-0.5">{profile.currentRole}</div>
                          <div className="text-xs text-[#9CA3AF] mt-0.5">
                            <span>{profile.organisation}</span>
                            <span aria-hidden="true"> · </span>
                            <span>{profile.location}</span>
                          </div>
                          <p className="text-xs text-[#8B949E] mt-1.5 leading-relaxed line-clamp-2">
                            {profile.explanation}
                          </p>
                        </td>

                        <td className="py-3.5 px-4 hidden md:table-cell max-w-[230px]">
                          <div className="text-xs text-[#D1D5DB] leading-relaxed">
                            {profile.ecosystemIndicators.join(' · ')}
                          </div>
                          <div className="text-[11px] text-[#6B7280] mt-1">
                            Multi-school reach: {profile.multiSchoolReach}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="font-mono text-xs text-[#E5E7EB] tabular-nums">
                            {profile.postIds.join(', ')}
                          </div>
                          <div className="text-[11px] text-[#6B7280] mt-0.5 tabular-nums">
                            {profile.postIds.length}{' '}
                            {profile.postIds.length === 1 ? 'post' : 'posts'}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="font-mono text-sm font-semibold tabular-nums text-[#F4F5F7]">
                            {profile.relevanceScore}
                            <span className="text-[11px] text-[#6B7280] font-normal">/100</span>
                          </div>
                          <div
                            className={`text-[11px] font-medium mt-0.5 ${tierTextColor(
                              profile.relevanceTier
                            )}`}
                          >
                            {profile.relevanceTier}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Docked Profile Inspector */}
        {selectedProfile && (
          <aside
            aria-label="Selected profile details"
            className="bg-[#111318] border border-white/[0.08] rounded-lg divide-y divide-white/[0.08] xl:sticky xl:top-20"
          >
            <div className="p-5 space-y-2.5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-mono text-[#9CA3AF] tabular-nums">
                    Rank #{String(selectedProfile.rank).padStart(2, '0')} · {selectedProfile.id}
                  </div>
                  <h2 className="text-lg font-semibold text-[#F4F5F7] mt-0.5">
                    {selectedProfile.name}
                  </h2>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-2xl font-semibold font-mono tabular-nums text-[#F4F5F7]">
                    {selectedProfile.relevanceScore}
                  </div>
                  <div
                    className={`text-xs font-medium ${tierTextColor(
                      selectedProfile.relevanceTier
                    )}`}
                  >
                    {selectedProfile.relevanceTier} Match
                  </div>
                </div>
              </div>

              <div className="text-xs text-[#D1D5DB] leading-relaxed">
                <div>{selectedProfile.currentRole}</div>
                <div className="text-[#9CA3AF]">
                  {selectedProfile.organisation} · {selectedProfile.location}
                </div>
              </div>

              {selectedProfile.headline && (
                <p className="text-xs text-[#9CA3AF] leading-relaxed pt-1">
                  {selectedProfile.headline}
                </p>
              )}

              {isValidHttpUrl(selectedProfile.profileUrl) && (
                <a
                  href={selectedProfile.profileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 pt-1 text-xs font-mono text-[#7C9BF5] hover:text-[#A5BBFA] break-all"
                >
                  <span>{selectedProfile.profileUrl}</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                </a>
              )}
            </div>

            {/* Score Breakdown */}
            <div className="p-5 space-y-3.5">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-xs font-medium text-[#E5E7EB]">Score breakdown</h3>
                <span className="text-[11px] text-[#6B7280] truncate max-w-[230px]">
                  Anchor: {selectedProfile.matchedTargetPersona}
                </span>
              </div>

              {[
                {
                  label: `Embedding Similarity (${embPct}%)`,
                  value: selectedProfile.embeddingScore,
                },
                {
                  label: `LLM Contextual Fit (${llmPct}%)`,
                  value: selectedProfile.llmContextScore,
                },
                {
                  label: `Engagement Signal (${engPct}%)`,
                  value: selectedProfile.engagementScore,
                },
              ].map((metric) => (
                <div key={metric.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#9CA3AF]">{metric.label}</span>
                    <span className="font-mono tabular-nums text-[#E5E7EB]">
                      {metric.value}/100
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-white/[0.06] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${scoreBarColor(metric.value)}`}
                      style={{ width: `${metric.value}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* AI Explanation & Outreach Angle */}
            <div className="p-5 space-y-3.5">
              <div className="space-y-1">
                <h3 className="text-xs font-medium text-[#E5E7EB]">Why this profile matches</h3>
                <p className="text-xs text-[#D1D5DB] leading-relaxed">
                  {selectedProfile.explanation}
                </p>
              </div>

              <div className="space-y-1">
                <h3 className="text-xs font-medium text-[#E5E7EB]">School-ecosystem indicators</h3>
                <p className="text-xs text-[#9CA3AF] leading-relaxed">
                  {selectedProfile.ecosystemIndicators.join(' · ')} · Multi-school reach:{' '}
                  <span className="text-[#E5E7EB]">{selectedProfile.multiSchoolReach}</span>
                </p>
              </div>

              <div className="space-y-1">
                <h3 className="text-xs font-medium text-[#E5E7EB]">Outreach angle</h3>
                <p className="text-xs text-[#9CA3AF] leading-relaxed">
                  {selectedProfile.outreachAngle}
                </p>
              </div>
            </div>

            {/* Post-to-Commenter Traceability */}
            <div className="p-5 space-y-3">
              <h3 className="text-xs font-medium text-[#E5E7EB]">
                Post-to-commenter traceability ({selectedProfile.engagements.length}{' '}
                {selectedProfile.engagements.length === 1 ? 'engagement' : 'engagements'})
              </h3>
              <div className="divide-y divide-white/[0.06]">
                {selectedProfile.engagements.map((eng, idx) => (
                  <div
                    key={`${eng.postId}-${idx}`}
                    className="py-3 first:pt-0 last:pb-0 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono text-[#7C9BF5] tabular-nums">
                        {eng.postId}
                        <span className="font-sans text-[#9CA3AF]"> · {eng.postAuthor}</span>
                      </span>
                      <span className="font-mono text-[11px] text-[#6B7280] tabular-nums">
                        {eng.commentedAt}
                      </span>
                    </div>
                    <p className="text-xs text-[#D1D5DB] leading-relaxed">
                      &ldquo;{eng.commentText}&rdquo;
                    </p>
                    {isValidHttpUrl(eng.postUrl) && (
                      <a
                        href={eng.postUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-mono text-[#7C9BF5] hover:text-[#A5BBFA]"
                      >
                        <span>Open source post</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
