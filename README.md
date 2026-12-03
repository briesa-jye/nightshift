# Nightshift

Property management back office sold as finished work. Working name.

- Business model: [docs/BUSINESS_MODEL.md](docs/BUSINESS_MODEL.md)
- Customer interviews: [docs/INTERVIEW_SCRIPT.md](docs/INTERVIEW_SCRIPT.md)
- Month-end timing: [docs/TIMING_SHEET.md](docs/TIMING_SHEET.md)
- Landing page: `app/page.tsx`, design system carried over from Fintrack

```bash
npm run dev
```

```bash
npm test
```

## The platform

Open `/signup`, keep the sample rent roll, then press **Run the shift now**.

- `lib/engine.ts` — the overnight run, approvals and month end as pure functions
- `/dashboard/trust`, `trades`, `complaints`, `safety` — trust accounting, trades register, complaints and safety check dates
- `lib/importers.ts`, `lib/csv.ts` — CSV in and out
- `app/dashboard/*`, `components/views/*` — the screens

## What this preview is not

- No server, database or real authentication. Sign-in only remembers who is using this browser.
- No bank feeds, trust accounting software integration, email or SMS sending.
- No AI model: matching, coding and drafting are fixed rules.
- No Nightshift reviewer console or billing.
- Not audited or certified trust accounting software. Do not rely on it for a real ledger, and do not enter real tenant, owner or client data.

## Signing in

Create an account at `/signup`; it is kept in that browser only. For a ready-made login on your own machine, copy `.env.example` to `.env.local`, fill it in and restart the dev server.

While the platform is being built, `OPEN_PREVIEW` in `lib/auth.ts` is `true`: Sign in goes straight to the dashboard with no login. Set it to `false` to require sign-in again.
