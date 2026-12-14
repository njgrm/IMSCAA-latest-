# IMSCCA Mobile — Device Test Checklist

> Only mark a check as passed if it was performed on the physical phone. Record the phone model, Android version, app version, and date. This file is the evidence log for the “testing” part of the rubric.

**Current build under test:** `IMSCCA-mobile-v1.4.1.apk` (versionCode 6)
**APK SHA-256:** `071303F66F3229355BD91F32989254AEAAEC7049A5570D62449982883DF8FE33`
**Download:** <http://192.168.1.46/imscca.html>

---

## Session under test

| Field | Value |
| --- | --- |
| Date/time | 2026-12-14 (install + launch + Attendance summary) |
| Phone model | Xiaomi/POCO **2409FPCC4G** (`citrine`), serial `KNBIHU4D4DWKS84X` |
| Android version | **16** (SDK 36, HyperOS V816) |
| ABI | **arm64-v8a** |
| App version | **1.4.1**, versionCode 6 — installed |
| Backend URL used | **`http://localhost/my-app-server`** (USB `adb reverse`; the LAN IP is unreachable from this phone — see note below) |
| Install method | **USB `adb install -r`** via `scripts\install-apk.ps1` |
| Result | ✅ Pass (install + launch + backend reach) · ⬜ Fail · ⬜ Blocked |

If the APK does not install, fill the **Parse-error diagnosis** section before changing code.

> **2026-12-14 network note.** The phone (`192.168.1.35`) cannot reach the PC (`192.168.1.46`) on `pesowifi` — `ping` returns *Destination Host Unreachable* (client isolation / VPN, `AGENTS.md` trap 10). Worked around with `scripts\usb-reverse.ps1` + API base URL `http://localhost/my-app-server`. In-app **Test** then reported **“✓ Server reachable (43 ms)”**. This forward dies when the cable is unplugged or the phone reboots.

---

## 1. Install and launch

- [x] Phone is Android **7.0 (API 24) or newer**. — measured **Android 16 (SDK 36)**
- [x] Downloaded file is exactly **56,271,495 bytes (53.7 MB)**. — `IMSCCA-mobile-v1.4.1.apk` = **56,271,495 bytes**, SHA-256 `071303F6…8FE33` matches
- [x] Installer completes without “problem parsing the package”. — `adb install -r` → **`Success`** on 2026-12-14 (v1.4.1, versionCode 6)
- [ ] App icon shows the IMSCCA logo (not the old “I”).
- [ ] Splash shows the IMSCCA logo (light or dark according to system).
- [x] App opens to the **Log In** screen; no red error screen. — verified 2026-12-14: `MainActivity` focused, PID alive, empty crash buffer; UI dump shows `IMSCCA`, `Log In`, `School ID`, `Password`, `Sign Up`, `Server settings`, and **no demo-login card**
- [ ] After signing in, the sun/moon button is visible at the top right of the dashboard.

**Notes:**

```text
2026-12-14 — USB install path proven. The old "problem parsing the package" was a
local/browser-side download problem, not a bad build: the same APK installs over
adb on Android 16 / arm64-v8a without warnings.

adb install output:
  Performing Streamed Install
  Success

Launch check:
  mCurrentFocus=com.imscca.mobile/com.imscca.mobile.MainActivity
  pidof com.imscca.mobile -> 5937
  logcat -b crash -> no FATAL for com.imscca
```

---

## 2. Login, roles, and theme

- [ ] Sign in as `2024-0001` / `Member123!`.
- [ ] Member dashboard opens with greeting and club name.
- [ ] Dashboard stat cards show green/amber/teal/orange gradient cards.
- [ ] Tap the sun/moon button → entire app switches light ↔ dark instantly.
- [ ] Close and reopen the app → chosen theme is remembered.
- [ ] Settings → Appearance → System follows the phone’s dark-mode setting.
- [ ] Sign out → returns to Log In.
- [ ] Sign in as `ADV-0001` / `Admin123!`.
- [ ] Admin dashboard shows blue/green/red/purple stat cards.
- [ ] Tab bar changes for admin (Members, Reqs, Money, More).

**Notes:**

```text

```

---

## 2A. v1.2.0 UI corrections (`Fix_IMSSCA.docx`)

Check these after installing **v1.4.1**; they were introduced in v1.2.0 and must still pass.

**Summary cards and dashboards**

- [ ] Member dashboard labels are complete: **Total Paid**, **Pending**, **Completed**, **Upcoming Events** (no “Upcoming Eve…”).
- [ ] Admin dashboard labels are complete: **Total Members**, **Total Transactions**, **Pending Transactions**, **Attendance Rate** (no “Total Transact…”).
- [ ] Tap each summary card → it opens the matching screen or filter (Fees, Events, Members, Transactions, Attendance records).
- [ ] Next-event card shows the title, date/time, venue, and countdown without crowding or truncation.

