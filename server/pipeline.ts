import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  DeduplicatedCommenter,
  LinkedInPost,
  RankedCommenter,
  RankingWeights,
} from '../src/types/discovery.ts';
import {
  applyWeightsAndRank,
  DEFAULT_WEIGHTS,
  tierFromScore,
} from '../src/utils/pipelineUtils.ts';

export const EMBEDDING_MODEL = 'gemini-embedding-2';
export const CLASSIFICATION_MODEL = 'gemini-4-hydrogen';

/**
 * Five canonical EDXSO Target Persona anchors embedded via gemini-embedding-2.
 * Cosine similarity against these reference vectors evaluates semantic proximity
 * to EDXSO's school-ecosystem outreach targets beyond exact keyword matching.
 */
const TARGET_PERSONAS: Array<{ id: string; label: string; description: string }> = [
  {
    id: 'school_consultant',
    label: 'School & Education Consultant / Advisor',
    description:
      'Independent K-12 school consultant, education advisor, school setup specialist, CBSE or ICSE accreditation consultant, NEP implementation advisor, academic audit partner advising school management and boards on vendor selection and campus transformation.',
  },
  {
    id: 'former_principal_governance',
    label: 'Former Principal, School Director, Owner or Trustee',
    description:
      'Former K-12 school principal, group academic director, managing trustee, school promoter, school founder, chairman, secretary of an educational trust, or board governor overseeing school procurement, curriculum, and institutional partnerships.',
  },
  {
    id: 'edu_entrepreneur_network',
    label: 'Education Entrepreneur & School Network Leader',
    description:
      'Education entrepreneur, convener of principal forums, school leadership conclave host, founder of a K-12 school federation or association, institutional distribution partner connecting EdTech and curriculum products to private schools.',
  },
  {
    id: 'multi_school_operator',
    label: 'Multi-School Ecosystem Professional',
    description:
      'Professional working across multiple K-12 schools, school chains, diocesan school boards, franchise school networks, or regional private school clusters with ongoing relationships across 5 to 100 campuses.',
  },
  {
    id: 'decision_maker_connector',
    label: 'School Decision-Maker Connector',
    description:
      'Trusted advisor with direct peer relationships to school owners, trustees, principals, and academic directors who influences multi-year school vendor renewals, pilots, and B2B K-12 adoption.',
  },
];

let cachedAi: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured on the server. Please add a valid key in Settings > Secrets.'
    );
  }
  if (!cachedAi) {
    cachedAi = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedAi;
}

