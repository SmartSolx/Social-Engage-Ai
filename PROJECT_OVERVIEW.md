# Project Overview — Social Engage AI

## Product Vision
Social Engage AI helps professionals, entrepreneurs, marketers, creators, and businesses craft context-aware, human-sounding comments on **LinkedIn**, **Facebook**, and **X (Twitter)**—via both a web-based **AI Comment Studio** and an integrated **Manifest V3 Chrome Extension**.

## Preserved Extension Capabilities
- **Platforms:** LinkedIn, Facebook, X (Twitter) via modular DOM adapters in `extension/src/content/platforms/`.
- **6 Writing Tones:** `insightful` (Insightful), `question` (Question), `supportive` (Supportive), `contrarian` (Contrarian), `story` (Relatable), and `punchy` (Punchy).
- **5 AI Providers:** Groq, Google Gemini (AI Studio), OpenRouter, Cloudflare Workers AI, and Custom OpenAI-compatible endpoints, plus Demo Preview mode when no API key is configured.
- **Human-in-the-Loop:** Every comment is editable before copying or inserting; Social Engage AI never auto-posts without user review.

## Architecture Highlights
- **Frontend & API:** Next.js App Router + TypeScript + Tailwind CSS (`web/`).
- **Zero-Budget Storage:** Runs out-of-the-box with an atomic local JSON store (`web/.data/db.json`) for zero-cost local development/testing, and includes full PostgreSQL/Supabase migrations (`supabase/migrations/001_initial_schema.sql`) with Row Level Security for cloud deployment.
- **Shared Account & Quota:** Web and Chrome Extension share the same Writing Persona, platform toggles, subscription plan (`free`, `pro`, `premium`), and centralized monthly usage accounting.
