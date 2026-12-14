# IMSCCA — Video Presentation Guide

A practical, shot-by-shot plan for the required **5–10 minute** video. It matches the rubric evidence list in `MOBILE_TESTING.md` §11 and the outline in `MOBILE_APP.md` §10, but expands them into a script you can actually read while recording.

> **Rule of thumb:** the video is evidence, not a sales pitch. Every claim should be shown on screen within a few seconds of being said. If a feature is not shown, do not claim it.

---

## 1. What the video must prove

| Requirement | Evidence to capture | Where in the script |
| --- | --- | --- |
| It is a real native APK, not a PWA | Installed app icon, app launch, About screen showing 1.4.0 | §6.1, §6.10 |
| At least five core web features exist on mobile | Auth/roles, events, fees/receipts, attendance, members/requirements, reports | §6.3–§6.7 |
| At least two mobile-specific features | QR scanner, camera receipt upload, reminders/alerts, offline cache | §6.4, §6.7, §6.8 |
| Same backend, no duplicated logic | Architecture slide + a data change visible in both roles | §6.2, §6.7 |
| Testing was done | Typecheck/bundle output, endpoint results, device checklist | §6.9 |
| Roles work | Member sign-in and adviser sign-in back to back | §6.3, §6.5 |

---

## 2. Before you record

### 2.1 One day before

- [ ] Install **v1.4.0** on the phone and finish `MOBILE_TESTING.md`. Do not record an app you have not verified.
- [ ] Charge the phone and free at least 4 GB of storage.
- [ ] Prepare a second device (another phone, tablet, or laptop) for the QR check-in shot — a phone cannot scan its own screen.
- [ ] Decide the presenter: one voice is easier than switching speakers mid-flow. If the rubric requires all members, give each person one segment and rehearse the hand-offs.
- [ ] Write the names, course, section, and adviser exactly as they should appear on the title card.

### 2.2 One hour before

```powershell
# 1. Backend up (Apache + MySQL + deployed PHP)
cd C:\IMMSCA_Mb
powershell -ExecutionPolicy Bypass -File scripts\start-backend.ps1

# 2. Confirm the LAN address the phone will use
ipconfig | Select-String "IPv4"

# 3. Confirm the phone is on the same Wi-Fi and can reach the API
curl.exe -sI http://192.168.1.46/imscca.html
```

- [ ] Phone and PC on the **same Wi-Fi** (not guest/isolated).
- [ ] App **Server settings** points at the current LAN IP; **Test** returns success.
- [ ] Demo data is in a known state: `scripts\start-backend.ps1 -Seed` **only if** you are happy to reset.
- [ ] Sign in once as member and once as adviser to warm the cache; then sign out.

### 2.3 Data to prepare (so nothing is empty on camera)

| Shot | Prepare |
| --- | --- |
| Member dashboard | Member `2024-0001` has a balance and a next event |
| Event registration | Leadership Summit is upcoming and unregistered |
| Receipt upload | Membership Fee is unpaid; a receipt photo is already in the gallery (plus one to "take" live) |
| Receipt review | At least one **pending** proof exists for the adviser account |
| QR check-in | General Assembly is dated **today** with an open time slot |
| Alerts | One unread alert waiting for the member |
| Reports | At least two payments and some attendance rows exist |

### 2.4 Phone and recorder settings

- [ ] **Do Not Disturb** on; disable message previews — a personal notification in frame is distracting.
- [ ] Screen recorder at 1080p, 30 or 60 fps; microphone on.
- [ ] Orientation lock **portrait**.
- [ ] Brightness ~70 %, dark mode as the app default.
- [ ] Clean home screen; no unrelated apps visible.
- [ ] Hide personal data: your real name, messages, email, other accounts.
- [ ] Close background apps so animations stay smooth.

---

## 3. Timing plan

| # | Segment | Time | Running total |
| --- | --- | --- | --- |
| 1 | Title, team, project name | 0:00–0:40 | 0:40 |
| 2 | Problem and objectives | 0:40–1:30 | 1:30 |
| 3 | What was built + architecture | 1:30–2:30 | 2:30 |
| 4 | Install and launch proof | 2:30–3:00 | 3:00 |
| 5 | Member flow: dashboard → events → fees | 3:00–4:30 | 4:30 |
| 6 | Attendance and My QR | 4:30–5:15 | 5:15 |
| 7 | Officer flow: members, requirements, money | 5:15–6:45 | 6:45 |
| 8 | QR check-in end to end | 6:45–7:30 | 7:30 |
| 9 | Alerts, offline, theme | 7:30–8:10 | 8:10 |
| 10 | Testing evidence and conclusion | 8:10–9:30 | 9:30 |

