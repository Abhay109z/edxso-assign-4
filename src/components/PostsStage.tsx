import { ArrowRight, ExternalLink } from 'lucide-react';
import type { LinkedInPost } from '../types/discovery.ts';
import { isValidHttpUrl } from '../utils/pipelineUtils.ts';

interface PostsStageProps {
  phrase: string;
  sourceDisclosure: string;
  discoveryMethod: string;
  posts: LinkedInPost[];
  onProceedToExtraction: () => void;
}

export function PostsStage({
  phrase,
  sourceDisclosure,
  discoveryMethod,
  posts,
  onProceedToExtraction,
}: PostsStageProps) {
  return (
    <div className="max-w-5xl mx-auto px-6 py-9 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-[#7C9BF5]">Stage 2 of 6 · Post Discovery</p>
          <h1 className="text-2xl font-semibold tracking-tight text-[#F4F5F7]">
            Discovered posts for &ldquo;{phrase}&rdquo;
          </h1>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#9CA3AF]">
            <span className="font-mono tabular-nums text-[#F4F5F7]">{posts.length} posts</span>
            <span aria-hidden="true">·</span>
            <span>{discoveryMethod}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={onProceedToExtraction}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#F4F5F7] hover:bg-white text-[#090A0D] text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>Continue to Commenter Extraction</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      <div className="p-4 rounded-md bg-[#111318] border border-white/[0.08] text-xs text-[#A1A8B3] leading-relaxed">
        <span className="font-medium text-[#F4F5F7]">Source disclosure: </span>
        {sourceDisclosure}
      </div>

      <div className="bg-[#111318] border border-white/[0.08] rounded-lg divide-y divide-white/[0.08]">
        {posts.map((post) => {
          const safeUrl = isValidHttpUrl(post.url) ? post.url : '';
          return (
            <article
              key={post.id}
              className="p-5 hover:bg-white/[0.02] transition-colors space-y-2.5"
            >
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
                <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                  <span className="font-mono text-xs text-[#7C9BF5] tabular-nums">{post.id}</span>
                  <h2 className="text-sm font-semibold text-[#F4F5F7]">{post.authorName}</h2>
                  <span className="text-xs text-[#9CA3AF]">{post.authorHeadline}</span>
                </div>

                <div className="flex items-center gap-2.5 text-xs text-[#9CA3AF] shrink-0">
                  <span className="font-mono tabular-nums">{post.publishedDate}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-[#E5E7EB]">
                    {post.commentCount} {post.commentCount === 1 ? 'comment' : 'comments'}
                  </span>
                </div>
              </div>

              <p className="text-sm text-[#D1D5DB] leading-relaxed">
                &ldquo;{post.snippet}&rdquo;
              </p>

              {safeUrl && (
                <div className="pt-0.5 text-xs flex items-center gap-2">
                  <a
                    href={safeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-mono text-[#7C9BF5] hover:text-[#A5BBFA] truncate max-w-2xl"
                  >
                    <span className="truncate">{safeUrl}</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  </a>
                  {post.sourceType === 'labelled_test_dataset' && (
                    <span className="text-[#6B7280] whitespace-nowrap shrink-0">
                      · Test Fixture
                    </span>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
