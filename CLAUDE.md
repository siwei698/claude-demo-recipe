# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

"家庭食材管家" — a mobile-first H5 app for managing household ingredient inventory, tracking shelf life/expiry, and getting AI-powered recipe recommendations via Claude API. Chinese-language UI.

## Development Commands

```bash
# Install all dependencies (root + server + client)
npm run install:all

# Run both server and client concurrently
npm run dev

# Run server only (Express, port 3001)
npm run dev:server

# Run client only (Vite, port 5173)
npm run dev:client

# Build client for production
cd client && npm run build
```

## Environment

Requires `ANTHROPIC_API_KEY` in `.env` at project root (see `.env.example`).

## Architecture

**Monorepo with three package.json files** (root, `server/`, `client/`).

- **Frontend**: Vue 3 + Vite + Vue Router. Mobile-first (375px base). Uses `lucide-vue-next` for icons. Vite proxies `/api` to `localhost:3001`.
- **Backend**: Node.js + Express (CommonJS). No database — reads/writes JSON files in `data/`.
- **AI**: `@anthropic-ai/sdk` in `server/services/ai.js`. Streams recipe recommendations via SSE (`POST /api/recipe/recommend`). Ingredients are classified by expiry urgency (expired → expiring soon → safe) in the prompt.

### Key Data Flow

Data is stored as JSON files in `data/`:
- `ingredients.json` — user's ingredient inventory (CRUD via `/api/ingredients`)
- `categories.json` — fixed category enum (vegetable, meat, seafood, etc.)
- `common-ingredients.json` — quick-add templates with preset shelf life
- `recipes-history.json` — saved AI recommendations (capped at 50)

File I/O goes through `server/utils/file.js` (`readJSON`/`writeJSON`), which resolves paths relative to `data/`.

### Client Structure

- `client/src/views/` — 4 views matching bottom tab navigation: Dashboard (`/`), AddIngredient (`/add`), IngredientList (`/list`), Recipe (`/recipe`)
- `client/src/api/index.js` — API client functions
- `client/src/utils/date.js` — date/shelf-life calculation helpers

### Server Routes

- `server/routes/ingredients.js` — GET (with `?category` filter), POST, PATCH `:id`, DELETE `:id`
- `server/routes/categories.js` — GET categories, GET common-ingredients
- `server/routes/recipe.js` — POST `/recommend` (SSE stream), GET `/history`

### Shelf Life Business Rules

- Expiry = purchaseDate + shelfLifeDays
- **Safe** (green): remaining > shelfLifeDays × 30%
- **Expiring soon** (orange): 0 < remaining ≤ shelfLifeDays × 30%
- **Expired** (red): remaining ≤ 0

## PRD

Full product requirements document is at `docs/prd.md`.
