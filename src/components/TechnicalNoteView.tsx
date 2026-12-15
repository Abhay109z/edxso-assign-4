export function TechnicalNoteView() {
  return (
    <div className="max-w-4xl mx-auto px-6 py-10 space-y-10">
      <header className="space-y-2 border-b border-white/[0.08] pb-6">
        <p className="text-xs font-medium text-[#7C9BF5]">
          Technical Note · Architecture, AI Methodology &amp; Compliance
        </p>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#F4F5F7]">
          EDXSO LinkedIn School Influencer Discovery Tool
        </h1>
        <p className="text-sm text-[#9CA3AF] leading-relaxed max-w-3xl">
          Architecture overview, compliant LinkedIn data retrieval boundaries, hybrid semantic
          embedding and LLM ranking logic, limitations, and CLI setup.
        </p>
      </header>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-[#F4F5F7]">
          01. Six-Stage Pipeline Architecture
        </h2>
        <p className="text-sm text-[#D1D5DB] leading-relaxed">
          All Gemini AI requests run strictly server-side via Express endpoints (
          <code className="font-mono text-xs text-[#A5BBFA]">/api/discover</code> and{' '}
          <code className="font-mono text-xs text-[#A5BBFA]">/api/analyze</code>). Immutable post
          identifiers (<code className="font-mono text-xs text-[#A5BBFA]">POST-01</code>–
          <code className="font-mono text-xs text-[#A5BBFA]">POST-05</code>) propagate across
          every stage to preserve end-to-end post-to-commenter traceability.
        </p>

        <div className="bg-[#111318] border border-white/[0.08] rounded-lg divide-y divide-white/[0.06] text-xs">
          {[
            [
              '1. Phrase Input',
              'Accepts any topic phrase via UI or CLI (benchmark: "K12 B2B Sales") and selects a compliant input source.',
            ],
            [
              '2. Post Discovery',
              'Returns 5 LinkedIn post entries with URL, author, headline, publication date, snippet, and comment count.',
            ],
            [
              '3. Commenter Extraction',
              'Normalizes LinkedIn profile URLs to de-duplicate commenters across posts while keeping all engaged post IDs and comments.',
            ],
            [
              '4. AI Analysis',
              'Encodes 5 target persona anchors and all profiles via gemini-embedding-2 (3072-dim) and classifies context via gemini-4-hydrogen.',
            ],
            [
              '5. Semantic Ranking',
              'Combines embedding cosine similarity, LLM contextual fit, and cross-post engagement into a weight-tunable 0–100 score.',
            ],
            [
              '6. Results & Export',
              'Outputs the 5 post links, ranked commenter profile links, match rationales, and formula-safe CSV / JSON exports.',
            ],
          ].map(([stage, desc]) => (
            <div
              key={stage}
              className="p-4 grid grid-cols-1 sm:grid-cols-[200px_1fr] gap-2 items-baseline"
            >
              <span className="font-medium text-[#F4F5F7]">{stage}</span>
              <span className="text-[#9CA3AF] leading-relaxed">{desc}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-[#F4F5F7]">
          02. Data Retrieval Approach &amp; Compliance
        </h2>
        <p className="text-sm text-[#D1D5DB] leading-relaxed">
          LinkedIn does not offer a public API for phrase-based post search or comment retrieval,
          and automated scraping violates LinkedIn&apos;s User Agreement. This tool enforces strict
          compliance via two verified paths:
        </p>
        <div className="border-t border-white/[0.08] divide-y divide-white/[0.06] text-sm">
          <div className="py-3.5 space-y-1">
            <div className="font-medium text-[#F4F5F7]">
              1. Clearly Labelled Test Dataset (Default End-to-End Benchmark)
            </div>
            <p className="text-xs text-[#9CA3AF] leading-relaxed">
              An explicitly labelled demonstration fixture for &ldquo;K12 B2B Sales&rdquo; (5 posts,
              23 comment events, 16 unique profiles including cross-post overlaps and off-target
              B2B SaaS / Higher-Ed distractors). Every URL uses a clear{' '}
              <code className="font-mono text-[#D1D5DB]">demo-fixture-*</code> identifier and
              provenance disclosure is embedded in both UI and exports.
            </p>
          </div>
          <div className="py-3.5 space-y-1">
            <div className="font-medium text-[#F4F5F7]">
              2. Supplied Post URLs &amp; Authorised Exports
            </div>
            <p className="text-xs text-[#9CA3AF] leading-relaxed">
              Accepts manually supplied post URLs and lawfully exported CSV/JSON commenter records
              collected through authorised workflows or licensed B2B data providers.
            </p>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-[#F4F5F7]">
          03. AI/ML Methodology &amp; Ranking Formula
        </h2>
        <p className="text-sm text-[#D1D5DB] leading-relaxed">
          Keyword matching misranks generic SaaS reps whose headline says &ldquo;B2B Sales&rdquo;
          above school trustees or former principals who never use sales jargon. The ranking engine
          evaluates professional context via a calibrated hybrid formula:
        </p>

        <div className="bg-[#111318] border border-white/[0.08] rounded-lg p-5 space-y-4">
          <div className="font-mono text-xs sm:text-sm text-[#A5BBFA] tabular-nums">
            Relevance Score = 0.35 × EmbeddingSimilarity + 0.50 × LLMContextScore + 0.15 ×
            EngagementSignal
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-2 text-xs">
            <div className="space-y-1.5">
              <div className="font-medium text-[#F4F5F7]">Embedding Similarity (35%)</div>
              <p className="text-[#9CA3AF] leading-relaxed">
                <code className="font-mono text-[#D1D5DB]">gemini-embedding-2</code> computes
                3072-dimensional vectors for 5 EDXSO target personas and each commenter&apos;s full
                role, organisation, headline, and comments, scoring max cosine similarity.
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="font-medium text-[#F4F5F7]">LLM Contextual Fit (50%)</div>
              <p className="text-[#9CA3AF] leading-relaxed">
                <code className="font-mono text-[#D1D5DB]">gemini-4-hydrogen</code> with a strict
                JSON schema assesses school-ecosystem authority, multi-school reach, and comment
                depth, producing indicators and a 2-sentence explanation.
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="font-medium text-[#F4F5F7]">Engagement Signal (15%)</div>
              <p className="text-[#9CA3AF] leading-relaxed">
                Combines cross-post engagement breadth (70%) and substantive comment depth (30%) to
                surface consistently active ecosystem voices.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-[#F4F5F7]">
          04. Limitations, Path to Production &amp; Privacy
        </h2>
        <div className="border-t border-white/[0.08] divide-y divide-white/[0.06] text-xs text-[#9CA3AF] leading-relaxed">
          <div className="py-3.5">
            <span className="font-medium text-[#F4F5F7]">Production Data Path: </span>
            Replace Stage 2/3 with LinkedIn Marketing/Community Management Partner APIs (for
            authorised partner pages) paired with a licensed B2B enrichment provider behind the same
            connector interface.
          </div>
          <div className="py-3.5">
            <span className="font-medium text-[#F4F5F7]">Data Protection: </span>
            Only outreach-relevant professional metadata is processed; no personal emails or private
            contact details are collected. All processing is in-session with no remote PII database;
            production rollout should enforce retention TTLs, consent logs, and opt-out suppression
            under DPDP Act and GDPR.
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-[#F4F5F7]">05. Local Setup &amp; CLI</h2>
        <pre className="p-4 rounded-lg bg-[#111318] border border-white/[0.08] text-xs font-mono text-[#D1D5DB] overflow-x-auto leading-relaxed">
{`npm install
# Add GEMINI_API_KEY to .env (see .env.example)

# Run web workbench on http://localhost:3000
npm run dev

# Run full 6-stage CLI workflow and export CSV + JSON
npm run discover -- --phrase "K12 B2B Sales" --out ./exports`}
        </pre>
      </section>
    </div>
  );
}
