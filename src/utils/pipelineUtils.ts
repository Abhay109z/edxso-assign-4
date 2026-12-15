import type {
  DeduplicatedCommenter,
  LinkedInPost,
  PipelineRun,
  RankedCommenter,
  RankingWeights,
  RawCommentEvent,
  RelevanceTier,
} from '../types/discovery.ts';

export const DEFAULT_WEIGHTS: RankingWeights = {
  embedding: 0.35,
  llmContext: 0.5,
  engagement: 0.15,
};

/**
 * Validates that a URL uses http: or https: and is well-formed.
 * Blocks javascript:, data:, file:, and malformed schemes.
 */
export function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * Validates that a URL is an HTTPS LinkedIn URL (linkedin.com or *.linkedin.com).
 */
export function isLinkedInUrl(value: string): boolean {
  try {
    const parsed = new URL(value.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const host = parsed.hostname.toLowerCase();
    return host === 'linkedin.com' || host.endsWith('.linkedin.com');
  } catch {
    return false;
  }
}

/**
 * Normalizes a LinkedIn profile URL for deterministic cross-post de-duplication.
 */
export function normalizeProfileKey(profileUrl: string, fallbackName: string): string {
  try {
    const parsed = new URL(profileUrl.trim());
    const cleanPath = parsed.pathname.replace(/\/+$/, '').toLowerCase();
    if (cleanPath && cleanPath !== '/') {
      return `${parsed.hostname.toLowerCase()}${cleanPath}`;
    }
  } catch {
    // fallback below
  }
  return fallbackName.trim().toLowerCase().replace(/\s+/g, '-');
}

/**
 * Stage 3: Deduplicates commenters across all discovered posts while preserving
 * full post-to-commenter traceability.
 */
export function deduplicateCommenters(
  posts: LinkedInPost[],
  rawComments: RawCommentEvent[]
): DeduplicatedCommenter[] {
  const postMap = new Map<string, LinkedInPost>();
  for (const post of posts) {
    postMap.set(post.id, post);
  }

  const map = new Map<string, DeduplicatedCommenter>();

  for (const comment of rawComments) {
    const key = normalizeProfileKey(comment.profileUrl, comment.commenterName);
    const parentPost = postMap.get(comment.postId);
    const postUrl = comment.postUrl || parentPost?.url || '';
    const postAuthor = parentPost?.authorName || 'LinkedIn Author';

    const existing = map.get(key);
    if (!existing) {
      map.set(key, {
        id: `PROF-${String(map.size + 1).padStart(2, '0')}`,
        name: comment.commenterName.trim(),
        profileUrl: isValidHttpUrl(comment.profileUrl) ? comment.profileUrl.trim() : '',
        currentRole: comment.currentRole.trim() || 'Not specified',
        organisation: comment.organisation.trim() || 'Not specified',
        location: comment.location.trim() || 'Not specified',
        headline: comment.headline.trim() || comment.currentRole.trim() || '',
        engagements: [
          {
            postId: comment.postId,
            postUrl,
            postAuthor,
            commentText: comment.commentText.trim(),
            commentedAt: comment.commentedAt.trim() || parentPost?.publishedDate || '',
          },
        ],
        postIds: [comment.postId],
        commentCount: 1,
      });
    } else {
      // Avoid double counting exact same post + comment
      const duplicateEngagement = existing.engagements.some(
        (e) => e.postId === comment.postId && e.commentText === comment.commentText.trim()
      );
      if (!duplicateEngagement) {
        existing.engagements.push({
          postId: comment.postId,
          postUrl,
          postAuthor,
          commentText: comment.commentText.trim(),
          commentedAt: comment.commentedAt.trim() || parentPost?.publishedDate || '',
        });
        existing.commentCount = existing.engagements.length;
      }
      if (!existing.postIds.includes(comment.postId)) {
        existing.postIds.push(comment.postId);
      }
      // Enrich missing metadata if subsequent comment event had fuller details
      if (existing.location === 'Not specified' && comment.location.trim()) {
        existing.location = comment.location.trim();
      }
      if (existing.organisation === 'Not specified' && comment.organisation.trim()) {
        existing.organisation = comment.organisation.trim();
      }
      if (existing.headline.length < comment.headline.trim().length) {
        existing.headline = comment.headline.trim();
      }
    }
  }

  return Array.from(map.values()).sort((a, b) => {
    if (b.postIds.length !== a.postIds.length) {
      return b.postIds.length - a.postIds.length;
    }
    return a.name.localeCompare(b.name);
  });
}

export function tierFromScore(score: number): RelevanceTier {
  if (score >= 75) return 'High';
  if (score >= 50) return 'Moderate';
  return 'Low';
}

/**
 * Re-computes composite scores and deterministic ranking when weights change.
 */
export function applyWeightsAndRank(
  commenters: RankedCommenter[],
  weights: RankingWeights
): RankedCommenter[] {
  const sum = weights.embedding + weights.llmContext + weights.engagement;
  const wEmb = sum > 0 ? weights.embedding / sum : DEFAULT_WEIGHTS.embedding;
  const wLlm = sum > 0 ? weights.llmContext / sum : DEFAULT_WEIGHTS.llmContext;
  const wEng = sum > 0 ? weights.engagement / sum : DEFAULT_WEIGHTS.engagement;

  const updated = commenters.map((item) => {
    const score = Math.max(
      0,
      Math.min(
        100,
        Math.round(
          item.embeddingScore * wEmb +
            item.llmContextScore * wLlm +
            item.engagementScore * wEng
        )
      )
    );
    return {
      ...item,
      relevanceScore: score,
      relevanceTier: tierFromScore(score),
    };
  });

  updated.sort((a, b) => {
    if (b.relevanceScore !== a.relevanceScore) return b.relevanceScore - a.relevanceScore;
    if (b.llmContextScore !== a.llmContextScore) return b.llmContextScore - a.llmContextScore;
    if (b.embeddingScore !== a.embeddingScore) return b.embeddingScore - a.embeddingScore;
    return a.name.localeCompare(b.name);
  });

  return updated.map((item, idx) => ({
    ...item,
    rank: idx + 1,
  }));
}

/**
 * Neutralizes spreadsheet formula injection in CSV exports and escapes quotes.
 */
function escapeCsvCell(raw: string | number | undefined | null): string {
  const str = String(raw ?? '');
  const trimmedStart = str.trimStart();
  const safe =
    trimmedStart.startsWith('=') ||
    trimmedStart.startsWith('+') ||
    trimmedStart.startsWith('-') ||
    trimmedStart.startsWith('@') ||
    str.startsWith('\t') ||
    str.startsWith('\r')
      ? `'${str}`
      : str;

  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

/**
 * Builds a traceable CSV export including every commenter's ranked fields
 * and explicit post IDs + post URLs they commented on.
 */
export function buildCsvExport(run: PipelineRun): string {
  const headers = [
    'Rank',
    'Name',
    'LinkedIn Profile URL',
    'Relevance Score',
    'Relevance Tier',
    'Embedding Similarity Score',
    'LLM Contextual Score',
    'Engagement Score',
    'Current Role',
    'Organisation',
    'Location',
    'School-Ecosystem Indicators',
    'Multi-School Reach',
    'Matched Target Persona',
    'AI Match Explanation',
    'Outreach Context',
    'Posts Commented Count',
    'Post IDs (Traceability)',
    'Post URLs (Traceability)',
    'Search Phrase',
    'Data Source Disclosure',
    'Run Timestamp',
  ];

  const rows = run.rankedCommenters.map((c) => [
    c.rank,
    c.name,
    c.profileUrl,
    c.relevanceScore,
    c.relevanceTier,
    c.embeddingScore,
    c.llmContextScore,
    c.engagementScore,
    c.currentRole,
    c.organisation,
    c.location,
    c.ecosystemIndicators.join('; '),
    c.multiSchoolReach,
    c.matchedTargetPersona,
    c.explanation,
    c.outreachAngle,
    c.postIds.length,
    c.postIds.join('; '),
    c.engagements.map((e) => e.postUrl).filter(Boolean).join('; '),
    run.phrase,
    run.sourceDisclosure,
    run.createdAt,
  ]);

  return [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ].join('\n');
}

/**
 * Builds a structured JSON export preserving full run provenance,
 * all 5 discovered posts, and ranked commenters with post-to-commenter links.
 */
export function buildJsonExport(run: PipelineRun): string {
  return JSON.stringify(
    {
      schemaVersion: '1.0',
      exportedAt: new Date().toISOString(),
      runMetadata: {
        runId: run.runId,
        searchPhrase: run.phrase,
        sourceMode: run.sourceMode,
        sourceDisclosure: run.sourceDisclosure,
        createdAt: run.createdAt,
        models: run.modelInfo,
        rankingWeights: run.weights,
        summary: {
          discoveredPosts: run.posts.length,
          rawCommentEvents: run.rawCommentCount,
          uniqueDeduplicatedCommenters: run.deduplicatedCommenters.length,
          highRelevanceCount: run.rankedCommenters.filter((c) => c.relevanceTier === 'High').length,
        },
      },
      posts: run.posts,
      rankedCommenters: run.rankedCommenters,
    },
    null,
    2
  );
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Parses CSV lines respecting quoted fields containing commas.
 */
function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

/**
 * Parses user-supplied commenters from JSON or CSV text for compliant manual/export ingestion.
 */
export function parseSuppliedCommenters(
  rawText: string,
  posts: LinkedInPost[]
): { comments: RawCommentEvent[]; error?: string } {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return { comments: [], error: 'Please paste JSON or CSV commenter records before continuing.' };
  }

  const defaultPost = posts[0] || {
    id: 'POST-01',
    url: 'https://www.linkedin.com/posts/supplied-post-1',
    publishedDate: new Date().toISOString().slice(0, 10),
  };

  // Attempt JSON first
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed);
      const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed.comments) ? parsed.comments : [parsed];
      const comments: RawCommentEvent[] = [];
      for (let i = 0; i < list.length; i++) {
        const item = list[i];
        if (!item || typeof item !== 'object') continue;
        const name = String(item.commenterName || item.name || '').trim();
        const profileUrl = String(item.profileUrl || item.linkedinUrl || item.url || '').trim();
        if (!name || !profileUrl) continue;
        if (!isValidHttpUrl(profileUrl)) continue;
        const matchedPost =
          posts.find((p) => p.id === item.postId || p.url === item.postUrl) || defaultPost;
        comments.push({
          id: `SUP-CMT-${String(i + 1).padStart(3, '0')}`,
          postId: String(item.postId || matchedPost.id),
          postUrl: String(item.postUrl || matchedPost.url),
          commenterName: name,
          profileUrl,
          currentRole: String(item.currentRole || item.role || item.title || 'Not specified').trim(),
          organisation: String(item.organisation || item.organization || item.company || 'Not specified').trim(),
          location: String(item.location || 'Not specified').trim(),
          headline: String(item.headline || item.currentRole || item.role || '').trim(),
          commentText: String(item.commentText || item.comment || '').trim(),
          commentedAt: String(item.commentedAt || item.date || matchedPost.publishedDate).trim(),
        });
      }
      if (comments.length === 0) {
        return {
          comments: [],
          error: 'JSON parsed, but no valid records with "name" and HTTPS "profileUrl" were found.',
        };
      }
      return { comments };
    } catch {
      return { comments: [], error: 'Invalid JSON syntax. Please check your formatting or switch to CSV.' };
    }
  }

  // Fallback to CSV:
  // Expected columns: postId,name,profileUrl,role,organisation,location,headline,commentText
  const lines = trimmed
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) {
    return { comments: [], error: 'No CSV rows detected.' };
  }

  const firstCells = parseCsvLine(lines[0]).map((c) => c.toLowerCase());
  const hasHeader =
    firstCells.some((c) => c.includes('profile') || c.includes('name') || c.includes('url'));
  const startIdx = hasHeader ? 1 : 0;

  const comments: RawCommentEvent[] = [];
  for (let i = startIdx; i < lines.length; i++) {
    const cells = parseCsvLine(lines[i]);
    if (cells.length < 2) continue;

    // Support both full 8-column CSV and compact (postId, name, profileUrl, role, organisation, commentText)
    const firstLooksLikePostId = /^POST-\d+/i.test(cells[0]);
    const postId = firstLooksLikePostId ? cells[0].toUpperCase() : defaultPost.id;
    const offset = firstLooksLikePostId ? 1 : 0;
    const name = cells[offset] || '';
    const profileUrl = cells[offset + 1] || '';
    const role = cells[offset + 2] || 'Not specified';
    const organisation = cells[offset + 3] || 'Not specified';
    const location = cells[offset + 4] || 'Not specified';
    const headline = cells[offset + 5] || role;
    const commentText = cells[offset + 6] || '';

    if (!name || !isValidHttpUrl(profileUrl)) continue;
    const matchedPost = posts.find((p) => p.id === postId) || defaultPost;
    comments.push({
      id: `SUP-CMT-${String(comments.length + 1).padStart(3, '0')}`,
      postId: matchedPost.id,
      postUrl: matchedPost.url,
      commenterName: name,
      profileUrl,
      currentRole: role,
      organisation,
      location,
      headline,
      commentText,
      commentedAt: matchedPost.publishedDate,
    });
  }

  if (comments.length === 0) {
    return {
      comments: [],
      error:
        'Could not extract valid CSV rows. Format: postId, name, profileUrl (https://...), role, organisation, location, headline, commentText',
    };
  }

  return { comments };
}