Aim to land between **8:30 and 9:30**. Anything under 5:00 risks missing rubric items; anything over 10:00 is usually penalized.

---

## 4. Recording method that works

Three patterns, in order of quality:

1. **Two devices, one take (best).** Phone A records the presenter's voice and the second phone; a screen recorder captures Phone B. Cut between them.
2. **Voice-over after recording (most reliable).** Record silent screen captures first, then narrate while watching the playback. Your narration stays calm and the taps line up.
3. **Single take with live narration (riskier).** Fine if you rehearse twice, but one fumbled tap usually means starting over.

Use pattern 2 unless you are comfortable live. Record each segment as a separate file (`01-intro.mp4`, `02-member.mp4`, …) so a mistake only costs one segment.

---

## 5. Full narration script

Read at a normal pace (about 140 words per minute). `[ACTION]` lines are what you do on screen; they are not spoken.

### 5.1 — Title and team (0:00–0:40)

**On screen:** title card with project name, course/section, adviser, team names, date. Then cut to the phone home screen.

> "Good day. We are «names», from «course and section». Our project is IMSCCA — the Integrated Member Services and Club Coordination Application. It has two parts: the existing web system used by the organization's officers, and this native Android application, version 1.4.0, which members and officers use on their phones. Today we will show what the app does, how it connects to the same database as the web system, and the testing we performed."

### 5.2 — Problem and objectives (0:40–1:30)

**On screen:** a short slide or a split screen of the web app's members page and a chat thread/paper list (or just the slide).

> "The organization's work is repetitive and easy to lose track of: inviting members, announcing events, collecting fees, checking receipts, and recording attendance. When these live in group chats and spreadsheets, receipts go missing, attendance is disputed, and reports have to be rebuilt by hand.
>
> Our objective was to put those same processes on a phone without building a second system. Members should be able to check their balance, register for events, upload a receipt, and show a QR code. Officers should be able to scan that code, verify receipts, and record payments on the spot. The adviser should keep the approval and audit trail. The important constraint: **the mobile app must use the same PHP and MySQL backend as the web app**, so there is only one set of records."

### 5.3 — What was built and how it fits together (1:30–2:30)

**On screen:** architecture diagram (from `PROJECT_DOCUMENTATION.md` §3.1), then a quick glance at the web dashboard.

> "Here is the architecture. On top, two clients: the React web app, and the React Native app built with Expo SDK 58. Both talk to the same PHP 8.2 endpoints on Apache, and those endpoints read and write one MariaDB database.
>
> The mobile app does not contain its own business rules. Instead, signing in on the phone calls a mobile login endpoint that issues a bearer token. On every request, the token is validated and converted into the same session the web endpoints already expect. So the existing role and club checks still run — the phone cannot bypass them.
>
> We also added four tables: one for tokens, one for payment proofs, one for the in-app alert feed, and one for push tokens. The rest of the schema is unchanged."

### 5.4 — Install and launch proof (2:30–3:00)

**On screen:** Files app showing `IMSCCA-mobile-v1.4.0.apk`, the size, then launch. Show About screen with version.

> "This is the installed release, IMSCCA version 1.4.0, package com dot imscca dot mobile. It is a signed APK built locally with Gradle — not a web wrapper and not a PWA. The file is about 53.7 megabytes and supports both common ARM architectures. Opening it shows the splash screen and the login page."

**Do not skip this segment.** It is the only direct proof of the "real APK" requirement.

### 5.5 — Member flow (3:00–4:30)

**On screen:** sign in as `2024-0001`, dashboard, events, register, fees, upload.

> "Let's sign in as a member. The dashboard shows my outstanding balance, my payment progress, upcoming events, and my attendance rate. These cards match the web dashboard and are tappable.
>
> Under Events, I can filter upcoming, registered, and past events. I'll open the Leadership Summit and register. The status changes immediately — and that change is written to the same database the officers see.
>
> Under Fees, this is my Membership Fee with the amount paid and the remaining balance. I can attach a receipt straight from the camera or pick one from the gallery. I'll upload this photo with an optional note. The receipt now appears with a pending status, waiting for an officer to verify it. This is one of our mobile-specific features: camera capture on the device."

