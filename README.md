<div align="center">
  <img src="app/icon.svg" alt="PaisaPilot logo" width="64" height="64" />
  <h1>PaisaPilot</h1>
  <p><strong>X-ray any money document, check every rupee, and ask about it in Bengali, Hindi or English.</strong></p>
  <p>
    Built for the <strong>Sarvam Year-End Hackathon 2026</strong> · Track: <em>Save More Money</em><br/>
    <strong>Educational tool, not financial advice.</strong>
  </p>
</div>

---

## Live Link

- **Live URL:** https://paisapilot-ebon.vercel.app/
- **Health Check:** Open `/api/health` on the live URL — both `sarvam` and `database` must return `true`.

---

## The Problem

Indian households receive bank statements, bills, and financial PDFs that are dense, hard to verify, and overwhelmingly English-only:
1. **Silent extraction errors:** OCR tools often drop a row or misread a digit without telling you. PaisaPilot runs a deterministic **row-by-row balance check** (`opening + credits − debits = closing`) in integer paise so you know immediately whether every rupee is accounted for.
2. **Language & literacy barrier:** Most money apps assume fluent English and financial jargon. PaisaPilot explains your spending, recurring leaks, and saving concepts in **Bengali (`বাংলা`), Hindi (`हिन्दी`), and English** — by text or voice.
3. **Product pushing:** Many financial platforms rank or push funds and stocks. PaisaPilot is strictly an **educational tool, not financial advice** — no buy/sell calls, no scores, and no "recommended" badges.

---

## Five Sarvam AI Products Used

All Sarvam AI calls run strictly on the server via `lib/server/sarvam.ts` using `SARVAM_API_KEY` (never exposed to the browser) and are protected by per-user and global 24-hour usage quotas in Supabase (`consume_quota`).

| Sarvam Product | Model / Endpoint | Purpose in PaisaPilot | File Paths |
|---|---|---|---|
| **Document AI** | `docAi.extract` / `parse` / `getStatus` / `getResults` | Extracts bank statement rows from PDF/PNG/JPG uploads and parses RHP/quarterly PDFs for research. | `app/api/documents/route.ts`, `app/api/documents/[id]/route.ts`, `scripts/ingest.ts` |
| **Sarvam 105B** | `sarvam-105b` (`chat.completionsV2`) | Tool-grounded Q&A in Bengali, Hindi, and English; summarises ingested IPO/company PDFs. | `app/api/chat/route.ts`, `scripts/ingest.ts` |
| **Sarvam Prism** | `sarvam-prism` (`decisions.create`) | Categorises ambiguous transaction narrations when deterministic merchant rules cannot decide. | `lib/server/categorise.ts` |
| **Saaras v4** | `saaras:v4` (`speechToText.transcribe`) | Transcribes spoken financial questions (up to 28 s) in `en-IN`, `hi-IN`, and `bn-IN`. | `app/api/voice/transcribe/route.ts` |
| **Bulbul v4 Flash** | `bulbul:v4-flash` (`textToSpeech.convert`) | Reads answers aloud on demand using `roopa_bn_conversational`, `simran_hi_assistant`, and `simran_en_customer`. | `app/api/voice/speak/route.ts` |

---

## Architecture

```mermaid
flowchart LR
  Browser["Browser (Next.js App Router)"]
  SB["Supabase Postgres + Anonymous Auth (Row Level Security)"]
  API["Next.js API Routes (Bearer Token Auth)"]
  Sarvam["Sarvam AI (Doc AI, 105B, Prism, Saaras v4, Bulbul v4 Flash)"]
  MFAPI["MFAPI.in (AMFI Mutual Fund NAVs)"]

  Browser -->|"Reads, category edits, goals, delete-all (lib/client.ts)"| SB
  Browser -->|"Uploads, chat, voice, import"| API
  API -->|"User-scoped queries + consume_quota()"| SB
  API -->|"SARVAM_API_KEY (server-only)"| Sarvam
  API -->|"GET /api/funds (no key)"| MFAPI
```

- **Privacy & Isolation:** Every browser receives an anonymous Supabase session. Row Level Security (`supabase/schema.sql`) ensures Visitor B sees zero rows from Visitor A. Uploaded files are sent to Sarvam AI to be read and are **not stored** by PaisaPilot.
- **Integer Paise Arithmetic:** All money math (`lib/money.ts`, `lib/analytics.ts`, `lib/insights.ts`) operates on integer paise to avoid floating-point drift.

---

## Screenshots

### Desktop (1440×900)

| Landing | Statement X-Ray |
|---|---|
| ![Landing desktop](docs/screenshots/desktop-landing.png) | ![X-Ray desktop](docs/screenshots/desktop-xray.png) |

| Money Overview & Insights | Ask PaisaPilot |
|---|---|
| ![Money desktop](docs/screenshots/desktop-money.png) | ![Ask desktop](docs/screenshots/desktop-ask.png) |

### Money Bridge & Mobile (390×844)

| Money Bridge (Desktop) | Landing (Mobile) | X-Ray (Mobile) | Money (Mobile) |
|---|---|---|---|
| ![Bridge desktop](docs/screenshots/desktop-bridge.png) | ![Landing mobile](docs/screenshots/mobile-landing.png) | ![X-Ray mobile](docs/screenshots/mobile-xray.png) | ![Money mobile](docs/screenshots/mobile-money.png) |