**Menus and icons**

- [ ] Profile → MY IMSCCA and SUPPORT icons are clearly visible (same green as the Info Card icons).
- [ ] More → QR Scanner, Approvals, Attendance, Reports icons are visible.
- [ ] More → Invite a member, Member directory, Audit history, Reminders, Settings, Help icons are visible.
- [ ] No duplicate add button: Requirements, Transactions, and Members show only the floating action button, not a second “+” in the header.

**Text and headers**

- [ ] Attendance filter chips show **All**, **Attended**, **Absent**, **Excused** completely.
- [ ] Activity history chips show **All**, **Attendance**, **Money**, **Members** completely.
- [ ] Event details header is one line and vertically aligned; the status badge sits in the event card, not beside the title.
- [ ] Members list shows the full course/strand text (for example “BS Information Technology”), not “BS Informati…”.
- [ ] Bottom tab **Requirements** is not truncated.

**Theme**

- [ ] The sun/moon button appears only on the dashboard (member, officer, adviser).
- [ ] It is absent from login and from other screen headers.
- [ ] Switching it changes the whole app, and the choice survives an app restart.
- [ ] Profile, More, Settings, and Help show **version 1.4.1**.

**Notes:**

```text

```

---

## 2B. v1.3.0 layout corrections (`Fix 2_IMSSCA.docx`)

Check these after installing **v1.4.1**. Test at 360 dp width if possible.

**Activity history**

- [ ] Titles and names are not truncated; the badge is on the date row, not beside the title.
- [ ] Sign-in/sign-out rows show one name when actor and target are the same.
- [ ] Sign-in rows show **“via mobile app”**, never **“Client: react-native”**.
- [ ] Sign-out rows do not show **“Method: POST”**.
- [ ] Payment-proof rows show **“Proof of payment attached”**, never a file path.
- [ ] Payment rows show **“₱250.00 · GCash”**, not raw metadata keys.
- [ ] Badges show **Session / Payment / Attendance / Member**, never a repeat of the title.
- [ ] Login and logout both use the same icon family (log-in/log-out).

**Attendance records**

- [ ] Stat cards are a 2×2 grid; **Present** is never split into “Presen / t”.
- [ ] Four counts are shown: Present, Late, Absent, **Excused**.
- [ ] The four counts add up to the total in the header.
- [ ] Filter tabs are **All / Present / Late / Absent / Excused**.
- [ ] Excused uses a purple shield icon, not the same clock as Late.
- [ ] Each row shows event → member name → date (`Dec 8 · 9:15 AM · Morning Check-in`) → italic note → status badge.

**Members**

- [ ] Line 1 is the full name + role; line 2 is the School ID; line 3 is **“BS Information Technology · Year 1”**.
- [ ] No stray “· 1” or unlabeled year number.
- [ ] The last member card is fully visible above the **Invite** FAB.
- [ ] Bottom tab reads **Reqs** and is not truncated.

**Global**

- [ ] Screen gutters are 16 pt; cards use 12–16 pt padding; cards are separated by 8–12 pt.
- [ ] Metadata uses the **“ · ”** separator; no “•” appears in metadata.
- [ ] No visible “…” on names, titles, labels, amounts, or badges at 360 dp.
- [ ] Profile, More, Settings, and Help show **version 1.4.1**.

**Notes:**

```text

```

---

## 2C. v1.4.0 fixes (`Fix3_IMSSCA.docx`)

Check these after installing **v1.4.1**.

**Login and theme**

- [ ] The **DEMO ACCOUNTS** card is gone from the login screen.
- [ ] The “IMSCCA Mobile · React Native + Expo · APK build” footer is gone.
- [ ] A sun/moon button appears in the login top bar; tapping it switches light/dark immediately.
- [ ] The chosen theme is still applied after signing in.

**Registration**

- [ ] **Course** opens a picker with the six listed programs (no typing required).
- [ ] **Year** offers 1, 2, 3, 4; **Section** offers A, B, C, D.
- [ ] Both **Password** and **Confirm password** have an eye button that shows/hides the text.
- [ ] Completing the form still creates the account and signs in.

**Activities and date fields**

- [ ] Opening an **activity** and tapping **Register for this event** succeeds; no “Event not found” toast.
- [ ] The registration appears again after leaving and reopening the activity.
- [ ] Cancelling the registration also succeeds.
- [ ] **Start** and **End** on the requirement form show a calendar icon.
- [ ] Tapping the field opens a calendar; previous/next month, day tap, hour/minute steppers all respond.
- [ ] **Set date** writes the chosen value back to the field and saves correctly.