### 5.6 — Attendance and My QR (4:30–5:15)

**On screen:** Attendance tab, then Profile → My QR.

> "The Attendance tab shows my record: how many events I attended, was late for, missed, or was excused from, with the rate computed from those counts.
>
> This is my personal QR code. It encodes my membership, and it can be regenerated if it is ever shared by mistake. Officers scan it at the venue, which is faster and more accurate than a paper sign-in sheet."

### 5.7 — Officer flow (5:15–6:45)

**On screen:** sign out, sign in as `ADV-0001`; dashboard, Members, Reqs, Money, verify receipt, record payment.

> "Now the officer side. Signing in as an adviser shows a different dashboard: total members, transactions, pending items, and attendance — again, the same figures as the web app.
>
> Under Members I can search the directory, open a profile, and invite a new member. Under Reqs I can create an event, an activity, or a fee. Notice the date fields: tapping opens a calendar with month navigation and time selection, which avoids typing errors.
>
> Under Money I can see each member's obligation. Here is the receipt I uploaded a moment ago. I verify it, and the member is notified of the decision. I can also record a payment directly — the balance updates, the payment appears in the history, and the member receives an alert."

**Emphasize:** the member's upload and the officer's verification are the *same record* seen from two roles. That is the integration proof.

### 5.8 — QR check-in end to end (6:45–7:30)

**On screen:** two devices side by side — member's My QR, officer's More → QR Scanner.

> "Now the full check-in. On the member's device, I open My QR. On the officer's device, I open the QR Scanner. The camera identifies the member — name and school ID appear. I choose today's General Assembly, the check-in slot, and the status present. Recording succeeds, and scanning the same code again warns that attendance is already recorded instead of creating a duplicate.
>
> Back on the member's phone, the Attendance tab now shows that record. This is our second mobile-specific feature, and it replaces the manual sign-in sheet."

### 5.9 — Alerts, offline mode, and theme (7:30–8:10)

**On screen:** More → Notifications → Alerts; toggle Wi-Fi off and revisit a screen; toggle theme.

> "Updates arrive in two ways. The app keeps an alert feed — here, the receipt decision and the attendance record — with an unread badge and mark-all-read. While the app is open, new alerts also appear as system notifications.
>
> If the connection drops, read screens keep working from the last saved response, with an offline notice, so members can still see their balance at a venue with weak signal. Writes, like payments or check-in, require a connection and say so clearly.
>
> Finally, the theme. One button on the dashboard switches the whole app between dark and light, and the choice is remembered after the app restarts."

### 5.10 — Testing and conclusion (8:10–9:30)

**On screen:** terminal output for typecheck, bundle, build, and `aapt`/`apksigner`; then the filled `MOBILE_TESTING.md` result table or the About screen.

> "For testing, we ran four levels. First, static checking: TypeScript reports zero errors. Second, the production Android bundle exports successfully. Third, we tested the endpoints directly over the local network — login, requirements, payments, receipt upload and review, QR verification, and attendance — and all passed. Fourth, we installed the signed APK on a physical Android phone and worked through the device checklist: install, roles, events, receipt upload, QR check-in, alerts, offline mode, and theme.
>
> The hard parts were not the screens. They were authenticating React Native against PHP sessions, keeping one set of business rules, and building a signed APK on Windows, where long paths break the native build. Each is documented with its fix.
>
> What we would do next: enable background push with FCM credentials, move the backend to HTTPS, and add an offline queue for payments.
>
> To summarize: IMSCCA gives the organization one system, two clients, and one database — the web app for administration, and this native Android app for members and officers in the field. Thank you."

---

## 6. If your limit is exactly 5 minutes

Cut in this order, but keep at least one shot from every rubric area:

| Keep | Time |
| --- | --- |
| Title + problem (compressed to 30 s) | 0:30 |
| Architecture in one sentence | 0:20 |
| Install + launch + About | 0:20 |
| Member: dashboard, register, receipt upload | 1:00 |
| Attendance + My QR | 0:30 |
| Officer: verify receipt + record payment | 0:50 |
| QR check-in | 0:50 |
| Alerts + offline + theme (fast cuts) | 0:40 |
| Testing and conclusion | 0:40 |
| **Total** | **5:40** |