---

## Features Verified

- **Statement X-Ray (`/xray`):** Synthetic sample loader, CSV import (`public/sample-statement.csv`), and PDF/PNG/JPG upload (`public/sample-statement.pdf` verified at 49 rows). Runs `reconcile()` for `"Every rupee accounted for"`, highlights mismatches, and flags yearly spending leaks.
- **Money Overview (`/money` & `/money/report`):**
  - **"Where did my money go"** plain-language monthly snapshot in English, Hindi, and Bengali.
  - **Savings rate, average daily spend, and month-over-month category changes.**
  - **Monthly budgets** per category (stored in `localStorage`, cleared on "Delete all my data") with 80% warning, over-budget, and projected-overrun states.
  - **"Worth checking"** review items (possible duplicates, bank charges, unusual spikes — never worded as fraud).
  - **Upcoming bills & month-end balance estimate** (clearly labelled as an estimate).
  - **Spending & trend charts, savings simulator, goals, inline category editing, and printable PDF report (`/money/report`).**
- **Ask PaisaPilot (`/ask`):** Multilingual Q&A (`en-IN`, `bn-IN`, `hi-IN`), evidence drawer showing exact transaction rows, on-demand TTS playback, and educational guardrails (refuses buy/sell/pick advice and ignores prompt injections in CSV descriptions).
- **Explore & Money Bridge (`/explore/funds`, `/explore/fd`, `/explore/ipo`, `/explore/stocks`, `/bridge`):** Mutual fund search/comparison/SIP illustration, verified bank FD rates across tenures + maturity calculator, pre-computed IPO & company summaries with PDF page numbers, and neutral 5-column Money Bridge comparison.
- **Privacy (`/privacy`):** Transparent data disclosure and one-click **"Delete all my data"**.

---

## Setup Steps

### 1. Prerequisites
- **Node.js `>= 22`**
- A free **Supabase** project
- A **Sarvam AI** API key *(optional for sample mode — the app builds, runs, and reconciles sample data without keys)*

### 2. Install & Configure
```bash
git clone https://github.com/adarsh-aur/paisapilot.git
cd paisapilot
npm install
cp .env.example .env.local
```

In your **Supabase** project:
1. Open the **SQL Editor** and run `supabase/schema.sql`.
2. Go to **Authentication → Sign In / Providers** and enable **Anonymous sign-ins**.
3. Fill `.env.local` (never commit this file):
   - `SARVAM_API_KEY`
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `SUPABASE_SECRET_KEY`

### 3. Run Locally & Test
```bash
npm run dev          # http://localhost:3000
npm run typecheck    # TypeScript check
npm test             # 19 unit tests + PGlite RLS & quota tests
npm run build        # Production build
npx playwright test  # Desktop (1440x900) & Mobile (390x844) E2E suite
```

### 4. Deploy to Vercel
1. Import the GitHub repository into Vercel.
2. Add the same four environment variables (`SARVAM_API_KEY`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`) in **Project Settings → Environment Variables**.
3. Deploy and verify `/api/health` returns `{"sarvam":true,"database":true}`.

---

## Data Sources

- **Bank FD Rates (`data/fd-rates.json`):** Verified on `2026-12-29` from official bank pages for State Bank of India, HDFC Bank, and ICICI Bank (12, 24, 36, and 60-month tenures; general and senior citizen rates). Includes the DICGC ₹5 lakh per-depositor-per-bank insurance note.
- **Mutual Funds (`/api/funds`):** Live scheme search and AMFI NAV history from [MFAPI.in](https://www.mfapi.in/) (no API key required).
- **IPO & Company Research (`data/research.json`):** Pre-computed summaries from official Red Herring Prospectuses and Q2FY27 quarterly press releases (Transline Technologies, Shriram Food Industry, TCS, Infosys, Reliance Industries) with PDF page numbers. Transline issue window (`Open 28 to 30 Dec 2026`) sourced from [Dhan](https://dhan.co/blog/ipo/transline-technologies-ipo-in-focus/).
- **Sample Data (`lib/sample.ts`, `public/sample-statement.*`):** 100% synthetic 3-month statement.

---

## Limitations

- **Educational tool, not financial advice:** PaisaPilot does not recommend buying, selling, or picking any stock, fund, or deposit.
- **Upload limits:** PDF, PNG, and JPG uploads are capped at **4 MB** and **10 pages**; password-protected PDFs are rejected with a prompt to unlock them first. CSV imports accept up to **1,000 rows**.
- **Usage quotas:** Daily per-user and global quotas (`quota_limits` in Supabase) protect AI credits; once reached, sample data and deterministic analytics continue working.
- **Not tested in automated runs:**
  - Live microphone hardware recording (`MediaRecorder` → `/api/voice/transcribe`) in a headless environment.
  - `npm run ingest` against a fresh PDF during the final freeze pass (`data/research.json` was pre-populated).
  - Live TradingView iframe rendering in headless/offline browser checks (`SafeTradingView` hides the frame cleanly when blocked while keeping the company summary).
- **Authentication**: No sign-up needed. Each visitor gets a private anonymous Supabase account, with row-level security keeping data separate. Email or Google login is planned to sync across devices.
---

## License

[MIT](LICENSE)