**Notifications**

- [ ] With an officer account, creating an event/activity/fee triggers an alert on a member device.
- [ ] Registering for an event shows an alert to officers/adviser (not to the member who registered).
- [ ] Uploading a receipt alerts officers; verifying/rejecting it alerts the member.
- [ ] Recording a payment or attendance alerts the member.
- [ ] **More → Notifications → Alerts** lists the alerts; **Mark all read** clears the “new” badge.
- [ ] While the app is open, a new alert also appears as a system notification.
- [ ] Background push requires the Expo project id + FCM setup described in `MOBILE_APP.md` §12.3.

**Notes:**

```text

```

---

## 2D. v1.4.1 attendance summary fix

Check these after installing **v1.4.1**.

- [x] Member → **Attendance** opens on the summary card without a cramped row.
- [x] The summary shows four tiles in a **2 × 2 grid**: **Present**, **Late**, **Absent**, **Excused**.
- [x] Each tile label stays on one line; no “Prese/nt” or “Abse/nt” word break.
- [ ] Tapping **Present** or **Late** filters to the **Attended** list.
- [ ] Tapping **Absent** filters to absent-only; tapping **Excused** filters to excused-only. — **Excused verified** 2026-12-14 (correct empty state); Absent tap not completed.
- [x] The four counts add up to the number of attendance records shown under **All**.
- [x] The filter chips read **All · Attended · Absent · Excused** with no slash label.

**Notes:**

```text
2026-12-14 — Xiaomi 2409FPCC4G, Android 16, v1.4.1.
Verified on device: 2 x 2 grid (Present 1, Late 0, Absent 0, Excused 0), one-line labels,
"Attendance rate" caption, chips All/Attended/Absent/Excused, Excused filter -> empty state.
Present/Attended and Absent card taps were not completed because the phone was in use.
```

---

## 3. Member flows

Sign in as `2024-0001` / `Member123!`.

- [ ] **Home:** outstanding balance, next event, recent attendance render.
- [ ] **Events:** upcoming/registered/past filters work; open Leadership Summit.
- [ ] Register for an event → status changes to registered; unregister → returns.
- [ ] **Fees:** billed/paid/balance correct; open Membership Fee.
- [ ] A newly assigned fee (e.g. YMM Membership Fee) appears on **Home → Pending** and **Fees**, and its detail shows **Pay / upload proof**, not “You have not been billed for this fee yet.”
- [ ] **Attendance:** records and attendance rate render.
- [ ] **My QR:** QR code renders; raw code is present.
- [ ] **History:** own audit entries render.
- [ ] **Reminders:** upcoming events and unpaid fees lists render.
- [ ] **Profile:** name, School ID, course, role match the account.
- [ ] **Help & about:** page scrolls and shows the API URL.

**Notes:**

```text

```

---

## 4. Camera receipt upload

Use `2024-0001` → Fees → Membership Fee.

- [ ] “Take photo” opens the camera after permission is granted.
- [ ] “Choose image” opens the photo library.
- [ ] Selected image preview appears.
- [ ] Upload receipt → success toast; receipt appears under “Receipts” with **pending**.
- [ ] Backend row exists (`payment_proofs`) and the image URL opens over HTTP.

**Notes:**

```text

```

---

## 5. Officer / adviser flows

### Receipt review and payment

- [ ] Sign in as `ADV-0001` / `Admin123!`.
- [ ] Transactions → open the member’s obligation → receipt is visible.
- [ ] Verify receipt → status becomes **verified**.
- [ ] Record a payment → balance updates; payment appears in history.

### Member management

- [ ] Members tab lists accounts; search and filters work.
- [ ] Open a member → profile fields load.
- [ ] (Adviser) change a role / edit a member → save succeeds.
- [ ] Invite a member → token is generated; can be shared.

### Requirements and approvals

- [ ] Requirements tab lists events/activities/fees.
- [ ] Create or edit a requirement → appears in the list.
- [ ] Create a **fee** with payers → each payer's member account gets an unpaid obligation (Home → Pending and Fees) without using the separate Transactions page.
- [ ] Open an event → **Registered (N)** lists every member who signed up, whether they registered from the website or the mobile app (same roster, one row per member).
- [ ] More → Notifications → Alerts shows **New event registration — <member> registered for <event>**.
- [ ] Approvals shows pending deletion/void requests.
- [ ] Reports shows collection rate and attendance breakdown.
- [ ] History shows audit entries.

**Notes:**

```text

```

---

## 6. QR check-in (two accounts)

1. On the member phone/session, open **Profile → My QR code** (or **My QR**).
2. On the officer phone/session, sign in as `OFF-0001` / `Officer123!` → **More → QR Scanner**.

