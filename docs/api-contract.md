# RentSafe Ghana API Contract

**Status:** Planned contract for implementation. Every endpoint in this document must have tests before it is considered complete.

## Conventions

- Base path: `/api`.
- Resource URLs use plural nouns; query and response fields use `camelCase`; enum values use `UPPER_SNAKE`.
- Requests and responses are JSON except `/api/uploads`, which is `multipart/form-data`.
- Cookies: the session cookie is `rentsafe.sid`, `HttpOnly`, `SameSite=Lax`, `Secure` in production. It is regenerated on successful login and destroyed on logout.
- CSRF: a safe API request (for example `GET /api/health` or `GET /api/auth/me`) issues `XSRF-TOKEN` when it is absent. That cookie is JS-readable (`HttpOnly=false`), `SameSite=Lax`, and `Secure` in production. Unsafe methods require `X-XSRF-TOKEN` matching that cookie; a missing or mismatched value returns `403 CSRF_FAILED`.
- All list responses use `{ data, pagination }` with `page`, `pageSize`, `totalItems`, `totalPages`.
- All errors use:

```json
{ "error": { "code": "MACHINE_CODE", "message": "Human readable", "details": null } }
```

| Status | Meaning |
|---|---|
| 400 | Malformed request body or query |
| 401 | Not authenticated |
| 403 | Authenticated but not authorized, or CSRF failed |
| 404 | Resource not found |
| 409 | Conflict / invalid state transition |
| 410 | Expired or used resource |
| 415 | Unsupported media type |
| 413 | Payload too large |
| 422 | Validation failed; `details` names fields |
| 429 | Rate limited |
| 500 | Unexpected error; no internal detail exposed |

## Auth

| Method | Path | Auth | Request | Success |
|---|---|---|---|---|
| POST | `/api/auth/register` | public | `{ fullName, email, phone, password, confirmPassword, role }` where role is `RENTER` or `LANDLORD` | 201 `{ user }` |
| POST | `/api/auth/login` | public | `{ email, password }` | 200 `{ user }` + session cookie |
| POST | `/api/auth/logout` | session | empty | 204 |
| GET | `/api/auth/me` | session | none | 200 `{ user }` |
| POST | `/api/auth/password-reset/request` | public | `{ email }` | 202 generic acceptance message |
| POST | `/api/auth/password-reset/:token` | public | `{ password, confirmPassword }` | 200 `{ message }` |

Admin and inspector accounts are provisioned by seeder or PM-approved process, not public self-registration. Roles are accepted as `RENTER`/`LANDLORD` and returned in upper case. Passwords are bcrypt-hashed and never returned. Password reset tokens are random, stored only as SHA-256 hashes, expire after one hour, and are single use; both unknown-email reset requests and known-email requests receive the same generic `202` response.

Auth error codes: `UNAUTHENTICATED` (401), `INVALID_CREDENTIALS` (401), `FORBIDDEN` (403), `CSRF_FAILED` (403), `EMAIL_IN_USE` (409), `RESET_EXPIRED` (410), `VALIDATION_FAILED` (422, with field `details`), `RATE_LIMITED` (429).

## Properties

| Method | Path | Auth | Notes |
|---|---|---|---|
| GET | `/api/properties` | public | Verified listings only. Filters: `query`, `area`, `type`, `minPrice`, `maxPrice`, `bedrooms`, `verification`, `maxRisk`, `page`, `pageSize`, `sort` |
| GET | `/api/properties/:id` | public | Public-safe detail for a verified listing; other statuses return `404` |
| GET | `/api/properties/:id/trust-report` | public | `{ score, band, factors }` for a verified listing; no raw internal fields |
| GET | `/api/properties/:id/timeline` | public | `{ steps: [{ label, date, note, done }] }` for a verified listing |
| GET | `/api/properties/:id/reviews/mine` | renter | `{ eligible, review }`: whether this renter may rate the listing, and their current rating or `null` |
| POST | `/api/properties/:id/reviews` | renter | `{ rating, body }`; `201` with `{ review }` when new, `200` when it replaces the renter's earlier rating |
| POST | `/api/properties` | landlord | Creates `DRAFT` or `SUBMITTED`; cannot set `VERIFIED` |
| PATCH | `/api/properties/:id` | owner/admin | Partial update; status validated by `transitionListing` |

Property list defaults to `page=1` and `pageSize=12` (`pageSize` maximum 50). Accepted `sort` values are `recommended`, `price_asc`, `price_desc`, `trust_desc`, and `newest`. Accepted `verification` values are `all`, `inspected`, `id_checked`, and `meters_tested`; accepted `maxRisk` values are `all`, `low`, `medium`, and `high`, where `low` means a score of at least 85 and `medium` at least 60. Invalid query values return `422 VALIDATION_FAILED` with field `details`. Empty results return `{ "data": [], "pagination": { "page": 1, "pageSize": 12, "totalItems": 0, "totalPages": 0 }, "facets": { "areas": [], "types": {} } }`.

