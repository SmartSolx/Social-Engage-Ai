# Deployment Guide — cPanel & Cloud Hosting

## Option A: Standard cPanel Web Hosting (Recommended for Node.js Selector)

> **Requirement:** Your cPanel account must include **Setup Node.js App** (CloudLinux Node.js Selector / Phusion Passenger) with **Node.js 20+** (Node.js 22 recommended).

### Step 1: Build the Production Bundle Locally
Because shared cPanel plans often have limited RAM during `next build`, build the Next.js app on your computer first:
```bash
cd web
npm install
npm run build
```

### Step 2: Prepare the Upload Package
Create a ZIP archive of the `web/` folder **excluding** `node_modules/` and `.data/`:
- Include: `.next/`, `public/`, `src/`, `package.json`, `package-lock.json`, `next.config.ts`, `server.js`, `tsconfig.json`
- Exclude: `node_modules/`, `.data/`, `.env.local`

### Step 3: Upload & Extract in cPanel
1. Log in to **cPanel** -> **File Manager**.
2. Create a folder outside `public_html` (for example: `/home/YOUR_CPANEL_USER/social-engage-ai`).
3. Upload your ZIP file into that folder and click **Extract**.

### Step 4: Create the Node.js Application in cPanel
1. In cPanel, open **Setup Node.js App** -> click **Create Application**.
2. Configure:
   - **Node.js version:** `22.x` (or `20.x`)
   - **Application mode:** `Production`
   - **Application root:** `social-engage-ai` (matching your folder path)
   - **Application URL:** Your domain (e.g. `yourdomain.com` or `app.yourdomain.com`)
   - **Application startup file:** `server.js`
3. Click **Create**.

### Step 5: Install Production Dependencies
In the **Setup Node.js App** screen:
- Click **Run NPM Install** (or copy the virtual environment command shown at the top of the page into cPanel **Terminal** and run `npm install --omit=dev`).

### Step 6: Configure Environment Variables
In **Setup Node.js App** -> **Environment variables**, add:
- `NODE_ENV` = `production`
- `NEXT_PUBLIC_APP_URL` = `https://yourdomain.com`
- `APP_AUTH_SECRET` = *(a 32+ character random string)*
- `APP_ENCRYPTION_KEY` = *(a 32+ character random string)*
- *(Optional)* `GROQ_API_KEY` or `GEMINI_API_KEY` for platform-managed AI
- *(Optional)* `RESEND_API_KEY` and `EMAIL_FROM` for sending Forgot Password emails
- *(Optional)* `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` if using Supabase PostgreSQL instead of the built-in persistent `web/.data/db.json` store.

### Step 7: Start & Enable SSL
1. Click **Restart** in **Setup Node.js App**.
2. In cPanel -> **SSL/TLS Status**, ensure **AutoSSL** is active for your domain (`https://`).
3. Visit `https://yourdomain.com/api/health` to confirm `{"ok":true,...}`.

### Step 8: Connect the Chrome Extension to Your Live Domain
1. Users can download the extension directly from your website's **Download Extension** button (`/downloads/social-engage-ai-extension.zip`).
2. After unpacking in `chrome://extensions`, enter `https://yourdomain.com` in **SaaS App URL** and click **Connect Account**.

---

## Option B: Vercel / Cloudflare Pages + Supabase
- **Framework Preset:** Next.js (`web/` root directory)
- **Database:** Run `supabase/migrations/001_initial_schema.sql` in Supabase and set the Supabase env vars (required for serverless platforms since local `.data/db.json` is not persistent across serverless invocations).
