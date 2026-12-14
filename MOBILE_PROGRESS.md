# IMSCCA Mobile — Live Progress & Handoff

> **This is the first file to read in a new session.** It records what is finished, what is running, the exact APK, the next action, and what has actually been tested on a phone. Update it at the end of every session (append to the session log). Do not rely on chat history.

**Last updated:** 2026-12-14 (local)
**Status:** 🟢 **v1.4.1 installed over USB on the phone** (Xiaomi 2409FPCC4G, Android 16) · 🟡 device checklist (2A/2B/2C/2D + rest) pending · 🟡 video pending
**Current release:** `IMSCCA-mobile-v1.4.1.apk` (Fix 3 + attendance-summary layout fix)

---

## 0. Resume in a new session (copy-paste prompt)

Chat history is **not** carried into a new session. These files are. Start the new session in `C:\IMMSCA_Mb` and paste this:

```text
Read AGENTS.md and MOBILE_PROGRESS.md first. Do not rely on previous chat history.
Continue from MOBILE_PROGRESS.md section 2 (Next action).
Current release: IMSCCA-mobile-v1.4.1.apk, already installed over USB on the Xiaomi
2409FPCC4G (Android 16). The remaining work is running the device checklist
(2A/2B/2C/2D), fixing anything it finds, and the video. Update MOBILE_PROGRESS.md and
MOBILE_TESTING.md at the end of the session.
```

If the agent does not read the files automatically, paste the prompt above or say: **“Read `MOBILE_PROGRESS.md` section 2 and continue.”**

---

## 1. Current objective

Ship the corrected **v1.4.1** APK (the `Fix3_IMSSCA.docx` pass plus the attendance-summary layout fix), install it on the user’s Android phone, verify every correction in `MOBILE_TESTING.md` sections 2A, 2B, 2C and 2D, complete the device checklist, and record the 5–10 minute video.

The app is feature-complete for the rubric. The remaining work is **distribution and verification**, not new features.

---

## 2. Next action

### Done 2026-12-14

- ✅ USB debugging enabled; `adb devices` → `KNBIHU4D4DWKS84X  device`.
- ✅ **v1.4.1 (versionCode 6) installed over USB** with `scripts\install-apk.ps1` → `Success`; verified `versionName=1.4.1`, `versionCode=6` on the phone.
- ✅ Member **Attendance** verified on the device: 2 × 2 Present/Late/Absent/Excused grid, one-line labels, and the Excused filter shows its empty state correctly.
- ✅ **Fee obligations repaired**: YMM Membership Fee now has 9 unpaid ₱50 obligations; Marby’s pending total is ₱50. Pull-to-refresh Home/Fees on the phone to see it.
- ✅ v1.4.0 (versionCode 5) had installed over USB earlier and launched to Log In without a crash; the old “problem parsing the package” remains closed.

### Immediate (device)

1. ✅ **Backend reachable over USB** — `scripts\usb-reverse.ps1` is running and the app's API base is set to `http://localhost/my-app-server`; in-app **Test** → `✓ Server reachable (43 ms)`. The phone **cannot** reach `192.168.1.46` on `pesowifi` (Destination Host Unreachable), so keep the cable connected or fix the Wi-Fi (turn off the phone VPN / use the PC on the phone's hotspot).
2. Sign in on the phone as `2024-0001` / `Member123!`, then `ADV-0001` / `Admin123!`, and confirm the backend answers.
3. Verify the correction checklists in **`MOBILE_TESTING.md` sections 2A, 2B, 2C and 2D**, then run every other row and mark pass/fail with the date and phone model.
4. Record the video using **`VIDEO_PRESENTATION.md`** (timing plan, full narration script, shot list, cue card); the shorter outline is in `MOBILE_APP.md` section 10.
5. Source/docs are committed (`957dcdb`, `189bc12`, `2a2af04`); APKs stay git-ignored.

### Note on the API base URL

The USB forward lasts only while the cable is plugged in (or until the phone reboots). When the Wi-Fi path works again, open **Server settings** and reset the URL to `http://192.168.1.46/my-app-server`; otherwise the app will report “Network unavailable” with the cable out.

**The forward is not automatic.** Enabling USB debugging and running `adb install` does **not** create it, and it is dropped every time `adb` reconnects (transport id changes) — the app then shows *“Showing saved data · N hr ago. Tap to retry.”* because `http://localhost/my-app-server` no longer resolves to the PC.

Two ways to keep it:

```powershell
# one-shot, after every replug
powershell -ExecutionPolicy Bypass -File scripts\usb-reverse.ps1

# or leave this running while testing (auto re-adds 80 + 3001 within ~5 s)
powershell -ExecutionPolicy Bypass -File scripts\watch-usb-reverse.ps1
```

A watcher instance was left running detached on 2026-12-15 (minimized PowerShell window). Stop it with:

```powershell
Get-CimInstance Win32_Process -Filter "Name='powershell.exe'" |
  Where-Object { $_.CommandLine -like '*watch-usb-reverse*' } |
  ForEach-Object { Stop-Process -Id $_.ProcessId -Force }
```

### Fallback if the APK must be reinstalled by hand

Copy the APK to the phone over USB (`adb push IMSCCA-mobile-v1.4.1.apk /sdcard/Download/`), then open it from **Files → Downloads**. Expected size **56,271,495 bytes**, SHA-256 `071303F6…8FE33`. A truncated download is the only realistic cause of a parse error now that the build is proven good.

---

## 3. State at a glance

