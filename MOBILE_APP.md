# IMSCCA Mobile — React Native APK

The mobile version of the IMSCCA web system. It is a **native Android app built with React Native + Expo**, packaged as an **.apk** (not a PWA), and connected to the existing PHP/MySQL backend.

- Web / backend repo: <https://github.com/njgrm/IMSCAA-latest->
- Mobile source: [`mobile/`](mobile/)
- Backend additions: [`src/my-app-server/mobile_login.php`](src/my-app-server/mobile_login.php), `mobile_logout.php`, `upload_payment_proof.php`, `get_payment_proofs.php`, `review_payment_proof.php`, and the bearer-token bridge in `bootstrap.php`.
- Database migration: `db_imscca/migrations/2026-12-08_mobile_app.sql`

---

## 1. What was built

| Area | Implementation |
| --- | --- |
| Framework | Expo SDK 58, React Native 0.88, TypeScript, Expo Router |
| Backend | Existing PHP 8.2 endpoints + MariaDB 10.4 (XAMPP), unchanged business logic |
| Auth | School ID + password → 30-day bearer token (hashed at rest) |
| APK build | Local Gradle release via `scripts\build-apk.ps1` (EAS `preview` profile with `android.buildType: "apk"` also available) |
| State / offline | AsyncStorage response cache, NetInfo offline banner |
| Camera | `expo-camera` QR scanner, `expo-image-picker` receipt capture |
| Notifications | `expo-notifications` local event/fee reminders |
| QR display | `react-native-qrcode-svg` on the member's "My QR" screen |
| Design | Mirrors the web app: `#111827` page, `#1F2937` surfaces, `#374151` borders, `#2E9B63`/`#3FBF7F` green, orange accents, real IMSCCA logo and web-style gradient stat cards |
| Theme | Light / dark / system, persisted on the device; one sun/moon toggle on the dashboard (all roles) plus Settings → Appearance |

### Screens

**Member:** Sign in, invite registration, dashboard, events + registration, event details, fees + payment history, fee details + camera receipt upload, attendance history, My QR, activity history, reminders, profile, settings, help.

**Officer / adviser / president:** Dashboard metrics, member directory + profile editing, member invitations, requirement CRUD (events, activities, fees), transactions + obligation creation, record payment, receipt review, QR check-in scanner, attendance records + adviser correction, approvals, reports, audit history, settings.

### Design parity with the web app

The mobile UI uses the same visual language as the React/Vite web app, adapted to native navigation:

- **Colors:** dark page `#111827`, card/sidebar `#1F2937`, border `#374151`, primary green `#2E9B63` / `#3FBF7F`, orange `#F45D05`.
- **Logo:** the real `logo.png` / `logo_dark.png` and `headerlogo.png` / `headerlogoDark.png` assets from `src/assets/`, not a placeholder letter.
- **Typography and cards:** white-on-dark headings, muted gray metadata, rounded bordered cards, and the web dashboard's gradient stat cards (blue, green, red, purple for admin; green, amber, teal, orange for members).
- **Login:** logo, green "Log In" heading, bordered dark card, full-width green button, and the "Don't have an account yet? Sign Up" link.
- **Theme:** a single sun/moon button on the dashboard (shown for member, officer, and adviser roles) switches dark ↔ light instantly and is saved in AsyncStorage. It is intentionally not repeated in every header; `Settings → Appearance` also offers Dark / Light / System.
- **Text-safe lists:** names and titles wrap to two lines, narrow stat/filter labels shrink instead of splitting a word, and metadata consistently uses the middle dot `·`. Activity history translates audit metadata into plain language; Attendance records show all four statuses, including Excused.
- **App icon and splash:** regenerated from the IMSCCA logo; Android adaptive icon has a white background, the mark as the foreground, and a monochrome layer.

---

## 2. Requirements coverage (PDF rubric)

### 2.1 At least five core web features

