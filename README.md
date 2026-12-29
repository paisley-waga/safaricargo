# SafariCargo (Demo)

Road-freight operations, dispatch management, driver status portal, and customer tracking prototype for East Africa (Kenya, Uganda, Tanzania, Rwanda, Burundi, and South Sudan).

> **Demo Notice:** Sample shipments, rates in KES, and accounts in this repository are for demonstration purposes only.

## Features

- **Public Site & Waybill Estimator (`/`, `/services`, `/quote`, `/quote/[code]`, `/contact`):**
  - Regional corridor overview across East Africa.
  - 7-day sample freight quote generator in `KES` with East African phone normalization and explicit Kenya Data Protection Act, 2019 consent.
- **Privacy-Safe Shipment Tracking (`/track`):**
  - Unguessable tracking codes (`SC-2026-8K4M9P`, `SC-2026-3N7W2X`, `SC-2026-9R5T6H`).
  - Displays corridor checkpoints and EAT timestamps only—never customer contact details, driver identities, truck plates, or fees.
- **Admin Dispatch Workspace (`/admin`):**
  - Overview dashboard with active, late, and delivered counts, per-currency delivered revenue (never mixed across currencies), active progress bars, and a 6-month volume chart.
  - Shipment creation and status management with cross-border status guards, mandatory late reason/next-action rules, fleet management, and private document uploads (`PDF`, `JPG`, `PNG` up to 5 MB).
- **Driver Portal (`/driver`):**
  - Row-level job isolation so drivers view and update only their own assigned shipments, upload proof of delivery, and queue status updates offline with idempotent server sync.

## Tech Stack

- **Framework:** Next.js 16 (App Router, TypeScript) & Tailwind CSS v4
- **Database:** PostgreSQL with Prisma ORM (`@prisma/adapter-pg`)
- **Authentication:** HTTP-only signed session cookies (`scrypt` password hashing, role-based middleware)

## Local Setup

```bash
npm install
npx prisma migrate dev
npx prisma db seed
npm run dev
```

Open `http://localhost:3000` in your browser.

## Demo Sign-In Credentials (`/login`)

- **Admin Dispatch:** `admin@safaricargo.example` / `SafariSample2026`
- **Driver 1:** `driver1@safaricargo.example` / `SafariSample2026`
- **Driver 2:** `driver2@safaricargo.example` / `SafariSample2026`