Drop: the web-app tour, the full requirements editor, reports in detail, and the future-work list (put them on a slide instead).

---

## 7. Shots you must not miss

- [ ] App icon and splash (proves a real install)
- [ ] About/version screen showing **1.4.0**
- [ ] Member login → dashboard with real numbers
- [ ] Event registration state change
- [ ] Receipt photo → pending proof
- [ ] Adviser verifying that same proof
- [ ] QR scan → member identified → attendance recorded
- [ ] Member's attendance showing the new record
- [ ] One alert in the feed
- [ ] Offline notice with cached data
- [ ] Theme toggle
- [ ] Terminal: `tsc`, `expo export`, `BUILD SUCCESSFUL`

---

## 8. Common mistakes to avoid

| Mistake | Why it hurts | Fix |
| --- | --- | --- |
| Recording against an empty database | Screens look broken | Seed or prepare data first |
| Showing the old v1.0.0 build | Wrong UI, wrong version | Check About shows 1.4.0 before recording |
| Reading a script robotically | Hard to follow | Rehearse twice, then speak from bullet cues |
| Silent screen capture | No explanation of what is happening | Always narrate or add captions |
| Long dead time while loading | Viewer loses attention | Cut waits; keep the result |
| Showing personal notifications | Looks unprofessional | Do Not Disturb; hide previews |
| Claiming background push works | It needs FCM credentials | Say "foreground alerts and the feed work; background push needs FCM" |
| Claiming device tests you did not run | Contradicts `MOBILE_TESTING.md` | Only claim checked rows |
| Vertical phone footage in a horizontal video | Wasted frame | Record portrait app inside a portrait frame or scale it up on a dark background |
| Over 10 minutes | Usually penalized | Follow the timing plan |

---

## 9. Editing and export

- Resolution 1080p, 16:9 or 9:16 consistently; 30 fps is enough.
- Add lower-third labels: "Member view", "Officer view", "QR check-in".
- Zoom 1.2–1.5× on small text (badges, balances) so it stays readable on a projector.
- Keep segments under 60 seconds; cut loading spinners.
- Normalize audio to about −16 LUFS; remove background hiss.
- Add captions/subtitles if the platform supports them — they also protect you if the room is noisy.
- Filename: `IMSCCA-video-«LastName»-«Section»-v1.4.0.mp4`.
- Export H.264 MP4, then play it once end to end before submitting.

---

## 10. Submission checklist

- [ ] Duration between 5:00 and 10:00.
- [ ] Audio intelligible on phone speakers.
- [ ] All rubric features visible at least once.
- [ ] Version 1.4.0 visible.
- [ ] Architecture explained in plain language.
- [ ] Testing evidence shown, not just described.
- [ ] Names/course/section correct on the title card.
- [ ] File uploaded to the required drive/link with view access enabled.
- [ ] Backup copy kept locally.

---

## 11. Printable cue card

```text
IMSCCA VIDEO — CUE CARD

INTRO (40s)
  names · course/section · what IMSCCA is · v1.4.0 APK

PROBLEM (50s)
  chats + spreadsheets → lost receipts, disputed attendance
  goal: same backend, phone client, no duplicate rules

ARCHITECTURE (60s)
  React web + RN/Expo APK → PHP 8.2 → MariaDB
  bearer token → session bridge → existing role checks
  new tables: tokens, proofs, alerts, push tokens

INSTALL (30s)
  APK 53.7 MB · package com.imscca.mobile · About = 1.4.0

MEMBER (90s)
  login 2024-0001 · dashboard cards · register Leadership Summit
  fee → camera receipt → pending

ATTENDANCE + QR (45s)
  2x2 counts + rate · My QR

OFFICER (90s)
  login ADV-0001 · dashboard · members · Reqs calendar
  Money → verify same receipt → record payment

QR CHECK-IN (45s)
  member QR + officer scanner · event + slot + present
  duplicate warns · member sees record

EXTRAS (40s)
  alerts feed · offline banner · theme toggle remembered

TESTING + CLOSE (80s)
  tsc 0 errors · export ok · endpoints pass · device checklist
  challenges: sessions, long paths, build signing
  next: FCM push, HTTPS, offline queue
  thank you
```
