# IT INFINITUM 2027 — National Hackathon Management & Dynamic CMS Platform

**G.H. Raisoni College of Engineering, Nagpur • Department of Information Technology**  
**Organizers:** BITS Forum × ACM Forum  
**Tagline:** *CODE BEYOND LIMITS. BUILD THE IMPOSSIBLE.*

## Key Architectural Highlights
- **100% Backend-Driven Dynamic CMS**: Zero event data hardcoded in the frontend. Every section, countdown, timeline item, prize pool, track, problem statement, sponsor, FAQ, announcement, rule, and registration fee is stored in PostgreSQL and managed from `/admin`.
- **Automatic Public Website Synchronization**: Publishing in `/admin` immediately evicts backend caches and pushes live **Server-Sent Events (SSE)** updates to open public tabs.
- **Multi-Edition Ready**: Launch future editions (IT INFINITUM 2028, 2029) directly from `/admin` without redeploying frontend code.
- **Dynamic Team Registration & Razorpay**: Supports 1–4 members with server-side fee calculation (`₹100 × members`), duplicate email/mobile/team validation, Razorpay order creation, HMAC-SHA256 signature verification, and replay-protected webhooks.
- **Participant Dashboard (`/dashboard`)**: View Team ID, QR Check-In Pass, payment history, download Confirmation Pass PDF, Payment Receipt PDF, and Participation Certificate PDF, and edit permitted team details.
- **Internal Admin Dashboard (`/admin`)**: RBAC (`SUPER_ADMIN`, `REGISTRATION_MANAGER`, `FINANCE_MANAGER`, `EVENT_COORDINATOR`, `VIEWER`), analytics, drag-and-drop timeline editor, rich-text editor, draft/preview/scheduled publish, version history & rollback, QR check-in, leaderboard scoring, CSV & Excel (`.xlsx`) exports, and audit logs.

## Project Structure
```
├── backend/                  # Java 17 + Spring Boot 3.4 REST API, Security, PDF/QR, Razorpay
├── frontend/                 # React 18 + Vite + TypeScript + Tailwind + Framer Motion
├── nginx/                    # Production reverse proxy config (with SSE support)
├── docs/                     # API.md, DEPLOYMENT.md, TESTING_REPORT.md
├── docker-compose.yml        # PostgreSQL 16 + Backend + Frontend + Nginx
└── .env.example              # Environment configuration template
```

## Quick Local Run (No External Postgres Required in `dev` Profile)
1. **Start Backend** (uses H2 in PostgreSQL compatibility mode by default in `dev` profile):
   ```bash
   cd backend
   mvn spring-boot:run
   ```
2. **Start Frontend**:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
3. **Open**:
   - Public Website: `http://localhost:5173/`
   - Participant Dashboard: `http://localhost:5173/dashboard`
   - Internal Admin & CMS: `http://localhost:5173/admin`

## Default Seeded Admin Credentials (`dev` / initial seed)
- Password (all seeded dev accounts): `Infinitum@2027!ChangeMe` (override via `DEFAULT_ADMIN_PASSWORD`)
- `superadmin@itinfinitum.in` (`SUPER_ADMIN`)
- `coordinator@itinfinitum.in` (`EVENT_COORDINATOR`)
- `finance@itinfinitum.in` (`FINANCE_MANAGER`)
- `registrations@itinfinitum.in` (`REGISTRATION_MANAGER`)
- `viewer@itinfinitum.in` (`VIEWER`)