The public catalog is verified-only (PM decision 2026-12-02, BL-012). `listProperties`, `getPropertyDetail`, `getTrustReport`, and `getTimeline` ignore every other listing status; a direct request for a draft, submitted, in-review, or rejected record returns `404 NOT_FOUND`. The list response also includes `facets`: `areas` is `[{ value, count }]` and `types` is `{ [type]: count }`, both computed over the full verified set before pagination and filters, so discovery controls do not depend on the current page.

Property list and detail responses are public-safe: they include listing fields, a public landlord label, media references, reviews, and the current trust report. They exclude landlord ID numbers, password fields, reset hashes, storage keys, internal notes, and other users' contact details. `GET /api/properties/:id/trust-report` returns the latest recorded assessment, or a freshly calculated one before the first record; factors come from `shared/trust.js` with a visible reason for every deduction. `GET /api/properties/:id/timeline` returns the `Submitted`, `Inspected`, and `Verified` steps with their dates and notes.

`area` and `verification` accept comma-separated lists: any listed area matches, and every listed check must hold. `bedrooms=4` means four or more. Rows include `isSample` and `images: [{ src, alt }]` (cover only in lists). Landlord names come from the account and `reference` is generated by the server.

Star ratings: `rating` is a whole number from 1 to 5 and `body` is 10 to 600 characters after trimming (`422 VALIDATION_FAILED` otherwise). Only a verified listing can be rated (`404` otherwise), and only by a renter with a viewing request for it that was not cancelled or declined (`403 VIEWING_REQUIRED`). Each renter has one review per listing; posting again replaces it. The public label is the first name and last initial. Detail responses add `ratingSummary: { average, count }`, averaged over published reviews that carry a rating (one decimal place; `{ average: null, count: 0 }` when there are none). Each public review has `isSample` and never includes `userId`.

A listing can be edited only while `draft` or `changes_requested`; otherwise PATCH returns `409 INVALID_STATE`. Submitting needs four photos (`422`, field `photos`). The general PATCH can only set `submitted` or `resubmitted`. Photos must be images and videos must be video files; media of a verified listing is public and every other file returns `404` to the public.

Landlord mutations are scoped to owned properties: a non-owner landlord receives `403 FORBIDDEN` and no mutation occurs. Every requested status change is checked with `transitionListing`; a landlord cannot set `verified`, which returns `403 FORBIDDEN`. Relevant property mutations record a fresh `TrustAssessment` through the injected trust repository boundary.

## Saved homes and viewing requests

| Method | Path | Auth | Notes |
|---|---|---|---|
| GET | `/api/renter/saved` | renter | Saved property list |
| POST | `/api/renter/saved/:propertyId` | renter | Idempotent |
| DELETE | `/api/renter/saved/:propertyId` | renter | Idempotent |
| POST | `/api/viewing-requests` | renter | `{ propertyId, preferredDate, preferredTime, phone, message }` |
| GET | `/api/viewing-requests` | session | Scoped: renter sees own; landlord sees requests for owned properties |
| POST | `/api/viewing-requests/questions` | renter | `{ propertyId, message }` (5–400 characters). Verified listings only; notifies the landlord with the renter's name and email. Rate limited. Returns `{ sent: true }` |
| PATCH | `/api/viewing-requests/:id/respond` | owning landlord | `{ action: 'CONFIRM'|'DECLINE' }` |
| PATCH | `/api/viewing-requests/:id/reschedule` | owning renter | `{ preferredDate, preferredTime }` |
| PATCH | `/api/viewing-requests/:id/cancel` | owning renter | empty |

Validation: date must be tomorrow or later; phone must be a complete Ghana number; message max 400 characters. Saved-home routes are renter-only; POST and DELETE are idempotent and every list or mutation is scoped to the authenticated user.

## Inspections and admin moderation

| Method | Path | Auth | Notes |
|---|---|---|---|
| GET | `/api/inspections` | inspector/admin | Inspections visible to role |
| GET | `/api/inspections/:id` | inspector/admin | Detail |
| POST | `/api/inspections/:id/complete` | inspector | `{ items, notes, landlordIdSeen: true, evidence? }`: all five checks true, ID confirmed, notes non-empty |
| POST | `/api/inspections/:id/request-changes` | inspector | Requires reason |
| GET | `/api/admin/overview` | admin | Counts from database only |
| GET | `/api/admin/duplicates` | admin | Open duplicate flags |
| POST | `/api/admin/duplicates/:id/resolve` | admin | `{ decision: 'KEEP_BOTH'|'REMOVE_ONE', reason }` |
| GET | `/api/admin/high-risk` | admin | List of medium/high assessments |
| POST | `/api/admin/high-risk/:id/resolve` | admin | `{ reason }` |
| POST | `/api/admin/properties/:id/verify` | admin | Requires completed inspection and no policy block |
| POST | `/api/admin/properties/:id/reject` | admin | Requires reason |

