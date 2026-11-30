# ENET'Commence — Product Requirements Document

**Version:** 1.0
**Status:** Draft for build
**Owner:** [Project Owner]
**Last updated:** July 2026

---

## 1. Overview

**ENET'Commence** is a career-guidance and program-discovery platform for prospective students of ENET'Com (École Nationale d'Électronique et des Télécommunications de Sfax). It helps visitors figure out which ENET'Com program fits them through two complementary tools:

1. **Diagnostic Quiz** — a dynamic, branching questionnaire that adapts in real time to the user's answers and converges on a recommended program (or short list).
2. **Agent Chat** — a tool-using conversational agent, deeply grounded in ENET'Com's actual website content, program documents, and historical admission data, that answers open-ended questions and always responds with cited, linkable resources.

The chat agent is the product's primary surface ("bread and butter"). The quiz is a structured on-ramp that feeds a student profile into the agent, so a user who takes the quiz gets a chat session that already understands their interests.

### 1.1 Problem statement

Prospective students (and their parents) evaluating ENET'Com today have to self-navigate a static website and disconnected admission-stats documents to figure out which program (Telecom, Embedded Systems, CS/software tracks, etc.) fits their profile and whether their score/rank is realistic for that program. There's no guided, personalized discovery experience, and no single interface that combines program content, admissions data, and organizational context (like IEEE student branch activities) into coherent, trustworthy guidance.

### 1.2 Goals

- Give prospective students a fast, engaging way to discover the right-fit ENET'Com program.
- Ground every agent answer in real, verifiable ENET'Com sources — no invented facts, no unlinked claims.
- Present admission statistics (min/max rank and score by program/year) accurately, from a controlled dataset, never from fuzzy retrieval.
- Naturally surface IEEE student-branch involvement as a value-add where relevant, not as a forced insert.
- Ship an architecture that's cheap to run, cheap to maintain, and easy for one or two developers to operate without dedicated MLOps.

### 1.3 Non-goals (v1)

- No user accounts / login system (v1 is anonymous, session-based).
- No admissions application submission flow — this tool informs, it doesn't process applications.
- No live/scheduled re-crawling of the ENET'Com website — ingestion is a manual, re-run-on-demand pipeline (see §6).
- No multi-university comparison — ENET'Com only.

---

## 2. Users & use cases

**Primary user:** A Tunisian (or international) high school graduate / bac-holder deciding which ENET'Com program to apply to, evaluating fit against their interests and their bac score/rank.

**Secondary user:** Parents or guidance counselors researching on the student's behalf.

**Core use cases:**
1. "I don't know what I want to study, help me figure it out" → Quiz flow.
2. "I know I like X, tell me about program Y" → Direct chat.
3. "Is my score/rank competitive for program Z?" → Chat with structured stats lookup.
4. "What extracurriculars/opportunities exist at ENET'Com?" → Chat surfaces IEEE and other relevant activities.
5. "Where do I find [official document / admission page / social media]?" → Chat returns a resource card with a direct, real link.

---

## 3. System architecture

Two applications sharing one knowledge substrate:

```
┌─────────────────────────────────────────────────────────────┐
│                        Next.js Frontend                       │
│  ┌──────────────────┐        ┌────────────────────────────┐  │
│  │   Quiz Engine     │───────▶│   Chat Interface            │  │
│  │ (client + config) │ profile│ (bubbles + resource cards)  │  │
│  └──────────────────┘        └──────────────┬─────────────┘  │
└──────────────────────────────────────────────┼────────────────┘
                                                 │
                                     ┌───────────▼────────────┐
                                     │   Agent Orchestrator    │
                                     │  (Llama 3.3 70B via     │
                                     │   OpenRouter, tool loop)│
                                     └───────────┬────────────┘
                                                 │
                ┌────────────────┬───────────────┼───────────────┬─────────────────┐
                ▼                ▼               ▼               ▼                 ▼
        search_programs   search_website  get_program_   get_admission_   get_ieee_activities
        (pgvector)        (pgvector)      details          stats            generate_cards
                                          (Postgres)       (Postgres)       (formatter)
                                                 │
                                     ┌───────────▼────────────┐
                                     │   Supabase Postgres      │
                                     │   + pgvector extension   │
                                     └───────────────────────────┘
```

- **Quiz engine**: deterministic, client-side (or lightweight server route), no LLM calls, config-driven decision graph.
- **Agent**: Llama 3.3 70B Instruct via OpenRouter, native tool calling, tool loop implemented server-side.
- **Data layer**: one Supabase Postgres instance — pgvector for semantic search, plain relational tables for admission stats and canonical program records.
- **Ingestion**: offline/manual Python pipeline, re-run on demand (full re-embed, not incremental — see §6.5).

---

## 4. Tech stack

| Layer | Choice | Rationale |
|---|---|---|
| Frontend | Next.js + React, deployed on Vercel | Chat streaming, card components, quiz UI in one framework |
| Backend / API routes | Next.js API routes (or a small FastAPI service if the team prefers Python for the agent loop) | Keep infra minimal |
| LLM | **Llama 3.3 70B Instruct** via **OpenRouter** | Confirmed tool-calling support; strong price/capability tradeoff vs smaller Llama/Qwen variants |
| Database | Supabase Postgres | Single DB for structured + vector data |
| Vector search | pgvector (inside Supabase) | Corpus is small (low thousands of chunks) — a dedicated vector DB is unnecessary overhead |
| Embeddings | `bge-m3` (multilingual) via `sentence-transformers`, run locally | Free, no API dependency, handles French/Arabic/English content |
| Crawling (one-time) | Firecrawl (or Playwright fallback) | Clean markdown extraction, sitemap-driven |
| Document parsing | Manual structuring into JSON for program records; `unstructured.io` for bulk website page parsing | Fidelity matters most for program docs — hand-structure those |
| Hosting | Vercel (frontend/API) + Supabase (DB) | Minimal ops overhead for a small team |

---

## 5. Data model

### 5.1 Structured tables (Postgres — exact-lookup data)

**`programs`**
```
id                  uuid primary key
name                text            -- e.g. "Télécommunications"
slug                text unique
short_description   text
department          text
degree_type         text            -- e.g. "Ingénieur"
duration_years      int
created_at          timestamptz
updated_at          timestamptz
```

**`program_details`** (canonical structured record — the "ground truth" object)
```
id                  uuid primary key
program_id          uuid references programs(id)
curriculum          jsonb           -- structured: years -> semesters -> courses
career_outcomes     text[]
prerequisites       text
partnerships        text[]
tuition_info        text
source_doc_id       text            -- traceability to original provided document
last_reviewed       date
```

**`admission_stats`**
```
id                  uuid primary key
program_id          uuid references programs(id)
year                int
track               text            -- e.g. "Sciences", "Techniques", national exam track
min_score           numeric
max_score           numeric
min_rank            int
max_rank            int
notes               text
source              text            -- how this was provided (manual entry, official doc, etc.)
```
> This table is populated manually from data provided separately (not scraped). Never inferred, never embedded into the vector store.

**`ieee_activities`**
```
id                  uuid primary key
program_id          uuid nullable references programs(id)  -- null = general/all programs
title               text
description         text
benefit_summary      text           -- 1-2 sentence "why this matters to you" framing
url                 text
category            text            -- competition, workshop, chapter membership, publication, etc.
```

**`quiz_profiles`** (optional persistence for quiz→chat handoff, session-scoped)
```
id                  uuid primary key
session_id          text
dimension_scores    jsonb           -- e.g. { "hardware_software": 0.7, "theory_applied": 0.3, ... }
recommended_program_ids  uuid[]
created_at          timestamptz
```

### 5.2 Vector store (pgvector — semantic retrieval)

**`content_chunks`**
```
id                  uuid primary key
source_type         text            -- 'website' | 'program_doc'
source_id           text            -- URL for website, doc_id for program docs
program_id          uuid nullable references programs(id)
section_type        text            -- 'curriculum' | 'careers' | 'admission' | 'partnerships' |
                                     -- 'news' | 'faculty' | 'contact' | 'generic'
title               text
text                text            -- the chunk content
url                 text            -- canonical source URL, REQUIRED, non-null
content_hash        text            -- for full-wipe/rebuild tracking
embedding           vector(1024)    -- bge-m3 dimension
created_at          timestamptz
```

Indexes: HNSW or IVFFlat index on `embedding`; btree indexes on `program_id`, `section_type`, `source_type` for metadata pre-filtering (hybrid search).

---

## 6. Ingestion pipeline

Runs as an offline, manually-triggered Python pipeline. Not scheduled — re-run on demand when source data changes.

### 6.1 Crawl (one-time, re-run manually as needed)
- Pull `sitemap.xml` from the ENET'Com website to get the full page inventory.
- Crawl via Firecrawl (preferred) or Playwright fallback, output clean markdown per page.
- Store raw crawl output on disk (or Supabase Storage) as the permanent source archive — never re-crawl just to re-chunk.

### 6.2 Manual review pass
- Since this is a one-time crawl of a small site, a human skims classified pages and discards boilerplate/junk (nav menus, cookie banners, duplicate pages) before ingestion.

### 6.3 Classification & chunking
- Classify each page by type: program page / news / faculty / events / generic.
- Chunk at semantic boundaries (headings/sections), not fixed token windows — chunking strategy can differ per page type.
- Every chunk must carry: `source_type`, `source_id`, `url`, `section_type`, `program_id` (if applicable).

### 6.4 Program documents (provided separately)
- Hand-structure into the `program_details` JSON schema (§5.1) rather than relying on automated extraction — fidelity matters most here, corpus is small.
- Also chunk the same documents' prose sections into `content_chunks` for semantic search (curriculum descriptions, career narratives, etc.), separate from the canonical structured record.

### 6.5 Embedding
- Model: `bge-m3` (multilingual — required given French/Arabic content), run locally via `sentence-transformers`. Zero cost, no API dependency.
- **Update strategy: full re-embed.** Given corpus size (low thousands of chunks), the simplest and most robust approach is: `TRUNCATE content_chunks` → re-run chunking + embedding end-to-end → re-insert. No incremental diffing logic — it's not worth the engineering complexity at this scale. The entire pipeline (crawl output → chunk → embed → truncate → insert) should be a single idempotent, re-runnable script/command.

### 6.6 Admission stats & IEEE data
- Entered directly into `admission_stats` and `ieee_activities` tables via a simple seed script or admin form — not scraped, not embedded, sourced from separately provided data as specified by the project owner.

---

## 7. Quiz engine

### 7.1 Design
A weighted decision graph, not an LLM-driven quiz — deterministic, fast, fully testable, no hallucination risk.

- **Dimensions**: a fixed set of axes the quiz measures, e.g.:
  - `hardware_software` (hardware-leaning ↔ software-leaning)
  - `theory_applied` (research/theory ↔ applied/industry)
  - `domain_focus` (telecom ↔ embedded/electronics ↔ computer science ↔ networks)
  - `work_style` (independent/research ↔ team/project-based)
  - *(finalize exact dimensions against ENET'Com's actual program differentiators once program docs are provided)*

- **Nodes**: each question node has 3-4 answer options; each option carries a weight vector across the dimensions above.
- **Adaptive routing**: after each answer, recompute a running score vector. Select the next question based on which dimension currently has the **smallest score gap between leading candidate programs** (i.e., ask about what's still ambiguous, not a fixed script). This produces genuinely different question paths per user.
- **Termination**: stop when either (a) a confidence threshold is reached (one program's score clearly leads), or (b) a max depth (e.g. 8-10 questions) is hit.
- **Output**: top 1-2 candidate programs with a score breakdown ("This leans toward Telecommunications because of your answers on X and Y"), not a forced single verdict.

### 7.2 Implementation
- Quiz graph lives as a versioned **JSON/YAML config file**, not hardcoded logic — editable without redeploying core app code.
- Scoring logic runs client-side for zero-latency question transitions; the *config* itself can be fetched from a server route so it's updatable without a full redeploy.
- On completion, the resulting `dimension_scores` + `recommended_program_ids` are persisted to `quiz_profiles` (session-scoped) and passed to the chat agent as opening context when the user transitions to chat.

### 7.3 Content requirement
The actual question bank, answer options, and weight vectors must be authored against ENET'Com's real program differentiators — this requires the program documents (§6.4) as input before the graph can be finalized. Treat the graph structure/engine as buildable now, and the *content* of the graph as a dependent task once source docs are in hand.

---

## 8. Agent design

### 8.1 Model & runtime
- **Llama 3.3 70B Instruct** via OpenRouter, native tool calling (`tools` parameter, OpenAI-compatible schema).
- Server-side agentic loop: model call → inspect `tool_calls` → execute tool(s) → append `tool_result` → re-call model → repeat until a final text+card response is produced.
- Enable **structured/JSON tool-call validation** on responses (OpenRouter's Response Healing / schema validation) to reduce malformed tool-call risk given a 70B open model rather than a frontier proprietary one.

### 8.2 Tools

Each tool below needs a **precise, boundary-explicit description** in its function schema — this is the single highest-leverage detail for getting reliable tool selection out of a 70B model. Draft descriptions should explicitly state what a tool does NOT cover, to prevent overlap confusion (especially between `search_programs` and `search_website`).

**`search_programs`**
```json
{
  "name": "search_programs",
  "description": "Semantic search over ENET'Com program documents (curriculum, prerequisites, career outcomes, partnerships) provided directly by the school — NOT the public website. Use this for questions about what a program teaches, its career outcomes, or its structure. Do NOT use for admission cutoffs/scores (use get_admission_stats) or for general website content like news or contact info (use search_website).",
  "parameters": {
    "query": "string — natural language search query",
    "program_id": "string, optional — restrict to a specific program",
    "section_type": "string, optional — one of: curriculum, careers, prerequisites, partnerships"
  }
}
```

**`get_program_details`**
```json
{
  "name": "get_program_details",
  "description": "Fetch the complete canonical structured record for one specific program by ID — full curriculum tree, career outcomes, prerequisites, partnerships. Use this once a specific program has been identified as relevant, instead of assembling facts from multiple search_programs results.",
  "parameters": { "program_id": "string, required" }
}
```

**`get_admission_stats`**
```json
{
  "name": "get_admission_stats",
  "description": "Look up exact minimum/maximum admission rank and score for a program, by year. This is the ONLY source for numeric admission cutoffs — this data comes from a controlled dataset, not the website or program documents. Always use this tool for any question involving scores, ranks, or admission cutoffs; never estimate or recall these numbers from other sources.",
  "parameters": {
    "program_id": "string, required",
    "year": "integer, optional — omit to get all available years"
  }
}
```

**`search_website`**
```json
{
  "name": "search_website",
  "description": "Semantic search over the public ENET'Com website (news, events, faculty pages, contact info, general institutional content). Use for questions about school life, news, faculty, contact details, or anything not covered by program documents. Every result includes the source URL for citation. Do NOT use for curriculum/career details (use search_programs) or admission numbers (use get_admission_stats).",
  "parameters": {
    "query": "string, required",
    "section_type": "string, optional — one of: news, faculty, events, contact, generic"
  }
}
```

**`get_ieee_activities`**
```json
{
  "name": "get_ieee_activities",
  "description": "Fetch IEEE student branch activities, benefits, and opportunities relevant to a program or general to all programs. Use when a student's interests suggest they'd benefit from extracurricular technical involvement (research orientation, competitions, hands-on projects) — mention naturally, only when genuinely relevant to what the student has expressed interest in, not on every response.",
  "parameters": { "program_id": "string, optional" }
}
```

**`generate_resource_cards`**
```json
{
  "name": "generate_resource_cards",
  "description": "Format a final set of source URLs and structured facts into typed resource cards for the chat UI. Call this as the last step before responding whenever the answer references a program, a website page, admission stats, or IEEE activity — the chat bubble text and cards are rendered separately, so factual detail should live in the card data, not be replicated at length in prose.",
  "parameters": {
    "cards": [
      {
        "type": "website_link | program_summary | admission_stat | ieee_activity | social",
        "title": "string",
        "description": "string",
        "url": "string",
        "meta": "object, optional — e.g. { min_score, max_score } for admission_stat cards"
      }
    ]
  }
}
```

### 8.3 System prompt (behavioral, not data-stuffed)
The system prompt should cover *behavior*, not facts:
- Identity: "You are the ENET'Commence guidance agent for ENET'Com."
- Always ground factual claims in a tool result; never state admission numbers, program details, or URLs from memory.
- Always call `generate_resource_cards` before finishing a response that references specific programs, pages, stats, or IEEE activities.
- Mention IEEE involvement only when it's relevant to what the student has expressed interest in — never as a forced add-on.
- If quiz profile context is present (dimension scores / recommended programs), use it to bias tool queries and framing, but still verify facts via tools rather than assuming.
- Respond in the user's language (French/Arabic/English) based on their input.

### 8.4 Output contract
Every agent turn returns:
```json
{
  "text_response": "string — the chat bubble content",
  "cards": [ /* typed card objects from generate_resource_cards */ ]
}
```
The frontend renders `text_response` as the message and maps `cards` to card components below the bubble. The agent should never hand-format markdown-as-a-card — cards are structured data, not text formatting.

---

## 9. Frontend / UX

### 9.1 Screens
1. **Landing** — brief framing, choice of "Take the quiz" or "Just ask a question" (both lead into the same chat surface).
2. **Quiz flow** — one question at a time, progress indicator, smooth transitions; ends with a results screen (top program(s) + score breakdown) with a "Discuss this with the assistant" CTA into chat.
3. **Chat** — standard chat bubble UI; agent responses render text + a horizontally scrollable row of resource cards beneath each response where applicable.

### 9.2 Card types
| Card type | Contents |
|---|---|
| `website_link` | Title, short description, ENET'Com website URL |
| `program_summary` | Program name, 1-2 line summary, link to full details |
| `admission_stat` | Program, year, min/max score, min/max rank |
| `ieee_activity` | Title, benefit summary, link |
| `social` | Platform, handle/link |

### 9.3 Localization
Given ENET'Com's context, the UI copy and agent responses should support **French** at minimum, with Arabic and English as stretch/secondary — confirm priority order with stakeholders before locking scope.

---

## 10. Non-functional requirements

- **Latency**: agent responses should stream (token-by-token) to avoid perceived slowness during tool-loop turns; show a lightweight "checking ENET'Com resources..." indicator during tool calls.
- **Accuracy guardrail**: the agent must never state admission numbers except via `get_admission_stats`; never state a URL except one returned by a tool call. This should be enforced via system prompt instruction and spot-checked in QA (see §12).
- **Cost**: embedding is local/free; LLM inference cost scales with usage — Llama 3.3 70B via OpenRouter is priced in the $0.10/$0.32 per M tokens range (prompt/completion), which should be budgeted against expected traffic.
- **Data integrity**: `admission_stats` entries must always carry a `source` field for auditability, since this data is manually provided rather than scraped.
- **Session handling**: anonymous, session-scoped (no login) — quiz profile and chat history persist for the browser session only in v1.

---

## 11. Open items requiring input before full build

These are genuine dependencies, not just nice-to-haves — flagging them explicitly so the build isn't blocked silently:

1. **Program documents** (§6.4) — needed to finalize both the `program_details` schema content and the quiz's dimension/weight design (§7.3).
2. **Admission stats dataset** — exact format of the min/max rank/score data to be provided, and which years/tracks are covered.
3. **IEEE activity content** — list of current IEEE student branch activities/benefits to seed `ieee_activities`.
4. **ENET'Com sitemap access** — confirm sitemap.xml is reachable/complete, or whether a manual page-list is needed instead.
5. **Language priority** — confirm French/Arabic/English support order for v1 vs later.
6. **Branding assets** — ENET'Commence logo, color palette, typography direction for the frontend-design pass.

---

## 12. QA / evaluation plan

- **Tool-selection accuracy**: before building the full tool suite, test each tool individually against 20-30 varied queries to confirm the model reliably picks the right tool with correctly-formed arguments (per earlier discussion — 70B open models need this check more than frontier proprietary models do).
- **Citation integrity spot-check**: sample a set of agent responses and manually verify every URL/stat cited actually traces back to a real tool result, not a hallucinated one.
- **Quiz convergence testing**: run synthetic answer paths through the decision graph to confirm it converges within the max-depth bound and produces sensible program matches across a spread of profiles.
- **Bilingual/multilingual check**: verify retrieval quality holds across French/Arabic/English queries given the `bge-m3` embedding choice.

---

## 13. Build phases (suggested)

**Phase 1 — Foundation**
- Supabase schema (§5) provisioned.
- Ingestion pipeline (crawl → chunk → embed → insert) built and run once against real site content.
- Program documents hand-structured into `program_details`.

**Phase 2 — Agent core**
- Tool implementations (§8.2) built and unit-tested against the seeded DB.
- Agentic loop wired to Llama 3.3 70B via OpenRouter.
- Tool-selection accuracy QA pass (§12).

**Phase 3 — Quiz engine**
- Decision graph engine built (generic, content-agnostic).
- Quiz content authored against real program differentiators (dependent on Phase 1 data).

**Phase 4 — Frontend**
- Next.js chat UI + card components + quiz flow, per frontend-design guidance.
- Quiz → chat handoff wired end-to-end.

**Phase 5 — Polish & QA**
- Citation integrity spot-checks, bilingual testing, latency/streaming polish.
- Branding pass (ENET'Commence identity).

---

*End of PRD.*
