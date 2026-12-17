# IT INFINITUM 2027 — Verification & Testing Report

## 1. Backend Integration Test Suite (`mvn test`)
Executed in `backend/` with Spring Boot Test (`@SpringBootTest` + `MockMvc`, H2 in PostgreSQL compatibility mode with Flyway migrations `V1__init_schema.sql` & `V2__seed_it_infinitum_2027.sql`).

- **Command**: `mvn test`
- **Result**: `Tests run: 2, Failures: 0, Errors: 0, Skipped: 0` (`BUILD SUCCESS`)

### Verified Scenarios
1. **Public CMS Bootstrap & Zero Hardcoded Frontend Content**
   - Verified `GET /api/public/bootstrap` returns seeded event (`IT INFINITUM 2027`), settings (`feePerParticipant: 100`), 8 tracks, problem statements, timeline, prizes, sponsors, FAQs, and announcements directly from the database.
2. **Team Registration for All Team Sizes (1, 2, 3, and 4)**
   - Verified server-side fee calculation (`/api/registrations/calculate-fee`) and team creation (`/api/registrations`) for 1 member (`₹100`), 2 members (`₹200`), 3 members (`₹300`), and 4 members (`₹400`).
   - Verified duplicate participant email detection (`409 Conflict`).
3. **Razorpay Payment Integration (Success, Failure, Tampered Signature & Webhook Replay)**
   - Verified server-side order creation (`POST /api/payments/create-order`).
   - Verified tampered signature rejection (`400 Bad Request` on `POST /api/payments/verify`).
   - Verified test-mode success (`CAPTURED` -> team `CONFIRMED`) and test-mode failure (`FAILED` -> team remains unconfirmed).
   - Verified signed webhook processing (`POST /api/webhooks/razorpay` with HMAC-SHA256 `X-Razorpay-Signature`) and replay protection (`IGNORED_REPLAY` on duplicate `X-Razorpay-Event-Id`).
4. **Participant Dashboard & PDF/QR Generation**
   - Verified JWT login (`POST /api/auth/participant/login`), dashboard payload (`GET /api/participant/dashboard`), Confirmation Pass PDF with embedded ZXing QR code (`GET /api/participant/confirmation/pdf`), and Payment Receipt PDF (`GET /api/participant/receipt/{id}/pdf`).
5. **Admin RBAC & Automatic Public Website Synchronization**
   - Verified `VIEWER` cannot publish CMS (`403 Forbidden`), `FINANCE_MANAGER` can view payments (`200 OK`) but cannot create tracks (`403 Forbidden`), `EVENT_COORDINATOR` cannot create admin users (`403 Forbidden`), and `SUPER_ADMIN` has full access.
   - Verified live CMS updates (changing `totalPrizePool` to `₹1,00,000`, adding sponsors, adding announcements, changing fee to `₹150`, and closing registration) immediately reflect on `/api/public/bootstrap` via cache invalidation and block new registrations (`400 Bad Request` when closed).
6. **QR Check-In, Certificates, Analytics & Excel Export**
   - Verified on-campus QR check-in (`POST /api/admin/checkin`), batch participation certificate issuance (`POST /api/admin/certificates/1/issue`), analytics aggregation (`GET /api/admin/analytics`), CSV export (`GET /api/admin/exports/teams.csv`), and Excel export (`GET /api/admin/exports/teams.xlsx`).

## 2. Frontend TypeScript & Production Build (`npm run build`)
Executed in `frontend/`:
- **Command**: `tsc -b && vite build`
- **Result**: Compiled 1,956 modules with 0 TypeScript or bundling errors (`dist/assets/index-*.js`, `dist/assets/index-*.css`).

## 3. Note on Local Database Profile
- Local PostgreSQL (`psql`) and Docker Desktop daemon were not running on this workstation, so automated backend verification ran against Flyway-migrated H2 in `MODE=PostgreSQL` (`test` profile). Production deployment targets PostgreSQL 16 via `SPRING_PROFILES_ACTIVE=postgres` and `docker-compose.yml`.
