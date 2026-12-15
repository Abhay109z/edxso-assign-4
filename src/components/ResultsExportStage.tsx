import { Check, Copy, Download, ExternalLink } from 'lucide-react';
import { useState } from 'react';
import type { PipelineRun } from '../types/discovery.ts';
import { isValidHttpUrl } from '../utils/pipelineUtils.ts';

interface ResultsExportStageProps {
  run: PipelineRun;
  onExportCsv: () => void;
  onExportJson: () => void;
  onBackToRanking: () => void;
  onNewRun: () => void;
}

export function ResultsExportStage({
  run,
  onExportCsv,
  onExportJson,
  onBackToRanking,
  onNewRun,
}: ResultsExportStageProps) {
  const [copied, setCopied] = useState(false);

  function buildSummaryMarkdown(): string {
    const postLines = run.posts
      .map((p) => `- ${p.id} (${p.publishedDate}) ${p.authorName}: ${p.url}`)
      .join('\n');
    const profileLines = run.rankedCommenters
      .map(
        (c) =>
          `${c.rank}. ${c.name} [${c.relevanceScore}/100 · ${c.relevanceTier}] — ${c.currentRole}, ${c.organisation} | Posts: ${c.postIds.join(', ')} | ${c.profileUrl}`
      )
      .join('\n');

    return [
      `# EDXSO Discovery Results: "${run.phrase}"`,
      `Source: ${run.sourceDisclosure}`,
      `Models: ${run.modelInfo.embeddingModel} + ${run.modelInfo.classificationModel}`,
      '',
      `## Discovered Posts (${run.posts.length})`,
      postLines,
      '',
      `## Ranked Commenter Profiles (${run.rankedCommenters.length})`,
      profileLines,
    ].join('\n');
  }

  async function handleCopySummary() {
    try {
      await navigator.clipboard.writeText(buildSummaryMarkdown());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable in restricted context
    }
  }

  return (
    <div className="max-w-5xl mx-auto px-6 py-9 space-y-8">
      {/* Header & Export Actions */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-[#7C9BF5]">
            Stage 6 of 6 · Final Results &amp; Export
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-[#F4F5F7]">
            Deliverable output for &ldquo;{run.phrase}&rdquo;
          </h1>
          <p className="text-xs text-[#9CA3AF]">
            {run.posts.length} post links followed by {run.rankedCommenters.length} ranked
            commenter profile links with full post-to-commenter traceability.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleCopySummary}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#111318] hover:bg-[#181C24] text-[#D1D5DB] border border-white/[0.12] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-[#34D399]" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied Summary' : 'Copy Summary'}</span>
          </button>

          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#111318] hover:bg-[#181C24] text-[#F4F5F7] border border-white/[0.12] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={onExportJson}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#F4F5F7] hover:bg-white text-[#090A0D] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export JSON</span>
          </button>
        </div>
      </div>

      {/* Disclosure Banner */}
      <div className="p-4 rounded-md bg-[#111318] border border-white/[0.08] text-xs text-[#A1A8B3] leading-relaxed">
        <span className="font-medium text-[#F4F5F7]">Provenance: </span>
        {run.sourceDisclosure}
      </div>

      {/* Section 1: 5 Discovered Post Links */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-[#F4F5F7]">
          01. Discovered LinkedIn Post Links ({run.posts.length})
        </h2>
        <div className="bg-[#111318] border border-white/[0.08] rounded-lg divide-y divide-white/[0.06]">
          {run.posts.map((post) => (
            <div
              key={post.id}
              className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
            >
              <div className="min-w-0 space-y-0.5">
                <div className="text-[#F4F5F7] font-medium">
                  <span className="font-mono text-[#7C9BF5] mr-2 tabular-nums">{post.id}</span>
                  {post.authorName}
                  <span className="text-[#6B7280] font-normal"> · {post.publishedDate}</span>
                </div>
                {isValidHttpUrl(post.url) && (
                  <a
                    href={post.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-[#9CA3AF] hover:text-[#F4F5F7] truncate max-w-full"
                  >
                    <span className="truncate">{post.url}</span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                )}
              </div>
              <span className="font-mono text-[#9CA3AF] tabular-nums shrink-0">
                {post.commentCount} comments
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Section 2: Ranked Commenter Profile Links with Traceability */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-[#F4F5F7]">
          02. Ranked Commenter Profile Links ({run.rankedCommenters.length})
        </h2>
        <div className="bg-[#111318] border border-white/[0.08] rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-white/[0.08] text-[#9CA3AF] bg-[#0D0F14]">
                  <th className="py-3 px-4 w-14">Rank</th>
                  <th className="py-3 px-4">Name &amp; Profile Link</th>
                  <th className="py-3 px-4">Role &amp; Organisation</th>
                  <th className="py-3 px-4">Traceable Posts</th>
                  <th className="py-3 px-4 text-right">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {run.rankedCommenters.map((c) => (
                  <tr key={c.id} className="hover:bg-white/[0.02] align-top">
                    <td className="py-3 px-4 font-mono text-[#9CA3AF] tabular-nums">
                      #{String(c.rank).padStart(2, '0')}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-[#F4F5F7]">{c.name}</div>
                      {isValidHttpUrl(c.profileUrl) && (
                        <a
                          href={c.profileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 mt-0.5 font-mono text-[#7C9BF5] hover:text-[#A5BBFA] max-w-[270px] truncate"
                        >
                          <span className="truncate">
                            {c.profileUrl.replace(/^https?:\/\/(www\.)?/, '')}
                          </span>
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-[#E5E7EB]">{c.currentRole}</div>
                      <div className="text-[#9CA3AF] mt-0.5">{c.organisation}</div>
                    </td>
                    <td className="py-3 px-4 font-mono text-[#D1D5DB] tabular-nums whitespace-nowrap">
                      {c.postIds.join(', ')}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                      <span className="text-[#F4F5F7] font-semibold">{c.relevanceScore}</span>
                      <span className="text-[#6B7280]"> · {c.relevanceTier}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Bottom Navigation */}
      <div className="flex items-center justify-between pt-2 border-t border-white/[0.08]">
        <button
          type="button"
          onClick={onBackToRanking}
          className="text-xs font-medium text-[#9CA3AF] hover:text-white cursor-pointer"
        >
          Back to Interactive Ranking &amp; Inspector
        </button>
        <button
          type="button"
          onClick={onNewRun}
          className="text-xs font-medium text-[#7C9BF5] hover:text-[#A5BBFA] cursor-pointer"
        >
          Start a New Discovery Run
        </button>
      </div>
    </div>
  );
}
