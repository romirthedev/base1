# KnowBase — AI-Powered Internal Knowledge Base

> Replaces Guru, Slite, Tettra, and Notion wiki at half the price. AI search that actually works.

## What it does

Three things, done really well:

1. **Editor** — Rich text with Tiptap (slash commands, tables, code blocks, drag-and-drop). Feels like Notion but faster.
2. **AI Search** — Ask any question, get a cited answer from your actual docs. Streaming responses. No hallucinations. Powered by Claude.
3. **Importers** — Pull in Notion, Google Docs, markdown files. One click, fully indexed.

Plus: Slack bot, analytics dashboard, REST API, webhooks, verified docs, content gap detection.

## Stack

| Layer | Tech |
|---|---|
| Frontend | Next.js 14 (App Router) + Tailwind + shadcn/ui |
| Database | Supabase (Postgres + pgvector) |
| Auth | Clerk (Google/Okta SSO out of the box) |
| Editor | Tiptap |
| LLM | Anthropic Claude (claude-sonnet-4-6) |
| Embeddings | OpenAI text-embedding-3-small |
| Deploy | Vercel |

## Getting started

### 1. Clone and install

```bash
git clone <repo>
cd knowbase
npm install
```

### 2. Set up environment

```bash
cp .env.example .env.local
# Fill in all values
```

**Required services:**
- [Supabase](https://supabase.com) — create a project, enable pgvector extension
- [Clerk](https://clerk.com) — create an app, enable Google SSO
- [Anthropic](https://anthropic.com) — get an API key
- [OpenAI](https://openai.com) — get an API key for embeddings

### 3. Run the database migration

In the Supabase SQL editor, run `supabase/migrations/001_initial.sql`.

### 4. Start dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Architecture

### AI Search pipeline

```
User query
  → Generate embedding (OpenAI text-embedding-3-small)
  → Cosine similarity search against pgvector (top 10 chunks)
  → Build context string with doc titles + verified status
  → Stream answer from Claude (claude-sonnet-4-6)
  → Log query + sources for analytics
```

### Document indexing

When a doc is published or updated:
1. Chunk text (~500 tokens, 50-token overlap)
2. Batch-generate embeddings (OpenAI)
3. Delete old chunks, insert new ones
4. IVFFlat index keeps similarity search fast at scale

### Multi-tenancy

Every table has `workspace_id`. The Supabase service role client is used in API routes (trusting our own auth checks). All queries filter by workspace_id from the Clerk user's membership.

## Feature overview

### Editor
- Tiptap with slash commands (`/`) for all block types
- Formatting toolbar (bold, italic, links, alignment, lists)
- Tables, code blocks with syntax highlighting, task lists
- Auto-save on publish

### AI Search (`/search`)
- SSE streaming — answer appears word by word
- Sources shown before the answer starts streaming
- Verified docs shown with ✅ badge, surface first in results
- Thumbs up/down feedback logged for analytics
- Full conversation interface with follow-up questions

### Verified docs
- Admins can mark docs as verified/official
- pgvector returns verified docs first in similarity results
- Verified badge shown throughout the UI
- Stale verified docs flagged in analytics

### Analytics dashboard (`/analytics`)
- Total queries, satisfaction rate, avg response time
- **Content gaps** — questions with no good answer (tells you what to write)
- **Stale docs** — published docs not updated in 90+ days
- Most viewed docs
- Recent search history with feedback

### Importers
- **File upload** — markdown, HTML, plain text
- **Notion** — via integration token, can target a specific database
- **Google Docs** — export as HTML, upload (Drive API integration roadmap)

### Slack bot
- `/ask <question>` in any channel
- Full answer + source links posted in-channel
- Bot mentions also answered
- Uses same AI pipeline as web search

### REST API
Base: `/api/public/v1`

```
GET  /documents          List documents
POST /documents          Create document
GET  /search?q=...&mode=ai|fulltext   AI or full-text search
```

Authentication: `Authorization: Bearer kb_...`

### Webhooks
Events: `document.created`, `document.updated`, `document.deleted`
Each webhook POST includes `X-KnowBase-Signature: sha256=<hmac>` for verification.

## Pricing model

| Plan | Price | Limits |
|---|---|---|
| Free | $0/month | 5 users, 100 docs, 100 AI queries/month |
| Starter | $150/month | 20 users, unlimited docs, 2000 AI queries |
| Pro | $12/seat/month | Unlimited everything, SSO, API, browser ext |

## Roadmap

- [ ] Browser extension (surface relevant docs in any web app)
- [ ] Google Drive API integration (live sync)
- [ ] Confluence importer
- [ ] Document version history UI
- [ ] Semantic chunking (split on headers, keep tables intact)
- [ ] Custom embedding models / Voyage AI support
- [ ] SSO configuration UI (Okta, Azure AD)
- [ ] In-app notifications for stale content