| Item | State | Details |
| --- | --- | --- |
| Mobile source | ✅ Complete | `mobile/` — Expo SDK 58, RN 0.88, Expo Router |
| UI redesign | ✅ Complete | Web-matched palette, real logo, web login/dashboard |
| v1.2.0 corrections | ✅ Applied | Stat-card text + press actions, icon contrast, header/filter/member metadata truncation, duplicate add buttons removed |
| v1.3.0 layout corrections | ✅ Applied | History badge/metadata, Excused attendance state, member row structure, 16 pt gutters, FAB clearance, Reqs tab |
| v1.4.0 Fix 3 pass | ✅ Applied | Login demo card/footer removed + theme toggle; course/year/section pickers; password eyes; activity registration fixed; calendar date pickers; club notifications |
| v1.4.1 attendance summary | ✅ Applied | Member Attendance: 2 × 2 Present/Late/Absent/Excused tiles, one-line labels, separate Excused filter |
| Light/dark theme | ✅ Implemented | Default **dark**; **one** sun/moon button on the dashboard for all roles; Settings → Appearance; persisted in AsyncStorage; login screen toggle added in v1.4.0 |
| App icon / splash | ✅ Replaced | Generated from the real IMSCCA logo (regular, adaptive, monochrome, light/dark splash) |
| TypeScript | ✅ Pass | `npx tsc --noEmit` — 0 errors (last run 2026-12-11) |
| Android bundle | ✅ Pass | `npx expo export -p android` bundled the v1.4.1 bundle (2026-12-14) |
| APK v1.4.1 | ✅ Built + verified | 53.7 MB · v2 signed · minSdk 24 · targetSdk 36 · arm64-v8a + armeabi-v7a |
| APK download | ✅ Published | <http://192.168.1.46/IMSCCA-mobile-v1.4.1.apk> (HTTP 200, 56,271,495 bytes) |
| Download page | ✅ Live | <http://192.168.1.46/imscca.html> — badge 1.4.1, size/hash filled, no placeholders |
| Backend | ✅ Running | Apache :80, MySQL :3306 — now **Windows services** (`Apache2.4`, `MySQL`, Automatic), survive reboot |
| Documentation | ✅ Complete | `PROJECT_DOCUMENTATION.md` (submission doc) + `VIDEO_PRESENTATION.md` (script/shot list) |
| Expo dev server | ⏸ Not running | Start with `cd mobile; npx expo start --lan` |
| Git | ✅ Clean | v1.4.0 Fix 3 pass, docs, and release metadata committed |
| Physical device | 🟢 Connected | Xiaomi/POCO **2409FPCC4G** (`citrine`), Android **16** (SDK 36), arm64-v8a, serial `KNBIHU4D4DWKS84X`; `adb devices` → `device`; **v1.4.1 installed** + Attendance summary verified 2026-12-14 |
| Phone ↔ backend | 🟢 Over USB | LAN `192.168.1.46` is **unreachable** from the phone (`pesowifi` isolation, trap 10); using `scripts\usb-reverse.ps1` + API base `http://localhost/my-app-server` → in-app Test `✓ Server reachable (43 ms)` |
| Video | 🔴 Not recorded | Outline in `MOBILE_APP.md` section 10 |

---

## 4. Current release (authoritative)

| Property | Value |
| --- | --- |
| File | `C:\IMMSCA_Mb\IMSCCA-mobile-v1.4.1.apk` |
| Copies | `mobile\dist\IMSCCA-mobile-v1.4.1.apk`, `C:\xampp\htdocs\IMSCCA-mobile-v1.4.1.apk` |
| Size | **53.7 MB (56,271,495 bytes)** |
| SHA-256 | `071303F66F3229355BD91F32989254AEAAEC7049A5570D62449982883DF8FE33` |
| Package | `com.imscca.mobile` |
| Version | **1.4.1** (versionCode **6**) |
| SDK | minSdk 24 · targetSdk 36 · compileSdk 37 |
| ABIs | `arm64-v8a`, `armeabi-v7a` |
| Signature | APK Signature Scheme v2 · `CN=IMSCCA Mobile` · same key as v1.0.0–v1.4.0 (installs as an update) |
| Verification | `aapt dump badging` pass (1.4.1 / code 6) · bundle contains “Attendance rate”, not “Absent / Excused” · signed by `scripts/build-apk.ps1` |
| Build | Local Gradle release, `18m 54s` |
| Download | <http://192.168.1.46/IMSCCA-mobile-v1.4.1.apk> |
| Page | <http://192.168.1.46/imscca.html> |

**Old releases:** `IMSCCA-mobile-v1.4.0.apk` (56,271,199 bytes, SHA `0A436CD6…F8A3F4`) is the `Fix3_IMSSCA.docx` build. `IMSCCA-mobile-v1.3.0.apk` (56,251,319 bytes, SHA `EEC3…BFF7`) is the `Fix 2` layout pass. `IMSCCA-mobile-v1.2.0.apk` (56,245,639 bytes, SHA `4828…668D`) is the first correction pass. `IMSCCA-mobile-v1.1.0.apk` (56,244,023 bytes, SHA `EBEC…736E`) is the redesign-only build. `IMSCCA-mobile-v1.0.0.apk` (55,303,806 bytes, SHA `D7FF…8323D`) has the old light-green UI and the reported parse error. Keep them only for rollback/diagnosis; hand out v1.4.1.

---

## 5. What was completed

### Mobile features (rubric)

