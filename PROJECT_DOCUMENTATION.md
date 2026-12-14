# IMSCCA — Integrated Member Services and Club Coordination Application

### Project Documentation

| Field | Details |
| --- | --- |
| **Project title** | IMSCCA — Integrated Member Services and Club Coordination Application |
| **Deliverable** | Web application + native Android APK (`IMSCCA-mobile-v1.4.1.apk`) |
| **Document version** | 1.1 |
| **Software version documented** | Mobile 1.4.1 (versionCode 6) · Web backend as of 2026-12-14 |
| **Date prepared** | 2026-12-14 |
| **Prepared by** | «Name of student / group members» |
| **Course / section** | «Course code — Section» |
| **Instructor / adviser** | «Name of instructor» |
| **Institution** | «School name» |

> **How to use this document.** Replace every «guillemet» placeholder with your own details, then export to PDF or Word. The content itself is already grounded in the actual repository: file paths, table names, endpoints, versions, sizes and hashes are real and were taken from the build in `C:\IMMSCA_Mb`.
>
> Companion files: [`MOBILE_APP.md`](MOBILE_APP.md) (technical reference), [`MOBILE_TESTING.md`](MOBILE_TESTING.md) (device evidence log), [`MOBILE_PROGRESS.md`](MOBILE_PROGRESS.md) (live build state), [`VIDEO_PRESENTATION.md`](VIDEO_PRESENTATION.md) (video script and shot list).

---

## Document control

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 0.1 | 2026-12-08 | «Author» | Initial web + mobile build notes |
| 0.2 | 2026-12-09 | «Author» | UI redesign, theme system, first signed APK |
| 0.3 | 2026-12-10 | «Author» | Correction passes v1.2.0 and v1.3.0 |
| 1.0 | 2026-12-14 | «Author» | Consolidated documentation for v1.4.0 |
| 1.1 | 2026-12-14 | «Author» | Attendance-summary fix and v1.4.1 APK |

---

## Table of contents

