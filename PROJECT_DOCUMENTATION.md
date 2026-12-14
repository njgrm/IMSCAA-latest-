# IMSCCA — Project Documentation

### Integrated Management System for Campus Club Affairs: An Existing Web-Based Application, Enhanced, Tested and Documented

| Field | Details |
| --- | --- |
| **Project title** | IMSCCA — Integrated Management System for Campus Club Affairs |
| **Course** | ITEAPV — Application Development and Emerging Technologies |
| **Instructor** | Mr. Dexter Hormigoso |
| **Institution** | Carlos Hilado Memorial State University — Alijis Campus, Bacolod City |
| **Prepared by** | Curio, Josh Nathan I. · Gilera, Rowena G. · Gromea, Nehje John S. |
| **Document version** | 2.0 |
| **Software documented** | Web application (current) · Android 1.4.1 (versionCode 6) |
| **Date** | December 15, 2026 |

> **What this document covers.** It follows the required documentation outline: project description, the existing web application, mobile application features, technologies used, screenshots, the integration process, and testing results, plus the six required deliverables. Database and API details are kept in the appendices so the main body stays readable.
>
> Companion files: [`MOBILE_APP.md`](MOBILE_APP.md) (technical reference), [`MOBILE_TESTING.md`](MOBILE_TESTING.md) (device evidence), [`MOBILE_PROGRESS.md`](MOBILE_PROGRESS.md) (live build state), [`VIDEO_PRESENTATION.md`](VIDEO_PRESENTATION.md) (video script), [`presentation-slides/`](presentation-slides/) (slide images).

---

## Document map