- Authentication with School ID/password and 30-day bearer token; role-aware navigation.
- Member: dashboard, events/registration, fees, payment history + receipt upload, attendance, My QR, history, reminders, profile, settings, help.
- Officer/adviser/president: metrics, members, invites, requirement CRUD, transactions, payments, receipt review, QR scanner check-in, attendance correction, approvals, reports, audit history.
- Mobile-specific: camera QR scanner, image-picker receipt upload, local event/fee reminders, offline cache/banner.
- Backend: `mobile_login.php`, `mobile_logout.php`, receipt upload/list/review endpoints, bearer bridge in `bootstrap.php`, migration for tokens/proofs.

### Design parity (v1.3.0)

- Dark palette from the web app: `#111827` page, `#1F2937` cards, `#374151` borders.
- Green `#2E9B63` / `#3FBF7F`, orange `#F45D05`.
- Real logo assets in `mobile/assets/brand/`; login shows the logo above “Log In”; dashboard header shows logo + IMSCCA wordmark.
- Web-style gradient stat cards:
  - admin: blue (members), green (transactions), red (pending), purple (attendance)
  - member: green (paid), amber (pending), teal (completed), orange (events)
- Single dashboard sun/moon toggle (member, officer, adviser), persisted; Settings → Appearance (Dark/Light/System).
- Full app icon/splash regeneration from the real logo.

### Correction pass (v1.2.0, from `Fix_IMSSCA.docx`)

- **Summary/stat cards:** labels wrap to two lines instead of truncating (“Total Transactions”, “Pending Transactions”, “Attendance Rate”, “Upcoming Events”); cards are pressable and open the matching screen or filter.
- **Icons:** Profile and More menu icons use the same visible green as the Info Card (no more dark-green on dark-green); History, Settings, Approvals, and QR/Reports share the fix.
- **Attendance filters:** segmented labels use a smaller responsive type scale, so “Attended” and “Absent / Excused” are complete; Activity history’s “Attendance” chip fits too.
- **Event details:** removed the status badge and theme button from the header so the title stays on one line; the status badge now sits beside the countdown.
- **Member list:** course/strand metadata wraps instead of showing “BS Informati…”.
- **Admin dashboard:** “Add requirement” and the other quick actions wrap to two lines; no truncated labels.
- **Duplicate add buttons:** removed the header “+” from Requirements and Transactions and the header invite icon from Members; the floating action button is the single entry point.
- **Theme control:** the sun/moon button now appears only on the dashboard (all roles) and still changes every screen; removed from login and all other headers.
- **Version display:** Profile/More/Settings/Help read the version from `app.json` via `expo-constants` (no more hard-coded 1.0.0).
- **App version:** 1.2.0 (versionCode 3).

### Layout correction pass (v1.3.0, from `Fix 2_IMSSCA.docx`)

- **Global spacing:** 16 pt screen gutters, 12–16 pt card padding, 8–12 pt card gaps, 2–4 pt text gaps; FAB lists get 88 pt bottom padding (54 pt FAB + clearance), so the last card is never covered.
- **Global text:** titles/names use at most two lines; narrow stat and filter labels shrink on one line instead of splitting a word; metadata uses the middle dot `·` only.
- **Activity history:** badge moved to the date row, title and actor lines get the full card width; actor == target shows one name; technical metadata becomes “via mobile app”, “Proof of payment attached”, and “₱250.00 · GCash”; login/logout use consistent log-in/log-out icons; badges show Session/Payment/Attendance/Member.
- **Attendance records:** 2×2 stat cards (Present, Late, Absent, Excused) that add up to the header total; fifth Excused filter; purple shield icon and color for Excused; card order is event → member → date/time/slot → italic note → status badge.
- **Members:** name + role badge, School ID on its own line, then “BS Information Technology · Year 1”; course text wraps instead of truncating; bottom tab renamed **Reqs** (accessibility label “Requirements”).
- **App version:** 1.3.0 (versionCode 4).

### Fix 3 pass (v1.4.0, from `Fix3_IMSSCA.docx`)

- **Login:** removed the demo-accounts card and the “APK build” footer; added a sun/moon theme switch to the login top bar (persists with the dashboard toggle).
- **Registration:** Course, Year (1–4), and Section (A–D) are picker sheets with the six listed programs; Password and Confirm password have show/hide eye buttons.
- **Activities:** `register_for_event.php` and `get_event_registrations.php` now accept `requirement_type` `event` **and** `activity`; “Event not found” no longer appears when registering for an activity.
- **Date pickers:** requirement Start/End use a calendar field (`DateTimeField`) with month navigation, day grid, hour/minute steppers, and Set date.
- **Notifications:** `app_notifications` + `push_tokens` tables; `push.php` writes the feed and sends Expo push; endpoints `register_push_token.php`, `get_notifications.php`, `mark_notifications_read.php`. Triggers cover new requirements (all members, or the assigned members when the web assigns), event/activity registration and cancellation (officers), receipt upload (officers), receipt review (member), recorded payment (member), recorded attendance (member), and invite sign-up (officers). The app registers its push token, polls while open, raises a local notification per new alert, and lists everything under More → Notifications → Alerts.
- **App version:** 1.4.0 (versionCode 5).

### Attendance-summary fix (v1.4.1)

- **Member Attendance summary:** the three cramped tiles (Present / Late / Absent) are replaced by a **2 × 2 grid** — Present, Late, Absent, Excused — so each label stays on one line; the fourth tile uses the purple Excused style.
- **Filters:** **All · Attended · Absent · Excused**; Absent and Excused are separate filters instead of the combined “Absent / Excused” chip.
- **Rate caption:** now “Attendance rate”.
- **App version:** 1.4.1 (versionCode 6). No backend or database change.

