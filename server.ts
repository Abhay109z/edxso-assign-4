import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  BENCHMARK_DISCLOSURE,
  BENCHMARK_PHRASE,
  BENCHMARK_POSTS,
  BENCHMARK_RAW_COMMENTS,
} from './src/data/benchmarkDataset.ts';
import type {
  DataSourceMode,
  DeduplicatedCommenter,
  DiscoverResponse,
  LinkedInPost,
  RankingWeights,
  RawCommentEvent,
} from './src/types/discovery.ts';
import { DEFAULT_WEIGHTS, isValidHttpUrl } from './src/utils/pipelineUtils.ts';
import {
  analyzeAndRankCommenters,
  CLASSIFICATION_MODEL,
  EMBEDDING_MODEL,
} from './server/pipeline.ts';

const PORT = Number(process.env.PORT || 3000);

function sanitizeWeights(input: unknown): RankingWeights {
  if (!input || typeof input !== 'object') return DEFAULT_WEIGHTS;
  const obj = input as Record<string, unknown>;
  const embedding = Number(obj.embedding);
  const llmContext = Number(obj.llmContext);
  const engagement = Number(obj.engagement);
  if (
    !Number.isFinite(embedding) ||
    !Number.isFinite(llmContext) ||
    !Number.isFinite(engagement) ||
    embedding < 0 ||
    llmContext < 0 ||
    engagement < 0 ||
    embedding + llmContext + engagement <= 0
  ) {
    return DEFAULT_WEIGHTS;
  }
  return { embedding, llmContext, engagement };
}

function formatApiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : 'Unexpected server error.';
  if (raw.includes('GEMINI_API_KEY')) {
    return { status: 503, message: raw };
  }
  if (raw.includes('403') || raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message:
        'Gemini API authentication failed. Please verify your API key in Settings > Secrets.',
    };
  }
  if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message:
        'Gemini API rate limit or quota reached. Please wait a moment and try again.',
    };
  }
  return { status: 500, message: raw };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      models: {
        embedding: EMBEDDING_MODEL,
        classification: CLASSIFICATION_MODEL,
      },
      hasGeminiKey: Boolean(
        process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
      ),
    });
  });

  app.post('/api/discover', async (req, res) => {
    try {
      const phrase = String(req.body?.phrase ?? '').trim();
      const sourceMode = String(req.body?.sourceMode ?? 'test_dataset') as DataSourceMode;

      if (!phrase || phrase.length > 160) {
        res.status(400).json({
          error: 'Enter a search phrase between 1 and 160 characters.',
        });
        return;
      }

      if (sourceMode === 'test_dataset') {
        const isDefaultPhrase = phrase.toLowerCase() === BENCHMARK_PHRASE.toLowerCase();
        const posts: LinkedInPost[] = BENCHMARK_POSTS.map((p) => ({
          ...p,
          phraseMatch: phrase,
        }));

        const payload: DiscoverResponse = {
          phrase,
          sourceMode: 'test_dataset',
          sourceDisclosure: isDefaultPhrase
            ? BENCHMARK_DISCLOSURE
            : `Clearly Labelled Test Dataset — Evaluating the structured "${BENCHMARK_PHRASE}" demonstration fixture (5 posts, 16 unique profiles) against your phrase "${phrase}".`,
          discoveryMethod: 'Labelled Test Dataset (Compliant Fixture)',
          posts,
          rawComments: BENCHMARK_RAW_COMMENTS,
        };
        res.json(payload);
        return;
      }

      if (sourceMode === 'supplied_data') {
        const rawPosts = Array.isArray(req.body?.suppliedPosts) ? req.body.suppliedPosts : [];
        const rawComments = Array.isArray(req.body?.suppliedComments)
          ? req.body.suppliedComments
          : [];

        const validatedPosts: LinkedInPost[] = [];
        for (let i = 0; i < Math.min(rawPosts.length, 10); i++) {
          const item = rawPosts[i];
          const url = String(item?.url ?? '').trim();
          if (!isValidHttpUrl(url)) continue;
          validatedPosts.push({
            id: String(item?.id || `POST-${String(validatedPosts.length + 1).padStart(2, '0')}`),
            url,
            authorName: String(item?.authorName || 'Supplied Author').trim().slice(0, 120),
            authorHeadline: String(item?.authorHeadline || 'Supplied LinkedIn Post')
              .trim()
              .slice(0, 200),
            publishedDate: String(item?.publishedDate || new Date().toISOString().slice(0, 10))
              .trim()
              .slice(0, 40),
            snippet: String(item?.snippet || `Supplied post for "${phrase}"`).trim().slice(0, 500),
            phraseMatch: phrase,
            sourceType: 'user_supplied',
            commentCount: 0,
          });
        }

        if (validatedPosts.length === 0) {
          res.status(400).json({
            error: 'Supply at least one valid HTTPS LinkedIn post URL.',
          });
          return;
        }

        const validatedComments: RawCommentEvent[] = [];
        for (let i = 0; i < Math.min(rawComments.length, 100); i++) {
          const c = rawComments[i];
          const profileUrl = String(c?.profileUrl ?? '').trim();
          const commenterName = String(c?.commenterName ?? '').trim();
          if (!commenterName || !isValidHttpUrl(profileUrl)) continue;
          const postId = String(c?.postId || validatedPosts[0].id);
          const matchedPost =
            validatedPosts.find((p) => p.id === postId) || validatedPosts[0];
          validatedComments.push({
            id: String(c?.id || `SUP-CMT-${String(validatedComments.length + 1).padStart(3, '0')}`),
            postId: matchedPost.id,
            postUrl: matchedPost.url,
            commenterName: commenterName.slice(0, 120),
            profileUrl,
            currentRole: String(c?.currentRole || 'Not specified').trim().slice(0, 160),
            organisation: String(c?.organisation || 'Not specified').trim().slice(0, 160),
            location: String(c?.location || 'Not specified').trim().slice(0, 120),
            headline: String(c?.headline || c?.currentRole || '').trim().slice(0, 280),
            commentText: String(c?.commentText || '').trim().slice(0, 800),
            commentedAt: String(c?.commentedAt || matchedPost.publishedDate).trim().slice(0, 40),
          });
        }

        const counts = new Map<string, number>();
        for (const c of validatedComments) {
          counts.set(c.postId, (counts.get(c.postId) || 0) + 1);
        }
        for (const p of validatedPosts) {
          p.commentCount = counts.get(p.id) || 0;
        }

        const payload: DiscoverResponse = {
          phrase,
          sourceMode: 'supplied_data',
          sourceDisclosure:
            'User-Supplied & Lawfully Exported Data — Processed strictly in-session for K-12 outreach relevance scoring.',
          discoveryMethod: 'User-Supplied Post URLs & Authorised Export',
          posts: validatedPosts,
          rawComments: validatedComments,
        };
        res.json(payload);
        return;
      }

      res.status(400).json({ error: 'Unsupported data source mode.' });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/analyze', async (req, res) => {
    try {
      const phrase = String(req.body?.phrase ?? '').trim();
      const posts = Array.isArray(req.body?.posts) ? (req.body.posts as LinkedInPost[]) : [];
      const commenters = Array.isArray(req.body?.commenters)
        ? (req.body.commenters as DeduplicatedCommenter[])
        : [];
      const weights = sanitizeWeights(req.body?.weights);
      const discoveryMethod = String(
        req.body?.discoveryMethod || 'Compliant Discovery Pipeline'
      ).slice(0, 160);

      if (!phrase || phrase.length > 160) {
        res.status(400).json({ error: 'Search phrase is required (1-160 characters).' });
        return;
      }
      if (commenters.length === 0) {
        res.status(400).json({
          error: 'At least one commenter profile is required for AI analysis.',
        });
        return;
      }
      if (commenters.length > 60) {
        res.status(400).json({
          error: 'Maximum 60 unique commenters can be analyzed per batch.',
        });
        return;
      }

      const { rankedCommenters, classificationModelUsed } = await analyzeAndRankCommenters(
        phrase,
        posts.slice(0, 10),
        commenters,
        weights
      );

      res.json({
        rankedCommenters,
        modelInfo: {
          embeddingModel: EMBEDDING_MODEL,
          classificationModel: classificationModelUsed,
          discoveryMethod,
        },
        weights,
        analyzedAt: new Date().toISOString(),
      });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.get('/favicon.ico', (_req, res) => {
    res.status(204).end();
  });

  const distDir = path.resolve(process.cwd(), 'dist');
  const distIndex = path.join(distDir, 'index.html');
  const useBuiltAssets = fs.existsSync(distIndex) && process.env.USE_VITE_DEV !== 'true';

  if (useBuiltAssets) {
    app.use(
      '/assets',
      express.static(path.join(distDir, 'assets'), {
        maxAge: '1y',
        immutable: true,
        setHeaders: (res) => {
          res.setHeader('Access-Control-Allow-Origin', '*');
        },
      })
    );
    app.use(
      express.static(distDir, {
        index: false,
        setHeaders: (res) => {
          res.setHeader('Access-Control-Allow-Origin', '*');
        },
      })
    );
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-store');
      res.sendFile(distIndex);
    });
  } else {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        cors: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `EDXSO Discovery server listening on http://localhost:${PORT} (${useBuiltAssets ? 'built dist' : 'vite middleware'})`
    );
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