1. **Authentication and roles** — same School ID/password and role model as the web app.
2. **Events and registration** — browse events/activities, register or unregister, see registrations and attendance status.
3. **Fees and payments** — billed amounts, balances, payment history, receipt upload, officer payment recording.
4. **Attendance** — member history and rates; officer record list, QR check-in, adviser corrections.
5. **Members** — directory, profile editing, roles (adviser only), invites, deletion requests.
6. **Requirements** — create/edit/cancel events, activities, and fees; view registrations.
7. **Approvals and audit** — adviser approval queue; full activity history from `audit_log`.
8. **Reports** — collection rate, payment breakdown, attendance breakdown, largest balances.

### 2.2 At least two mobile-specific features (four implemented)

| Feature | Where | Notes |
| --- | --- | --- |
| QR check-in | More → QR Scanner | Camera scans the member's personal QR; officer chooses active event, slot, and status; server validates club/event. |
| Local reminders | Reminders / Settings | One day + one hour before events; three days + one day before unpaid fees. |
| Camera/image upload | Fee details | Photograph a receipt, attach it to the obligation; officers verify or reject it. |
| Offline access | All read screens | Last successful response is cached and shown with an "offline / saved data" notice. |

### 2.3 System integration

The mobile app calls the **same PHP endpoints** as the web app. No business logic was duplicated.

To avoid native cookie problems, `mobile_login.php` issues an opaque token. `bootstrap.php` validates the hash in `mobile_api_tokens` and fills `$_SESSION`, so every existing endpoint (`get_requirement.php`, `get_transaction.php`, `record_payment.php`, `verify_qr_code.php`, …) continues to enforce its own role and club checks.

```
React Native (Expo)
   │  Authorization: Bearer <token>
   ▼
Apache + PHP 8.2  ──►  MariaDB 10.4 (db_imscca)
   │
   ├─ existing endpoints (unchanged)
   ├─ mobile_login.php / mobile_logout.php
   └─ payment proof upload / list / review
```

New tables: `mobile_api_tokens`, `payment_proofs` (migration included).

---

## 3. Run it

### 3.1 Prerequisites on the PC

- Node.js 20+ (installed here: Node 26 LTS)
- XAMPP 8.2 at `C:\xampp` (Apache + MySQL/MariaDB)
- Git (optional)
- For cloud APK: an Expo account (EAS)
- For local APK/emulator: Android Studio + Android SDK

### 3.2 Start the backend

From the repository root:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\start-backend.ps1 -Seed
```

The script:

1. Starts Apache and MySQL if they are not already running.
2. Deploys the PHP backend to `C:\xampp\htdocs\my-app-server`.
3. With `-Seed`, resets and seeds demo data.
4. Prints the phone URL, for example `http://192.168.1.46/my-app-server`.

If the phone cannot reach the PC, allow Apache through Windows Firewall (Administrator PowerShell):

```powershell
New-NetFirewallRule -DisplayName "IMSCCA Apache 80" -Direction Inbound -Protocol TCP -LocalPort 80 -Action Allow
```

> The phone and the PC must be on the same Wi-Fi. `localhost` on the phone means the phone itself — use the PC's LAN IP. If the PC has Tailscale, its `100.x` address also works when the phone is on the same tailnet.

### 3.3 Run the mobile app in development

```powershell
cd mobile
npm install
npx expo start
```

Open it with Expo Go (camera/notifications work; receipt upload and QR scanning work in Expo Go) or build a development client. On the sign-in screen, open **Server settings** if the API URL needs changing.

### 3.4 Demo accounts

| Role | School ID | Password |
| --- | --- | --- |
| Adviser | `ADV-0001` | `Admin123!` |
| President | `PRES-0001` | `Officer123!` |
| Officer | `OFF-0001` | `Officer123!` |
| Member | `2024-0001` | `Member123!` |
| Members | `2024-0002` … `2024-0006` | `Member123!` |

The seeded data includes today's General Assembly (for QR check-in), a future Leadership Summit, a past Community Outreach, two fees, payments, attendance, QR codes, and one pending approval.

---

## 4. Build the APK (EAS cloud — selected option)

`mobile/eas.json` already defines:

