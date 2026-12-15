#!/usr/bin/env tsx
import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import {
  BENCHMARK_DISCLOSURE,
  BENCHMARK_PHRASE,
  BENCHMARK_POSTS,
  BENCHMARK_RAW_COMMENTS,
} from '../src/data/benchmarkDataset.ts';
import type { LinkedInPost, PipelineRun, RawCommentEvent } from '../src/types/discovery.ts';
import {
  buildCsvExport,
  buildJsonExport,
  deduplicateCommenters,
  DEFAULT_WEIGHTS,
  isValidHttpUrl,
} from '../src/utils/pipelineUtils.ts';
import {
  analyzeAndRankCommenters,
  CLASSIFICATION_MODEL,
  EMBEDDING_MODEL,
} from '../server/pipeline.ts';

function parseArgs(argv: string[]) {
  const args: Record<string, string> = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token.startsWith('--')) {
      const key = token.slice(2);
      const next = argv[i + 1];
      if (next && !next.startsWith('--')) {
        args[key] = next;
        i++;
      } else {
        args[key] = 'true';
      }
    }
  }
  return args;
}

function confineToWorkspace(targetArg: string): string {
  const workspaceRoot = path.resolve(process.cwd());
  const resolved = path.resolve(workspaceRoot, targetArg);
  if (resolved !== workspaceRoot && !resolved.startsWith(workspaceRoot + path.sep)) {
    throw new Error(`Path "${targetArg}" must remain inside the project workspace.`);
  }
  return resolved;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const phrase = (args.phrase || BENCHMARK_PHRASE).trim();
  const outDir = confineToWorkspace(args.out || './exports');

  let posts: LinkedInPost[];
  let rawComments: RawCommentEvent[];
  let sourceMode: PipelineRun['sourceMode'] = 'test_dataset';
  let sourceDisclosure = BENCHMARK_DISCLOSURE;
  let discoveryMethod = 'Labelled Test Dataset (Compliant Fixture)';

  if (args.input) {
    const inputPath = confineToWorkspace(args.input);
    const parsed = JSON.parse(fs.readFileSync(inputPath, 'utf8'));
    posts = (Array.isArray(parsed.posts) ? parsed.posts : [])
      .filter((p: Record<string, unknown>) => isValidHttpUrl(String(p.url || '')))
      .slice(0, 10)
      .map((p: Record<string, unknown>, idx: number) => ({
        id: String(p.id || `POST-${String(idx + 1).padStart(2, '0')}`),
        url: String(p.url),
        authorName: String(p.authorName || 'Supplied Author'),
        authorHeadline: String(p.authorHeadline || 'Supplied LinkedIn Post'),
        publishedDate: String(p.publishedDate || new Date().toISOString().slice(0, 10)),
        snippet: String(p.snippet || ''),
        phraseMatch: phrase,
        sourceType: 'user_supplied' as const,
        commentCount: 0,
      }));
    rawComments = (Array.isArray(parsed.comments) ? parsed.comments : [])
      .filter(
        (c: Record<string, unknown>) =>
          Boolean(c.commenterName || c.name) && isValidHttpUrl(String(c.profileUrl || ''))
      )
      .map((c: Record<string, unknown>, idx: number) => ({
        id: String(c.id || `SUP-CMT-${String(idx + 1).padStart(3, '0')}`),
        postId: String(c.postId || posts[0]?.id || 'POST-01'),
        postUrl: String(c.postUrl || posts[0]?.url || ''),
        commenterName: String(c.commenterName || c.name),
        profileUrl: String(c.profileUrl),
        currentRole: String(c.currentRole || c.role || 'Not specified'),
        organisation: String(c.organisation || c.organization || 'Not specified'),
        location: String(c.location || 'Not specified'),
        headline: String(c.headline || c.currentRole || ''),
        commentText: String(c.commentText || c.comment || ''),
        commentedAt: String(c.commentedAt || posts[0]?.publishedDate || ''),
      }));
    if (posts.length === 0 || rawComments.length === 0) {
      throw new Error('Input JSON must include non-empty "posts" and "comments" arrays with valid HTTPS URLs.');
    }
    sourceMode = 'supplied_data';
    sourceDisclosure = `User-Supplied JSON Input (${path.basename(inputPath)}) — Processed in-session without scraping.`;
    discoveryMethod = 'User-Supplied CLI JSON Input';
  } else {
    posts = BENCHMARK_POSTS.map((p) => ({ ...p, phraseMatch: phrase }));
    rawComments = BENCHMARK_RAW_COMMENTS;
  }

  console.log(`\nEDXSO LinkedIn School Influencer Discovery CLI`);
  console.log(`Phrase: "${phrase}" | Source: ${sourceMode}\n`);

  console.log(`Stage 2 — Post Discovery (${posts.length} posts):`);
  for (const p of posts) {
    console.log(`  ${p.id} | ${p.publishedDate} | ${p.authorName} — ${p.url}`);
  }

  const deduped = deduplicateCommenters(posts, rawComments);
  console.log(
    `\nStage 3 — Commenter Extraction: ${rawComments.length} raw comments -> ${deduped.length} unique profiles`
  );

  console.log(
    `\nStages 4 & 5 — AI Analysis & Ranking (${EMBEDDING_MODEL} + ${CLASSIFICATION_MODEL})...`
  );
  const { rankedCommenters: ranked, classificationModelUsed } = await analyzeAndRankCommenters(
    phrase,
    posts,
    deduped,
    DEFAULT_WEIGHTS
  );

  const run: PipelineRun = {
    runId: `CLI-${Date.now().toString(36).toUpperCase()}`,
    phrase,
    sourceMode,
    sourceDisclosure,
    createdAt: new Date().toISOString(),
    modelInfo: {
      embeddingModel: EMBEDDING_MODEL,
      classificationModel: classificationModelUsed,
      discoveryMethod,
    },
    posts,
    rawCommentCount: rawComments.length,
    deduplicatedCommenters: deduped,
    rankedCommenters: ranked,
    weights: DEFAULT_WEIGHTS,
  };

  console.log(`\nStage 6 — Ranked Commenter Profiles (${ranked.length} total):\n`);
  for (const c of ranked) {
    console.log(
      `  #${String(c.rank).padStart(2, '0')} [${String(c.relevanceScore).padStart(3, ' ')}/100 · ${c.relevanceTier.padEnd(8)}] ${c.name} — ${c.currentRole}, ${c.organisation} (${c.location})`
    );
    console.log(
      `      Posts: ${c.postIds.join(', ')} | Emb: ${c.embeddingScore} | LLM: ${c.llmContextScore} | Eng: ${c.engagementScore}`
    );
    console.log(`      Indicators: ${c.ecosystemIndicators.join(' · ')}`);
    console.log(`      URL: ${c.profileUrl}`);
    console.log(`      Why: ${c.explanation}\n`);
  }

  fs.mkdirSync(outDir, { recursive: true });
  const slug = phrase.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'results';
  const csvPath = path.join(outDir, `edxso-ranked-${slug}.csv`);
  const jsonPath = path.join(outDir, `edxso-ranked-${slug}.json`);

  fs.writeFileSync(csvPath, buildCsvExport(run), 'utf8');
  fs.writeFileSync(jsonPath, buildJsonExport(run), 'utf8');

  console.log(`Exported CSV:  ${csvPath}`);
  console.log(`Exported JSON: ${jsonPath}\n`);
}

main().catch((err) => {
  console.error('CLI error:', err instanceof Error ? err.message : err);
  process.exit(1);
});