- [ ] Camera opens and asks for permission only once.
- [ ] Scanning the member QR verifies the member (name/School ID shown).
- [ ] An active event for today is listed (seed data: General Assembly).
- [ ] Select event + time slot + status **present**.
- [ ] Record attendance → success screen; warnings (if any) are readable.
- [ ] Member’s Attendance screen shows the new record.
- [ ] Scanning the same code again shows the “already recorded” warning.

**Notes:**

```text

```

---

## 7. Local reminders and notifications

- [ ] Open **Reminders**; permission state is shown.
- [ ] Allow notifications when prompted.
- [ ] Tap **Schedule reminders** → count increases; success toast.
- [ ] Tap **Test** → a notification appears in the Android tray.
- [ ] Lock the phone / background the app → scheduled notification still fires.
- [ ] Tap **Clear all** → scheduled count returns to 0.
- [ ] Settings → Notifications shows the same permission/scheduled count.

**Notes:**

```text

```

---

## 8. Offline behavior

- [ ] Load Home, Fees, Attendance while online.
- [ ] Turn Wi-Fi/mobile data off.
- [ ] Navigate back to those screens → cached data renders with the offline/saved-data notice.
- [ ] A write action (payment/QR) shows a clear network error, not a crash.
- [ ] Turn network back on → refresh succeeds; notice disappears.

**Notes:**

```text

```

---

## 9. Visual parity with the web app

Compare against the screenshots in `C:\Users\HP\OneDrive\Pictures\Screenshots\imssca`.

- [ ] Background is dark navy `#111827`, not white/green.
- [ ] Cards are `#1F2937` with `#374151` borders.
- [ ] Primary buttons use `#2E9B63`; accents use `#F45D05`.
- [ ] Login shows the real logo, “Log In”, “School ID”, “Password”, and “Sign Up”.
- [ ] Dashboard header shows the logo + IMSCCA wordmark.
- [ ] Dashboard stat cards match the web colors/labels.
- [ ] Light mode is readable (no dark-on-dark text) on every visited screen.
- [ ] No placeholder “I” logo remains anywhere.

**Notes:**

```text

```

---

## 10. Parse-error diagnosis

Complete only if the APK fails to install.

**Status 2026-12-14: resolved — no parse error.** The same bytes install over USB on Android 16. If it ever reappears, fill this table.

| Check | Value |
| --- | --- |
| Download source | browser / USB / file manager |
| Downloaded bytes | |
| Expected bytes | 56,271,495 |
| Android version | 16 (verified) |
| Phone ABI (`adb shell getprop ro.product.cpu.abi`) | arm64-v8a (verified) |
| `adb install -r` output | `Performing Streamed Install` / `Success` (2026-12-14) |
| Error text shown by Android | none |

Interpretation:

- **File smaller than expected** → truncated download; re-download or copy over USB.
- **`INSTALL_FAILED_OLDER_SDK`** or Android < 7.0 → this Expo/RN build cannot run; do not spend time rebuilding the same stack.
- **`INSTALL_FAILED_INVALID_APK` / parse error with a full-size file** → capture `adb install` output and compare the APK hash; try the USB install path.
- **`INSTALL_FAILED_UPDATE_INCOMPATIBLE`** → an old build signed with a different key is installed; uninstall the old IMSCCA app once, then install the latest APK.

---

## 11. Video evidence checklist

- [ ] 5–10 minutes, clear audio, phone screen visible.
- [ ] Shows the app icon and launch.
- [ ] Shows login as member and as admin (roles).
- [ ] Shows at least five core features.
- [ ] Shows QR check-in end to end.
- [ ] Shows camera receipt upload.
- [ ] Shows local notification.
- [ ] Shows offline cache.
- [ ] Shows dark/light theme toggle.
- [ ] Explains the architecture (React Native → PHP/MySQL) and that it is a real APK, not a PWA.

---

## 12. Result summary

| Area | Status | Evidence/notes |
| --- | --- | --- |
| Install | ✅ | v1.4.1 (versionCode 6) installed over USB on Xiaomi 2409FPCC4G / Android 16 / arm64-v8a on 2026-12-14; `adb install -r` → `Success`; launches with no crash |
| Auth/roles | ⬜ | |
| Theme | ⬜ | |
| Member flows | ⬜ | |
| Receipt upload | ⬜ | |
| Officer/adviser flows | ⬜ | |
| QR check-in | ⬜ | |
| Notifications | ⬜ | |
| Offline | ⬜ | |
| Visual parity | ⬜ | |

**Overall:** _install + launch verified on the physical phone (2026-12-14); the remaining areas still need to be run and marked._
