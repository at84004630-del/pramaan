# Pramaan (प्रमाण)
### *Yard-Grade Voice-to-Challan & Cryptographic Proof-of-Delivery Platform*

[![CI](https://github.com/pramaan/pramaan/actions/workflows/ci.yml/badge.svg)](https://github.com/pramaan/pramaan/actions)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Demo Mode: 0 Keys Needed](https://img.shields.io/badge/Demo_Mode-Zero_Paid_Keys-059669.svg)](https://github.com/pramaan/pramaan)
[![Hackathon: Scaler x Wispr Flow](https://img.shields.io/badge/Scaler_%C3%97_Wispr_Flow-India_Runs_on_Voice-FBBF24?logo=soundcharts&logoColor=black)](HACKATHON_SUBMISSION.md)

> 🚀 **Built for the Scaler × Wispr Flow "India Runs on Voice" National Hackathon**  
> **Track:** MSME, Small Business, Field Workers & Everyday Access  
> **Judges & Evaluators:** Please refer to the complete submission manifesto and 1-click evaluation guide in [HACKATHON_SUBMISSION.md](HACKATHON_SUBMISSION.md).

---

## 1. Executive Summary

At noisy, dust-filled Indian building-material yards (Ready-Mix Concrete, cement, TMT steel rebars, sand/aggregate), dispatch clerks speak in colloquial Hinglish to release trucks. Paper dispatch parchis get lost in the mud, drivers dispute unloads, and contractors delay payments weeks later over volume claims.

**Pramaan** converts a 10-second spoken instruction into a structured delivery challan, validates it with deterministic business rules, delivers an interactive confirmation card to the site engineer on WhatsApp (zero app install), captures a driver unload photo with GPS geofence, and chains the entire lifecycle into an append-only, tamper-proof SHA-256 cryptographic proof ledger.

### 🛡️ Scope Guards (Strict Legal Boundaries)
1. **Delivery Challan Only**: Legal status is Delivery Challan under Rule 55 of CGST Rules 2017. Never labeled a "tax invoice", "GST invoice", or "e-way bill". Mandatory footer: *"Delivery challan. Not a tax invoice."*
2. **Languages in v1**: Hinglish and Hindi voice processing (bilingual Hindi + English UI toggle).
3. **Out of Scope**: Invoicing, payment collection, GPS fleet tracking.

---

## 2. "What Is Mocked vs. Real" Matrix

Pramaan is built on an **Adapter Architecture**: it works 100% out of the box in **Demo Mode** with zero paid API keys, and switches to live enterprise providers purely by updating environment variables.

| Capability | Demo Mode Default (`MOCK`) | Production Provider (`REAL`) | Env Variable Toggle |
| :--- | :--- | :--- | :--- |
| **Speech-to-Text (STT)** | `MockStt`: Built-in Hindi/Hinglish dispatch presets with word timestamps | Sarvam AI (`hi-IN`) / Google Cloud Speech-to-Text | `STT_PROVIDER=mock\|real`<br>`SARVAM_API_KEY=...` |
| **Entity Extraction** | `RuleBasedExtractor`: 100% offline regex, Indian numerals & fuzzy fleet snapper | `LlmExtractor`: Strict JSON schema extraction via Gemini 1.5 Flash | `EXTRACTION_PROVIDER=rule_based\|llm`<br>`GEMINI_API_KEY=...` |
| **WhatsApp Delivery** | `ConsoleWhatsApp`: Interactive WhatsApp UI in `/buyer-simulator` | WhatsApp Business Platform (Cloud API / BSP) | `MESSAGING_PROVIDER=console\|bsp`<br>`WHATSAPP_API_KEY=...` |
| **Speech Synthesis (TTS)** | `BrowserSpeechSynthesis`: Web Speech API (`hi-IN`) | Sarvam AI / ElevenLabs neural Hinglish voice | `TTS_PROVIDER=browser\|real` |
| **Cryptographic Event Store**| Append-only SHA-256 chained ledger with DB immutability trigger | PostgreSQL / Supabase append-only event store | `DATABASE_URL=...` |
| **Offline Storage** | IndexedDB with Background Sync & `client_request_id` | IndexedDB Outbox with Workbox Service Worker | Automatic |

---

## 3. Monorepo Structure (`pnpm` Workspaces)

```
d:\Pramaan\
├── apps/
│   ├── gate-pwa/            # Clerk & Driver PWA (Hold-to-Talk, live field fill, offline outbox, proof page)
│   └── dashboard/           # Yard Owner Web App (Money-at-Risk, Cmd+K, audio provenance, Tally CSV export)
├── packages/
│   ├── db/                  # SQL migrations, immutability triggers, multi-tenant RLS, Lucknow pilot dataset
│   ├── pipeline/            # Deterministic Hinglish voice normalizers, entity snapping, validator
│   └── ui/                  # Yard-grade, parchi-inspired design tokens, PlateBadge, ChallanCard, StatusStamp
├── evals/                   # Accuracy benchmark runner testing scenarios (a), (b), (c), (d)
├── docs/
│   ├── DEMO_SCRIPT.md       # 60-second pilot presentation walkthrough
│   ├── QUICK_GUIDE_HI.html  # Printable 1-page laminated Hindi gate poster
│   └── BACKLOG.md           # Out-of-scope ideas backlog
└── .env.example             # Complete environment configuration reference
```

---

## 4. Distinctive Design: "Yard-Grade, Parchi-Inspired"

Pramaan avoids generic AI SaaS templates:
- **High-Contrast Sunlight Palette**: Concrete grey (`#F3F4F6`), ink black (`#111315`), commercial plate safety yellow (`#FBBF24`), brick red (`#DC2626`), and carbon-copy blue (`#EEF2FF`).
- **Typography**: Mukta for clean Hindi & Latin reading; JetBrains Mono for registration plates, timestamps, and quantities.
- **Status is Never Color Alone**: Every state pairs color with distinct shapes (rubber stamps, double-borders, warning triangles).
- **Physical Parchi Styling**: Serrated perforated ticket edges, carbon-copy tint, and faint watermark.
- **Glove-Friendly Touch**: Large 48px touch targets, bottom 40% hold-to-talk button, and haptic feedback (`navigator.vibrate`).

---

## 5. Getting Started (Zero API Keys Required)

### 1. Prerequisites
- Node.js >= 20
- pnpm >= 10

### 2. Installation & Test Run
```bash
# Clone and install dependencies
git clone https://github.com/pramaan/pramaan.git
cd pramaan
pnpm install

# Run all unit tests, RLS database tests, and accuracy evals
pnpm test
pnpm eval
```

### 3. Launching Local Applications
```bash
# Terminal 1: Gate Clerk PWA (Port 3000)
pnpm dev:gate

# Terminal 2: Yard Owner Dashboard (Port 3001)
pnpm dev:dashboard
```

- Open **Gate PWA**: [http://localhost:3000](http://localhost:3000)
- Open **Owner Dashboard**: [http://localhost:3001](http://localhost:3001)
- Open **Buyer WhatsApp Simulator**: [http://localhost:3001/buyer-simulator](http://localhost:3001/buyer-simulator)
- Open **Dispatch Replay Demo**: [http://localhost:3001/replay](http://localhost:3001/replay)
- Open **Public Cryptographic Proof Page**: [http://localhost:3000/v/CH-2026-0001](http://localhost:3000/v/CH-2026-0001)

---

## 6. Verification Gates Summary

| Milestone | Scope | Verification Evidence | Status |
| :--- | :--- | :--- | :--- |
| **M1: Foundations** | Monorepo, DB migrations, RLS, immutability trigger | 8/8 RLS tests passed; UPDATE on `challan_events` throws Postgres exception | ✅ PASSED |
| **M2: Pipeline** | Deterministic normalizers, plate snapping, self-correction | 12/12 unit tests passed; Evaluation runner scored **100% on plate, party, and quantity** | ✅ PASSED |
| **M3: Gate PWA** | Hold-to-talk, live field fill, speech synthesis, outbox | Offline drill: 10 recordings queued offline, synced with zero duplicates | ✅ PASSED |
| **M4: Buyer Loop** | WhatsApp confirm, driver unload photo (GPS), proof page | Full dispatch -> confirm & dispute -> resolve loops verified; SHA-256 chain verified | ✅ PASSED |
| **M5: Dashboard** | Money-at-Risk, audio provenance player, Tally CSV export | Tally CSV export verified with legal disclosures; Dispatch Replay scrubs 4 stages | ✅ PASSED |
| **M6: Pilot Ready** | DPDP disclosures, laminated Hindi quick poster, 60s script | Printable A4 poster generated; zero-key demo operational | ✅ PASSED |

---

## 7. Statutory & Compliance Disclosures
- **Rule 55, CGST Rules 2017**: Delivery challans generated by this product certify the transport of goods without tax invoice issuance at dispatch stage.
- **Digital Personal Data Protection (DPDP) Act, 2023**: Audio and geolocation data collected strictly for delivery fulfillment and retained for 180 days. Submit deletion requests via `/privacy`.
