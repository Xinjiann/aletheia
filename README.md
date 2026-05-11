<div align="center">

**English** &nbsp;·&nbsp; [简体中文](README.zh.md)

# Aletheia

*ἀλήθεια — unconcealment*

> The opposite of forgetting. The state of things shown as they are.

</div>

---

We live inside curated views. Short videos, recommendation feeds, the timeline that knows what we'll click before we do — what we see is increasingly chosen for us. We absorb the opinions of those nearest, the framing of those loudest, and mistake it for our own understanding of the world.

Underneath the algorithm sits a deeper boundary: **language**. Language does not only gate which texts we can read. It carries the loyalties of a nation, the assumptions of a region, the silences of a regime. The same event reported in Russian, in English, and in Chinese is often not the same event at all. We rarely notice — because we rarely read all three.

To see clearly, a person needs a vantage point that does not exist by default — one that stands above any single language, any single algorithm, any single nation's framing. Such a vantage is what the ancients called *the view from above*, and what the Greeks called *aletheia*: things shown as they are, no longer hidden by the language that wraps them.

This is what Aletheia tries to be — modestly, partially, and without pretending to omniscience. A tool that lets one person, for one question, briefly stand where they could not stand alone.

## What it does

Give Aletheia a topic, a claim, or an event. It will:

- **Search across languages** — not just English, but the languages of the people the story is about.
- **Search across source types** — mainstream news, grassroots forums, regional press, reference works.
- **Cluster what it finds by viewpoint, not by source** — so you see the shape of the discourse, not just its volume.
- **Show you what is agreed, what is contested, and what is missing** — and let you trace every claim back to its original speaker, in their original language.

Aletheia does not tell you what is true. It shows you what is being said, by whom, and from where — and trusts you to judge. Replacing one filter bubble with a more confident one would defeat the purpose. We surface perspectives; we do not adjudicate them.

## Why this name

*Aletheia* (ἀλήθεια) is the Greek word for truth — but its literal meaning is *un-hiddenness*. Heidegger took up the term to describe the moment when something previously veiled appears as itself. We chose it because that is the texture of what this tool is trying to do: not to manufacture truth, but to lift veils — to let a thing be seen from more sides than the algorithm would have shown.

## Architecture

The system has two halves, deliberately separated.

```
┌────────────────────────────────────────────┐
│  web/   Next.js 15 + Vercel AI SDK         │
│   ├─ landing + query input                 │
│   ├─ /q/[id] streaming result page         │
│   └─ /api/query  ← BFF, proxies SSE        │
└──────────────┬─────────────────────────────┘
               │  SSE
               ▼
┌────────────────────────────────────────────┐
│  api/   FastAPI + LangGraph                │
│                                            │
│  Phase 1 — Open Agent Loop                 │
│   The agent decides which sources to seek  │
│   in which languages, until it declares    │
│   coverage and calls finish().             │
│                                            │
│  Phase 2 — Deterministic Synthesis         │
│   LangGraph: load → cluster → write cards  │
└──────────────┬─────────────────────────────┘
               │
               ▼
        ┌──────────────┐
        │  PostgreSQL  │  queries / findings / perspectives / events
        └──────────────┘
```

The key architectural choice: **Phase 1 is an open-ended agent loop** — the agent picks its own search strategy via tool calls, free to follow the topic wherever it leads. **Phase 2 is a deterministic pipeline** — forced clustering and structured output, so the user always sees a coherent map of viewpoints rather than a stream of consciousness. Flexibility where it serves the user, discipline where it protects them.

## Getting started

### Prerequisites
- Node.js 20+
- Python 3.11+
- Docker (for Postgres)

### 1. Start Postgres
```bash
docker compose up -d
```

### 2. Backend
```bash
cd api
python -m venv .venv && source .venv/bin/activate
pip install -e .
cp .env.example .env       # fill in MOONSHOT_API_KEY (Kimi)
python -m app.db.init      # create tables
uvicorn app.main:app --reload --port 8000
```

### 3. Frontend
```bash
cd web
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000.

## What works today

- End-to-end query → SSE stream → rendered perspective cards
- Open agent loop with tool dispatch (Tavily web search live; the rest stubbed and ready to wire)
- Postgres persistence: queries, findings, perspectives, events
- Phase 2 synthesis pipeline (LangGraph skeleton, force-JSON output)

## What we have not built yet

- Real `reddit_search`, `gdelt_search`, `x_search`, `wiki_multilang` — see `api/app/agent/tools/`
- Embedding-based pre-clustering for higher-quality perspective grouping
- Source-bias labelling (country, register, ownership — never political-spectrum scoring)
- Multilingual stance deduplication
- Consensus / dissent / blind-spot summary band on the result page

See [DESIGN.md](DESIGN.md) for the full design rationale and roadmap.

## Project layout

```
aletheia/
├── DESIGN.md                  # product & system design rationale
├── docker-compose.yml         # Postgres
├── web/                       # Next.js frontend + BFF
│   ├── app/
│   │   ├── page.tsx           # landing
│   │   ├── q/[id]/page.tsx    # streaming result page
│   │   └── api/query/         # BFF proxy to backend
│   ├── components/
│   └── lib/
└── api/                       # FastAPI backend
    ├── app/
    │   ├── main.py            # FastAPI entry
    │   ├── api/routes.py      # /query endpoints
    │   ├── agent/
    │   │   ├── loop.py        # Phase 1: open agent loop
    │   │   ├── synthesis.py   # Phase 2: LangGraph pipeline
    │   │   └── tools/         # tool implementations
    │   └── db/                # SQLAlchemy models + session
    └── pyproject.toml
```

---

<div align="center">

*A small attempt against a large enclosure.*

</div>
