# EDXSO Discovery — LinkedIn School Influencer Discovery Tool

An AI-powered research workbench and CLI tool that takes a topic phrase (benchmark: `"K12 B2B Sales"`), discovers five relevant LinkedIn posts, de-duplicates commenters with full post-to-commenter traceability, and ranks profiles semantically using Google Gemini embeddings and structured contextual classification.

## Six-Stage Workflow

1. **Phrase Input** — Accepts any topic phrase via Web UI or CLI with a compliant input source.
2. **Post Discovery** — Outputs 5 LinkedIn posts (URL, author, headline, date, snippet, comment count).
3. **Commenter Extraction** — Normalizes profile URLs and de-duplicates commenters across posts while keeping every engaged post ID and verbatim comment.
4. **AI Analysis** — Runs server-side semantic vector embeddings (`gemini-embedding-2`) and structured JSON contextual classification (`gemini-4-hydrogen`).
5. **Semantic Ranking** — Interactive ranked table, live weight sliders, filters, and docked profile inspector.
6. **Results & Export** — Deliverable-ready list of 5 post links + ranked commenter profile links, Copy Summary, and formula-safe CSV / schema-versioned JSON exports.

## Compliant Data Retrieval Paths

LinkedIn does not offer a public API for phrase-based post search or comment retrieval, and automated scraping violates LinkedIn's Terms of Service. This tool supports two compliant retrieval paths:

- **Clearly Labelled Test Dataset (Default Benchmark)**: Explicitly labelled demonstration fixture for `"K12 B2B Sales"` (5 posts, 23 comment events, 16 unique profiles including cross-post overlaps and non-K12 distractors). Every URL uses a `demo-fixture-*` slug and disclosure metadata is included in the UI and exports.
- **Supplied Post URLs & Authorised Exports**: Accepts user-supplied LinkedIn post URLs and lawfully exported CSV/JSON commenter records (paste or file upload).

## AI/ML Ranking Methodology

```text
Relevance Score = 0.35 × EmbeddingSimilarity + 0.50 × LLMContextScore + 0.15 × EngagementSignal
```

- **Embedding Similarity (35%)**: `gemini-embedding-2` (3072-dim vectors) measures cosine similarity against 5 canonical EDXSO school-ecosystem persona anchors.
- **LLM Contextual Fit (50%)**: `gemini-4-hydrogen` with a strict JSON `responseSchema` evaluates professional context, school-ecosystem indicators, and multi-school reach beyond literal keyword matches.
- **Engagement Signal (15%)**: Combines cross-post engagement breadth (70%) and comment depth (30%).

## Setup & Usage

```bash
npm install
# Configure GEMINI_API_KEY in .env (see .env.example)

# Run web workbench on http://localhost:3000
npm run dev

# Build and run in production
npm run build
NODE_ENV=production npm start

# Run end-to-end CLI pipeline on benchmark dataset and export CSV + JSON
npm run discover -- --phrase "K12 B2B Sales" --out ./exports

# Run CLI pipeline with your own supplied posts + commenters JSON file
npm run discover -- --phrase "K12 B2B Sales" --input ./supplied.json --out ./exports
```

## Export Schema & Compliance

- Exported JSON files follow the formal JSON Schema in [`schema/output.schema.json`](./schema/output.schema.json) with full post-to-commenter traceability.
- Only outreach-necessary professional metadata is stored, and no unauthorised LinkedIn scraping or authentication bypass is performed.