### Officer visibility of event registrations

- Web and mobile both write to the same `event_registrations` table through `register_for_event.php`, with `UNIQUE (user_id, requirement_id)`; there is no web-vs-mobile duplicate.
- Mobile officer: event details → **Registered (N)** list (name, School ID, course/year, attendance badge).
- Web officer: Requirements → Edit event → **Attendees (N selected)**.
- Alerts: `notify_operators` sends “New event registration — <member> registered for <event>” to the officer feed.
- The schema does not store the client channel; `registered_by` distinguishes self-registration from a staff-assigned registration.

### Documentation

- `AGENTS.md` — session entry point and rules.
- `MOBILE_PROGRESS.md` — this live handoff.
- `MOBILE_TESTING.md` — device checklist/results.
- `MOBILE_APP.md` — full feature/build/API/test/video documentation (updated to v1.4.0).
- `PROJECT_DOCUMENTATION.md` — submission-ready project documentation (architecture, database, API, modules, testing, deployment, user manual, appendices).
- `VIDEO_PRESENTATION.md` — 5–10 minute recording plan with narration script and shot list.
- `mobile/AGENTS.md` — Expo-specific rules.
- `scripts/install-apk.ps1` — USB install and parse-error diagnostics.

---

## 6. Pending / not done

| Task | Owner | Notes |
| --- | --- | --- |
| Install v1.4.1 on the phone | User/agent | Signed update over v1.4.0; same key |
| Verify `MOBILE_TESTING.md` section 2D | User/agent | Attendance summary 2 × 2 grid + separate Excused filter |
| Verify `MOBILE_TESTING.md` section 2C | User/agent | Login cleanup/theme, register pickers + eyes, activity registration, calendar pickers, alerts |
| Re-check sections 2A and 2B | User/agent | Regression pass for the v1.2.0/v1.3.0 corrections |
| Fill `MOBILE_TESTING.md` on real hardware | User/agent | QR, camera, notifications, offline, theme |
| Record 5–10 minute video | User | Outline in `MOBILE_APP.md` section 10 |
| Optional: Expo project id + FCM for background push | User/agent | See `MOBILE_APP.md` §12.3; feed and foreground alerts already work |
| Optional: apply Expo patch updates | Agent | `npx expo install --fix`; then rebuild and retest |
| Optional: iOS build | — | Out of scope; Android APK is the deliverable |

---

## 7. Blockers and risks

1. **Device is now connected** — ✅ resolved 2026-12-14 (Xiaomi 2409FPCC4G, Android 16). Still open: the **app-side checklist** (2A/2B/2C and the rest of `MOBILE_TESTING.md`) has not been run yet, so feature behavior on the phone is unverified beyond install + launch.
2. **Old parse error — ✅ closed.** The v1.4.0 bytes install over `adb` on Android 16 without any warning, so the reported error was a browser/download-side problem, not the build.
3. **Expo Doctor patch advisories.** 5 packages are one patch behind SDK 58 expectations; no functional failure. If “20/20” is required for submission, run `npx expo install --fix`, rebuild, and retest — do not just update and claim success.
4. **Windows firewall.** If the phone cannot reach the backend or download page, allow TCP 80/8081 as Administrator.
5. **Stale cached page/download.** The phone may keep the old HTML or partial APK; hard-refresh and verify byte count.
6. **Background push needs external credentials.** `push_tokens` + Expo sending are implemented, but a closed-app push needs `expo.extra.eas.projectId` and FCM credentials for that Expo project. Without them the app still shows the in-app feed and local notifications while running.

---

## 8. Verification log