Inspection completion takes `items` keyed by the five on-site checks in `shared/inspection.js`: `premisesMatchPhotos`, `waterSupply`, `prepaidMeter`, `doorsWindows` and `wallsFixturesKeysAccess`. All five must be true, `landlordIdSeen` must be `true` (the inspector saw the Ghana Card in person; no ID number is sent or stored) and `notes` must be non-empty. `evidence` is optional: up to 10 `{ mediaId, label }` entries, each a file of kind `evidence` or `photo` uploaded by that inspector. Policy rules are checked separately: advance above the 6-month platform policy or an open duplicate flag fails with field `policy`. Any failure returns `422 VALIDATION_FAILED` naming the fields, and nothing is stored. Inspections are returned with `items` by label, `landlordIdSeen` and `evidence: [{ mediaId, label, url }]`. Completing an inspection moves the listing to `inspection_complete` through `transitionListing`; an admin verify before that returns `409 INVALID_STATE`. Admin/inspector decisions record an `AuditLog` entry and persist a fresh `TrustAssessment` through the injected boundaries. Viewing, inspection, duplicate, and report mutations return `{ request }`, `{ inspection }`, `{ duplicate }`, and `{ report }` respectively; admin overview returns `{ counts, policyAlerts, byStatus, byRisk, pendingVerification, openDuplicates, highRisk }`, where `counts.openCases` is `{ listing, dispute, support }` and each policy alert is `{ kind: 'advance'|'reports'|'waiting', property, message }`. These workflows are covered by `server/tests/workflows.test.js`.

## Reports, notifications, uploads, escrow simulation

| Method | Path | Auth | Notes |
|---|---|---|---|
| POST | `/api/reports` | session | Reporter-owned; issue type and description required |
| GET | `/api/reports` | session | Renter sees own; admin sees all |
| GET | `/api/reports/:id` | owner/admin | Detail. Reports carry `category` (`listing`, `dispute` or `support`, from `issueType` via `shared/cases.js`) and `adminNote`. Only listing problems change a listing's report count and trust score. |
| PATCH | `/api/reports/:id/status` | admin | `{ status, note? }`; `note` (up to 1000 characters) is required to resolve or dismiss and is shown to the reporter as `adminNote` |
| GET | `/api/notifications` | session | Own notifications only |
| PATCH | `/api/notifications/:id/read` | session | Owner only |
| POST | `/api/uploads` | session | Multipart `file`, `kind`; PNG/JPG/WebP/PDF/video allowlist, 10 MB |
| GET | `/api/uploads/:id` | authorized | Streams stored media, never exposes filesystem path |
| POST | `/api/escrow-simulations` | renter | Requires `Idempotency-Key` header; no real money |
| GET | `/api/escrow-simulations/:id` | owner/admin | Current simulation state |
| PATCH | `/api/escrow-simulations/:id/walkthrough` | owning renter | Five physical walkthrough checks |
| PATCH | `/api/escrow-simulations/:id/handover` | owning renter | Completes labelled demo simulation |

Uploads accept only PNG, JPG, WebP, PDF, MP4, MOV and WebM content with a matching extension, declared MIME type and file signature, capped at 10 MB. Stored media gets a generated UUID key in a non-static directory; responses expose a media id and URL but never the storage key, and only authenticated authorized users can stream the bytes. Notifications are owner-scoped: another user's notification is `404 NOT_FOUND`, not a distinguishable conflict.

Escrow simulations never collect money or call a payment provider; every response is labelled `SIMULATION ONLY` with `moneyCollected: false`. A property that is not verified produces `status: 'failed'` with `hold: null`. The walkthrough requires all five checks (`Premises match the listing`, `Keys collected`, `Utilities working`, `Inventory complete`, `No damage observed`) before handover can mark the demo simulation `funds_released`.

## Health

`GET /api/health` → `{ status: 'ok', database: 'ok'|'unavailable' }`.

## Idempotency

Escrow simulation is the only money-adjacent endpoint and is simulated. The client generates one `Idempotency-Key` per intent and reuses it on retry. The server claims the unique `idempotencyKey` index in one atomic insert, with the request identity (renter and property) persisted on the claimed row; it does not read before claiming. Same key + same payload replays the stored result; same key + different payload returns `422 IDEMPOTENCY_KEY_REUSED`. Concurrent duplicate returns `409 IDEMPOTENCY_IN_PROGRESS`.

## Public-safe fields

Public property responses include listing data, media references, public landlord label, trust assessment, and reviews. They never include `passwordHash`, full ID numbers, upload storage keys, reset tokens, internal notes, audit fields, or another user's contact details.