function cosineSimilarity(a: number[], b: number[]): number {
  if (!a.length || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom > 0 ? dot / denom : 0;
}

/**
 * Empirically calibrated for gemini-embedding-2 (3072-dim) cosine similarities
 * where unrelated professional bios sit around 0.64-0.69 and close K-12
 * school-ecosystem matches sit around 0.78-0.83+.
 */
function calibrateCosineToScore(cosine: number): number {
  const minBound = 0.64;
  const maxBound = 0.83;
  const normalized = (cosine - minBound) / (maxBound - minBound);
  return Math.max(0, Math.min(100, Math.round(normalized * 100)));
}

/**
 * Generates one embedding vector per text item using Content[] batching
 * (passing string[] collapses into a single multimodal embedding in @google/genai).
 */
async function embedTextsBatch(ai: GoogleGenAI, texts: string[]): Promise<number[][]> {
  const vectors: number[][] = [];
  const chunkSize = 25;

  for (let i = 0; i < texts.length; i += chunkSize) {
    const slice = texts.slice(i, i + chunkSize);
    const result = await ai.models.embedContent({
      model: EMBEDDING_MODEL,
      contents: slice.map((text) => ({ parts: [{ text }] })),
    });

    const batchEmbeddings = result.embeddings ?? [];
    if (batchEmbeddings.length !== slice.length) {
      throw new Error(
        `Embedding batch returned ${batchEmbeddings.length} vectors for ${slice.length} inputs.`
      );
    }
    for (const emb of batchEmbeddings) {
      vectors.push(emb.values ?? []);
    }
  }

  return vectors;
}

interface LlmCommenterAssessment {
  commenterId: string;
  llmContextScore: number;
  ecosystemIndicators: string[];
  multiSchoolReach: 'High' | 'Medium' | 'Low' | 'Unclear';
  explanation: string;
  outreachAngle: string;
}

const FALLBACK_CLASSIFICATION_MODEL = 'gemini-3.5-flash-lite';

function isTransientUnavailable(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return msg.includes('503') || msg.includes('UNAVAILABLE') || msg.includes('high demand');
}

async function generateClassificationWithRetry(
  ai: GoogleGenAI,
  contents: string,
  systemInstruction: string,
  responseSchema: Record<string, unknown>
): Promise<{ text: string; modelUsed: string }> {
  const attempts: Array<{ model: string; useThinking: boolean; delayMs: number }> = [
    { model: CLASSIFICATION_MODEL, useThinking: true, delayMs: 0 },
    { model: CLASSIFICATION_MODEL, useThinking: true, delayMs: 800 },
    { model: FALLBACK_CLASSIFICATION_MODEL, useThinking: false, delayMs: 1200 },
  ];

  let lastError: unknown;
  for (const attempt of attempts) {
    if (attempt.delayMs > 0) {
      await new Promise((r) => setTimeout(r, attempt.delayMs));
    }
    try {
      const response = await ai.models.generateContent({
        model: attempt.model,
        contents,
        config: {
          systemInstruction,
          ...(attempt.useThinking
            ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
            : {}),
          responseMimeType: 'application/json',
          responseSchema,
        },
      });
      return { text: (response.text ?? '{}').trim(), modelUsed: attempt.model };
    } catch (err) {
      lastError = err;
      if (!isTransientUnavailable(err)) {
        throw err;
      }
    }
  }
  throw lastError;
}

/**
 * Stages 4 & 5:
 * Hybrid AI Analysis & Ranking using:
 * 1. Real semantic embeddings (`gemini-embedding-2`) + cosine similarity against
 *    5 EDXSO school-ecosystem target persona vectors.
 * 2. Structured contextual classification (`gemini-4-hydrogen` with JSON schema)
 *    evaluating professional context beyond keyword overlap.
 * 3. Engagement breadth & substance signal across the discovered posts.
 */
export async function analyzeAndRankCommenters(
  phrase: string,
  posts: LinkedInPost[],
  commenters: DeduplicatedCommenter[],
  weights: RankingWeights = DEFAULT_WEIGHTS
): Promise<{ rankedCommenters: RankedCommenter[]; classificationModelUsed: string }> {
  if (commenters.length === 0) {
    return { rankedCommenters: [], classificationModelUsed: CLASSIFICATION_MODEL };
  }

  const ai = getGeminiClient();

  // --- Step 1: Real Semantic Vector Embeddings (gemini-embedding-2) ---
  const personaTexts = TARGET_PERSONAS.map((p) => `${p.label}: ${p.description}`);
  const commenterTexts = commenters.map((c) => {
    const commentsJoined = c.engagements
      .map((e) => `[On ${e.postId} by ${e.postAuthor}]: ${e.commentText}`)
      .join(' | ');
    return [
      `Name: ${c.name}`,
      `Current Role: ${c.currentRole}`,
      `Organisation: ${c.organisation}`,
      `Headline: ${c.headline}`,
      `Location: ${c.location}`,
      `Comments on "${phrase}" posts: ${commentsJoined}`,
    ].join('\n');
  });

  const allVectors = await embedTextsBatch(ai, [...personaTexts, ...commenterTexts]);
  const personaVectors = allVectors.slice(0, personaTexts.length);
  const commenterVectors = allVectors.slice(personaTexts.length);

  const embeddingMetrics = commenters.map((_, idx) => {
    const vec = commenterVectors[idx];
    let bestSim = -1;
    let bestPersona = TARGET_PERSONAS[0].label;

    for (let pIdx = 0; pIdx < personaVectors.length; pIdx++) {
      const sim = cosineSimilarity(vec, personaVectors[pIdx]);
      if (sim > bestSim) {
        bestSim = sim;
        bestPersona = TARGET_PERSONAS[pIdx].label;
      }
    }

    return {
      cosine: bestSim,
      embeddingScore: calibrateCosineToScore(bestSim),
      matchedTargetPersona: bestPersona,
    };
  });

  // --- Step 2: Structured Contextual Classification ---
  const postContextSummary = posts
    .map((p) => `${p.id} (${p.authorName}, ${p.publishedDate}): ${p.snippet}`)
    .join('\n');

  const commenterPayloads = commenters.map((c, idx) => ({
    commenterId: c.id,
    name: c.name,
    currentRole: c.currentRole,
    organisation: c.organisation,
    location: c.location,
    headline: c.headline,
    postsEngagedCount: c.postIds.length,
    postIds: c.postIds,
    embeddingBestPersona: embeddingMetrics[idx].matchedTargetPersona,
    embeddingSimilarityScore: embeddingMetrics[idx].embeddingScore,
    comments: c.engagements.map((e) => ({
      postId: e.postId,
      commentText: e.commentText,
    })),
  }));

  const systemInstruction = `You are a senior B2B K-12 education market analyst supporting EDXSO's school-network outreach team.
Evaluate LinkedIn commenters semantically based on their professional context, NOT literal keyword overlap.

High Relevance Profiles for EDXSO (score 78-98):
1. Independent school and education consultants or advisors working with multiple K-12 schools.
2. Former Principals, Group Academic Directors, School Owners, Promoters, and Managing Trustees.
3. Education entrepreneurs, conveners of principal networks/associations, and K-12 institutional channel partners.
4. Professionals who work across multiple schools or hold trusted relationships with school decision-makers.

Moderate Relevance Profiles (score 45-74):
- Single-school Vice Principals or coordinators (strong domain context, limited multi-school reach).
- EdTech vendor sales leaders (understand K12 B2B sales, but sit on the vendor side rather than school-side advisory).
- Education policy researchers or niche STEM lab founders with modest school reach.

Low Relevance Profiles (score 5-44):
- Generic B2B SaaS SDRs, FinTech reps, or ghostwriters who only match the literal phrase "B2B Sales" with no K-12 ties.
- Higher-education university placement officers or corporate L&D managers outside K-12 schools.

Rules:
- Score each commenter honestly across the full 0-100 scale so genuine multi-school connectors stand out sharply from off-target profiles.
- List 1 to 4 concise, factual school-ecosystem indicators observed in their profile or comments (or ["Outside K-12 Ecosystem"] if off-target).
- Write 2 crisp sentences explaining why this person matches or does not match EDXSO's school-network outreach.
- Write 1 concise sentence advising how (or whether) EDXSO should approach outreach.`;

  const promptContents = `Search Phrase: "${phrase}"

Discovered Posts Context:
${postContextSummary}

Evaluate every commenter below and return one structured assessment per commenterId:
${JSON.stringify(commenterPayloads, null, 2)}`;

  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      assessments: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            commenterId: { type: Type.STRING },
            llmContextScore: {
              type: Type.INTEGER,
              description:
                'Contextual relevance score from 0 to 100 for EDXSO school-network outreach.',
            },
            ecosystemIndicators: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Specific K-12 school ecosystem indicators observed.',
            },
            multiSchoolReach: {
              type: Type.STRING,
              description: 'One of: High, Medium, Low, Unclear',
            },
            explanation: {
              type: Type.STRING,
              description:
                'Two concise sentences explaining why this person matches or does not match EDXSO outreach criteria.',
            },
            outreachAngle: {
              type: Type.STRING,
              description: 'One concise sentence on recommended outreach positioning.',
            },
          },
          required: [
            'commenterId',
            'llmContextScore',
            'ecosystemIndicators',
            'multiSchoolReach',
            'explanation',
            'outreachAngle',
          ],
        },
      },
    },
    required: ['assessments'],
  };

  const { text: classificationText, modelUsed } = await generateClassificationWithRetry(
    ai,
    promptContents,
    systemInstruction,
    responseSchema
  );

  const parsedJson = JSON.parse(classificationText) as {
    assessments?: LlmCommenterAssessment[];
  };
  const assessmentMap = new Map<string, LlmCommenterAssessment>();
  for (const a of parsedJson.assessments ?? []) {
    if (a?.commenterId) {
      assessmentMap.set(a.commenterId, a);
    }
  }

  // --- Step 3: Engagement Signal & Composite Weighted Ranking ---
  const maxPostsEngaged = Math.max(1, ...commenters.map((c) => c.postIds.length));

  const rankedDraft: RankedCommenter[] = commenters.map((commenter, idx) => {
    const emb = embeddingMetrics[idx];
    const llm = assessmentMap.get(commenter.id);

    const totalCommentChars = commenter.engagements.reduce(
      (acc, e) => acc + e.commentText.length,
      0
    );
    const breadthScore = Math.min(1, commenter.postIds.length / Math.max(2, maxPostsEngaged)) * 70;
    const depthScore = Math.min(1, totalCommentChars / 180) * 30;
    const engagementScore = Math.round(breadthScore + depthScore);

    const llmScore = llm
      ? Math.max(0, Math.min(100, Math.round(Number(llm.llmContextScore))))
      : emb.embeddingScore;

    const reachRaw = llm?.multiSchoolReach;
    const multiSchoolReach: RankedCommenter['multiSchoolReach'] =
      reachRaw === 'High' || reachRaw === 'Medium' || reachRaw === 'Low' || reachRaw === 'Unclear'
        ? reachRaw
        : 'Unclear';

    const initialComposite = Math.round(
      emb.embeddingScore * weights.embedding +
        llmScore * weights.llmContext +
        engagementScore * weights.engagement
    );

    return {
      ...commenter,
      rank: 0,
      relevanceScore: initialComposite,
      relevanceTier: tierFromScore(initialComposite),
      embeddingScore: emb.embeddingScore,
      llmContextScore: llmScore,
      engagementScore,
      matchedTargetPersona: emb.matchedTargetPersona,
      ecosystemIndicators:
        llm?.ecosystemIndicators && llm.ecosystemIndicators.length > 0
          ? llm.ecosystemIndicators.slice(0, 4)
          : ['Requires manual review'],
      multiSchoolReach,
      explanation:
        llm?.explanation ||
        `Evaluated via semantic embedding proximity to "${emb.matchedTargetPersona}" based on available role and comment context.`,
      outreachAngle:
        llm?.outreachAngle ||
        'Review LinkedIn profile and comment thread before initiating school-network outreach.',
    };
  });

  return {
    rankedCommenters: applyWeightsAndRank(rankedDraft, weights),
    classificationModelUsed: modelUsed,
  };
}