| When | Check | Result |
| --- | --- | --- |
| 2026-12-08 | Backend endpoints (login, requirements, transactions, attendance, QR, proofs, invites, metrics, approvals, history, payments) | ✅ Pass |
| 2026-12-08 | First signed APK v1.0.0 | ✅ Built; physical launch not tested |
| 2026-12-09 ~00:50 | Expo Go notification-channel crash guard + APK rebuild | ✅ Pass |
| 2026-12-09 ~21:00 | Web screenshot/palette analysis (`#111827`, `#1F2937`, `#2E9B63`, `#F45D05`) | ✅ Done |
| 2026-12-09 ~21:55 | Full theme refactor across 30 screens/components | ✅ TypeScript 0 errors |
| 2026-12-09 ~22:00 | Backend live check (`mobile_login`, page 200) | ✅ Pass |
| 2026-12-09 22:05 | `npx tsc --noEmit` | ✅ 0 errors |
| 2026-12-09 22:07 | v1.1.0 release build | ✅ `BUILD SUCCESSFUL in 14m 41s` |
| 2026-12-09 22:08 | APK metadata/signature/alignment | ✅ v1.1.0 code 2, v2 signed, 16 KB aligned |
| 2026-12-09 22:09 | Publish + HTTP check | ✅ APK 200, 56,244,023 bytes, correct MIME; page 200 |
| 2026-12-10 | `Fix_IMSSCA.docx` corrections applied | ✅ Stat cards, icons, headers, filters, member metadata, duplicate buttons, theme placement |
| 2026-12-10 | `npx tsc --noEmit` | ✅ 0 errors |
| 2026-12-10 | `npx expo export -p android` | ✅ Bundled 1,655 modules |
| 2026-12-10 | Backend `mobile_login.php` (member) | ✅ `success=True`, Miguel Torres, token issued |
| 2026-12-10 | v1.2.0 release build | ✅ `BUILD SUCCESSFUL in 16m 12s` |
| 2026-12-10 | APK metadata/signature/alignment | ✅ v1.2.0 code 3, v2 signed, 16 KB aligned, both ABIs |
| 2026-12-10 | Publish + HTTP check | ✅ APK 200, 56,245,639 bytes, correct MIME; page 200 |
| 2026-12-10 | `Fix 2_IMSSCA.docx` layout pass | ✅ History metadata/cards, Excused attendance state, member rows, 16 pt gutters, FAB clearance, Reqs tab |
| 2026-12-10 | `npx tsc --noEmit` (v1.3.0) | ✅ 0 errors |
| 2026-12-10 | `npx expo export -p android` (v1.3.0) | ✅ Bundled 1,656 modules |
| 2026-12-10 | v1.3.0 release build | ✅ `BUILD SUCCESSFUL in 10m 14s` |
| 2026-12-10 | APK metadata/signature/alignment | ✅ v1.3.0 code 4, v2 signed, 16 KB aligned, both ABIs |
| 2026-12-10 | Publish + HTTP check | ✅ APK 200, 56,251,319 bytes, correct MIME; page 200 |
| 2026-12-11 | `Fix3_IMSSCA.docx` mobile pass | ✅ Login cleanup/theme, register pickers + eyes, activity registration, calendar fields, notification feed + push plumbing |
| 2026-12-11 | `npx tsc --noEmit` (v1.4.0) | ✅ 0 errors |
| 2026-12-11 | `npx expo export -p android` (v1.4.0) | ✅ Android bundle exported |
| 2026-12-11 | PHP lint + live endpoints (feed, mark read, token, activity registration) | ✅ Pass; test rows removed |
| 2026-12-11 | v1.4.0 release build | ✅ `BUILD SUCCESSFUL in 7m 43s` |
| 2026-12-11 | APK metadata/signature | ✅ v1.4.0 code 5, v2 signed, both ABIs |
| 2026-12-11 | Publish + HTTP check | ✅ APK 200, 56,271,199 bytes; page shows v1.4.0 size/hash |
| 2026-12-14 | `adb devices` over USB | ✅ Xiaomi 2409FPCC4G (`citrine`), Android 16 / SDK 36 / arm64-v8a, state `device` |
| 2026-12-14 | APK identity re-check before install | ✅ `com.imscca.mobile` v1.4.0 code 5, minSdk 24, targetSdk 36, V2 `CN=IMSCCA Mobile`, 56,271,199 bytes, SHA-256 `0A436CD6…F8A3F4` |
| 2026-12-14 | Physical install (`scripts\install-apk.ps1`) | ✅ `adb install -r` → `Success`; **no parse error** |
| 2026-12-14 | Physical launch | ✅ `MainActivity` focused, no crash; Log In screen only (no demo card) |
| 2026-12-14 | Phone → PC over Wi-Fi | ❌ `ping 192.168.1.46` from `192.168.1.35` → Destination Host Unreachable (client isolation) |
| 2026-12-14 | `adb reverse` 80 + 3001 | ✅ `scripts\usb-reverse.ps1` → `UsbFfs tcp:80 tcp:80`, `UsbFfs tcp:3001 tcp:3001`; phone listens on `0.0.0.0:80` |
| 2026-12-14 | In-app Server **Test** at `http://localhost/my-app-server` | ✅ `✓ Server reachable (43 ms)` |
| 2026-12-14 | `npx tsc --noEmit` (v1.4.1) | ✅ 0 errors |
| 2026-12-14 | `npx expo export -p android` (v1.4.1) | ✅ Android bundle exported (1,658 modules) |
| 2026-12-14 | v1.4.1 release build | ✅ `BUILD SUCCESSFUL in 18m 54s` |
| 2026-12-14 | APK metadata/signature | ✅ v1.4.1 code 6, V2 `CN=IMSCCA Mobile`, 56,271,495 bytes, SHA-256 `071303F6…8FE33` |
| 2026-12-14 | Bundle content check | ✅ `Attendance rate` present, `Absent / Excused` absent |
| 2026-12-14 | Publish + HTTP check | ✅ APK 200 (56,271,495 bytes); page 200, no placeholders |
| 2026-12-14 | Install v1.4.1 over USB | ✅ `adb install -r` → `Success`; `versionName=1.4.1`, `versionCode=6` |
| 2026-12-14 | Device: Attendance summary 2 × 2 | ✅ Present/Late/Absent/Excused tiles render on one line; Excused filter shows its empty state |
| 2026-12-14 | Live officer registration view | ✅ Leadership Summit has 5 registrations (incl. Marby Matining, self-registered 14:35:09); officer feed shows “New event registration — Marby Matining registered for Leadership Summit.” |
| 2026-12-14 | Fee obligation root cause | ❌ `add_requirement_with_registrations.php` stored fee payers in `event_registrations` but never created `transactions`; YMM Membership Fee (13) had 9 payers and 0 obligations |
| 2026-12-14 | Fee obligation backend fix | ✅ `add_requirement_with_registrations.php` now creates an unpaid obligation per payer; `update_requirement.php` syncs unpaid amount/due/title, creates missing payers, and voids removed unpaid payers; PHP lint clean |
| 2026-12-14 | Backfill YMM Membership Fee | ✅ 9 unpaid ₱50 obligations created for requirement 13; Marby’s `get_transaction.php` now returns it and pending total = ₱50 |
| 2026-12-14 | Fee add/update API test | ✅ test fee created its obligation; editing amount/due updated it and voided the removed payer; test rows and notifications deleted |

---

## 9. Environment

