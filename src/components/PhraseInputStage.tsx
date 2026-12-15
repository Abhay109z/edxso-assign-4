import { ArrowRight, Download, Search, Upload } from 'lucide-react';
import { useState } from 'react';
import { BENCHMARK_PHRASE } from '../data/benchmarkDataset.ts';
import type { DataSourceMode, LinkedInPost, RawCommentEvent } from '../types/discovery.ts';
import {
  downloadTextFile,
  isValidHttpUrl,
  parseSuppliedCommenters,
} from '../utils/pipelineUtils.ts';

interface PhraseInputStageProps {
  initialPhrase: string;
  initialMode: DataSourceMode;
  isLoading: boolean;
  error: string | null;
  onStartDiscovery: (params: {
    phrase: string;
    sourceMode: DataSourceMode;
    runFullPipeline: boolean;
    suppliedPosts?: LinkedInPost[];
    suppliedComments?: RawCommentEvent[];
  }) => void;
}

const SAMPLE_SUPPLIED_POSTS = `https://www.linkedin.com/posts/example-school-advisor_k12-b2b-sales-1 | Rajesh Mehta | K-12 School Advisory Partner | 2026-12-08 | Why private school trustees prioritise teacher adoption over software feature lists in K12 B2B Sales.
https://www.linkedin.com/posts/example-school-owner_k12-b2b-sales-2 | Dr. Nandini Iyer | Managing Trustee, 6 K-12 Campuses | 2026-12-05 | Annual school procurement windows close before February—how B2B partners can build multi-year trust.
https://www.linkedin.com/posts/example-principal-forum_k12-b2b-sales-3 | Sameer Gokhale | Convener, Western School Heads Forum | 2026-12-02 | Warm introductions from former principals outperform cold EdTech demos every single season.
https://www.linkedin.com/posts/example-school-director_k12-b2b-sales-4 | Vandana Kulkarni | Group Academic Director (8 Schools) | 2026-11-28 | What school boards actually review before renewing multi-campus curriculum and ERP contracts.
https://www.linkedin.com/posts/example-channel-lead_k12-b2b-sales-5 | Vivek Tandon | Institutional K-12 Channel Partner | 2026-11-23 | Navigating K12 B2B Sales through regional private school federations and trust secretaries.`;

const SAMPLE_SUPPLIED_COMMENTS = `postId,name,profileUrl,role,organisation,location,headline,commentText
POST-01,Arvind Krishnan,https://www.linkedin.com/in/example-arvind-krishnan,Former Principal & K-12 Consultant,Krishnan School Advisory (11 Schools),Chennai,Former CBSE Principal advising 11 school boards on academic transformation,"Trustees always ask how a vendor supports faculty after launch."
POST-01,Sneha Kapoor,https://www.linkedin.com/in/example-sneha-kapoor,Enterprise BDR,FinCloud SaaS,Mumbai,Outbound SaaS Sales Specialist,"Great B2B sales advice! Cold outreach works best with clear ROI."
POST-02,Arvind Krishnan,https://www.linkedin.com/in/example-arvind-krishnan,Former Principal & K-12 Consultant,Krishnan School Advisory (11 Schools),Chennai,Former CBSE Principal advising 11 school boards on academic transformation,"Starting pilot discussions in August is critical for multi-campus groups."
POST-03,Prakash Kulkarni,https://www.linkedin.com/in/example-prakash-kulkarni,Founder & Convener,Western Schools Leadership Forum,Pune,Connecting 140+ school directors and owners across Maharashtra,"Peer references across school federations decide 80% of renewals."
POST-04,Dr. Rekha Sundaram,https://www.linkedin.com/in/example-rekha-sundaram,Managing Trustee,Bharati Vidya Peeth (9 K-12 Schools),Bengaluru,Managing Trustee & Education Governance Advisor across 9 CBSE/ICSE campuses,"We shortlist vendors only after quarterly teacher adoption metrics are proven."
POST-05,Prakash Kulkarni,https://www.linkedin.com/in/example-prakash-kulkarni,Founder & Convener,Western Schools Leadership Forum,Pune,Connecting 140+ school directors and owners across Maharashtra,"Trust secretaries compare vendor track records openly at our annual conclave."`;