```json
"preview": {
  "distribution": "internal",
  "android": { "buildType": "apk" }
}
```

Steps:

```powershell
cd mobile
npx eas-cli@latest login          # sign in to your Expo account
npx eas-cli@latest init           # links this project, writes extra.eas.projectId
npx eas-cli@latest build -p android --profile preview
```

- The first build asks to generate an Android keystore — answer **yes** (let EAS manage it).
- When it finishes, EAS prints a download URL. The artifact is an **.apk**, not an .aab.
- Install it on the phone (open the URL on the device, or `adb install file.apk`).
- If `com.imscca.mobile` is already taken in your Expo account, change `expo.android.package` in `app.json` to a unique id such as `com.yourname.imscca`, then rebuild.

Useful alternatives:

```powershell
npx eas-cli@latest build -p android --profile preview --local   # build on this PC (needs Android SDK)
npx expo run:android                                            # local debug build with Android Studio
```

> The only step that cannot be automated for you is the Expo account login. Everything else — project config, package id, permissions, APK profile, API URL, icons, splash, plugins — is ready.

### 4.1 Local APK build (used for the submitted APK)

If you do not want to use EAS, the repository includes a fully local build path:

```powershell
# 1. Install the Android SDK (Java-based command-line tools, Android 36, build-tools, NDK, CMake)
powershell -ExecutionPolicy Bypass -File scripts\install-android-sdk.ps1

# 2. Windows long-path workaround used for this APK:
#    build from a genuinely short path and redirect CMake's staging directory.
robocopy C:\IMMSCA_Mb\mobile C:\im /E /XD C:\IMMSCA_Mb\mobile\android C:\IMMSCA_Mb\mobile\.expo C:\IMMSCA_Mb\mobile\dist
cd C:\im
npx expo prebuild --platform android --no-install
powershell -ExecutionPolicy Bypass -File C:\IMMSCA_Mb\scripts\build-apk.ps1 -MobileDir C:\im -ShortCMakePath
```

Why the workaround: Ninja rejects generated paths longer than 260 characters.
`react-native-safe-area-context` codegen produces a deep path, so the build runs
from `C:\im` and `-ShortCMakePath` stores CMake intermediates in `C:\cx`.

The script:

1. Runs `expo prebuild` to generate `android/` (CNG — the folder is git-ignored).
2. Creates a local release keystore at `mobile/keystore/imscca-release.keystore` (git-ignored) if it does not exist.
3. Patches the generated Gradle project to sign with that keystore.
4. Builds `arm64-v8a` + `armeabi-v7a` only (real phones; no emulator ABIs), keeping the APK smaller.
5. Writes the APK to the repository root and `mobile/dist/`.

Output: `IMSCCA-mobile-v1.4.1.apk`.

Keystore details (keep the file to sign future updates):

- Alias: `imscca`
- Store/key password: `imscca2026`
- `android/` and `keystore/` are generated/local and excluded from git.

> A local build is signed for sideloading. For Google Play distribution, use EAS with a managed keystore or your own production keystore.

### 4.2 Built artifact

| Property | Value |
| --- | --- |
| File | `C:\IMMSCA_Mb\IMSCCA-mobile-v1.4.1.apk` |
| Size | 53.7 MB (56,271,495 bytes) |
| SHA-256 | `071303F66F3229355BD91F32989254AEAAEC7049A5570D62449982883DF8FE33` |
| Package | `com.imscca.mobile` |
| Version | 1.4.1 (versionCode 6) |
| SDK range | minSdk 24 · targetSdk 36 · compileSdk 37 |
| ABIs | `arm64-v8a`, `armeabi-v7a` |
| Permissions | CAMERA, POST_NOTIFICATIONS, SCHEDULE_EXACT_ALARM |
| Signer | `CN=IMSCCA Mobile, OU=Student Organization, O=IMSCCA, L=Manila, ST=Metro Manila, C=PH` |
| Download | <http://192.168.1.46/IMSCCA-mobile-v1.4.1.apk> |
| Download page | <http://192.168.1.46/imscca.html> |

