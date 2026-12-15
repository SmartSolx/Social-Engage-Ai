# Testing Checklist

## Automated & Build Verification
- [x] `npm run build` in `web/` (TypeScript compilation, Next.js App Router, Tailwind CSS)
- [x] Live server API end-to-end verification:
  - [x] Health check (`GET /api/health`)
  - [x] User registration (`POST /api/auth/register`) & login (`POST /api/auth/login`)
  - [x] Writing Persona save & retrieve (`PUT /api/persona`, `GET /api/persona`)
  - [x] AI Comment Studio generation & usage accounting (`POST /api/ai/generate`, `GET /api/usage`)
  - [x] Chrome Extension pairing, sync & generation (`POST /api/extension/pair`, `POST /api/extension/pair/approve`, `GET /api/extension/sync`, `POST /api/extension/generate`)
  - [x] Admin RBAC & overview (`GET /api/admin/overview`)

## Manual Browser & Extension Verification
- [ ] Load `extension/` unpacked in `chrome://extensions`.
- [ ] Connect extension to `http://localhost:3000` via **Connect Account**.
- [ ] Verify AI badge & tone popover on LinkedIn, Facebook, and X comment boxes.
- [ ] Verify Copy and Insert Comment workflows on each platform.