export function PhraseInputStage({
  initialPhrase,
  initialMode,
  isLoading,
  error,
  onStartDiscovery,
}: PhraseInputStageProps) {
  const [phrase, setPhrase] = useState(initialPhrase || BENCHMARK_PHRASE);
  const [sourceMode, setSourceMode] = useState<DataSourceMode>(initialMode);
  const [suppliedPostsText, setSuppliedPostsText] = useState(SAMPLE_SUPPLIED_POSTS);
  const [suppliedCommentsText, setSuppliedCommentsText] = useState(SAMPLE_SUPPLIED_COMMENTS);
  const [localError, setLocalError] = useState<string | null>(null);

  function parseSuppliedPostsInput(text: string): LinkedInPost[] {
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const posts: LinkedInPost[] = [];
    for (const line of lines) {
      if (posts.length >= 10) break;
      const parts = line.split('|').map((p) => p.trim());
      const url = parts[0] || '';
      if (!isValidHttpUrl(url)) continue;
      posts.push({
        id: `POST-${String(posts.length + 1).padStart(2, '0')}`,
        url,
        authorName: parts[1] || 'LinkedIn Author',
        authorHeadline: parts[2] || 'Supplied LinkedIn Post',
        publishedDate: parts[3] || new Date().toISOString().slice(0, 10),
        snippet: parts[4] || `User-supplied LinkedIn post for "${phrase}".`,
        phraseMatch: phrase,
        sourceType: 'user_supplied',
        commentCount: 0,
      });
    }
    return posts;
  }

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 512 * 1024) {
      setLocalError('Uploaded file exceeds the 512 KB limit.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSuppliedCommentsText(reader.result);
        setLocalError(null);
      }
    };
    reader.readAsText(file);
  }

  function submit(runFullPipeline: boolean) {
    setLocalError(null);
    const trimmedPhrase = phrase.trim();
    if (!trimmedPhrase) {
      setLocalError('Enter a search phrase to begin discovery.');
      return;
    }

    if (sourceMode === 'supplied_data') {
      const parsedPosts = parseSuppliedPostsInput(suppliedPostsText);
      if (parsedPosts.length === 0) {
        setLocalError(
          'Add at least one valid HTTPS post URL (format: url | author | headline | date | snippet).'
        );
        return;
      }
      const { comments, error: parseErr } = parseSuppliedCommenters(
        suppliedCommentsText,
        parsedPosts
      );
      if (parseErr) {
        setLocalError(parseErr);
        return;
      }
      onStartDiscovery({
        phrase: trimmedPhrase,
        sourceMode,
        runFullPipeline,
        suppliedPosts: parsedPosts,
        suppliedComments: comments,
      });
      return;
    }

    onStartDiscovery({
      phrase: trimmedPhrase,
      sourceMode,
      runFullPipeline,
    });
  }

  const displayError = localError || error;

  return (
    <div className="max-w-4xl mx-auto px-6 py-12 space-y-8">
      <div className="space-y-2.5 max-w-2xl">
        <p className="text-xs font-medium text-[#7C9BF5]">Stage 1 of 6 · Phrase Input</p>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#F4F5F7]">
          LinkedIn School Influencer Discovery
        </h1>
        <p className="text-sm text-[#9CA3AF] leading-relaxed">
          Enter a search phrase to discover five relevant posts, extract and de-duplicate
          commenters, and rank profiles by semantic relevance to EDXSO&apos;s K-12 school-network
          outreach.
        </p>
      </div>

      <div className="bg-[#111318] border border-white/[0.08] rounded-lg divide-y divide-white/[0.08]">
        {/* Phrase Input */}
        <div className="p-6 space-y-3">
          <label htmlFor="search-phrase" className="block text-xs font-medium text-[#D1D5DB]">
            Search phrase
          </label>
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="search-phrase"
                type="text"
                value={phrase}
                onChange={(e) => setPhrase(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !isLoading) {
                    e.preventDefault();
                    submit(true);
                  }
                }}
                placeholder='e.g. "K12 B2B Sales"'
                maxLength={160}
                className="w-full pl-10 pr-4 py-2.5 bg-[#090A0D] border border-white/[0.12] rounded-md text-sm text-[#F4F5F7] placeholder:text-[#6B7280] focus:border-[#7C9BF5] focus:outline-none transition-colors"
              />
            </div>

            <button
              type="button"
              disabled={isLoading}
              onClick={() => submit(true)}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#F4F5F7] hover:bg-white disabled:opacity-50 text-[#090A0D] text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>{isLoading ? 'Running Pipeline...' : 'Run Full Pipeline'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Compliant Data Source Selection (2 verified working modes) */}
        <div className="p-6 space-y-3.5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="text-xs font-medium text-[#D1D5DB]">Data source</span>
            <span className="text-xs text-[#6B7280]">
              Compliant access only · No unauthorised LinkedIn scraping
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                setSourceMode('test_dataset');
                setLocalError(null);
              }}
              className={`p-4 rounded-md border text-left transition-colors cursor-pointer ${
                sourceMode === 'test_dataset'
                  ? 'bg-[#171B24] border-white/[0.26] text-[#F4F5F7]'
                  : 'bg-[#0D0F14] border-white/[0.07] text-[#9CA3AF] hover:border-white/[0.16]'
              }`}
            >
              <div className="text-sm font-medium text-[#F4F5F7]">Labelled Test Dataset</div>
              <p className="mt-1 text-xs text-[#9CA3AF] leading-relaxed">
                5 posts and 23 comment events (16 unique profiles) for &ldquo;K12 B2B Sales&rdquo;,
                ranked live via Gemini embeddings and contextual classification.
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                setSourceMode('supplied_data');
                setLocalError(null);
              }}
              className={`p-4 rounded-md border text-left transition-colors cursor-pointer ${
                sourceMode === 'supplied_data'
                  ? 'bg-[#171B24] border-white/[0.26] text-[#F4F5F7]'
                  : 'bg-[#0D0F14] border-white/[0.07] text-[#9CA3AF] hover:border-white/[0.16]'
              }`}
            >
              <div className="text-sm font-medium text-[#F4F5F7]">Supplied URLs &amp; Export</div>
              <p className="mt-1 text-xs text-[#9CA3AF] leading-relaxed">
                Paste or upload your own LinkedIn post URLs and lawfully exported CSV/JSON
                commenter records for de-duplication and AI scoring.
              </p>
            </button>
          </div>
        </div>

        {/* Supplied Data Editor */}
        {sourceMode === 'supplied_data' && (
          <div className="p-6 space-y-5 bg-[#0D0F14]">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-4">
                <label htmlFor="supplied-posts" className="text-xs font-medium text-[#D1D5DB]">
                  Post URLs (url | author | headline | date | snippet)
                </label>
                <span className="text-xs text-[#6B7280] font-mono tabular-nums">Max 10 posts</span>
              </div>
              <textarea
                id="supplied-posts"
                rows={5}
                value={suppliedPostsText}
                onChange={(e) => setSuppliedPostsText(e.target.value)}
                className="w-full p-3 bg-[#090A0D] border border-white/[0.1] rounded-md text-xs font-mono text-[#E5E7EB] focus:border-[#7C9BF5] focus:outline-none leading-relaxed"
              />
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label htmlFor="supplied-comments" className="text-xs font-medium text-[#D1D5DB]">
                  Commenter records (CSV or JSON)
                </label>
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() =>
                      downloadTextFile(
                        'edxso-commenters-template.csv',
                        SAMPLE_SUPPLIED_COMMENTS,
                        'text/csv;charset=utf-8'
                      )
                    }
                    className="inline-flex items-center gap-1.5 text-xs text-[#9CA3AF] hover:text-white cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download Template</span>
                  </button>
                  <label className="inline-flex items-center gap-1.5 text-xs text-[#7C9BF5] hover:text-[#A5BBFA] cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload CSV / JSON</span>
                    <input
                      type="file"
                      accept=".csv,.json,.txt"
                      onChange={handleFileUpload}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>
              <textarea
                id="supplied-comments"
                rows={6}
                value={suppliedCommentsText}
                onChange={(e) => setSuppliedCommentsText(e.target.value)}
                className="w-full p-3 bg-[#090A0D] border border-white/[0.1] rounded-md text-xs font-mono text-[#E5E7EB] focus:border-[#7C9BF5] focus:outline-none leading-relaxed"
              />
            </div>
          </div>
        )}

        {/* Footer Action Bar */}
        <div className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#0E1015]">
          <span className="text-xs text-[#8B949E]">
            Prefer to inspect posts and de-duplicated profiles before running Gemini AI?
          </span>
          <button
            type="button"
            disabled={isLoading}
            onClick={() => submit(false)}
            className="px-4 py-2 text-xs font-medium text-[#D1D5DB] hover:text-white border border-white/[0.12] hover:border-white/[0.24] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Inspect Step-by-Step
          </button>
        </div>
      </div>

      {displayError && (
        <div
          role="alert"
          className="p-4 rounded-md bg-[#251316] border border-[#DC2626]/40 text-sm text-[#FCA5A5]"
        >
          {displayError}
        </div>
      )}
    </div>
  );
}
