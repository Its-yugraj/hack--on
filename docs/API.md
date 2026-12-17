# IT INFINITUM 2027 — REST API & Real-Time Sync Documentation

Base URL: `/api`

## 1. Public & Real-Time CMS Endpoints
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/public/events` | Lists all published hackathon editions (e.g., 2027, 2028) |
| `GET` | `/public/bootstrap?eventSlug=&preview=false` | Returns complete event config, settings, 14+ CMS sections, tracks, problem statements, timeline, prizes, sponsors, FAQs, announcements, and leaderboard. Cached with Caffeine & auto-invalidated on publish. |
| `GET` | `/public/events/{slug}/stream` | Server-Sent Events (`text/event-stream`) pushing `cms-updated` whenever an admin publishes changes or a scheduled publish runs. |
| `GET` | `/public/media/{filename}` | Serves uploaded sponsor/banner images safely. |

## 2. Authentication
| Method | Endpoint | Body / Headers | Description |
|--------|----------|----------------|-------------|
| `POST` | `/auth/admin/login` | `{ email, password }` | Returns JWT (`ADMIN`) with role & permissions |
| `POST` | `/auth/participant/login` | `{ teamCode, leaderEmail, accessCode }` | Returns JWT (`PARTICIPANT`) scoped to `teamId` |
| `GET` | `/auth/me` | `Authorization: Bearer <token>` | Returns active `AuthPrincipal` |

## 3. Team Registration & Razorpay Payments
| Method | Endpoint | Body | Description |
|--------|----------|------|-------------|
| `POST` | `/registrations/calculate-fee` | `{ eventSlug, memberCount }` | Server-side calculation of fee based on `event_settings` |
| `POST` | `/registrations` | `{ eventSlug, teamName, trackId, problemStatementId, accessCode, members[] }` | Validates team size, duplicates, capacity; generates unique Team ID & QR token |
| `POST` | `/payments/create-order` | `{ teamId }` | Server recalculates fee (`teamSize * feePerParticipant * 100`) & creates Razorpay Order |
| `POST` | `/payments/verify` | `{ razorpayOrderId, razorpayPaymentId, razorpaySignature }` | Verifies HMAC-SHA256 signature; confirms team ONLY after verification |
| `POST` | `/payments/failure` | `{ razorpayOrderId, reason }` | Records payment failure without confirming team |
| `POST` | `/payments/mock-complete` | `{ razorpayOrderId, succeed, failureReason }` | Test Sandbox simulator (active only when mock/test mode enabled) |
| `POST` | `/webhooks/razorpay` | Raw JSON + `X-Razorpay-Signature` + `X-Razorpay-Event-Id` | Verifies webhook HMAC signature & enforces replay protection via `payment_webhooks` |

## 4. Participant Dashboard (`ROLE_PARTICIPANT`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/participant/dashboard` | Team info, QR pass Base64, payments, schedule, announcements, certificates |
| `PUT` | `/participant/team` | Edit permitted member fields & problem statement when enabled by Admin |
| `GET` | `/participant/confirmation/pdf` | Downloads official Confirmation Pass PDF with embedded QR Code |
| `GET` | `/participant/receipt/{paymentId}/pdf` | Downloads Payment Receipt PDF |
| `GET` | `/participant/certificate/{participantId}/pdf` | Downloads issued Participation Certificate PDF |

## 5. Internal Admin & Centralized CMS (`/api/admin/**`, JWT + RBAC)
- **Events & Settings**: `GET/POST /admin/events`, `PUT /admin/events/{id}`, `PUT /admin/events/{id}/settings`, `GET /admin/events/{slug}/preview`
- **CMS Sections & Versioning**: `PUT /admin/events/{id}/cms/sections/{key}`, `POST /admin/events/{id}/cms/publish-all`, `GET /admin/events/{id}/cms/versions`, `POST /admin/events/{id}/cms/rollback/{versionNumber}`
- **Collections CRUD**: `/admin/events/{id}/tracks`, `/problems`, `/timeline` (+ `/timeline/reorder`), `/prizes`, `/sponsors`, `/faqs`, `/announcements`
- **Media Upload**: `POST /admin/media/upload` (`multipart/form-data`, PNG/JPG/WEBP/GIF)
- **Operations & Analytics**: `GET /admin/analytics`, `GET /admin/registrations`, `PUT /admin/registrations/{teamId}/status`, `GET /admin/registrations/{teamId}/pdf`, `POST /admin/checkin`, `PUT /admin/leaderboard/{teamId}`, `POST /admin/certificates/{eventId}/issue`, `GET /admin/payments`, `POST /admin/payments/{id}/verify`, `GET /admin/exports/teams.csv`, `GET /admin/exports/teams.xlsx`, `GET/POST/PATCH /admin/users`, `GET /admin/audit-logs`