- Repository: `C:\IMMSCA_Mb` (branch `main`, origin `https://github.com/njgrm/IMSCAA-latest-.git`)
- Backend: `C:\xampp\htdocs\my-app-server` · LAN `http://192.168.1.46/my-app-server` · Tailscale `http://100.109.59.31/my-app-server`
- Local build workspace: `C:\im` (source of truth remains `C:\IMMSCA_Mb\mobile`)
- Android SDK: `C:\Android\Sdk` (build-tools 37.0.0, platform 36, NDK 27.1.12297006)
- JDK: `C:\Program Files\Eclipse Adoptium\jdk-17.0.21.10002-hotspot`
- adb: `C:\Android\Sdk\platform-tools\adb.exe`
- Keystore: `mobile/keystore/imscca-release.keystore` (git-ignored, do not rotate)
- Demo accounts: `ADV-0001/Admin123!`, `PRES-0001/Officer123!`, `OFF-0001/Officer123!`, `2024-0001…0006/Member123!`

---

## 10. Release / commit checklist

```powershell
cd C:\IMMSCA_Mb

# 1. Verify the APK that will be published
$apk='C:\IMMSCA_Mb\IMSCCA-mobile-v1.4.1.apk'
(Get-Item $apk).Length
(Get-FileHash $apk -Algorithm SHA256).Hash

# 2. Confirm the download page has no placeholders
Select-String C:\xampp\htdocs\imscca.html -Pattern '__SIZE__|__BYTES__|__HASH__'

# 3. Publish (rerun after a rebuild)
Copy-Item $apk C:\xampp\htdocs\ -Force
curl.exe -sI http://192.168.1.46/IMSCCA-mobile-v1.4.1.apk

# 4. Commit source + docs (never the APK)
git status --short
# git add AGENTS.md MOBILE_PROGRESS.md MOBILE_TESTING.md MOBILE_APP.md README.md mobile
# git commit -m "fix(mobile): attend 2x2 summary layout for v1.4.1"

# 5. Device install
powershell -ExecutionPolicy Bypass -File scripts\install-apk.ps1
```

Expected commit state: `mobile/android/`, `mobile/ios/`, `mobile/keystore/`, `dist/`, and `*.apk` stay untracked.

---

## 11. Session log

Append newest entries at the bottom. Keep it short but factual.

