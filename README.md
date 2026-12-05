# FraudShield AI

**AI-Powered Scam Detection & Prevention Platform** built for the *"Fraud Shield: Fighting AI-Powered Scams"* hackathon challenge.

FraudShield AI helps everyday users—including elderly people, first-time smartphone users, students, and job seekers—spot suspicious messages and risky links before they lose money or personal information.

## Key Features

- **AI Message Scanner**: Analyzes SMS, WhatsApp messages, emails, job offers, bank alerts, and payment requests in plain English via a secure server-side Gemini endpoint (`POST /api/analyze`).
- **Local URL Risk Scanner**: Inspects web links locally for IP-based hosts, URL shorteners, `@` authority tricks, Punycode/unusual characters, lookalike spellings, and deceptive subdomains—**without ever visiting or fetching untrusted URLs**.
- **Heuristic Risk Assessment (0–100)**: Shows `LOW`, `MEDIUM`, or `HIGH` risk with detected indicators, quoted evidence, plain-English explanations, and independent verification advice.
- **Safety Assistant**: Clear protection checklist covering OTPs/PINs, high-pressure transfers, suspicious links, official contact verification, and emergency bank steps.
- **Privacy-Conscious Scan History**: Stores recent scan summaries locally in `localStorage` with numeric sequences masked and full message bodies omitted.

## Tech Stack

- **Frontend**: React 19 + Vite, JavaScript, CSS
- **AI SDK**: `@google/genai` (configurable via `GEMINI_MODEL`, defaulting to `gemini-4-hydrogen`)
- **Backend**: Node.js Vercel Serverless Function (`api/analyze.js`) + Vite local API dev middleware (`vite.config.js`)

## Project Structure

```text
├── api/
│   ├── _lib/
│   │   ├── gemini.js        # Server-side @google/genai client & strict JSON schema
│   │   └── validation.js    # Input limits & strict AI output validation
│   └── analyze.js           # POST /api/analyze Vercel serverless endpoint
├── src/
│   ├── components/          # Reusable UI components (Scanner, Gauge, Safety, History)
│   ├── data/examples.js     # 8 one-click test scenarios (scam, legit, URL)
│   ├── utils/
│   │   ├── historyStorage.js
│   │   └── urlAnalyzer.js   # Shared deterministic local URL pattern analyzer
│   ├── App.jsx
│   ├── main.jsx
│   └── styles.css
├── tests/
│   └── backend.test.mjs     # Unit + live Gemini scenario tests
├── .env.example
├── vercel.json
└── vite.config.js
```

## Local Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env.local` and add your Google Gemini API key:
   ```bash
   cp .env.example .env.local
   ```
   `.env.local` is excluded from Git in `.gitignore`. Never prefix server secrets with `VITE_`.

3. **Run locally**:
   ```bash
   npm run dev
   ```
   Vite serves the React frontend and automatically routes `POST /api/analyze` to `api/analyze.js` using your `.env.local` variables.

4. **Run tests & production build**:
   ```bash
   npm run test:backend
   npm run build
   ```

## Environment Variables

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` | Yes | — | Google Gemini API key (server-side only) |
| `GEMINI_MODEL` | No | `gemini-4-hydrogen` | Supported Gemini model ID (`gemini-4-hydrogen`, `gemini-3.8-flash`, `gemini-3.5-flash-lite`) |

## Deploy to Vercel

1. Push this repository to GitHub (confirm `.env.local` is not tracked).
2. Import the repository in [Vercel](https://vercel.com/).
3. Vercel automatically detects `vercel.json` (`npm run build`, output `dist`, and `api/analyze.js`).
4. In **Project Settings → Environment Variables**, add `GEMINI_API_KEY` (and optionally `GEMINI_MODEL`).
5. Deploy and test `POST /api/analyze` on your live URL.

## Disclaimer

FraudShield AI provides heuristic risk guidance and structural URL pattern checks. Risk scores are not calibrated fraud probabilities, and AI assessments cannot prove whether a message or website is fraudulent or legitimate. Always verify sensitive requests independently through official channels.