| Required content | Where it is |
| --- | --- |
| Project description | [§1](#1-project-description) |
| Existing web application | [§2](#2-existing-web-application) |
| Mobile application features | [§3](#3-mobile-application-features) |
| Technologies used | [§4](#4-technologies-used) |
| Screenshots | [§6](#6-screenshots) |
| Integration process | [§5](#5-integration-process) |
| Testing results | [§7](#7-testing-results) |
| Required deliverables | [§8](#8-required-deliverables) |

---

## Table of contents

1. [Project description](#1-project-description)
2. [Existing web application](#2-existing-web-application)
3. [Mobile application features](#3-mobile-application-features)
4. [Technologies used](#4-technologies-used)
5. [Integration process](#5-integration-process)
6. [Screenshots](#6-screenshots)
7. [Testing results](#7-testing-results)
8. [Required deliverables](#8-required-deliverables)
9. [Deployment and build](#9-deployment-and-build)
10. [User manual](#10-user-manual)
11. [Project management](#11-project-management)
12. [Challenges and solutions](#12-challenges-and-solutions)
13. [Conclusion and recommendations](#13-conclusion-and-recommendations)
14. [References](#14-references)
- [Appendix A: Database design](#appendix-a-database-design)
- [Appendix B: API reference](#appendix-b-api-reference)
- [Appendix C: Build and verification commands](#appendix-c-build-and-verification-commands)
- [Appendix D: APK manifest](#appendix-d-apk-manifest)
- [Appendix E: Glossary](#appendix-e-glossary)

---

## 1. Project description

### 1.1 Background

Campus clubs run on many small, repeated tasks: keeping a member list, announcing activities, collecting fees, checking who attended, and reporting to an adviser. When these tasks are done on paper, in chat threads, and in spreadsheets, records get lost, duplicated, or disputed.

IMSCCA is a club operations system built to replace that manual work with one web application backed by a single database. It handles membership, requirements (events, activities, and fees), payments, attendance with QR codes, approvals, reports, and an audit history.

This project enhances that existing web application with a **native Android client** that uses the same backend and the same records, then tests and documents both.

### 1.2 Statement of the problem

Managing a campus club manually makes it hard to keep accurate and trustworthy records:

- Officers cannot quickly tell who is registered for an event, who has paid, and who still owes a balance.
- Attendance checking by roll call or signature sheet is slow and open to proxy signing.
- Changes such as deleting a record, correcting an amount, or voiding a payment leave no reliable trail.
- The adviser has no simple way to review and approve sensitive requests, and reports must be compiled by hand.
- Members must ask an officer for information that should be available to them directly.

### 1.3 Objectives

**General objective.** Evaluate, improve, test, and document the existing IMSCCA web application, and extend it with a mobile client that shares the same data, so the organization can manage membership, requirements, payments, attendance, approvals, and reporting reliably.

**Specific objectives**

1. Verify that each web module (Members, Requirements, Transactions, Attendance, Approvals, Reports, History) works end to end.
2. Identify and fix functional, usability, data-accuracy, and error-handling problems.
3. Provide a mobile client for members and officers in the field, without duplicating business logic.
4. Test both clients with written test cases and record the results.
5. Produce complete documentation: description, features, technologies, screenshots, integration, and testing.
6. Recommend future improvements for usability, security, and data privacy.

### 1.4 Scope and delimitation

**In scope**

- The existing web application, preserved and improved.
- A signed Android APK for Android 7.0 (API 24) and newer, `arm64-v8a` and `armeabi-v7a`.
- Shared backend: PHP endpoints and one MariaDB database.
- LAN deployment: the phone reaches the PC over Wi-Fi or USB port forwarding.
- Mobile-specific features: camera QR check-in, camera receipt upload, reminders and alerts, offline reading.

**Out of scope / limitations**

- iOS build (configuration exists, but the submitted artifact is Android only).
- Google Play publishing; the APK is signed for sideloading.
- HTTPS/PKI for production; the demonstration runs over HTTP on a trusted LAN.
- Background push while the app is fully closed needs an Expo project id and FCM credentials.
- Offline **writes** (payments, registrations, check-ins) require a connection.
- No online payment gateway; payments are recorded in the organization's ledger.

### 1.5 Target users and roles

| Role | What they do | Mobile entry point |
| --- | --- | --- |
| **Adviser** (super admin) | Approves deletion and correction requests; manages roles; reviews reports and history | Same as officer, plus Approvals |
| **President** | Broad administration: members, requirements, transactions, attendance, reports, invitations, QR codes | Home, Members, Reqs, Money, More |
| **Officer** | Assists with member, event, payment, and attendance operations | Same as president |
| **Member** (student) | Views balance, fees, attendance, events, and personal QR; registers for events | Home, Events, Fees, Attendance, Profile |

Role checks are enforced on the server for every request; the interface only hides controls.

### 1.6 Definition of terms

| Term | Meaning |
| --- | --- |
| **Requirement** | Anything a member must satisfy: an event, an activity, or a fee |
| **Obligation / transaction** | The per-member billed record generated from a fee |
| **Proof** | A photo of a receipt uploaded by a member for officer review |
| **Attendance record** | One member's status (present, late, absent, excused) for one event and time slot |
| **APK** | Android Package Kit — the installable application file |
| **Endpoint** | A PHP file that accepts a request and returns JSON |

---

## 2. Existing web application

### 2.1 Overview

The web application is the organization's main workspace: a browser-based system with a left navigation menu, a top bar with profile menu and alert bell, modal dialogs, color-coded badges, and toast confirmations. It is organized into seven modules plus the member dashboard.

### 2.2 Modules

| Module | Main functions |
| --- | --- |
| **Requirements** | Create, preview, edit, and delete activities, events, and fees (title, description, dates, location, status, image). Selected members are registered at creation; a fee adds an Amount Due. Manual Sync refreshes Scheduled / Ongoing / Completed from the dates. Search and filters included. |
| **Members** | School ID, name, email, role, course, year, section. Invite a member, import CSV, generate invite links, edit or delete, generate or regenerate a member QR code. Filters by keyword, role, course, year, section. |
| **Transactions** | Fee obligations per student with Total assessed, Collected, Outstanding. Record payment (method, reference number, note), correct with a required reason, or void with a required reason. Obligation details now list **uploaded receipts** with Verify / Reject. |
| **Attendance** | Configuration sets event time slots. The QR Scanner reads a member's QR, shows a Verify Student Identity dialog, and records a status. The List page shows Present / Late / Excused / Absent counts, edit and delete, and Auto Process for absences. |
| **Approvals** | Officers send deletion requests with a reason; the adviser filters pending requests and approves or denies them one by one or in bulk. |
| **Reports** | Event Attendance and Transactional Fees reports with date range, summary cards, charts (pie, bar, rate, trend), and Export PDF. |
| **History** | Audit log of sign-ins, scans, requirement changes, approvals, and voids, filterable by action, record type, user, and date. |
| **Member dashboard** | Personal QR code (download or regenerate), Total Paid, Pending, Completed, Upcoming Events, payment progress, and upcoming events. |

### 2.3 Role-based menus

- **Adviser:** all modules, including Approvals.
- **President and officers:** Dashboard, Registrations, Members, Requirements, Transactions, Attendance, Reports, History (no Approvals).
- **Members:** Dashboard, My Payments, Upcoming Events, History.

### 2.4 Key web workflows

1. **Requirement lifecycle** — create (optionally assigning members) → preview → edit → status sync → delete, or request deletion when the role cannot delete directly.
2. **Fee to payment** — create a fee → obligations are created for the assigned members → member pays → officer records payment → receipt/acknowledgment can be printed as PDF.
3. **QR attendance** — configure time slots → scan a member's QR → confirm identity → choose slot and status → record → correct if needed (with approval and audit trail).
4. **Approvals** — request with reason → adviser reviews → approve or deny → the change is applied and written to History.
5. **Reporting** — choose a date range → generate → review summary cards and charts → export PDF.

### 2.5 Changes since the October 2026 documentation

The previous documentation described the system as of October 23, 2026. These web changes were made afterwards:

| Area | Then | Now |
| --- | --- | --- |
| Member navigation | Dashboard and History only | Adds **My Payments** and **Upcoming Events**, with dashboard cards linking into them |
| Payment receipts | Not part of the web flow | Obligation details show receipts with **Verify / Reject**, reference numbers, and a PDF receipt per payment |
| Member proof upload | Not available on the web | Members can photograph or choose a receipt in the browser (compressed to the 3 MB cap) |
| Event registrations | No dedicated list | New **Registrations** page, plus a **Registrants (N)** button on each requirement |
| Notifications | Toast messages only | Persistent **alert bell** backed by the same feed as the mobile app |
| Fee obligations | Manual "Add obligations" step | Obligations are created/updated automatically when members are assigned to a fee |

### 2.6 Ten main functionalities

1. Financial transaction management and tracking
2. Event and activity coordination
3. Attendance management with QR codes
4. Automated absence processing
5. Membership and student record management
6. Dashboard analytics and reporting
7. Approval workflows
8. Role-based access control
9. Real-time notifications
10. Theme and responsive interface

---

## 3. Mobile application features

### 3.1 Purpose

The website works, but the work does not only happen at a desk. Members want to check their balance or register from a phone; officers need to check attendance at the door without a laptop. The mobile app therefore reuses the same features and adds what only a phone can do — camera, notifications, and offline reading.

The goal is not a second system: the phone is another way into the same records.

### 3.2 Platform

| Property | Value |
| --- | --- |
| Platform | Android 7.0+ (minSdk 24), portrait |
| Package | `com.imscca.mobile` |
| Version | 1.4.1 (versionCode 6) |
| Framework | React Native 0.88 with Expo SDK 58, TypeScript, Expo Router |
| Distribution | Signed APK, installed directly or over USB |

### 3.3 Screens by role

**Member:** Sign in, invite registration, dashboard, events, event details, fees, fee details with receipt upload, attendance, My QR, activity history, reminders, notifications, profile, settings, help.

**Officer / president / adviser:** Dashboard, members and profiles, invitations, requirement CRUD with calendar date fields, transactions, record payment, receipt review, QR scanner, attendance records and corrections, approvals, reports, audit history, settings.

### 3.4 Adapted core features

| # | Feature | What the app does |
| --- | --- | --- |
| 1 | **Authentication and roles** | School ID and password; role-aware tabs and screens; secure session that survives restarts |
| 2 | **Dashboard** | Balance, paid, pending, completed, upcoming events, attendance rate; cards open their screens |
| 3 | **Events and registration** | Upcoming / registered / past filters; register and cancel; status updates immediately |
| 4 | **Fees and payments** | Billed, paid, and balance per fee; payment history; officer-recorded payments appear here |
| 5 | **Attendance** | Present / Late / Absent / Excused counts and rate; per-event records with filters |

Additional officer features: member directory, requirement creation and editing, payment recording, receipt review, approvals, reports, and audit history.

### 3.5 Mobile-specific features

| Feature | Where | Why it matters |
| --- | --- | --- |
| **Camera QR check-in** | More → QR Scanner | Replaces a paper sign-in sheet; duplicates are refused |
| **Camera receipt upload** | Fee details | Receipts become reviewable records instead of chat screenshots |
| **Local reminders** | Reminders / Settings | One day and one hour before events; three days and one day before unpaid fees |
| **Offline reading** | All read screens | Last successful response is cached and shown with an offline notice |

### 3.6 Notifications

- The server writes an alert for each relevant event: new requirement, event/activity registration or cancellation, receipt upload, receipt review, recorded payment, recorded attendance, and invite sign-up.
- The app polls while open (every 25 seconds), raises a local notification per new alert, and lists everything under **More → Notifications → Alerts** with an unread badge.
- The same feed powers the web alert bell.
- Background push while the app is fully closed needs an Expo project id and FCM credentials; the server-side sending code is already in place.

### 3.7 Offline behavior

Reads are cached per endpoint and query. With the network off, screens render saved data under an offline notice. Writes fail with an explicit message, so a payment or check-in is never falsely reported as saved.

### 3.8 Design parity and theme

The app mirrors the web visual language: dark navy surfaces (`#111827`), cards (`#1F2937`), borders (`#374151`), IMSCCA green (`#2E9B63` / `#3FBF7F`), and orange (`#F45D05`), with the real logo and web-style gradient statistic cards. One sun/moon control on the dashboard (and on the login bar) switches the whole app; the choice is remembered after a restart.

### 3.9 Current limits

- No offline queue for writes.
- No iOS artifact.
- Background push requires external credentials.
- The app needs the PC's address; it is configured in Settings (or the login "Server settings").

---

## 4. Technologies used

### 4.1 Stack

| Layer | Technology | Purpose |
| --- | --- | --- |
| Mobile UI | React Native 0.88, Expo SDK 58, TypeScript | Native Android interface and device access |
| Mobile navigation | Expo Router (typed routes) | File-based screens and tabs |
| Mobile storage | AsyncStorage, Expo SecureStore | Response cache and token storage |
| Web UI | React 19, TypeScript, Tailwind CSS 3.4.17, Flowbite | Responsive web interface |
| Web build | Vite 6 | Development server and production build |
| Backend | PHP 8.2 with PDO and sessions | REST-style JSON endpoints and role checks |
| Web server | Apache (XAMPP) | Serves the PHP API |
| Database | MariaDB 10.4 / MySQL | Relational storage |
| Live updates (web) | Node.js, Express 5.1, Socket.IO | Real-time web notifications |
| Charts / PDF | Charting library, jsPDF | Reports and payment acknowledgments |
| QR | QR generation and camera scanning | Member QR codes and check-in |
| Android build | Android Studio SDK, Gradle, JDK 17 | Signed release APK |
| Device install | adb (USB) | Installation and diagnostics |

### 4.2 Development tools

- Visual Studio Code for both clients.
- Git and GitHub for version control.
- XAMPP for Apache, PHP, and MariaDB.
- Node.js 20+ and npm.
- Android SDK (build-tools 37.0.0, platform 36, NDK 27.1) and JDK 17.
- Expo CLI, `tsc`, ESLint, `expo-doctor`.

### 4.3 Runtime environment

| Item | Value |
| --- | --- |
| Backend URL (LAN) | `http://192.168.1.46/my-app-server` |
| Alternate (Tailscale) | `http://100.109.59.31/my-app-server` |
| Web app (development) | `http://localhost:5173` |
| Database | `db_imscca`, user `root`, timezone `Asia/Manila` |
| Tested phone | Xiaomi/POCO 2409FPCC4G, Android 16 (SDK 36), arm64-v8a |

### 4.4 Build and signing

| Property | Value |
| --- | --- |
| Build command | `scripts\build-apk.ps1 -MobileDir C:\im -ShortCMakePath` |
| Keystore | `mobile/keystore/imscca-release.keystore` (git-ignored) |
| Signature | APK Signature Scheme v2 |
| Signer | `CN=IMSCCA Mobile` |

---

## 5. Integration process

### 5.1 Principle

Both clients call the **same PHP endpoints** and read/write the **same MariaDB database**. No business rule is duplicated in the mobile app. A rule changed on the server applies to the website and the phone at once.

```
┌──────────────────────┐        ┌──────────────────────┐
│ Web app (React/Vite) │        │ Android APK (Expo)   │
│ session cookie       │        │ Bearer token         │
└──────────┬───────────┘        └──────────┬───────────┘
           └───────────────┬───────────────┘
                           ▼
              ┌──────────────────────────┐
              │ PHP 8.2 on Apache        │
              │ role + club checks       │
              └────────────┬─────────────┘
                           ▼
              ┌──────────────────────────┐
              │ MariaDB (db_imscca)      │
              └──────────────────────────┘
```

### 5.2 Authentication bridge (step by step)

1. The member enters a School ID and password in the app.
2. The app calls `mobile_login.php`.
3. The server verifies the password hash, applies the sign-in rate limit, and issues an opaque token.
4. Only the token's SHA-256 hash is stored (`mobile_api_tokens`), with a 30-day expiry.
5. The app keeps the token in the device keystore and sends `Authorization: Bearer <token>` with every request.
6. `bootstrap.php` validates the token, loads the user and club, and fills the session the existing endpoints already expect.
7. Each endpoint still enforces its own role and club checks.

Consequences: no endpoint had to be rewritten; revoking a token affects one device only; the raw token is never stored in the database.

### 5.3 Request lifecycle (example: receipt upload)

```
Member taps "Upload" in Fee details
   │  POST upload_payment_proof.php  (Bearer token + image)
   ▼
bootstrap.php → resolve user, club, role
   ▼
Validate image bytes and size (≤ 3 MB) → store file → insert payment_proofs (pending)
   ▼
push.php → alert for every officer of the club
   ▼
Officer opens Transactions → Details → sees the receipt → Verify
   ▼
review_payment_proof.php → status verified → member alerted
   ▼
Both clients show the updated record
```

### 5.4 Data synchronization

Synchronization is immediate because there is one database and no local copy:

| Action | Written by | Visible to |
| --- | --- | --- |
| Event registration | Phone | Web Registrations page, requirement registrant count |
| Fee obligation | Web (on assignment) | Phone Fees and dashboard balance |
| Payment recorded | Web or phone | Both clients, member alert |
| Receipt uploaded | Phone or web | Officer's obligation details |
| Attendance recorded | Officer's phone scanner | Member's Attendance screen and web list |
| Alert | Server | Web bell and phone Alerts feed |

Because the mobile app refreshes on focus and pull-to-refresh, a change made on one client appears on the other on the next load.

### 5.5 Notification flow

```
Server action → push.php → app_notifications (per user)
                        └→ Expo Push → FCM → device (when configured)

App while open → polls get_notifications.php every 25 s
              → raises a local notification for each new alert
Web           → NotificationBell polls the same feed
```

### 5.6 Offline cache

`apiGetCached()` stores each successful read in AsyncStorage under a key derived from endpoint and query. On a network failure it returns the stored payload with an "offline" flag, and the screen shows a saved-data notice. Writes are never queued.

### 5.7 New tables and endpoints

| Added for the mobile client | Purpose |
| --- | --- |
| `mobile_api_tokens` | Hashed bearer tokens with expiry and revocation |
| `payment_proofs` | Receipt uploads with review status and note |
| `app_notifications` | In-app alert feed |
| `push_tokens` | Expo push tokens per device |
| `mobile_login.php`, `mobile_logout.php` | Token issue and revoke |
| `upload_payment_proof.php`, `get_payment_proofs.php`, `review_payment_proof.php` | Receipt workflow |
| `register_push_token.php`, `get_notifications.php`, `mark_notifications_read.php` | Alerts |

### 5.8 Failure handling

| Situation | Behavior |
| --- | --- |
| Expired or revoked token | 401 → the app clears the session and returns to sign-in |
| Backend unreachable | Read screens show cached data; writes show a network message |
| Duplicate QR scan | The server refuses a second attendance record and the app explains why |
| Upload too large | Rejected with a clear message; no partial row is created |
| Invalid role | The endpoint returns an error; the UI cannot bypass it |

---

## 6. Screenshots

All web screenshots were captured from the running application on December 14, 2026, using the demo accounts. They show the actual interface, not mockups.

### 6.1 Web application

**Figure 6.1 — Sign-in page.** Real logo, School ID and password, theme toggle, and sign-up link.

![Sign-in page](docs/screenshots/web/01-login.png)

**Figure 6.2 — Adviser dashboard.** Total members, transactions, pending payments, attendance rate, QR code, and alert bell.

![Adviser dashboard](docs/screenshots/web/02-admin-dashboard.png)

**Figure 6.3 — Members module.** Search, invite, CSV import, filters, and role badges.

![Members module](docs/screenshots/web/03-members.png)

**Figure 6.4 — Requirements module.** Activities, events, and fees with status, dates, and row actions.

![Requirements module](docs/screenshots/web/04-requirements.png)

**Figure 6.5 — Transactions module.** Assessed, collected, and outstanding totals with per-student obligations.

![Transactions module](docs/screenshots/web/05-transactions.png)

**Figure 6.6 — Obligation details.** Uploaded receipt with status, payment history, reference number, and PDF receipt.

![Obligation details](docs/screenshots/web/06-transaction-details.png)

**Figure 6.7 — Attendance list.** Record counts by status, date range, and Auto Process.

![Attendance list](docs/screenshots/web/07-attendance-list.png)

**Figure 6.8 — Event Attendance report.** Date range, generated table and summary cards.

![Event attendance report — table and summary](docs/screenshots/web/08-reports-attendance-1.png)

**Figure 6.8 (continued) — Charts.** Status breakdown and distribution by event.

![Event attendance report — status charts](docs/screenshots/web/08-reports-attendance-2.png)

**Figure 6.8 (continued) — Rate and trend.** Attendance rate per event against the 75% target, and attendance trends over time.

![Event attendance report — rate and trends](docs/screenshots/web/08-reports-attendance-3.png)

**Figure 6.9 — History (audit log).** Filters and entries for sign-in, attendance, and notification actions.

![History log](docs/screenshots/web/09-history.png)

**Figure 6.10 — Registrations.** Total registrations, members registered, events with sign-ups, and per-event counts.

![Registrations page](docs/screenshots/web/10-registrations.png)

**Figure 6.11 — Alert bell.** Alerts produced by the mobile app: receipt uploaded, registration, and cancellation.

![Alert bell](docs/screenshots/web/11-alerts.png)

**Figure 6.12 — Member dashboard.** Total paid, pending, completed, upcoming events, and personal QR.

![Member dashboard](docs/screenshots/web/12-member-dashboard.png)

**Figure 6.13 — My Payments.** Fee cards with amount paid, balance, progress, and receipt actions.

![My Payments](docs/screenshots/web/13-my-payments.png)

**Figure 6.14 — Upcoming Events.** Registration state with register/cancel actions.

![Upcoming Events](docs/screenshots/web/14-my-events.png)

### 6.2 Mobile application

Captured from **IMSCCA 1.4.1** on the Xiaomi/POCO 2409FPCC4G (Android 16) on December 15, 2026, signed in with the demo member (`2024-0001`) and president (`PRES-0001`) accounts. The phone uses USB port forwarding to reach the backend.

**Figure 6.15 — Login.** Logo, School ID, password, theme toggle, and Sign Up link.

![Mobile login](docs/screenshots/mobile/01-login.png)

**Figure 6.16 — Member dashboard.** Total paid, pending, completed, upcoming events, quick actions, and the next event.

![Member dashboard](docs/screenshots/mobile/02-member-dashboard.png)

**Figure 6.17 — Events.** Upcoming registrations with date, venue, and status.

![Mobile events](docs/screenshots/mobile/03-events.png)

**Figure 6.18 — Fee details.** Balance, paid amount, due date, and the receipt/payment section.

![Mobile fee details](docs/screenshots/mobile/04-fee-details.png)

**Figure 6.19 — Attendance.** Attendance rate and Present / Late / Absent / Excused counts.

![Mobile attendance](docs/screenshots/mobile/05-attendance.png)

**Figure 6.20 — My QR.** Personal check-in code with the short instructions shown to members.

![Mobile my QR](docs/screenshots/mobile/06-my-qr.png)

**Figure 6.21 — Officer dashboard.** Club totals, pending transactions, attendance rate, and quick actions.

![Mobile officer dashboard](docs/screenshots/mobile/07-officer-dashboard.png)

**Figure 6.22 — QR check-in.** Scanner ready to read a member's personal code.

![Mobile QR scanner](docs/screenshots/mobile/08-qr-scanner.png)

**Figure 6.23 — Notifications.** Local reminders plus the server alert feed, with unread markers.

![Mobile notifications](docs/screenshots/mobile/09-notifications.png)

**Figure 6.24 — Settings.** Theme, server address, cache, and notification controls.

![Mobile settings](docs/screenshots/mobile/10-settings.png)

**Figure 6.25 — Application icon.**

![IMSCCA app icon](mobile/assets/icon.png)

**Figure 6.26 — Splash screen asset.**

![Splash screen](mobile/assets/splash-icon.png)

To recapture a mobile screen, open it on the connected phone and run `scripts\capture-phone-screenshot.ps1 -Name <name>`; the naming list is in `docs/screenshots/README.md`.

### 6.3 Figure index

| Figures | Files |
| --- | --- |
| 6.1–6.14 | `docs/screenshots/web/*.png` |
| 6.15–6.24 | `docs/screenshots/mobile/*.png` |
| 6.25–6.26 | `mobile/assets/icon.png`, `mobile/assets/splash-icon.png` |

---

## 7. Testing results

### 7.1 Strategy

| Level | Method |
| --- | --- |
| Static analysis | `npx tsc --noEmit` for the mobile app; ESLint and `npm run build` for the web app |
| Bundle | `npx expo export -p android` produces the production Hermes bundle |
| Server syntax | `php -l` on every endpoint |
| Integration | Live HTTP calls against the LAN backend with real demo accounts |
| Artifact | `aapt dump badging` and `apksigner verify` on the release APK |
| Device | Manual checklist in `MOBILE_TESTING.md` on the physical phone |
| Regression | Correction checklists 2A, 2B, 2C, 2D after each build |

### 7.2 Test environment

| Item | Value |
| --- | --- |
| Date | December 14, 2026 |
| Phone | Xiaomi/POCO 2409FPCC4G (citrine), Android 16 / SDK 36, arm64-v8a |
| App | 1.4.1, versionCode 6, installed over USB (`adb install -r` → `Success`) |
| Backend | Apache 2.4 + PHP 8.2, MariaDB 10.4, `http://192.168.1.46/my-app-server` |
| Web | Microsoft Edge / Chromium at `http://localhost:5173` |
| Accounts | `ADV-0001`, `PRES-0001`, `OFF-0001`, `2024-0001` … `2024-0006` |

### 7.3 Results

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` | **Pass** — 0 errors |
| `npx expo export -p android` | **Pass** — bundle exported |
| PHP lint on changed endpoints | **Pass** |
| Mobile sign-in (member and officer) | **Pass** — token issued, 221–336 ms over LAN |
| Requirements, transactions, attendance, registrations, QR generation | **Pass** |
| QR verify → record attendance (with slot) | **Pass** |
| Payment proof upload → list → verify | **Pass** |
| Invite → validate → register → mobile login | **Pass** |
| Activity registration (event **and** activity) | **Pass** |
| Notification feed / mark read / push token | **Pass** |
| APK metadata and signature | **Pass** — 1.4.1 / code 6, v2 signed, both ABIs |
| APK installation on the phone | **Pass** — `Success`, launches to Log In |
| Device feature checklist (2A–2D and flows) | **Partially run** — install and launch confirmed; remaining rows pending |
| Web sign-in and module navigation | **Pass** — verified while capturing §6 screenshots |
| Web receipt review and alert bell | **Pass** — verified with real records |

### 7.4 Test case matrix

| ID | Scenario | Expected result | Status |
| --- | --- | --- | --- |
| TC-01 | Install APK | Installs, icon and splash show the logo | **Pass** |
| TC-02 | Member sign-in | Dashboard with balance and next event | Pass (backend); device pending |
| TC-03 | Theme persistence | Same theme after restart | Pending device |
| TC-04 | Event registration | Status changes; cancel restores | Pass (backend); device pending |
| TC-05 | Receipt upload | Pending proof with image | Pass (backend); device pending |
| TC-06 | Receipt review | Verified/rejected, member notified | **Pass** (web) |
| TC-07 | QR check-in | Record created; duplicate warns | Pass (backend); device pending |
| TC-08 | Attendance history | New record and updated rate | Pass (backend); device pending |
| TC-09 | Alerts | Feed updates; mark-all-read clears badge | **Pass** |
| TC-10 | Offline cache | Cached data with offline notice | Pending device |
| TC-11 | Invalid token | 401 → return to sign-in | **Pass** |
| TC-12 | Oversized upload | Clear rejection, no partial row | **Pass** |

### 7.5 Defects found and fixed

| Defect | Fix |
| --- | --- |
| "Event not found" when registering for an **activity** | Registration endpoints accept `event` and `activity` |
| Fee assigned to members never reached their balance | Obligations are created/updated automatically; migration backfills existing fees |
| Attendance summary split labels and missing Excused | 2×2 tiles and a separate Excused filter (v1.4.1) |
| Text cut off on cards, filters, and member rows | Text-safe layout rules and three correction passes |
| Duplicate add buttons in headers | Single floating action button |
| Icons invisible on dark surfaces | Theme tokens replace the static color import |
| Long Windows paths broke the Android build | Build from `C:\im` with a short CMake path |
| Phone could not reach the PC on school Wi-Fi | USB port forwarding (`scripts/usb-reverse.ps1`) |

### 7.6 Known issues and limitations

| # | Issue | Impact | Mitigation |
| --- | --- | --- | --- |
| 1 | Full device checklist not yet completed | Some device behaviours are unproven | Finish `MOBILE_TESTING.md` 2A–2D and record results |
| 2 | Background push needs Expo project id + FCM | No push when the app is fully closed | Foreground alerts and the feed work |
| 3 | LAN IP changes with DHCP | App points at a dead address | DHCP reservation or update Server settings |
| 4 | Five Expo packages are one patch behind | Advisory only | `npx expo install --fix`, rebuild, retest |
| 5 | No automated UI test suite | Regressions caught manually | Correction checklists act as a regression suite |

### 7.7 Evidence

- Figures 6.1–6.26: web and mobile screenshots.
- `MOBILE_TESTING.md` result table with phone model, Android version, and date.
- Terminal output for typecheck, bundle, build success, and `aapt`/`apksigner` verification.
- APK hash comparison against the published download page.

---

## 8. Required deliverables

| # | Deliverable | Where it is | Status |
| --- | --- | --- | --- |
| 1 | **Working existing web application** | `src/` served by Vite (`npm run dev` / `dev:http`) against the PHP backend | Complete |
| 2 | **Developed mobile application** | `mobile/` (Expo SDK 58 / React Native) | Complete |
| 3 | **Source code of both applications** | This repository (`src/`, `mobile/`, `db_imscca/`, `scripts/`) | Complete |
| 4 | **APK / installation file** | `IMSCCA-mobile-v1.4.1.apk` in the repository root, `mobile/dist/`, and `C:\xampp\htdocs\` | Complete |
| 5 | **Project documentation** | This file, with screenshots in `docs/screenshots/` | Complete |
| 6 | **Video presentation** | Script and shot list in `VIDEO_PRESENTATION.md`; slides in `presentation-slides/` | Script ready; recording pending |

### 8.1 APK details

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
| Download page | `http://192.168.1.46/imscca.html` |
| Install | `adb install -r IMSCCA-mobile-v1.4.1.apk` or from the phone's Files app |

### 8.2 Source code

| Part | Folder |
| --- | --- |
| Web application | `src/` |
| PHP API | `src/my-app-server/` |
| Mobile application | `mobile/src/` |
| Database and migrations | `db_imscca/` |
| Build and helper scripts | `scripts/` |
| Screenshots | `docs/screenshots/` |

### 8.3 Video presentation

The recording plan, narration script, shot list, and cue card are in [`VIDEO_PRESENTATION.md`](VIDEO_PRESENTATION.md). The ready-made slides are in [`presentation-slides/`](presentation-slides/).

---

## 9. Deployment and build

### 9.1 Requirements

| Item | Value |
| --- | --- |
| Node.js | 20+ (26 LTS installed) |
| XAMPP | PHP 8.2, MariaDB 10.4, Apache on port 80 |
| Android SDK | `C:\Android\Sdk` — build-tools 37.0.0, platform 36, NDK 27.1.12297006 |
| JDK | 17 |
| Build workspace | `C:\im` (short path) |

### 9.2 Start the backend

```powershell
cd C:\IMMSCA_Mb
powershell -ExecutionPolicy Bypass -File scripts\start-backend.ps1
```

Starts Apache and MySQL if needed, deploys `src/my-app-server/` to `C:\xampp\htdocs\my-app-server`, and prints the LAN URL. Add `-Seed` only to reset demo data. Both services are installed as Windows services and return after a reboot.

### 9.3 Run the web app

```powershell
npm run dev:http      # http://localhost:5173
```

### 9.4 Run the mobile app in development

```powershell
cd mobile
npm install
npx expo start --lan
```

### 9.5 Build the release APK

```powershell
robocopy C:\IMMSCA_Mb\mobile C:\im /E /XD C:\IMMSCA_Mb\mobile\android
cd C:\im
$env:CI='1'; npx expo prebuild -p android --no-install --clean
powershell -ExecutionPolicy Bypass -File C:\IMMSCA_Mb\scripts\build-apk.ps1 -MobileDir C:\im -ShortCMakePath
```

### 9.6 Signing

| Property | Value |
| --- | --- |
| Keystore | `mobile/keystore/imscca-release.keystore` (git-ignored) |
| Alias | `imscca` |
| Scheme | APK Signature Scheme v2 |

Never rotate or lose the keystore: a different key forces an uninstall and blocks updates.

### 9.7 Distribution

1. Copy the APK to `C:\xampp\htdocs\`.
2. Update `imscca.html` with the filename, byte count, size, and SHA-256 (never leave placeholders).
3. Open `http://192.168.1.46/imscca.html` on the phone, download, and install from Files.
4. USB alternative: `scripts\install-apk.ps1`, then `scripts\usb-reverse.ps1` if Wi-Fi is blocked.

### 9.8 Troubleshooting

| Symptom | Cause / fix |
| --- | --- |
| "There was a problem parsing the package" | Incomplete download or Android older than 7.0; verify bytes and hash, re-download |
| "Network unavailable" | Backend not running, wrong URL, different network, or firewall |
| Phone cannot reach the PC on Wi-Fi | Client isolation or VPN; use `scripts\usb-reverse.ps1` with `http://localhost/my-app-server` |
| Sign-in rejected | Wrong credentials, or throttled after 8 failures for 15 minutes |
| Camera screen is black | Permission denied or emulator without a camera |
| "No events scheduled for today" | QR check-in only accepts events covering today |
| Upload fails with 413 | Image over 3 MB; retake at lower quality |
| Local build fails with `ninja: error: mkdir(...)` | Windows path limit; build from `C:\im` with `-ShortCMakePath` |

---

## 10. User manual

### 10.1 Install

1. Connect the phone to the same Wi-Fi as the PC (or USB with port forwarding).
2. Open `http://192.168.1.46/imscca.html` and download the APK.
3. Open **Files → Downloads**, tap the APK, and allow **Install unknown apps**.
4. Launch **IMSCCA**.

### 10.2 Sign in

1. If the server address changed, tap **Server settings**, enter `http://<PC-LAN-IP>/my-app-server`, **Test**, **Save**.
2. Enter the School ID and password.
3. New members register with an invite code.

### 10.3 Member walkthrough

1. **Home** — check the balance and next event.
2. **Events** — open an event and register.
3. **Fees** — open a fee, photograph the receipt, upload.
4. **My QR** — show the code at the venue.
5. **Attendance** — confirm the record.
6. **Reminders** — schedule event and fee reminders.

### 10.4 Officer walkthrough

1. **Members** — search, open a profile, or invite.
2. **Reqs** — create an event, activity, or fee; set dates with the calendar.
3. **Money** — open an obligation, verify a receipt, record a payment.
4. **More → QR Scanner** — scan, choose event and slot, record attendance.
5. **Approvals** — decide pending requests.
6. **Reports** — review collection and attendance.

### 10.5 Demo accounts

| Role | School ID | Password |
| --- | --- | --- |
| Adviser | `ADV-0001` | `Admin123!` |
| President | `PRES-0001` | `Officer123!` |
| Officer | `OFF-0001` | `Officer123!` |
| Member | `2024-0001` … `2024-0006` | `Member123!` |

---

## 11. Project management

### 11.1 Phases

| Phase | Work | Output |
| --- | --- | --- |
| 1 | Review the existing web app, endpoints, and processes | Feature list and data model review |
| 2 | Add the token bridge and proof endpoints | `mobile_login.php`, `payment_proofs` |
| 3 | Build the mobile foundation | Routing, API client, auth, theme, cache |
| 4 | Member features | Dashboard, events, fees, attendance, QR, reminders |
| 5 | Officer features | Members, requirements, payments, scanner, reports, approvals |
| 6 | Design parity | Palette, logo, cards, text-safe layout |
| 7 | Corrections | v1.2.0, v1.3.0, v1.4.0, v1.4.1 passes |
| 8 | Release | Typecheck, bundle, signed APK, publish, documentation |
| 9 | Verification | Device checklist, regression, video |

### 11.2 Risks and mitigations

| Risk | Mitigation |
| --- | --- |
| Phone cannot install the APK | Verify byte count and hash; USB install for the exact error |
| Backend unreachable from the phone | LAN URL, firewall rules, DHCP reservation, USB forwarding |
| Expo dependency drift | Pin SDK 58 versions; update only with a rebuild and retest |
| Lost signing keystore | Back up offline; never rotate |
| Scope creep from review rounds | Versioned passes with regression checklists |

### 11.3 Deliverables checklist

- [x] Existing web application preserved
- [x] Mobile application source
- [x] Source code for both clients
- [x] Signed APK v1.4.1
- [x] Project documentation with screenshots
- [ ] Video presentation recorded
- [ ] Full device checklist recorded

---

## 12. Challenges and solutions

| Challenge | What happened | Solution |
| --- | --- | --- |
| PHP sessions in React Native | Cookie-based auth was unreliable on device | Bearer token plus a session bridge in `bootstrap.php` |
| Windows long-path build failure | Ninja rejected generated paths over 260 characters | Build from `C:\im`, redirect CMake with `-ShortCMakePath` |
| Installing without EAS | EAS needs an interactive Expo login | Local Gradle release build with a local keystore |
| Dark-on-dark icons and truncated text | Reported in review rounds | Theme tokens and text-safe layout rules |
| Activity registration said "Event not found" | Endpoint accepted only `event` | Accept `event` and `activity` |
| Receipts lived in chat threads | No reviewable record | `payment_proofs`, upload/list/review, camera capture |
| Fee obligations missing | Fees stored only as registrations | Obligations created automatically; backfill migration |
| Phone could not reach the PC | School Wi-Fi client isolation and a VPN | USB port forwarding, or the PC on the phone's hotspot |
| "Live updates are disconnected" | PHP and Node used different temp folders for the socket secret | Both default to `C:/xampp/tmp`; helper script syncs the secret |

---

## 13. Conclusion and recommendations

IMSCCA now provides one system, one database, and two ways to use it: the web application for office work and the Android app for members and officers in the field. The web app gained member self-service pages, receipt review, event registrations, alerts, and automatic fee obligations. The mobile app delivers the core features plus camera QR check-in, receipt capture, reminders, and offline reading, without duplicating business logic.

The remaining work is verification and presentation: finish the device checklist and record the video.

**Recommendations**

1. Complete the device checklist and keep the evidence with this document.
2. Configure an Expo project id and FCM credentials for background push.
3. Move the backend to HTTPS and serve uploads through an authenticated endpoint.
4. Add automated tests for the API client, authentication, and critical screens.
5. Add an offline write queue with idempotency keys.
6. Replace the hard-coded LAN address with an environment-based default.
7. Run usability and load tests with a full membership list.

---

## 14. References

1. Alabi, A., Lateef, H., Tewogbade, A., Ozoh, P., & Balogun, F. (2026). Design and implementation of an enhanced QR code based attendance system. *Journal of Computing and Social Informatics, 5*(1). https://doi.org/10.33736/jcsi.10752.2026
2. Azmi, P. A. S. U., & Ibrahim, N. (2021). UTHM students' event management system. *Applied Information Technology and Computer Science, 2*(2), 697–716.
3. Data Privacy Act of 2012, Republic Act No. 10173 (2012).
4. Denso Wave. (n.d.). *What is a QR code?* https://www.qrcode.com/en/about/
5. International Organization for Standardization & International Electrotechnical Commission. (2023). *ISO/IEC 25010:2023 — Product quality model.*
6. Nielsen, J. (1994). *10 usability heuristics for user interface design.* Nielsen Norman Group.
7. Pantilon, L. N. B. (2025). Effect of QR code identification cards on students' attendance monitoring. *International Journal of Multidisciplinary: Applied Business and Education Research, 6*(11), 5618–5625.
8. World Wide Web Consortium. (2024). *Web Content Accessibility Guidelines (WCAG) 2.2.*
9. Expo. *Expo SDK 58 documentation.* https://docs.expo.dev/versions/v58.0.0/
10. PHP Group. *PHP 8.2 manual — password hashing.* https://www.php.net/manual/en/book.password.php

---

## Appendix A: Database design

### A.1 Conventions

InnoDB, `utf8mb4`, `utf8mb4_general_ci`; every operational row carries `club_id`; cascading deletes for dependent records; timestamps in `Asia/Manila`.

### A.2 Core tables

| Table | Purpose |
| --- | --- |
| `club` | Organization record |
| `users` | Accounts, role, course/year/section, password hash |
| `requirements` | Events, activities, fees |
| `transactions` | Per-member obligations |
| `transaction_payments` | Payments applied to an obligation |
| `invite_links` | One-time registration links |
| `approval_requests`, `deletion_requests` | Approval workflows |
| `user_qr_codes` | Personal QR payloads |
| `attendance_time_slots`, `attendance_records` | Check-in windows and records |
| `event_registrations`, `requirement_registrations` | Sign-ups |
| `attendance_status_history` | Status changes |
| `automatic_absence_processing` | Idempotent absence runs |
| `member_import_batches`, `member_import_rows` | CSV import staging |
| `audit_log` | Actor, action, target, metadata, time |

### A.3 Mobile tables

| Table | Key columns |
| --- | --- |
| `mobile_api_tokens` | `token_hash` (SHA-256, unique), `expires_at`, `revoked_at` |
| `payment_proofs` | `file_path`, `mime_type`, `status`, `reviewed_by`, `review_note` |
| `app_notifications` | `kind`, `title`, `body`, `link`, `is_read` |
| `push_tokens` | `expo_token` (unique), `platform` |

### A.4 Migrations

| File | Adds |
| --- | --- |
| `2026-09-07_complete_remediation.sql` | Integrity fixes |
| `2026-09-08_transaction_ledger.sql` | Payment ledger |
| `2026-09-09_pending_request_integrity.sql` | One open request per target |
| `2026-09-16_login_rate_limit.sql` | Sign-in throttling |
| `2026-12-08_mobile_app.sql` | Tokens and payment proofs |
| `2026-12-11_notifications.sql` | Alert feed and push tokens |
| `2026-12-14_fee_obligations.sql` | Backfill obligations for assigned fees |

---

## Appendix B: API reference

### B.1 Conventions

| Item | Value |
| --- | --- |
| Base URL | `http://192.168.1.46/my-app-server` |
| Auth (mobile) | `Authorization: Bearer <token>` |
| Auth (web) | PHP session cookie |
| Success | `{ "success": true, ... }` or a named payload |
| Error | `{ "success": false, "message": "..." }` with 4xx/5xx |

### B.2 Endpoint groups

| Group | Endpoints |
| --- | --- |
| Auth and account | `mobile_login.php`, `mobile_logout.php`, `login.php`, `logout.php`, `get_current_user.php`, `register.php`, `validate_invite.php`, `generate_invite.php`, `create_member_invite.php` |
| Members | `get_user.php`, `update_user.php`, `delete_user.php`, `add_user.php`, `get_import.php`, `import_members.php` |
| Requirements | `get_requirement.php`, `add_requirement.php`, `add_requirement_with_registrations.php`, `update_requirement.php`, `delete_requirement.php`, `requirement_status.php`, `register_for_event.php`, `get_event_registrations.php`, `get_fee_requirement.php` |
| Transactions | `get_transaction.php`, `add_transaction.php`, `update_transaction.php`, `record_payment.php`, `get_transaction_payments.php`, `void_payment.php`, `void_transaction.php`, `correct_transaction.php` |
| Receipts | `upload_payment_proof.php`, `get_payment_proofs.php`, `review_payment_proof.php` |
| Attendance and QR | `get_attendance_records.php`, `get_attendance_history.php`, `record_attendance.php`, `update_attendance_record.php`, `delete_attendance_record.php`, `add_attendance_request.php`, `process_automatic_absences.php`, `get_time_slots.php` + add/update/delete/toggle, `generate_qr_code.php`, `verify_qr_code.php` |
| Oversight | `get_admin_metrics.php`, `get_deletion_requests.php`, `add_deletion_request.php`, `approve_deletion_request.php`, `deny_deletion_request.php`, `cancel_deletion_request.php`, `get_history.php` |
| Notifications | `register_push_token.php`, `get_notifications.php`, `mark_notifications_read.php`, `push.php` (internal) |
| Jobs and live updates | `lifecycle_worker.php`, `update_event_statuses.php`, `get_socket_token.php` |

### B.3 Error handling in the client

Transport failures and API errors become a single `ApiError` with a readable message. Screens show it in a toast or inline notice; a 401 clears the token and returns to sign-in.

---

## Appendix C: Build and verification commands

```powershell
# Mobile checks
cd C:\IMMSCA_Mb\mobile
npx tsc --noEmit
npx expo export -p android
npx expo-doctor

# PHP syntax
Get-ChildItem C:\IMMSCA_Mb\src\my-app-server\*.php |
  ForEach-Object { C:\xampp\php\php.exe -l $_.FullName }

# Artifact
$aapt = "C:\Android\Sdk\build-tools\37.0.0\aapt.exe"
& $aapt dump badging C:\IMMSCA_Mb\IMSCCA-mobile-v1.4.1.apk | Select-String "package|sdkVersion|native-code"
(Get-Item C:\IMMSCA_Mb\IMSCCA-mobile-v1.4.1.apk).Length
(Get-FileHash C:\IMMSCA_Mb\IMSCCA-mobile-v1.4.1.apk -Algorithm SHA256).Hash

# Install and network fallback
powershell -ExecutionPolicy Bypass -File C:\IMMSCA_Mb\scripts\install-apk.ps1
powershell -ExecutionPolicy Bypass -File C:\IMMSCA_Mb\scripts\usb-reverse.ps1
```

---

## Appendix D: APK manifest

| Field | Value |
| --- | --- |
| Package | `com.imscca.mobile` |
| Version name / code | `1.4.1` / `6` |
| minSdk / targetSdk / compileSdk | 24 / 36 / 37 |
| Native ABIs | `arm64-v8a`, `armeabi-v7a` |
| Permissions | `CAMERA`, `POST_NOTIFICATIONS`, `SCHEDULE_EXACT_ALARM` |
| Cleartext traffic | Enabled (LAN HTTP backend) |
| Deep-link scheme | `imscca://` |
| Icon | Adaptive, white background, IMSCCA mark, monochrome layer |
| Splash | Light and dark variants |
| Signing | APK Signature Scheme v2, `CN=IMSCCA Mobile` |

---

## Appendix E: Glossary

| Term | Definition |
| --- | --- |
| **APK** | Android Package Kit; the installable app file |
| **Bearer token** | Credential sent in the `Authorization` header |
| **CNG** | Continuous Native Generation; `android/` is produced by `expo prebuild` |
| **Endpoint** | A PHP file that accepts a request and returns JSON |
| **Hermes** | React Native's JavaScript engine |
| **Idempotent** | Safe to run repeatedly with the same result |
| **Migration** | Ordered SQL file that changes the schema |
| **Obligation** | A member's billed transaction for a fee |
| **Proof** | A receipt photo uploaded for verification |
| **Requirement** | An event, activity, or fee a member must satisfy |
| **Time slot** | A check-in window attached to an event |