| Date/time | Goal | Changed / verified | APK | Next |
| --- | --- | --- | --- | --- |
| 2026-12-08 | Build native mobile client over existing backend | Expo app, bearer bridge, proofs, seed data; backend flows tested | v1.0.0 built, 52.7 MB | Install and test |
| 2026-12-09 ~00:50 | Fix Expo Go notification crash | Guarded notification-channel call; rebuilt | v1.0.0 rebuilt, 52.7 MB | Install and test |
| 2026-12-09 ~12:00 | Publish download page | `imscca.html`, APK in htdocs, docs | v1.0.0 | Report parse error → new plan |
| 2026-12-09 ~21:00–22:09 | Match web UI + add theme | ThemeProvider/palettes, all screens restyled, logo/icons/splash, version 1.1.0 | v1.1.0 built/verified/published, 53.6 MB, SHA `EBEC…736E` | Install v1.1.0 on phone |
| 2026-12-09 ~22:12 | Persist progress across sessions | `AGENTS.md`, `MOBILE_PROGRESS.md`, `MOBILE_TESTING.md`, `install-apk.ps1`, real-logo `make-brand-assets.ps1` | unchanged | Commit, install, run device checklist |
| 2026-12-09 22:15 | Commit release state | Commit `2c86b13`; working tree clean; APK published to htdocs | v1.1.0 | Install v1.1.0 on phone |
| 2026-12-10 | Apply `Fix_IMSSCA.docx` corrections | Stat-card wrapping + press actions, icon contrast, Event details header, member metadata, segmented labels, duplicate add buttons removed, dashboard-only theme toggle, dynamic version; tsc + bundle pass | v1.2.0 built 16m 12s, 53.6 MB, SHA `4828…668D`, published | Install v1.2.0, verify `MOBILE_TESTING.md` 2A |
| 2026-12-10 | Apply `Fix 2_IMSSCA.docx` layout pass | History friendly metadata + badge placement, Excused attendance card/filter, 2×2 stats, member row structure, 16 pt gutters, FAB clearance, Reqs tab; tsc + bundle pass | v1.3.0 built 10m 14s, 53.6 MB, SHA `EEC3…BFF7`, published | Install v1.3.0, verify `MOBILE_TESTING.md` 2B |
| 2026-12-11 | Web dashboard only (mobile untouched): fit placeholder art + open full pages from cards | `RequirementImage` letterboxes the question-mark placeholder (the old `object-cover` cropped it into grey blobs) and falls back on broken URLs; new member pages `/my-payments` and `/my-events` with sidebar entries; the two dashboard cards now navigate and show a "View all" affordance; `tsc`, eslint and `npm run build` pass; verified in the browser as `2024-0001` | unchanged | Mobile next step unchanged: install v1.3.0 and run `MOBILE_TESTING.md` 2B |
| 2026-12-11 | Web parity with the mobile fee screen: pay / upload proof | `FeeDetailModal` on `/my-payments` mirrors `mobile/…/fee/[id].tsx`: balance hero, take photo / choose image, browser-side compression to the 3 MB server cap (`src/utils/imageUpload.ts`), optional note, `upload_payment_proof.php`, receipts list with pending/verified/rejected + review note + lightbox, and officer-recorded payment history from `get_transaction_payments.php`; tsc, eslint, build pass; upload tested in-browser then test row/file removed | unchanged | Mobile next step unchanged |
| 2026-12-11 | Web member summary cards open their pages | Total Paid / Pending / Completed are now links into `/my-payments` (with `?status=pending` / `?status=paid`); Upcoming Events links to `/my-events`; `/my-payments` gained All/Pending/Paid filter chips with counts that keep the URL in sync; metric row is 1 / 2 / 4 columns (base / sm / xl); tsc, eslint, build pass; clicked all four cards in the browser | unchanged | Mobile next step unchanged |
| 2026-12-11 | Apply `Fix3_IMSSCA.docx` (mobile) | Login: demo card + footer removed, sun/moon theme toggle. Register: course/year/section picker sheets, eye buttons on both passwords. Activities: `register_for_event.php` + `get_event_registrations.php` accept `event`/`activity` (fixes “Event not found”); new `DateTimeField` calendar for requirement start/end. Notifications: `app_notifications` + `push_tokens` tables, `push.php`, `register_push_token.php`, `get_notifications.php`, `mark_notifications_read.php`, triggers on requirements/registration/proofs/payments/attendance/signup, mobile watcher + Alerts feed. Verified: tsc 0 errors, Android export bundles, PHP lint clean, activity registration returned success + operator alerts then test rows removed, notifier CLI test cleaned up | **v1.4.0** built 7m 43s, 53.7 MB, SHA `0A436CD6…F8A3F4`, published to htdocs (HTTP 200) | Install v1.4.0 on the phone, run `MOBILE_TESTING.md` 2C; background push still needs an Expo project id + FCM |
| 2026-12-11 | Fix “cannot log in / very slow” on the phone | Root cause: MariaDB was down and crash-looping (`mysqld` 0x80000003), so every API returned 500 and PHP stalled to its 120 s limit. Started one stable instance; added `PDO::ATTR_TIMEOUT => 5` in `bootstrap.php`; `start-backend.ps1` now detects IPv6 listeners (`Get-NetTCPConnection`) before starting MySQL so a second instance cannot crash InnoDB. Verified over LAN: president + member login 221–231 ms, requirements 67 ms, notifications 18 ms | unchanged | Retry on the phone; optionally install XAMPP MySQL as a Windows service so it returns after reboot |
| 2026-12-14 | Restart after reboot; PC IP changed | Apache/MySQL were down again after the reboot. Started via `start-backend.ps1`; Wi-Fi IP moved **192.168.254.104 → 192.168.1.46**, so the old address is dead. Updated the LAN URL in `AGENTS.md`, `MOBILE_APP.md`, `MOBILE_PROGRESS.md`, `MOBILE_TESTING.md`, `README.md`, `mobile/README.md`, `mobile/app.json` (`extra.apiUrl`) and the in-app Help text, plus `htdocs/imscca.html`. Verified on the new IP: login 336 ms, page 200, APK 206, tsc 0 errors | unchanged (APK still v1.4.0) | On the phone: Server settings → `http://192.168.1.46/my-app-server` → Save → Test. Set a DHCP reservation or static IP to stop this recurring |
| 2026-12-14 | Install Apache + MySQL as Windows services | Elevated install: `mysqld --install MySQL`, `httpd -k install -n Apache2.4`, both `start= auto` with descriptions. Clean `mysqladmin shutdown` first so InnoDB closed properly. Verified: both `Running / Automatic`, ports 80 + 3306 listening, login 269 ms, page 200, APK 206. `AGENTS.md` §6 documents service management; only Vite still needs a manual start | unchanged | Phone: set Server settings to the new IP, then install/verify v1.4.0 |
| 2026-12-14 | Fix “Live updates are disconnected” + phone unreachable | Live updates: both PHP (`IMSCCA_SOCKET_SHARED_DIR`) and `src/server.cjs` defaulted to `D:/XAMPP/tmp`, which does not exist, so PHP used `C:\Windows\TEMP` and Node used the user temp — different secrets, `joinClub` rejected. Changed both (and the `start-socket.ps1` probe) to `C:/xampp/tmp`, regenerated the secret, restarted Node detached. Verified `joinClub ack: {"ok":true}`. Also added firewall rules `IMSCCA TCP 80` and `IMSCCA TCP 3001` (Any profile) because the Wi-Fi is classified **Public**. Server confirmed healthy over LAN: OFF-0001 login ok, page 200 | unchanged | Phone must be on the same subnet (`pesowifi`, 192.168.1.x). If the network isolates clients, use the Tailscale address instead |
| 2026-12-14 | Phone still cannot reach the PC on `pesowifi` | PC side proven healthy: page 200 over LAN, login ok, firewall allows 80/3001 on Any profile, Apache bound to 0.0.0.0. `Get-NetNeighbor` shows the phone at **192.168.1.35** on the PC's subnet, so routing exists and the block is client isolation and/or an active VPN on the phone (key icon). Added `scripts/usb-reverse.ps1` (`adb reverse` 80 + 3001 → app uses `http://localhost/my-app-server`) and documented the decision tree as `AGENTS.md` trap 10 | unchanged | Pick one: turn the phone VPN off, use USB via `scripts\usb-reverse.ps1`, or put the PC on the phone's hotspot |
| 2026-12-14 | Web: officers can finally see who registered | New `/registrations` page (`EventRegistrations.tsx`) listing every event/activity with sign-up counts and the registrant table (name, School ID, course/year/section, registered at, attendance status), searchable and deep-linkable via `?event=<id>`. Requirements table gained a `Registrants (N)` action per event/activity. Admin dashboard event cards show `N registered · View →`. New `NotificationBell` in the navbar reads the same `app_notifications` feed as mobile, maps mobile links (`/event/8`) to web routes (`/registrations?event=8`), and marks alerts read. Verified as adviser: counts match (Leadership Summit 5), bell → alert → registrant list, tsc 0 errors, build 9.6 s | unchanged | Optional: mirror the same page for members (their own registrations) |
| 2026-12-14 | Web: show payment receipts + reference (mobile parity) | New `components/ObligationDetailsModal.tsx` replaces the inline modal on `/transactions`: loads `get_payment_proofs.php`, shows every uploaded receipt as a thumbnail with uploader, note, review note, status badge, full-screen preview, and **Verify / Reject** (`review_payment_proof.php`); payment history now labels Method / **Reference no.** / Recorded by. Previously the web showed neither the receipt image nor the reference. Verified as adviser on transaction 1: receipt image + `Pending` + Verify/Reject rendered, clicking Verify flipped it to `Verified`; test change reverted to pending and the generated alert removed. tsc + build pass | unchanged | Mobile unchanged |
| 2026-12-14 | Add submission documentation + video plan | Created `PROJECT_DOCUMENTATION.md` (16 sections + appendices: architecture, database, endpoint catalog, modules, testing matrix, deployment, user manual) and `VIDEO_PRESENTATION.md` (timing plan, full narration script, shot list, cue card). Linked both in `AGENTS.md` and `README.md`; corrected the stale v1.3.0 byte count and version labels in `MOBILE_TESTING.md` | unchanged (APK still v1.4.0) | Install v1.4.0, fill `MOBILE_TESTING.md`, record the video from `VIDEO_PRESENTATION.md` |
| 2026-12-14 | Install v1.4.0 on the physical phone over USB | Enabled USB debugging on the Xiaomi/POCO **2409FPCC4G** (`citrine`, Android 16 / SDK 36 / arm64-v8a, serial `KNBIHU4D4DWKS84X`). `adb devices` → `device`. Verified the APK first: `com.imscca.mobile` v1.4.0 (versionCode 5), minSdk 24, targetSdk 36, arm64-v8a + armeabi-v7a, V2 signer `CN=IMSCCA Mobile`, 56,271,199 bytes, SHA-256 `0A436CD6…F8A3F4`. Ran `scripts\install-apk.ps1` → `Performing Streamed Install` / **`Success`** (no parse error). Launched: `MainActivity` focused, PID alive, empty crash buffer, UI shows the Log In screen only (no demo card). Recorded in `MOBILE_TESTING.md` §1, §10, §12 | unchanged (APK still v1.4.0) | In the app set Server settings → `http://192.168.1.46/my-app-server` (or `scripts\usb-reverse.ps1`), sign in as member + admin, then run `MOBILE_TESTING.md` 2A/2B/2C and record the video |
| 2026-12-14 | Fix Attendance summary text + document officer registration visibility | Member Attendance summary: replaced the 3-across Present/Late/Absent tiles with a **2 × 2 grid** (Present, Late, Absent, Excused), `labelLines={1}`, purple Excused; chips now **All / Attended / Absent / Excused**; caption “Attendance rate”. Verified live officer view: one `event_registrations` roster for web + mobile, officer sees Marby Matining in `get_event_registrations.php` (5 registrations for Leadership Summit) and the alert feed shows “New event registration”. `tsc` 0 errors; Android export bundles; bundle contains “Attendance rate” and not “Absent / Excused” | **v1.4.1** built 18m 54s, 53.7 MB (56,271,495 bytes), SHA `071303F6…8FE33`, published (HTTP 200), page updated, installed over USB (`Success`, code 6) | Run `MOBILE_TESTING.md` 2D on the phone, then the rest of 2A/2B/2C and the video |
| 2026-12-14 | Fix fee requirement missing from member Pending/Fees | Root cause: `add_requirement_with_registrations.php` created the fee requirement and its `event_registrations` payers, but no `transactions` obligation; `get_transaction.php` (Home pending, Fees, receipt upload) therefore had nothing to show (Fee details said “not billed”). Added obligation creation to the add endpoint and amount/due/title reconciliation + payer add/remove handling to `update_requirement.php`; backfilled YMM Membership Fee (id 13) for all 9 payers. Verified Marby’s fee transactions: YMM ₱50 unpaid, pending total ₱50. Test requirements were removed afterwards. Server-side fix — no new APK | unchanged (v1.4.1) | Pull to refresh on the phone (Home/Fees) and continue the checklist |
| 2026-12-15 | USB forward silently lost between sessions | `adb reverse --list` was empty after the phone was re-plugged (transport id 3 → 6), so the app fell back to `Showing saved data · 7 hr ago` on `http://localhost/my-app-server` even though USB debugging and the v1.4.1 install were fine. Re-ran `usb-reverse.ps1`; Apache log then showed live `okhttp/4.9.2` calls (`get_admin_metrics`, `get_attendance_records`, `get_user` → 200). Added `scripts\watch-usb-reverse.ps1`, which re-adds 80 + 3001 within ~5 s of any disconnect (verified by removing `tcp:80` and watching it come back); left one running detached | unchanged (APK still v1.4.1) | Tap the saved-data banner to refresh, then continue `MOBILE_TESTING.md` 2A/2B/2C/2D |

---

## 12. End-of-session update template

Copy this into section 11 and adjust section 2:

```
Date/time:
Goal:
Changed:
Verified:
APK (version/size/SHA-256):
Blocked:
Next action:
```
