# Social Engage AI

**Social Engage AI** is a subscription-based AI Social Media Engagement & Growth SaaS platform paired with a Manifest V3 Chrome Extension for **LinkedIn**, **Facebook**, and **X (Twitter)**.

## Workspace Structure

- `web/` — Next.js 16 (App Router, TypeScript, Tailwind CSS) public website, SaaS dashboard, AI backend, extension pairing/sync APIs, and admin panel.
- `extension/` — Chrome Manifest V3 extension (preserved platform adapters for LinkedIn, Facebook, and X, 6 writing tones, shadow-DOM popover UI, and SaaS account sync).
- `supabase/migrations/` — PostgreSQL / Supabase schema with Row Level Security (RLS) policies.

## Quick Start (Zero-Budget Local Mode)

```bash
cd web
npm install
npm run dev
```

Open `http://localhost:3000` to register your first account (the first registered user is automatically granted `admin` role for testing).

To load the Chrome Extension:
1. Open `chrome://extensions` in Chrome and enable **Developer mode**.
2. Click **Load unpacked** and select the `extension/` folder.
3. Click **Connect Account** in the extension popup to pair with `http://localhost:3000`.

## Documentation Index

- [PROJECT_OVERVIEW.md](./PROJECT_OVERVIEW.md)
- [DEVELOPMENT_ROADMAP.md](./DEVELOPMENT_ROADMAP.md)
- [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md)
- [API_DOCUMENTATION.md](./API_DOCUMENTATION.md)
- [CHROME_EXTENSION_INTEGRATION.md](./CHROME_EXTENSION_INTEGRATION.md)
- [ENVIRONMENT_SETUP.md](./ENVIRONMENT_SETUP.md)
- [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md)
- [SECURITY_CHECKLIST.md](./SECURITY_CHECKLIST.md)
- [TESTING_CHECKLIST.md](./TESTING_CHECKLIST.md)