1. [Introduction](#1-introduction)
2. [System overview](#2-system-overview)
3. [System architecture](#3-system-architecture)
4. [Database design](#4-database-design)
5. [API reference](#5-api-reference)
6. [Functional modules](#6-functional-modules)
7. [Mobile-specific capabilities](#7-mobile-specific-capabilities)
8. [UI and UX design](#8-ui-and-ux-design)
9. [Security](#9-security)
10. [Testing and evaluation](#10-testing-and-evaluation)
11. [Deployment and build](#11-deployment-and-build)
12. [User manual](#12-user-manual)
13. [Project management](#13-project-management)
14. [Challenges and solutions](#14-challenges-and-solutions)
15. [Conclusion and recommendations](#15-conclusion-and-recommendations)
16. [References](#16-references)
- [Appendix A — Build and verification commands](#appendix-a--build-and-verification-commands)
- [Appendix B — APK manifest summary](#appendix-b--apk-manifest-summary)
- [Appendix C — Evidence and screenshot plan](#appendix-c--evidence-and-screenshot-plan)
- [Appendix D — Glossary](#appendix-d--glossary)

---

## 1. Introduction

### 1.1 Project background

Student organizations handle a large amount of recurring administrative work: inviting and registering members, publishing events and activities, collecting fees, recording payments, checking attendance, approving corrections, and producing reports for the adviser and the school.

In many organizations this work is still done with a mix of group chats, printed sign-up sheets, spreadsheet ledgers, and screenshots of payment receipts. The consequences are predictable: duplicated records, missing receipts, disputes about who attended, and reports that take hours to assemble.

IMSCCA is a club operations system that centralizes these processes in one web application backed by a single MySQL/MariaDB database. This project extends that system with a **native Android application** so officers can scan QR codes at the door and members can check their balances and receipts from a phone — while both clients read and write the *same* records through the *same* PHP endpoints.

### 1.2 Problem statement

The organization needs a single, reliable source of truth for membership, requirements (events, activities, fees), payments and attendance, usable both at a desktop for administrative work and on a phone at the venue. Existing manual processes cause:

1. Slow or lost member registration and event sign-ups.
2. Unverified payment claims and hard-to-audit receipts.
3. Manual, error-prone attendance checking.
4. Reports that must be rebuilt by hand every term.
5. No consistent record of who changed what and when.

### 1.3 Objectives

**General objective.** Develop a mobile companion to the existing IMSCCA web system that performs the organization's core operations natively on Android, without duplicating business logic or data.

**Specific objectives.**

| # | Objective | Where it is met |
| --- | --- | --- |
| 1 | Provide secure role-based sign-in (member, officer, president, adviser) | `mobile_login.php`, bearer-token bridge in `bootstrap.php` |
| 2 | Let members view events, register/unregister, and see their status | Events and Event details screens |
| 3 | Let members view fees, upload a photo of a receipt, and track verification | Fees, Fee details, `payment_proofs` |
| 4 | Let members view attendance history and their personal QR code | Attendance screen, My QR |
| 5 | Let officers manage members, requirements, transactions, payments and approvals | Members, Reqs, Money, Approvals screens |
| 6 | Provide contactless attendance through a camera QR scanner | `verify_qr_code.php`, `record_attendance.php` |
| 7 | Notify users of new requirements, registrations, receipts, payments and attendance | `app_notifications`, `push_tokens`, `push.php` |
| 8 | Work acceptably on a slow or interrupted connection | AsyncStorage response cache + offline banner |
| 9 | Package everything as a signed, installable APK | `scripts/build-apk.ps1` |
| 10 | Preserve the web app's visual identity on mobile | Shared palette, real logo, theme system |

### 1.4 Significance of the project

- **Members** get self-service access to balances, deadlines, registration status, receipts, and attendance — no need to message an officer.
- **Officers and the president** replace manual lists with a live directory, QR check-in, and payment verification.
- **The adviser** gains an approval queue, a full audit history, and ready-made reports.
- **The organization** keeps one database, so a payment recorded on a phone is immediately visible on the web dashboard and vice versa.

### 1.5 Scope and delimitation

**In scope**

- Android 7.0 (API 24) and newer, portrait phones, `arm64-v8a` and `armeabi-v7a`.
- The same functional domains as the web app: authentication, members, requirements (events, activities, fees), transactions and payments, attendance, QR, approvals, audit history, reports, settings.
- A LAN deployment: the phone reaches the PHP backend over Wi-Fi using the PC's LAN address.
- Four mobile-specific features: camera QR check-in, camera/image receipt upload, local reminders + in-app alert feed, and offline read caching.

**Out of scope / limitations**

- iOS build (the configuration exists, but the submitted artifact is Android only).
- Google Play publishing; the APK is signed for sideloading.
- HTTPS/PKI for production; the demo runs over HTTP on a trusted LAN.
- Background push while the app is fully closed requires an Expo project id and FCM credentials (see §7.3).
- Offline **writes**: only reads are cached; payment, registration and check-in need connectivity.
- Payments are recorded for the organization's ledger; there is no online payment gateway.

### 1.6 Definition of terms

| Term | Meaning in this document |
| --- | --- |
| **Requirement** | Anything a member must satisfy: an event, an activity, or a fee. |
| **Obligation / transaction** | The per-member billed record generated from a fee. |
| **Proof** | A photo of a receipt uploaded by a member for officer review. |
| **Attendance record** | One member's status (present, late, absent, excused) for one event and time slot. |
| **Bearer token** | Opaque credential issued by `mobile_login.php`, sent as `Authorization: Bearer <token>`. |
| **CNG** | Continuous Native Generation — `android/` is generated by `expo prebuild`, never hand-edited. |
| **APK** | Android Package Kit, the installable application file. |

---

## 2. System overview

### 2.1 What the system does

IMSCCA has two clients against one backend:

```
┌──────────────────────────┐        ┌──────────────────────────┐
│  Web app (React + Vite)  │        │  Android APK (Expo/RN)   │
│  desktop administration  │        │  field and member use    │
└────────────┬─────────────┘        └────────────┬─────────────┘
             │ HTTPS/HTTP + session cookie       │ HTTP + Bearer token
             └───────────────┬───────────────────┘
                             ▼
                 ┌───────────────────────┐
                 │  PHP 8.2 on Apache    │  src/my-app-server/
                 │  role + club checks   │  (same endpoints)
                 └───────────┬───────────┘
                             ▼
                 ┌───────────────────────┐
                 │  MariaDB 10.4         │  db_imscca
                 └───────────────────────┘
```

The mobile client does not contain its own business rules. It calls the endpoints the web app already uses, so a rule change on the server applies to both clients at once.

### 2.2 Users and roles

| Role | Typical use | Mobile entry point |
| --- | --- | --- |
| **Member** | Check balance, register for events, upload receipts, view attendance and QR | Bottom tabs: Home, Events, Fees, Attendance, Profile |
| **Officer** | Manage requirements, record payments, scan QR, review receipts | Bottom tabs: Home, Members, Reqs, Money, More |
| **President** | Officer duties plus broader oversight | Same as officer |
| **Adviser** | Approve corrections/deletions, manage roles, audit | Same as officer, plus role editing and approvals |

Role checks are enforced **server-side** on every request. The mobile UI only hides controls; it is not the security boundary.

### 2.3 Feature inventory

| Domain | Web app | Android app |
| --- | --- | --- |
| Sign-in / sign-out | ✅ | ✅ |
| Invite-based registration | ✅ | ✅ (invite code + pickers) |
| Member dashboard with metrics | ✅ | ✅ |
| Events and activities + registration | ✅ | ✅ |
| Fees, balances, payment history | ✅ | ✅ |
| Receipt upload and review | ✅ | ✅ (camera or gallery) |
| Attendance history and records | ✅ | ✅ |
| QR generation and check-in | ✅ | ✅ (camera scanner) |
| Members directory and profiles | ✅ | ✅ |
| Requirement CRUD (event / activity / fee) | ✅ | ✅ |
| Transactions and obligations | ✅ | ✅ |
| Record payment / void / correct | ✅ | ✅ |
| Approvals (deletion/void requests) | ✅ | ✅ |
| Reports (collection, attendance) | ✅ | ✅ |
| Audit history | ✅ | ✅ |
| Notifications | ✅ (Socket.IO toast) | ✅ (feed + local/system notification) |
| Offline access | — | ✅ read cache |
| Dark / light theme | ✅ | ✅ persisted |

### 2.4 Technology stack

| Layer | Technology | Version / notes |
| --- | --- | --- |
| Mobile framework | Expo SDK | 58 |
| Mobile runtime | React Native | 0.88 |
| Language | TypeScript | strict typecheck via `tsc --noEmit` |
| Navigation | Expo Router (file-based) | typed routes enabled |
| Local storage | AsyncStorage + Expo SecureStore | token in SecureStore, cache in AsyncStorage |
| Device APIs | `expo-camera`, `expo-image-picker`, `expo-notifications`, `expo-constants` | configured as config plugins |
| QR rendering | `react-native-qrcode-svg` | member "My QR" screen |
| Web client | React + Vite + TypeScript + Tailwind/Flowbite | `src/` |
| Backend | PHP 8.2 on Apache (XAMPP) | `src/my-app-server/` |
| Database | MariaDB 10.4 | `db_imscca` |
| Build | Gradle release + local keystore | `scripts/build-apk.ps1` |
| Live updates (web) | Socket.IO | port 3001 |

### 2.5 Deliverables map

| Required deliverable | Where it is |
| --- | --- |
| Existing web application | `src/`, `index.html` (served by Vite) |
| Mobile application source | `mobile/` |
| Source code for both | This repository |
| Signed APK | `IMSCCA-mobile-v1.4.1.apk` (repo root, `mobile/dist/`, and `htdocs/`) |
| Project documentation | This file |
| Video presentation | Script and shot list in [`VIDEO_PRESENTATION.md`](VIDEO_PRESENTATION.md) |

---

## 3. System architecture

### 3.1 Architectural style

IMSCCA follows a **three-tier client–server** design:

1. **Presentation tier** — the React web client and the React Native APK. Both are thin: they render data and forward user intent.
2. **Application tier** — stateless PHP scripts on Apache. Each endpoint authenticates the caller, checks role and club membership, validates input, and returns JSON.
3. **Data tier** — MariaDB with foreign keys, enums, and indexed lookup paths.

Because the state lives in the database and the credential travels with each request, either client can be restarted or updated without disturbing the other.

### 3.2 Component responsibilities

| Component | Responsibility |
| --- | --- |
| `mobile/src/app/` | One file per route; `_layout.tsx` files define the auth, tab, and stack navigators |
| `mobile/src/components/` | Theme-aware UI kit: buttons, cards, badges, fields, sheets, calendar field |
| `mobile/src/lib/api.ts` | Base URL, bearer header, JSON parsing, error normalization, cached GETs |
| `mobile/src/lib/auth.tsx` | Session bootstrap, sign-in, sign-out, role flags |
| `mobile/src/lib/theme.tsx` | Dark/light palettes, provider, persisted preference |
| `mobile/src/lib/notifications.ts` | Channels, permissions, local reminders, push-token registration |
| `src/my-app-server/bootstrap.php` | DB connection, session, **bearer-token bridge**, JSON helpers |
| `src/my-app-server/*.php` | One endpoint per operation, all with role and club checks |
| `db_imscca/migrations/` | Ordered schema changes, safe to re-run |

### 3.3 Authentication and the session bridge

Mobile browsers and `fetch` do not reliably keep PHP session cookies, so the mobile app uses a token instead of a cookie:

```
1. App  ── POST mobile_login.php {school_id, password} ──►  PHP
2. PHP  ── verifies password hash, applies rate limit  ──►  DB
3. PHP  ── issues opaque token (stored as SHA-256 hash,
           expires in 30 days)  ────────────────────────►  mobile_api_tokens
4. App  ── stores token in SecureStore
5. App  ── every request: Authorization: Bearer <token> ──►  bootstrap.php
6. PHP  ── hashes token, looks up user + club, fills $_SESSION
7. PHP  ── the existing endpoint runs unchanged (its own role check
           still applies)
```

Consequences:

- No endpoint had to be rewritten; the bridge restores the session the endpoints already expect.
- Revoking a token (sign-out, expiry, or `revoked_at`) immediately invalidates that device only.
- Passwords are never stored by the app; only the token is kept, in the OS keystore.

### 3.4 Request lifecycle (example: recording a payment)

```
Officer taps "Record payment"
   │
   ├─ apiPost('/record_payment.php', {transaction_id, amount, ...})
   │      headers: Authorization: Bearer <token>
   ▼
bootstrap.php → resolve user, club, role
   ▼
record_payment.php → validate amount ≤ balance, insert transaction_payments,
                     update transactions, write audit_log,
                     push.php → app_notifications (+ Expo push if configured)
   ▼
JSON { success: true, ... }
   ▼
App refreshes the obligation; the member's alert feed shows the update
```

### 3.5 Notification subsystem

```
Server action (new requirement, registration, receipt, payment, attendance)
        │
        ▼
   push.php  ──►  app_notifications  (in-app feed, per user)
        │
        └─────►  Expo Push API  ──►  FCM  ──►  device (background push)
        ▲
        │
push_tokens (Expo token registered by the app)
```

The app also **polls** the feed every 25 seconds while it is open and raises a local notification for each new alert, so users see updates even before FCM credentials are configured.

### 3.6 Offline strategy

`apiGetCached()` wraps every read:

1. Try the network.
2. On success, store the JSON in AsyncStorage under a key derived from endpoint + query.
3. On network failure, return the stored payload with a flag.
4. The UI shows a "saved data / offline" notice instead of an error screen.

Writes are never queued. A failed write shows an explicit network message so the user does not believe a payment or check-in was saved when it was not.

### 3.7 Key design decisions

| Decision | Reason |
| --- | --- |
| Reuse the PHP endpoints instead of a new mobile API | One source of truth; no duplicated rules; web and mobile cannot drift |
| Opaque bearer token instead of cookie auth | React Native's networking layer does not preserve PHP session cookies reliably |
| Local Gradle build instead of EAS cloud | EAS needs an interactive Expo login; the local path is reproducible and free |
| Build from `C:\im` with a short CMake path | Windows 260-character path limit breaks Ninja on RN codegen output |
| Theme tokens instead of a static color import | Guarantees light mode is readable; the old static import caused dark-on-dark text |
| Text-safe layout rules (wrap to two lines, shrink narrow labels) | Corrects the truncation issues reported in the `Fix*.docx` review rounds |

---

## 4. Database design

### 4.1 Conventions

- Engine InnoDB, charset `utf8mb4`, collation `utf8mb4_general_ci`.
- Every operational row carries `club_id` so multiple organizations can share one deployment.
- Foreign keys cascade on delete for dependent records (tokens, proofs, alerts) and `SET NULL` for reviewers.
- Timestamps are `DATETIME` in `Asia/Manila`.

### 4.2 Core tables (pre-existing)

| Table | Purpose |
| --- | --- |
| `club` | Organization record; scopes all data |
| `users` | Accounts: school id, name, course/year/section, role, password hash |
| `requirements` | Events, activities and fees (type, schedule, amount, status) |
| `transactions` | Per-member obligations generated from fee requirements |
| `transaction_payments` | Individual payments applied to an obligation |
| `invite_links` | One-time, identity-bound registration links |
| `approval_requests` | Requests awaiting adviser decision |
| `deletion_requests` | Void/delete requests with reason and state |
| `user_qr_codes` | Personal QR payload per member, regenerable |
| `attendance_time_slots` | Check-in windows for an event |
| `attendance_records` | Member status per event/slot, with note and recorder |
| `event_registrations` / `requirement_registrations` | Who signed up for what |
| `attendance_status_history` | Status changes for auditing |
| `automatic_absence_processing` | Tracks auto-absence runs so they are idempotent |
| `member_import_batches` / `member_import_rows` | CSV import staging and validation |
| `audit_log` | Actor, action, target, metadata, timestamp |

### 4.3 Mobile tables (added by this project)

**`mobile_api_tokens`** — migration `2026-12-08_mobile_app.sql`

| Column | Type | Notes |
| --- | --- | --- |
| `token_id` | BIGINT UNSIGNED PK | |
| `club_id` | INT FK → `club` | cascade |
| `user_id` | INT FK → `users` | cascade |
| `token_hash` | CHAR(64) UNIQUE | SHA-256 of the token; the raw token is never stored |
| `created_at` | DATETIME | |
| `last_used_at` | DATETIME NULL | updated on use |
| `expires_at` | DATETIME | 30 days after issue |
| `revoked_at` | DATETIME NULL | set on sign-out |

**`payment_proofs`** — migration `2026-12-08_mobile_app.sql`

| Column | Type | Notes |
| --- | --- | --- |
| `proof_id` | BIGINT UNSIGNED PK | |
| `club_id`, `user_id`, `transaction_id`, `requirement_id` | FKs | cascade |
| `file_path` | VARCHAR(255) | relative path under `uploads/` |
| `mime_type` | VARCHAR(40) | validated from image content |
| `note` | VARCHAR(500) | optional member message |
| `status` | ENUM(pending, verified, rejected) | default `pending` |
| `reviewed_by` | INT FK → `users` | `SET NULL` on delete |
| `reviewed_at`, `review_note` | DATETIME / VARCHAR(500) | officer decision |
| `created_at` | DATETIME | |

**`app_notifications`** — migration `2026-12-11_notifications.sql`

| Column | Type | Notes |
| --- | --- | --- |
| `notification_id` | BIGINT UNSIGNED PK | |
| `club_id`, `user_id` | FKs | cascade |
| `kind` | VARCHAR(40) | requirement, registration, proof, payment, attendance, signup |
| `title`, `body` | VARCHAR(160) / VARCHAR(500) | display text |
| `link` | VARCHAR(191) NULL | in-app route to open |
| `is_read` | TINYINT(1) | default 0 |
| `created_at` | DATETIME | indexed with `(user_id, is_read, created_at)` |

**`push_tokens`** — migration `2026-12-11_notifications.sql`

| Column | Type | Notes |
| --- | --- | --- |
| `token_id` | BIGINT UNSIGNED PK | |
| `club_id`, `user_id` | FKs | cascade |
| `expo_token` | VARCHAR(191) UNIQUE | ExponentPushToken |
| `platform` | VARCHAR(16) | `android` |
| `created_at`, `updated_at` | DATETIME | |

### 4.4 Relationships

```
club 1───n users 1───n mobile_api_tokens
                 │
                 ├──1──n transactions 1───n transaction_payments
                 │            │
                 │            └──1──n payment_proofs
                 │
                 ├──1──n event_registrations ──n──1 requirements
                 ├──1──n attendance_records  ──n──1 requirements
                 ├──1──1 user_qr_codes
                 ├──1──n app_notifications
                 └──1──n push_tokens

audit_log ── records actor + target for every sensitive action
```

### 4.5 Migrations and seed data

Applied in filename order from `db_imscca/migrations/`:

| File | Adds |
| --- | --- |
| `2026-09-07_complete_remediation.sql` | Integrity fixes and constraints |
| `2026-09-08_transaction_ledger.sql` | Payment ledger |
| `2026-09-09_pending_request_integrity.sql` | One open request per target |
| `2026-09-16_login_rate_limit.sql` | Sign-in throttling |
| `2026-12-08_mobile_app.sql` | `mobile_api_tokens`, `payment_proofs` |
| `2026-12-11_notifications.sql` | `app_notifications`, `push_tokens` |

`scripts/seed-demo.php` creates the demo club, four role accounts, six members, a General Assembly dated today (for QR check-in), a future Leadership Summit, a past Community Outreach, two fees with balances, payments, attendance, QR codes, and one pending approval. Re-running with `-Seed` resets the demo state.

---

## 5. API reference

### 5.1 Conventions

| Item | Value |
| --- | --- |
| Base URL (LAN) | `http://192.168.1.46/my-app-server` |
| Alternate (Tailscale) | `http://100.109.59.31/my-app-server` |
| Transport | HTTP on the LAN (HTTPS supported by the client) |
| Request body | JSON or form data; responses are JSON |
| Auth header | `Authorization: Bearer <token>` on mobile; session cookie on web |
| Success shape | `{ "success": true, ... }` or a named payload |
| Error shape | `{ "success": false, "message": "..." }` with a 4xx/5xx status |

### 5.2 Endpoint catalog

**Authentication and account**

| Endpoint | Purpose |
| --- | --- |
| `mobile_login.php` | School ID + password → bearer token (mobile) |
| `mobile_logout.php` | Revoke the current token |
| `login.php` / `logout.php` | Web session equivalents |
| `get_current_user.php` | Current profile + role |
| `register.php` / `validate_invite.php` | Invite-based registration |
| `generate_invite.php` / `create_member_invite.php` | Create invite codes/links |
| `get_user.php` / `update_user.php` / `delete_user.php` | Member records |
| `add_user.php` / `get_import.php` / `import_members.php` | Manual add and CSV import |

**Requirements, events, and registrations**

| Endpoint | Purpose |
| --- | --- |
| `get_requirement.php` | List/filter events, activities, fees |
| `add_requirement.php` | Create a requirement (triggers member alerts) |
| `add_requirement_with_registrations.php` | Create and assign in one call |
| `update_requirement.php` / `delete_requirement.php` | Edit / remove |
| `requirement_status.php` | Change lifecycle status |
| `register_for_event.php` | Register/unregister (accepts `event` **and** `activity`) |
| `get_event_registrations.php` | Registrant list |
| `get_fee_requirement.php` | Fee detail with member obligation |

**Transactions and payments**

| Endpoint | Purpose |
| --- | --- |
| `get_transaction.php` | Obligations with balances |
| `add_transaction.php` / `update_transaction.php` | Create / edit obligations |
| `record_payment.php` | Apply a payment |
| `get_transaction_payments.php` | Payment history |
| `void_payment.php` / `void_transaction.php` / `correct_transaction.php` | Corrections |
| `upload_payment_proof.php` | Member receipt upload (≤ 3 MB image) |
| `get_payment_proofs.php` | List proofs for an obligation |
| `review_payment_proof.php` | Officer verify/reject with note |

**Attendance and QR**

| Endpoint | Purpose |
| --- | --- |
| `get_attendance_records.php` / `get_attendance_history.php` | Officer list / member history |
| `record_attendance.php` | Record a status for a member/event/slot |
| `update_attendance_record.php` / `delete_attendance_record.php` | Corrections |
| `add_attendance_request.php` | Request a correction through approvals |
| `process_automatic_absences.php` | Auto-mark absentees (idempotent) |
| `get_time_slots.php` + add/update/delete/toggle | Check-in windows |
| `generate_qr_code.php` | Issue/regenerate a member QR |
| `verify_qr_code.php` | Validate a scanned code for an event |

**Oversight**

| Endpoint | Purpose |
| --- | --- |
| `get_admin_metrics.php` | Dashboard counters |
| `get_deletion_requests.php` | Approval queue |
| `add_deletion_request.php` / `approve_…` / `deny_…` / `cancel_…` | Request lifecycle |
| `get_history.php` | Audit log, translated for display |
| `get_socket_token.php` | Web live-update token |
| `update_event_statuses.php` / `lifecycle_worker.php` | Scheduled lifecycle jobs |

**Notifications (added by this project)**

| Endpoint | Method | Purpose |
| --- | --- | --- |
| `register_push_token.php` | POST | Store the device's Expo push token |
| `get_notifications.php` | GET | Latest alerts + unread count |
| `mark_notifications_read.php` | POST | Mark one alert or all as read |
| `push.php` | internal | Create feed rows and send Expo push |

### 5.3 Error handling in the client

`api.ts` normalizes transport failures and API errors into a single `ApiError` with a readable `message`. Screens show the message in a toast or an inline notice; a 401 clears the token and returns the user to sign-in instead of leaving a broken screen.

---

## 6. Functional modules

### 6.1 Authentication and onboarding

- **Sign in** with School ID and password. Failed attempts are throttled after 8 tries per School ID/IP for 15 minutes.
- **Server settings** are available before sign-in, so the app can be pointed at a different PC without rebuilding.
- **Register** with an invite code: name, school ID, course, year, section, password (with show/hide eye buttons). Course, year and section are picker sheets, not free text.
- **Sign out** revokes the token on the server and clears it from the device.

### 6.2 Member module

| Screen | What it shows / does |
| --- | --- |
| **Home** | Greeting, club, paid/pending/completed/upcoming counters, next event card, recent attendance |
| **Events** | Upcoming / registered / past filters; open an event; register or unregister |
| **Event details** | Schedule, venue, description, capacity, registration state, status badge |
| **Fees** | Billed, paid, and balance per fee; open a fee |
| **Fee details** | Balance hero, payment history, receipt upload (camera or gallery), proof status |
| **Attendance** | Present/late/absent/excused counts, rate, per-event rows, filters |
| **My QR** | Personal QR for officer check-in; regenerate if compromised |
| **History** | Plain-language audit trail of the member's own activity |
| **Reminders** | Event and fee reminders, scheduled count, test notification |
| **Profile** | Identity, course/section, role, links to settings/help |
| **Settings** | Theme (Dark/Light/System), API base URL with test button, notifications |
| **Help & about** | Version (read from `app.json`), API URL, usage notes |

### 6.3 Officer, president, and adviser module

| Screen | What it shows / does |
| --- | --- |
| **Dashboard** | Member count, transactions, pending approvals, attendance rate; tap a card to open the matching list |
| **Members** | Searchable directory, profile editing, invitation, deletion request (adviser) |
| **Reqs** | Events, activities, and fees; create/edit/cancel; calendar date fields; registrant lists |
| **Money** | Obligations, balances, record payment, void/correct with approval |
| **Transactions detail** | Member obligation, payments, receipt proofs, verify/reject |
| **QR Scanner** | Camera scan → member preview → event + slot + status → record |
| **Attendance records** | 2×2 counts, five filters, per-row correction |
| **Approvals** | Pending deletion/void requests with approve/deny |
| **Reports** | Collection rate, payment mix, attendance breakdown, largest balances |
| **History** | Full audit log with translated metadata |
| **Notifications** | Alert feed, mark read, link into the related screen |

### 6.4 Role–permission matrix

| Capability | Member | Officer | President | Adviser |
| --- | --- | --- | --- | --- |
| View own balance, attendance, QR | ✅ | ✅ | ✅ | ✅ |
| Register for events | ✅ | ✅ | ✅ | ✅ |
| Upload receipt | ✅ | ✅ | ✅ | ✅ |
| Manage requirements | — | ✅ | ✅ | ✅ |
| Record payments / attendance | — | ✅ | ✅ | ✅ |
| Review receipts | — | ✅ | ✅ | ✅ |
| Invite members | — | ✅ | ✅ | ✅ |
| Approve corrections/deletions | — | — | — | ✅ |
| Change roles | — | — | — | ✅ |
| Reports and audit history | — | ✅ | ✅ | ✅ |

---

## 7. Mobile-specific capabilities

### 7.1 Camera QR check-in

- Officer opens **More → QR Scanner**; the app requests camera permission once.
- `verify_qr_code.php` validates the code, the club, and membership, then returns the member's identity.
- The officer chooses an active event for today, a time slot, and a status.
- `record_attendance.php` writes the record; duplicates return an "already recorded" warning rather than a second row.
- The member's Attendance screen reflects the record immediately.

**Why it matters:** replaces a paper sign-in sheet and removes transcription errors.

### 7.2 Camera and gallery receipt upload

- Member opens a fee → "Take photo" or "Choose image".
- The image is compressed on the device and rejected above the 3 MB server cap.
- `upload_payment_proof.php` validates the bytes with `getimagesizefromstring`, stores the file, and inserts a `payment_proofs` row with `pending` status.
- Officers see the proof on the obligation and verify or reject it with an optional note; the member is notified of the decision.

**Why it matters:** receipts stop living in chat threads and become reviewable records.

### 7.3 Reminders, alert feed, and push

| Layer | Behaviour |
| --- | --- |
| Local reminders | One day + one hour before an event; three days + one day before an unpaid fee. Scheduled with `expo-notifications`, survives app restarts |
| In-app feed | `app_notifications` rows listed under More → Notifications → Alerts, with unread badge and mark-all-read |
| Foreground notifications | The app polls every 25 s while open and raises a system notification per new alert; tapping opens the linked screen |
| Background push | Implemented server-side via Expo Push; needs `expo.extra.eas.projectId` (or `extra.pushProjectId`) and FCM credentials attached to that Expo project |

Alert triggers: new requirement for all/club members, event or activity registration and cancellation for officers, receipt upload for officers, receipt review for the member, recorded payment, recorded attendance, and invite sign-up.

### 7.4 Offline read cache

Every read screen keeps its last successful payload. With the network off, screens render saved data under an "offline" notice, and writes fail with a clear message. Turning the network back on and pulling to refresh restores live data.

### 7.5 Theme

- One sun/moon control on the dashboard (all roles) plus the login top bar; `Settings → Appearance` offers Dark / Light / System.
- The choice is stored under `imscca.theme` and applied before the first screen paints, so there is no flash of the wrong theme.
- Dark is the default because it matches the web screenshots.

### 7.6 Honest limits

- No offline queue for writes.
- No biometric/PIN lock.
- No iOS artifact.
- Background push needs external credentials; foreground behaviour is complete.

---

## 8. UI and UX design

### 8.1 Design language

The mobile app deliberately mirrors the web app rather than inventing a new style: dark navy surfaces, a single green primary action colour, orange accents, the real IMSCCA logo, and web-style gradient statistic cards.

### 8.2 Colour palette

| Token | Dark | Light | Use |
| --- | --- | --- | --- |
| Page background | `#111827` | light surface | Screen background |
| Card / surface | `#1F2937` | white | Cards, sheets, tab bar |
| Border | `#374151` | light border | Card and input outlines |
| Primary green | `#2E9B63` | same | Buttons, active tab, links |
| Primary green (bright) | `#3FBF7F` | same | Highlights, icons |
| Orange accent | `#F45D05` | same | Fees, warnings, emphasis |

Admin dashboard gradient cards: blue (members), green (transactions), red (pending), purple (attendance).
Member dashboard gradient cards: green (paid), amber (pending), teal (completed), orange (upcoming events).

### 8.3 Layout and typography rules

| Rule | Value / behaviour |
| --- | --- |
| Screen gutter | 16 pt |
| Card padding | 12–16 pt |
| Card gap | 8–12 pt |
| List bottom padding | 88 pt where a FAB exists (54 pt FAB + clearance) |
| Titles and names | at most two lines, never clipped |
| Narrow stat / filter labels | shrink on one line instead of splitting a word |
| Metadata separator | middle dot `·` only |
| Touch targets | at least 44 × 44 pt |

### 8.4 Correction passes

The interface was refined in three review rounds, each driven by a marked-up document from the client.

**v1.2.0 — `Fix_IMSSCA.docx`**

- Stat cards wrap to two lines and are pressable, opening the matching screen or filter.
- Menu icons use a visible green (no dark-on-dark).
- Attendance and history filter chips fit their labels.
- Event details header stays on one line; status badge moved into the event card.
- Member metadata wraps instead of truncating.
- Duplicate header "+" buttons removed; the FAB is the single entry point.
- Theme toggle only on the dashboard; version read from `app.json`.

**v1.3.0 — `Fix 2_IMSSCA.docx`**

- 16 pt gutters, consistent card padding and gaps, FAB clearance.
- Activity history: badge on the date row, plain-language metadata ("via mobile app", "Proof of payment attached", "₱250.00 · GCash").
- Attendance records: 2×2 counts (present, late, absent, excused) that sum to the header total; purple shield for excused; five filters; fixed row order.
- Member rows: name + role, School ID, then "BS Information Technology · Year 1"; the tab is labelled **Reqs**.

**v1.4.0 — `Fix3_IMSSCA.docx`**

- Login: demo-accounts card and build footer removed; theme toggle added.
- Registration: course/year/section pickers; show/hide on both password fields.
- Activities: registration endpoint accepts `activity` as well as `event`.
- Requirement start/end use a calendar field with month navigation and hour/minute steppers.
- Notification feed, push plumbing, and per-event triggers.

**v1.4.1 — attendance-summary layout fix**

- Member Attendance summary uses a 2 × 2 grid (Present, Late, Absent, Excused); labels no longer break mid-word.
- Separate Absent and Excused filters replace the combined “Absent / Excused” chip.
- No backend or schema change; registrations from web and mobile remain one shared roster.

### 8.5 Accessibility

- Tab bar labels are short and have explicit accessibility labels where abbreviated ("Reqs" → "Requirements").
- Text never relies on colour alone; status is always labelled.
- Light mode is checked for contrast on every visited screen.
- The camera scanner is optional — manual attendance remains available.

---

## 9. Security

### 9.1 Authentication and authorization

| Control | Implementation |
| --- | --- |
| Password storage | PHP `password_hash` / `password_verify` |
| Mobile credential | Opaque 256-bit token, stored hashed (`CHAR(64)` SHA-256) |
| Token lifetime | 30 days, `expires_at`; revocable through `revoked_at` |
| Token storage on device | Expo SecureStore (Android Keystore-backed) |
| Role enforcement | Every endpoint re-checks role and club on the server |
| Sign-in throttling | 8 failures per School ID/IP per 15 minutes |
| Session invalidation | Sign-out revokes the token; other devices are unaffected |

### 9.2 Upload safety

- Maximum 3 MB, enforced in PHP and hinted in the client.
- Content sniffed with `getimagesizefromstring`, not trusted from the extension.
- Stored under `uploads/` with a generated name; the database keeps the relative path and MIME type.
- Review is a separate, role-checked action that records reviewer and note.

### 9.3 Transport and deployment caveats

This is a **LAN demonstration build**:

- Traffic is HTTP because XAMPP serves the backend locally. The client accepts `https://`, so moving to TLS is a configuration change, not a rewrite.
- Receipt images sit in a web-served `uploads/` folder. For production, serve them through an authenticated PHP endpoint.
- The keystore, APK, `android/`, and `ios/` folders are git-ignored and must never be committed.

### 9.4 Recommended hardening

1. Put the backend behind HTTPS with a real certificate.
2. Move the API base URL to a configurable environment value instead of a LAN IP baked into `app.json`.
3. Add device binding and a shorter token lifetime with refresh.
4. Serve uploads through an authorization check.
5. Add audit alerts for repeated failed sign-ins.
6. Consider an offline write queue with idempotency keys.

---

## 10. Testing and evaluation

### 10.1 Strategy

| Level | Method |
| --- | --- |
| Static | `npx tsc --noEmit` for the mobile app; ESLint and `npm run build` for the web app |
| Bundle | `npx expo export -p android` produces the production Hermes bundle |
| Server syntax | `php -l` on every endpoint |
| Integration | Live HTTP calls against the LAN backend with real demo accounts |
| Artifact | `aapt dump badging` and `apksigner verify` on the release APK |
| Device | Manual checklist in `MOBILE_TESTING.md` on a physical phone |
| Regression | Re-run the correction checklists (2A, 2B, 2C, 2D) after each build |

### 10.2 Results recorded so far

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` (v1.4.1) | Pass — 0 errors |
| `npx expo export -p android` (v1.4.1) | Pass — bundle exported |
| PHP lint on changed endpoints | Pass |
| Login (member and officer) | Pass — token issued, 221–336 ms over LAN |
| Requirements, transactions, attendance, registrations, QR generation | Pass |
| QR verify → record attendance (with slot) | Pass |
| Payment proof upload → list → verify | Pass |
| Invite → validate → register → mobile login | Pass |
| Metrics, approvals, history, record payment, attendance correction, obligation creation | Pass |
| Activity registration (event **and** activity) | Pass — test rows removed afterwards |
| Notification feed / mark read / push token | Pass — test rows removed afterwards |
| `expo-doctor` | 19/20 — five patch-level version advisories, no config failure |
| APK metadata and signature | Pass — 1.4.1 / code 6, v2 signed, both ABIs |
| Physical device install | Pass — `adb install -r` → `Success` on Xiaomi/POCO 2409FPCC4G, Android 16 (SDK 36), arm64-v8a, 2026-12-14; app launches with no crash |
| On-device feature checklist | **Partially run** — install and launch confirmed; the remaining rows in `MOBILE_TESTING.md` sections 2A, 2B, 2C, 2D and 3–9 are pending |

### 10.3 Test case matrix

| ID | Scenario | Steps | Expected result | Status |
| --- | --- | --- | --- | --- |
| TC-01 | Install APK | Download 56,271,495 bytes → install from Files or `adb install -r` | App installs, icon and splash show the logo | **Pass** (Xiaomi 2409FPCC4G, Android 16, 2026-12-14) |
| TC-02 | Member sign-in | `2024-0001` / `Member123!` | Dashboard with balance and next event | Backend pass; device pending |
| TC-03 | Theme persistence | Toggle sun/moon → close and reopen | Same theme after restart | Pending device |
| TC-04 | Event registration | Events → Leadership Summit → Register | Status becomes registered; cancel restores | Backend pass; device pending |
| TC-05 | Receipt upload | Fee → Take photo → Upload | Pending proof appears with image | Backend pass; device pending |
| TC-06 | Receipt review | Adviser → Transactions → Verify | Status verified; member notified | Backend pass; device pending |
| TC-07 | QR check-in | My QR on member, scanner on officer | Attendance recorded; duplicate warns | Backend pass; device pending |
| TC-08 | Attendance history | Member → Attendance | New record and updated rate | Backend pass; device pending |
| TC-09 | Notification feed | Create requirement as officer | Member alert appears; mark read clears badge | Backend pass; device pending |
| TC-10 | Offline cache | Load screens → disable Wi-Fi → revisit | Cached data with offline notice | Pending device |
| TC-11 | Invalid token | Revoke token, then call an endpoint | 401 → app returns to sign-in | Backend pass |
| TC-12 | Oversized upload | Upload > 3 MB image | Clear rejection message, no partial row | Backend pass |

### 10.4 Known issues and limitations

| # | Issue | Impact | Mitigation |
| --- | --- | --- | --- |
| 1 | "There was a problem parsing the package" was reported for v1.0.0 | Closed: v1.4.1 installs cleanly over `adb` on Android 16 | If it ever recurs, treat it as a truncated download first — check the byte count and hash, then use `scripts/install-apk.ps1` for the exact error |
| 2 | Device install is proven, but the feature checklist is only partly run | Device behaviour beyond install/launch is not yet documented | Run `MOBILE_TESTING.md` sections 2A, 2B, 2C, 2D and 3–9, then fill the result summary |
| 3 | Phone could not reach the PC over the school Wi-Fi (client isolation or an active VPN) | The app shows "Network unavailable" even though the PC is healthy | Forward the connection over USB with `scripts/usb-reverse.ps1` and point the app at `http://localhost/my-app-server`, or use the PC on the phone's hotspot |
| 4 | Background push needs Expo project id + FCM | Push while the app is fully closed will not arrive yet | Feed and foreground notifications already work; configure credentials when available |
| 5 | LAN IP changes with DHCP | The app points at a dead address | Set a DHCP reservation; or change the URL in Settings → API base URL |
| 6 | Five Expo packages are one patch behind | Advisory only | `npx expo install --fix`, then rebuild and retest |
| 7 | No automated test suite for screens | Regressions are caught manually | The correction checklists double as a regression suite |

### 10.5 Evidence to attach

- Screenshots of each member and officer screen in dark and light mode.
- Screenshot of `adb install` success and the app's About screen showing version 1.4.1.
- Filled `MOBILE_TESTING.md` result table with phone model and Android version.
- Terminal output for typecheck, bundle, build success, and `aapt`/`apksigner` verification.

---

## 11. Deployment and build

### 11.1 Environment

| Item | Value used |
| --- | --- |
| Node.js | 20+ (26 LTS installed) |
| XAMPP | PHP 8.2, MariaDB 10.4, Apache on port 80 |
| Android SDK | `C:\Android\Sdk` — build-tools 37.0.0, platform 36, NDK 27.1.12297006 |
| JDK | 17 (`Eclipse Adoptium`) |
| Build workspace | `C:\im` (short path; source of truth remains `C:\IMMSCA_Mb\mobile`) |

### 11.2 Start the backend

```powershell
cd C:\IMMSCA_Mb
powershell -ExecutionPolicy Bypass -File scripts\start-backend.ps1
```

The script starts Apache and MySQL if needed, deploys `src/my-app-server/` to `C:\xampp\htdocs\my-app-server`, and prints the LAN URL. Add `-Seed` only when you intend to reset demo data.

Apache and MySQL are installed as Windows services (`Apache2.4`, `MySQL`, start type Automatic), so they return after a reboot. Only the Vite dev server needs a manual start.

### 11.3 Run the app in development

```powershell
cd C:\IMMSCA_Mb\mobile
npm install
npx expo start --lan
```

### 11.4 Build the release APK

```powershell
# 1. Copy source to a short path (never copy android/)
robocopy C:\IMMSCA_Mb\mobile C:\im /E /XD C:\IMMSCA_Mb\mobile\android

# 2. Regenerate native resources after config or asset changes
cd C:\im
$env:CI='1'; npx expo prebuild -p android --no-install --clean

# 3. Build and sign
powershell -ExecutionPolicy Bypass -File C:\IMMSCA_Mb\scripts\build-apk.ps1 -MobileDir C:\im -ShortCMakePath
```

Output: `C:\IMMSCA_Mb\IMSCCA-mobile-v1.4.1.apk` and `mobile/dist/IMSCCA-mobile-v1.4.1.apk`.

### 11.5 Signing

| Property | Value |
| --- | --- |
| Keystore | `mobile/keystore/imscca-release.keystore` (git-ignored) |
| Alias | `imscca` |
| Scheme | APK Signature Scheme v2 |
| Signer | `CN=IMSCCA Mobile, OU=Student Organization, O=IMSCCA, L=Manila, ST=Metro Manila, C=PH` |

The same key has signed every release, so each new APK installs as an update. **Never rotate or lose the keystore** — a different key forces an uninstall and blocks updates.

### 11.6 Release artifact

| Property | Value |
| --- | --- |
| File | `IMSCCA-mobile-v1.4.1.apk` |
| Size | 53.7 MB (56,271,495 bytes) |
| SHA-256 | `071303F66F3229355BD91F32989254AEAAEC7049A5570D62449982883DF8FE33` |
| Package | `com.imscca.mobile` |
| Version | 1.4.1 (versionCode 6) |
| SDK range | minSdk 24 · targetSdk 36 · compileSdk 37 |
| ABIs | `arm64-v8a`, `armeabi-v7a` |
| Permissions | CAMERA, POST_NOTIFICATIONS, SCHEDULE_EXACT_ALARM |

### 11.7 Release history

| Version | Date | Highlight | Size |
| --- | --- | --- | --- |
| 1.0.0 | 2026-12-08 | First native build, old light-green UI | 52.7 MB |
| 1.1.0 | 2026-12-09 | Web-matched redesign, theme system, real logo | 53.6 MB |
| 1.2.0 | 2026-12-10 | `Fix_IMSSCA.docx` corrections | 53.6 MB |
| 1.3.0 | 2026-12-10 | `Fix 2_IMSSCA.docx` layout pass | 53.6 MB |
| 1.4.0 | 2026-12-11 | `Fix3_IMSSCA.docx`: login, registration, activities, notifications | 53.7 MB |
| 1.4.1 | 2026-12-14 | Attendance-summary 2 × 2 layout + separate Excused filter | 53.7 MB |

### 11.8 Distribution

1. Copy the APK to the web root:
   ```powershell
   Copy-Item C:\IMMSCA_Mb\IMSCCA-mobile-v1.4.1.apk C:\xampp\htdocs\ -Force
   ```
2. Update `C:\xampp\htdocs\imscca.html` with the filename, byte count, size, and SHA-256 (never leave `__SIZE__`, `__BYTES__`, or `__HASH__` placeholders).
3. On the phone, open `http://192.168.1.46/imscca.html`, download, then install from the Files app.
4. USB alternative:
   ```powershell
   powershell -ExecutionPolicy Bypass -File scripts\install-apk.ps1
   ```

### 11.9 Troubleshooting

| Symptom | Cause / fix |
| --- | --- |
| "There was a problem parsing the package" | Incomplete download or Android older than 7.0. Check the exact byte count, re-download, or run `install-apk.ps1` |
| "Network unavailable" on every screen | Backend not running, wrong base URL, different network, or firewall blocking port 80 |
| Phone cannot reach the PC although both are on Wi-Fi | Client isolation or an active VPN on the phone. Run `scripts\usb-reverse.ps1` and use `http://localhost/my-app-server`, or put the PC on the phone's hotspot |
| Works on PC but not on phone | `localhost` on the phone means the phone — use the PC's LAN IP |
| Sign-in rejected | Wrong demo credentials, or throttled after 8 failures for 15 minutes |
| Camera screen is black | Permission denied, or an emulator without a camera |
| "No events scheduled for today" | QR check-in only accepts events covering today; create or edit one dated today |
| Upload fails with 413 | Image over 3 MB; retake at lower quality |
| Reminders do not fire | Notifications blocked, or Android 12+ exact-alarm restriction |
| Local build fails with `ninja: error: mkdir(...)` | Windows path limit — build from `C:\im` with `-ShortCMakePath` |
| Live updates disconnected (web) | Nothing on port 3001 or mismatched secret; run `scripts\start-socket.ps1` |

---

## 12. User manual

### 12.1 Install

1. Connect the phone to the same Wi-Fi as the PC.
2. Open `http://192.168.1.46/imscca.html`.
3. Download `IMSCCA-mobile-v1.4.1.apk` (53.7 MB). If the page looks stale, hard-refresh.
4. Open **Files → Downloads**, tap the APK, and allow **Install unknown apps**.
5. Launch **IMSCCA**; the splash and icon show the club logo.

If the network blocks the phone from reaching the PC, install over USB instead:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\install-apk.ps1
powershell -ExecutionPolicy Bypass -File scripts\usb-reverse.ps1
```

Then set the app's server address to `http://localhost/my-app-server`. The submitted build was installed this way on a Xiaomi/POCO **2409FPCC4G**, Android **16**, on 2026-12-14 (`adb install -r` → `Success`).

### 12.2 Sign in and server settings

1. If the backend address changed, tap **Server settings**, enter `http://<PC-LAN-IP>/my-app-server`, tap **Test**, then **Save**.
2. Enter the School ID and password, then **Log In**.
3. New members use **Sign Up** with the invite code given by an officer.

### 12.3 Member quick walkthrough

1. **Home** — check the outstanding balance and the next event.
2. **Events** — open an event and tap **Register**.
3. **Fees** — open a fee, tap **Take photo**, capture the receipt, then **Upload**.
4. **My QR** (Profile) — show the code to an officer at the venue.
5. **Attendance** — confirm the record after check-in.
6. **Reminders** — schedule event and fee reminders.

### 12.4 Officer quick walkthrough

1. **Members** — search, open a profile, or invite a new member.
2. **Reqs** — create an event, activity, or fee; set dates with the calendar.
3. **Money** — open an obligation, verify a receipt, or record a payment.
4. **More → QR Scanner** — scan a member's QR, choose the event and slot, record attendance.
5. **Approvals** — decide pending correction or deletion requests.
6. **Reports** — review collection and attendance figures.

### 12.5 Demo accounts

| Role | School ID | Password |
| --- | --- | --- |
| Adviser | `ADV-0001` | `Admin123!` |
| President | `PRES-0001` | `Officer123!` |
| Officer | `OFF-0001` | `Officer123!` |
| Member | `2024-0001` … `2024-0006` | `Member123!` |

---

## 13. Project management

### 13.1 Phases

| Phase | Work | Output |
| --- | --- | --- |
| 1. Analysis | Review the web app, endpoints, and manual processes | Feature list and data model review |
| 2. Backend bridge | Token login, logout, session bridge, proof upload endpoints | `mobile_login.php`, `mobile_logout.php`, `payment_proofs` |
| 3. Mobile foundation | Expo Router structure, API client, auth, theme, cache | Navigable app with sign-in |
| 4. Member features | Dashboard, events, fees, attendance, QR, reminders | Member flow complete |
| 5. Officer features | Members, requirements, transactions, payments, scanner, reports, approvals | Admin flow complete |
| 6. Design parity | Palette, logo, cards, text-safety | Matches the web screenshots |
| 7. Corrections | v1.2.0, v1.3.0, v1.4.0, v1.4.1 passes | All review items applied |
| 8. Release | Typecheck, bundle, signed build, publish, documentation | `IMSCCA-mobile-v1.4.1.apk` |
| 9. Verification | Device checklist, regression re-runs, video | Evidence log and presentation |

### 13.2 Roles and responsibilities

| Role | Responsibility |
| --- | --- |
| «Member 1» | «e.g. backend endpoints and database migrations» |
| «Member 2» | «e.g. mobile screens and navigation» |
| «Member 3» | «e.g. UI/UX, theme, documentation» |
| «Member 4» | «e.g. testing, build and release» |

### 13.3 Risks and mitigations

| Risk | Likelihood | Mitigation |
| --- | --- | --- |
| Phone cannot install the APK | Medium | Verify byte count and hash; USB install for the exact error |
| Backend unreachable from the phone | Medium | LAN URL in Settings, firewall rules for 80 and 8081, DHCP reservation |
| Expo dependency drift | Medium | Pin SDK 58 versions; run `expo-doctor`; only update with a rebuild and retest |
| Lost signing keystore | Low | Back up `imscca-release.keystore` offline; never rotate |
| Device unavailable for testing | Medium | Test with Expo Go in the meantime, but record only real-device results as proof |
| Scope creep from review rounds | Medium | Apply fixes in versioned passes and re-run the regression checklists |

### 13.4 Deliverables checklist

- [x] Existing web application preserved
- [x] Mobile application source (`mobile/`)
- [x] Source code for both clients
- [x] Signed APK v1.4.1
- [x] Project documentation (this file)
- [ ] Video presentation (`VIDEO_PRESENTATION.md`)
- [ ] Full device checklist run and recorded in `MOBILE_TESTING.md` (install and launch already pass)

---

## 14. Challenges and solutions

| Challenge | What happened | Solution |
| --- | --- | --- |
| PHP sessions in React Native | Cookie-based auth was unreliable on device | Opaque bearer token + `bootstrap.php` session bridge, so endpoints stayed unchanged |
| Windows long-path build failure | Ninja rejected generated paths beyond 260 characters | Build from `C:\im`, redirect CMake staging with `-ShortCMakePath` |
| Installing without EAS | EAS requires an interactive Expo login | Local Gradle release build with `scripts/build-apk.ps1` and a local keystore |
| Dark-on-dark icons and truncated text | Reported in the first review document | Theme tokens, text-safe layout rules, and three correction passes |
| Activity registration said "Event not found" | Endpoint accepted only `requirement_type = 'event'` | Accept `event` and `activity` in registration and listing endpoints |
| Receipts lived in chat threads | No reviewable record | `payment_proofs` table, upload/list/review endpoints, camera capture |
| Users missed updates | No push channel on mobile | `app_notifications` feed, `push_tokens`, `push.php`, foreground polling |
| MariaDB crash loop made every API call hang | Backend returned 500 and PHP stalled to its timeout | Started one stable instance, added a 5-second PDO timeout, and made the start script detect existing listeners |
| Phone could not reach the PC | Wi-Fi IP changed and the network profile was Public | Updated the LAN URL everywhere, added firewall rules, documented a DHCP reservation |
| "Live updates are disconnected" on web | PHP and Node used different temp folders for the socket secret | Both sides now default to `C:/xampp/tmp`; `start-socket.ps1` syncs and starts cleanly |

---

## 15. Conclusion and recommendations

The project delivered a working native Android client for IMSCCA that reuses the existing PHP/MySQL backend, so web and mobile always agree. All core organizational processes — membership, events, fees, payments, attendance, approvals, reports, and audit — are available on the phone, alongside four mobile-only capabilities: QR check-in, camera receipt capture, reminders/alerts, and offline reads.

The remaining work is verification rather than development: v1.4.1 is installed and launching on the physical phone, so what is left is pointing it at the backend, completing `MOBILE_TESTING.md`, and recording the presentation.

**Recommended next steps**

1. Complete the device checklist and record the results.
2. Configure an Expo project id and FCM credentials to enable background push.
3. Move the backend to HTTPS and serve uploads through an authenticated endpoint.
4. Add automated tests for the API client, auth flow, and critical screens.
5. Add an offline write queue with idempotency keys for payments and registrations.
6. Replace the hard-coded LAN IP with an environment-based configuration screen default.

---

## 16. References

1. Expo. *Expo SDK 58 documentation.* https://docs.expo.dev/versions/v58.0.0/
2. Expo. *Expo Router introduction.* https://docs.expo.dev/router/introduction/
3. React Native. *React Native 0.88 documentation.* https://reactnative.dev/docs/getting-started
4. PHP Group. *PHP 8.2 manual — password hashing.* https://www.php.net/manual/en/book.password.php
5. MariaDB Foundation. *MariaDB 10.4 documentation.* https://mariadb.com/kb/en/mariadb-104/
6. Android Developers. *Application signing and APK Signature Scheme v2.* https://developer.android.com/studio/publish/app-signing
7. Android Developers. *Request runtime permissions.* https://developer.android.com/training/permissions/requesting
8. OWASP Foundation. *Mobile Application Security Verification Standard.* https://mas.owasp.org/
9. NIST. *Digital Identity Guidelines (SP 800-63B).* https://doi.org/10.6028/NIST.SP.800-63b
10. Project repository. https://github.com/njgrm/IMSCAA-latest-

---

## Appendix A — Build and verification commands

```powershell
# Typecheck and bundle
cd C:\IMMSCA_Mb\mobile
npx tsc --noEmit
npx expo export -p android
npx expo-doctor

# PHP syntax
Get-ChildItem C:\IMMSCA_Mb\src\my-app-server\*.php |
  ForEach-Object { C:\xampp\php\php.exe -l $_.FullName }

# Verify the artifact
$aapt = "C:\Android\Sdk\build-tools\37.0.0\aapt.exe"
& $aapt dump badging C:\IMMSCA_Mb\IMSCCA-mobile-v1.4.1.apk | Select-String "package|sdkVersion|native-code"
(Get-Item C:\IMMSCA_Mb\IMSCCA-mobile-v1.4.1.apk).Length
(Get-FileHash C:\IMMSCA_Mb\IMSCCA-mobile-v1.4.1.apk -Algorithm SHA256).Hash

# Device install and diagnostics
powershell -ExecutionPolicy Bypass -File C:\IMMSCA_Mb\scripts\install-apk.ps1
```

## Appendix B — APK manifest summary

| Field | Value |
| --- | --- |
| Package | `com.imscca.mobile` |
| Version name / code | `1.4.1` / `6` |
| minSdk / targetSdk / compileSdk | 24 / 36 / 37 |
| Native ABIs | `arm64-v8a`, `armeabi-v7a` |
| Permissions | `android.permission.CAMERA`, `android.permission.POST_NOTIFICATIONS`, `android.permission.SCHEDULE_EXACT_ALARM` |
| Cleartext traffic | Enabled (LAN HTTP backend) |
| Deep-link scheme | `imscca://` |
| Icon | Adaptive, white background, IMSCCA mark, monochrome layer |
| Splash | Light and dark variants from the IMSCCA logo |
| Signing | APK Signature Scheme v2, `CN=IMSCCA Mobile` |

## Appendix C — Evidence and screenshot plan

| # | Evidence | Where to capture |
| --- | --- | --- |
| 1 | Phone home screen with the installed IMSCCA icon | Device |
| 2 | Splash screen | Device, immediately on launch |
| 3 | Login (dark) and login (light) | Device |
| 4 | Member dashboard and stat cards | Device |
| 5 | Event registration success | Device |
| 6 | Receipt upload with preview and pending status | Device |
| 7 | Adviser receipt verification | Device |
| 8 | QR scanner result and attendance record | Device (two sessions) |
| 9 | Notification alert and system notification | Device |
| 10 | Offline banner with cached data | Device, airplane mode |
| 11 | About screen showing version 1.4.1 | Device |
| 12 | Build and verification terminal output | PC |

## Appendix D — Glossary

| Term | Definition |
| --- | --- |
| **APK** | Android Package Kit; the installable app file |
| **Bearer token** | Credential sent in the `Authorization` header to prove identity |
| **CNG** | Continuous Native Generation; native folders are produced by `expo prebuild` |
| **Endpoint** | A PHP file that accepts a request and returns JSON |
| **Hermes** | React Native's JavaScript engine; produces the production bundle |
| **Idempotent** | Safe to run repeatedly with the same result |
| **Migration** | Ordered SQL file that changes the schema |
| **Obligation** | A member's billed transaction for a fee |
| **Proof** | A receipt photo uploaded for verification |
| **QR check-in** | Recording attendance by scanning a member's personal QR code |
| **Requirement** | An event, activity, or fee a member must satisfy |
| **Time slot** | A check-in window attached to an event |
| **Token hash** | SHA-256 digest stored instead of the raw token |
