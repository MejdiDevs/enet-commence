# ENET'Commence

A career-guidance and program-discovery web app for prospective students of **ENET'Com** (École Nationale d'Électronique et des Télécommunications de Sfax). It helps visitors work out which ENET'Com program fits them, and answers their questions with information taken from the school's own content.

Live: https://enet-commence.vercel.app

## What it does

- **AI chat agent** (`/chat`): the main feature. A tool-using assistant (Llama 3.3 70B through OpenRouter) that answers questions about programs, admission ranks, student life, clubs and contacts. Before answering it searches a vector knowledge base of ENET'Com content, and it replies with enrichment cards that link to the sources.
- **Diagnostic quiz** (`/quiz`): an adaptive multiple-choice questionnaire. A deterministic, weighted scoring engine matches the answers against program vectors and recommends one or two programs with an explanation. It makes no LLM calls, so results are instant and repeatable. The resulting profile can be passed to the chat as context.
- **General info** (`/`): a landing page with an overview of the school, its location and campus life.

## How it works

```
React + Vite SPA (Vercel)
 ├─ Quiz engine        src/engine, src/quiz-content   (client-side, config-driven)
 └─ Chat agent         src/components/Chat, src/api/tools.js
        │  OpenRouter chat + embeddings (via a Cloudflare Worker proxy, VITE_PROXY_URL)
        ▼
Supabase Postgres + pgvector   (embedded chunks of ENET'Com pages and program documents)
        ▲
Python ingestion pipeline      data_ingestion/   (crawl -> markdown -> bge-m3 embeddings -> upsert)
```

- **Frontend**: React 19, Vite, React Router, Tailwind CSS 4, Framer Motion, Lenis smooth scroll, react-markdown.
- **LLM and embeddings**: `meta-llama/llama-3.3-70b-instruct` and `baai/bge-m3`, called through a proxy Worker so the API key never reaches the browser. `api/embed.js` is a Vercel serverless function that calls Hugging Face for embeddings.
- **Knowledge base**: Supabase with pgvector. The `search_knowledge_base` tool embeds the user's query and retrieves the closest chunks.
- **Quiz content** lives in `src/quiz-content/` (axes, questions, program vectors, result summaries), so it can be edited without touching engine code.

## Project layout

| Path | Purpose |
|---|---|
| `src/App.jsx` | Routes and layout |
| `src/components/Chat/` | Chat UI, message bubbles, resource/enrichment cards |
| `src/components/Quiz/` | Quiz flow, questions, results |
| `src/components/GeneralInfo/` | Landing page |
| `src/engine/quizEngine.js` | Deterministic scoring engine |
| `src/quiz-content/` | Quiz axes, questions and program vectors |
| `src/api/` | Supabase client and agent tool definitions |
| `api/embed.js` | Serverless embeddings endpoint |
| `data_ingestion/` | Python crawl/ingest scripts, raw markdown of school pages, tests |
| `ENETCommence_PRD.md`, `ENETCommence_Quiz_PRD.md` | Product requirements for the chat agent and the quiz |
| `DESIGN.md` | Design notes |

## Getting started

Requirements: Node.js 20+ (the project deploys on 24.x).

```bash
npm install
cp .env.example .env   # then fill in your own values
npm run dev
```

Other scripts: `npm run build`, `npm run preview`, `npm run lint`.

### Rebuilding the knowledge base

```bash
cd data_ingestion
pip install -r requirements.txt
python ingest.py       # embeds raw_content/*.md with BAAI/bge-m3 into Supabase
```

This needs `SUPABASE_SERVICE_ROLE_KEY` in `.env` because row-level security is enabled.

## Deployment

Deployed on Vercel as a Vite app. `vercel.json` rewrites all routes to `index.html` for client-side routing. Set the variables from `.env.example` in the Vercel project settings.

## Security note

`.env` holds real keys and is git-ignored. Never commit it. The service-role key is for ingestion scripts only.