Install directly on the phone (same Wi-Fi) or over USB:

```powershell
adb install -r C:\IMMSCA_Mb\IMSCCA-mobile-v1.4.1.apk
```

If the phone shows **“There was a problem parsing the package”**, Android could not read the file. Check these in order:

1. **File size** — the APK must be exactly the byte count in the table above. A browser that stopped early leaves a smaller file; delete it and download again, or copy it over USB.
2. **Install from Files** — open the phone's Files app → Downloads and tap the APK, not the browser's download bubble.
3. **Android version** — the app requires Android 7.0 (API 24) or newer. Check Settings → About phone → Android version.
4. **USB diagnosis** — connect the phone with USB debugging and run `powershell -ExecutionPolicy Bypass -File scripts\install-apk.ps1`. It prints the phone model, Android version, ABI, and the exact `adb` installer error.

`scripts/install-apk.ps1` is included and finds the newest APK automatically.

### APK configuration already applied

- `android.package`: `com.imscca.mobile`
- `versionCode`: 2
- Permissions: camera, notifications, exact alarms
- Cleartext HTTP enabled for the LAN backend (`expo-build-properties`)
- Camera / image picker / notifications config plugins with user-facing permission text
- Branded icon, adaptive icon, monochrome icon, splash screen
- Deep-link scheme: `imscca://`

---

## 5. API address configuration

