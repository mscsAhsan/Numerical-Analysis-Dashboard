# Numerical Analysis — Class Dashboard (MT241T)

React + Vite dashboard for the Numerical Analysis class (BSEE 2025, ITU Lahore).
Search any student by roll number or name to see full marks detail, class
overview with graphs, leaderboard, compare mode, grade projection, glassmorphism dashboard shell with
sidebar (bottom nav on mobile), dark mode and accent themes.

## Run locally

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm run preview
```

## Deploy on Vercel

1. Push this folder to a GitHub repository.
2. On vercel.com: **Add New → Project → Import** the repository.
3. Framework preset: **Vite** (auto-detected). Build command `npm run build`,
   output directory `dist`.
4. Deploy. `vercel.json` already handles SPA rewrites.

## Data

- Built-in marks live in `src/data/students.json` (39 students, snapshot of
  23 Dec 2026) so the site works standalone.
- To refresh from the live Google Sheet without redeploying: in Google Sheets
  use **File → Share → Publish to web → CSV**, then paste that link in the
  dashboard's **Settings → Live Google Sheet Sync** and press **Sync now**.
- To bake newer data permanently, replace `src/data/students.json` with the
  updated marks and redeploy.

Marking scheme: Final 50 + Mid 30 + Quiz best-3 (3% each) 9 + CEP 7 +
Assignment best-1 4 = 100.

Letter grading (total / 100): 90+ A+, 85+ A, 80+ B+, 75+ B, 70+ C+,
65+ C, 60+ D+, 50+ D, below 50 F. Change it in `src/lib.js`
(`GRADE_SCALE`) if ITU's official scale differs.

## TA / Instructor Admin Portal

Open the **Admin** tab and sign in with an authorized ITU email
(course TA or Instructor) and the admin password to update any student's
marks directly in the dashboard. Totals, aggregate, and rank
recalculate instantly everywhere (Overview, Students, student detail,
Compare). A change log records who changed what and when.

**Important — front-end only:** the login is a convenience gate, not server
security (the password lives in the client code). Edits are saved in the
browser's localStorage only and do **not** write back to the Google Sheet.
To make updates permanent for everyone, click **Export updated CSV** in the
portal and paste/upload the values back into the sheet. **Reset to sheet
data** clears all local edits.
