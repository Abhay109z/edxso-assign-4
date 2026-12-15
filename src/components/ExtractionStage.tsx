import { ArrowRight, ExternalLink } from 'lucide-react';
import type { DeduplicatedCommenter, LinkedInPost } from '../types/discovery.ts';
import { isValidHttpUrl } from '../utils/pipelineUtils.ts';

interface ExtractionStageProps {
  posts: LinkedInPost[];
  rawCommentCount: number;
  commenters: DeduplicatedCommenter[];
  isAnalyzing: boolean;
  error: string | null;
  onRunAnalysis: () => void;
}

export function ExtractionStage({
  posts,
  rawCommentCount,
  commenters,
  isAnalyzing,
  error,
  onRunAnalysis,
}: ExtractionStageProps) {
  const multiPostCount = commenters.filter((c) => c.postIds.length > 1).length;
  const duplicatesMerged = Math.max(0, rawCommentCount - commenters.length);

  return (
    <div className="max-w-5xl mx-auto px-6 py-9 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-[#7C9BF5]">
            Stage 3 of 6 · Commenter Extraction &amp; De-duplication
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-[#F4F5F7]">
            Unique commenters across {posts.length} posts
          </h1>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#9CA3AF]">
            <span className="font-mono tabular-nums text-[#F4F5F7]">
              {rawCommentCount} raw comments
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-[#F4F5F7]">
              {commenters.length} unique profiles
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {duplicatesMerged} cross-post duplicates merged
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-[#7C9BF5]">
              {multiPostCount} multi-post commenters
            </span>
          </div>
        </div>

        <button
          type="button"
          disabled={commenters.length === 0 || isAnalyzing}
          onClick={onRunAnalysis}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#F4F5F7] hover:bg-white disabled:opacity-40 text-[#090A0D] text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>{isAnalyzing ? 'Analyzing with Gemini...' : 'Run AI Analysis & Ranking'}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="p-4 rounded-md bg-[#251316] border border-[#DC2626]/40 text-sm text-[#FCA5A5]"
        >
          {error}
        </div>
      )}

      <div className="bg-[#111318] border border-white/[0.08] rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/[0.08] text-xs font-medium text-[#9CA3AF] bg-[#0D0F14]">
                <th className="py-3 px-4 w-20">ID</th>
                <th className="py-3 px-4">Commenter &amp; Profile URL</th>
                <th className="py-3 px-4">Role &amp; Organisation</th>
                <th className="py-3 px-4">Location</th>
                <th className="py-3 px-4 text-right">Posts Engaged</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] text-sm">
              {commenters.map((c) => {
                const safeUrl = isValidHttpUrl(c.profileUrl) ? c.profileUrl : '';
                return (
                  <tr
                    key={c.id}
                    className="hover:bg-white/[0.02] transition-colors align-top"
                  >
                    <td className="py-3.5 px-4 font-mono text-xs text-[#6B7280] tabular-nums whitespace-nowrap">
                      {c.id}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-[#F4F5F7]">{c.name}</div>
                      {safeUrl && (
                        <a
                          href={safeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 mt-0.5 text-xs font-mono text-[#7C9BF5] hover:text-[#A5BBFA] max-w-[260px] truncate"
                        >
                          <span className="truncate">
                            {safeUrl.replace(/^https?:\/\/(www\.)?/, '')}
                          </span>
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      )}
                    </td>
                    <td className="py-3.5 px-4 max-w-md">
                      <div className="text-[#E5E7EB]">{c.currentRole}</div>
                      <div className="text-xs text-[#9CA3AF] mt-0.5">{c.organisation}</div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#9CA3AF] whitespace-nowrap">
                      {c.location}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="font-mono text-xs text-[#E5E7EB] tabular-nums">
                        {c.postIds.join(' · ')}
                      </div>
                      <div className="text-[11px] text-[#6B7280] mt-0.5 tabular-nums">
                        {c.postIds.length} {c.postIds.length === 1 ? 'post' : 'posts'}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