The build-time default is in `mobile/app.json` → `expo.extra.apiUrl`. It is currently `http://192.168.1.46/my-app-server` (this PC's Wi-Fi address). If the address changes:

1. **In the app:** Settings → API BASE URL → Test connection → Save. No rebuild needed.
2. **For a new APK default:** update `app.json`, then rebuild.

The sign-in screen also exposes "Server settings" before login, which is useful when demonstrating on a different network.

---

## 6. Verification performed

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` | Pass (0 errors) |
| `npx expo export --platform android` | Pass (Hermes bundle, 4.1 MB) |
| `npx expo-doctor` | **19/20** — 5 patch-level version advisories; no config failures (see progress doc) |
| `npx expo install --check` | Patch updates suggested for `expo`, `expo-router`, `expo-secure-store`, `expo-status-bar`, `react-native-screens` |
| Backend: mobile login → token | Pass |
| Backend: current user, requirements, transactions, attendance, registrations, QR generation | Pass |
| Backend: QR verify → record attendance (with slot) | Pass |
| Backend: payment proof upload (PNG) → list → verify | Pass (served over HTTP 200) |
| Backend: invite → validate → register → mobile login | Pass |
| Backend: metrics, approvals, history, record payment, attendance correction, obligation creation | Pass |
| Release APK (`gradlew assembleRelease`) | **Pass** — v1.4.1, 53.7 MB |
| APK metadata (`aapt dump badging`) | **Pass** — package, version, SDKs, ABIs, permissions |
| APK signature (`apksigner verify`) | **Pass** — `CN=IMSCCA Mobile` (local release key) |
| Physical device launch | APK ready; run the checklist below after installing |

After the endpoint tests, the demo database was reseeded so the accounts and balances above are clean.

### Device test checklist

1. Sign in as `2024-0001`; confirm dashboard balance and next event.
2. Register/unregister for Leadership Summit.
3. Open Membership Fee → upload a camera receipt → check "pending".
4. Sign in as `ADV-0001` → Transactions → open that obligation → verify the receipt → record a payment.
5. Sign in as `OFF-0001` → More → QR Scanner → scan `2024-0001`'s My QR → General Assembly → record present.
6. Sign in as `2024-0001` → Attendance → confirm the new record.
7. Open Reminders → schedule → confirm the scheduled count and test notification.
8. Turn Wi-Fi off after loading a screen → confirm the offline banner and cached data.
9. On the dashboard, tap the single sun/moon button → confirm the whole app switches theme instantly; close and reopen the app → the choice is remembered.
10. Confirm the app icon and splash show the IMSCCA logo (not the old "I" placeholder).

---

## 7. Project layout

```
mobile/
  app.json                 Expo config (package, plugins, permissions, API default)
  eas.json                 APK / AAB build profiles
  src/app/                 Expo Router routes
    (auth)/login.tsx       Sign in + server settings
    (auth)/register.tsx    Invite-based registration
    (tabs)/home.tsx        Member or officer dashboard
    (tabs)/events.tsx      Member events
    (tabs)/fees.tsx        Member fees
    (tabs)/attendance.tsx  Member attendance
    (tabs)/members.tsx     Admin directory
    (tabs)/requirements.tsx
    (tabs)/transactions.tsx
    (tabs)/more.tsx
    (app)/...              Stack screens (details, QR, approvals, reports, settings)
  src/components/          UI kit and cards
  src/lib/                 API client, auth, cache, notifications, theme, types
scripts/
  start-backend.ps1        Starts XAMPP, deploys PHP, optionally seeds
  seed-demo.php            Demo club, users, events, fees, payments, attendance
  deploy-backend.ps1       Copies approved PHP files to htdocs
  install-android-sdk.ps1  Installs Android 36 SDK, build-tools, NDK, CMake
  build-apk.ps1            Prebuilds, signs, and produces the release APK
  make-brand-assets.ps1    Regenerates icons and splash
```

---

## 8. Troubleshooting

| Symptom | Fix |
| --- | --- |
| "Network unavailable" on every screen | Backend not running, wrong API URL, phone on a different network, or Windows Firewall blocking port 80. |
| Works on PC, not on phone | Use the PC LAN IP, not `localhost`; allow Apache through the firewall. |
| Sign-in says wrong password | Use the demo table above; sign-in failures are throttled after 8 attempts per School ID/IP for 15 minutes. |
| Camera screen is black | Grant camera permission; camera is not available on some emulators. |
| QR not recognized | Ensure the member has an active QR (My QR → regenerate) and the officer belongs to the same club. |
| "No events scheduled for today" | QR attendance only accepts events whose start/end date includes today. Create/edit an event dated today. |
| Receipt upload fails with 413 | Image over 3 MB. Retake at lower quality or raise PHP `post_max_size` / `upload_max_filesize`. |
| Notifications never fire | Allow notifications; Android 12+ may restrict exact alarms (`SCHEDULE_EXACT_ALARM` is declared). Test with the "Send test" button. |
| EAS says not logged in | Run `npx eas-cli@latest login` in `mobile/`. |
| Local build fails with `ninja: error: mkdir(...)` | Windows 260-character path limit. Build from `C:\im` and pass `-ShortCMakePath` (see section 4.1). |
| Phone cannot download the APK | Start Apache; open `http://192.168.1.46/imscca.html` on the phone; allow port 80 through the firewall. |
| Android blocks the install | Allow "Install unknown apps" for the browser/file manager; the APK is signed with a local release key. |
| Icons still look like Expo | Rebuild after changing assets; reinstall the APK. |

---

## 9. Security notes and future work

- This demo uses HTTP on a trusted LAN because the PHP backend is served by XAMPP. For production, put the backend behind HTTPS; the app already supports `https://`.
- Tokens are stored as SHA-256 hashes, expire after 30 days, and are revoked on sign-out. Sessions can be invalidated per device.
- Receipt images are limited to 3 MB and validated by content with `getimagesizefromstring`. In production, serve them through an authenticated PHP endpoint instead of the static `uploads/` directory.
- Reminders are local notifications. Remote push can be added by storing Expo push tokens on the server and sending through Expo Push Service / FCM.
- Offline mode caches reads; writes require connectivity. A future version can queue registrations and payments with background sync.
- Live Socket.IO updates are still available on the web; the mobile app uses pull-to-refresh and cached reads instead.
- Member event assignment is self-service on mobile; officer bulk assignment can be added to the requirement editor later.

---

## 10. Suggested 5–10 minute video outline

1. **0:00–0:45** — Project intro, group members, what IMSCCA is.
2. **0:45–2:00** — Existing web app: sign in, members, requirements, transactions, attendance, reports.
3. **2:00–2:30** — Purpose of the mobile version and why it is a native APK.
4. **2:30–4:30** — Member flow: dashboard, events + registration, fees + receipt upload, attendance, My QR.
5. **4:30–6:30** — Officer flow: dashboard, member invite, QR scanner check-in, record payment, approve request, reports.
6. **6:30–7:30** — Integration: same PHP/MySQL backend, bearer token, proof upload, data synchronization.
7. **7:30–8:30** — Mobile-specific features: camera scanner, notifications, offline cache.
8. **8:30–9:30** — Testing: typecheck, bundle, endpoint results, device checklist.
9. **9:30–10:00** — Challenges, solutions, conclusion, future improvements.

---

## 11. Deliverables checklist

- [x] Existing web application (repository, unchanged core)
- [x] Developed mobile application source (`mobile/`)
- [x] Source code for web and mobile
- [x] **APK file** — `IMSCCA-mobile-v1.4.1.apk` (signed; section 4.2)
- [x] Project documentation (this file)
- [ ] Video presentation — use the outline in section 10

---

## 12. Fix 3 changes (v1.4.0)

Applied from `Fix3_IMSSCA.docx` in December 2026.

### 12.1 Login and registration

- Demo-account card and the “APK build” footer were removed from the login screen.
- A sun/moon `ThemeToggle` now sits in the login top bar. It uses the same persisted `imscca.theme` choice as the dashboard, so the light/dark selection survives sign-in.
- Registration uses dropdown sheets instead of free text for **Course**, **Year** (1–4) and **Section** (A–D). Courses: BS in Information Technology, BS in Information System, BS in Computer Engineering, BS in Electronics and Communication Engineering, BTV Teacher Education, BS in Industrial Technology.
- Both password fields on registration have an eye button to show/hide the value.

### 12.2 Activities

- `register_for_event.php` and `get_event_registrations.php` accepted only `requirement_type = 'event'`, so registering for an **activity** returned “Event not found”. Both now accept `event` and `activity`, and the registration list in the app reflects it.
- Requirement **start/end** fields use a new `DateTimeField`: a tappable field with a calendar icon that opens a month calendar (previous/next month, today marker) plus hour/minute steppers and a “Set date” confirmation.

### 12.3 Notifications (server + app)

New tables (migration `db_imscca/migrations/2026-12-11_notifications.sql`):

| Table | Purpose |
| --- | --- |
| `app_notifications` | In-app alert feed: `user_id`, `kind`, `title`, `body`, `link`, `is_read` |
| `push_tokens` | Expo push tokens per device (`expo_token`, `platform`) |

New endpoints:

| Endpoint | Purpose |
| --- | --- |
| `register_push_token.php` | Stores the device’s Expo push token for the signed-in user |
| `get_notifications.php` | Returns the latest alerts + unread count for the user |
| `mark_notifications_read.php` | Marks one alert, or all alerts, as read |

Alerts are created by `push.php` (`notify_users`, `notify_members`, `notify_operators`, `notify_new_requirement`) and wired into:

- `add_requirement.php` → every member of the club gets the new event/activity/fee.
- `register_for_event.php` → officers/adviser get registrations and cancellations.
- `upload_payment_proof.php` → officers get “payment proof uploaded”.
- `review_payment_proof.php` → the member is told the receipt was verified/rejected, including the review note.
- `record_payment.php` → the member is told a payment was recorded.
- `record_attendance.php` → the member is told they were marked present/late/excused.
- `register.php` (invite) → officers get “new member registered”.

The app registers its push token on start (`registerPushToken`), polls the feed every 25 seconds while open, and raises a local notification for each new alert; tapping one opens the linked screen. The Notifications screen lists the alerts, marks them read, and keeps the existing local event/fee reminders.

**Enabling background push:** the device token step only runs when `expo.extra.eas.projectId` (or `extra.pushProjectId`) is set in `mobile/app.json`. Real delivery while the app is closed also needs the FCM credentials attached to that Expo project. Until then the feed and local notifications work while the app is running, and the server-side push code is ready.

---

## 13. v1.4.1 attendance-summary fix

A follow-up UI correction after v1.4.0. The member **Attendance** summary card placed three gradient stat tiles in one row; at 360 dp each tile was too narrow for its label, so "Present" and "Absent" broke mid-word and the row read poorly.

- The summary now uses a **2 × 2 grid**: Present, Late, Absent, Excused. Each tile gets a full half-width row, so labels stay on one line (`labelLines={1}` with font shrink as a fallback).
- All four statuses are now visible and add up to the total number of records. The fourth tile (Excused) uses the purple shield style already used by attendance records and the adviser correction screen.
- The filter chips are **All · Attended · Absent · Excused**. Tapping Present or Late opens **Attended** (present + late); Absent and Excused filter to their own records instead of a combined "Absent / Excused" chip.
- The rate caption is sentence-cased ("Attendance rate").
- App version: **1.4.1** (versionCode **6**). No backend or database change.

**Officer visibility of registrations:** both clients call the same `register_for_event.php`, which writes one `event_registrations` row per member and event (`UNIQUE (user_id, requirement_id)`). There is no separate web registration and mobile registration, so the officer sees one unified roster:

- **Mobile officer/adviser:** open the event from Events/Requirements → **Registered (N)** lists each member, School ID, course/year, and attendance badge.
- **Web officer/adviser:** Requirements → **Edit** the event → **Attendees (N selected)** shows the same members checked (sourced from `get_requirement.php` → `assigned_user_ids`).
- **Alerts:** `register_for_event.php` calls `notify_operators`, so the officer's More → Notifications → Alerts feed gets "New event registration — <member> registered for <event>".
- The schema intentionally does **not** store whether the request came from the web or mobile client. Both are the same registration, and the unique key prevents duplicates. `registered_by` distinguishes self-registration (`registered_by = user_id`) from a staff-assigned registration.

---

## 14. Fee obligations created from a fee requirement

A fee requirement has two halves: the requirement (the bill definition) and a `transactions` row per payer (the obligation the member can see and settle). Creating the requirement with assigned payers used to write only the `event_registrations` assignment, so the member's dashboard, Fees page, receipt upload, and payment review had no obligation to work with.

**Server fix (2026-12-14):**

- `add_requirement_with_registrations.php` now inserts an unpaid `transactions` row for every eligible payer in the same database transaction: `amount_due` from the fee, `due_date` from `end_datetime`, `fee_description` from the title.
- `update_requirement.php` keeps unpaid obligations in sync when the amount, due date, or title changes, creates a missing obligation for a newly added payer, and voids an unpaid obligation when its payer is removed. Paid/partial obligations are left intact.
- A fee amount must be positive on creation (the edit endpoint already enforced this).
- This is server-side; the installed APK does not need to be rebuilt. Pull-to-refresh (or reopen the screen) after the officer saves the fee.

**Repair for an existing fee assigned before this fix** (run once per club):

```sql
INSERT INTO transactions
  (user_id, requirement_id, amount_due, amount_paid, payment_status,
   payment_method, fee_description, due_date, verified_by, date_added)
SELECT er.user_id, r.requirement_id, r.amount_due, 0, 'unpaid',
       NULL, r.title, r.end_datetime, er.registered_by, NOW()
FROM event_registrations er
JOIN requirements r ON r.requirement_id = er.requirement_id
WHERE r.requirement_type = 'fee'
  AND er.status = 'registered'
  AND r.club_id = ?            -- target club
  AND r.requirement_id = ?     -- target fee, or remove this line for all fees
ON DUPLICATE KEY UPDATE transaction_id = LAST_INSERT_ID(transaction_id);
```

The `UNIQUE (user_id, requirement_id)` key makes the repair idempotent. YMM Membership Fee (requirement 13, club 1) was repaired this way: 9 unpaid ₱50 obligations, and the demo member's pending balance became ₱50.

