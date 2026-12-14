# IMSCCA — Video Presentation Plan (plain-language version)

Matches the official brief item by item, in **plain words** a classmate or panel can follow. Target length **9 minutes** (safe inside the 5–10 minute limit), with a 5-minute cut at the end.

> The first draft of this guide was too technical: it explained tokens, APK internals and build tooling for about a third of the runtime. This version keeps the required proof but says it the way you would explain it to a friend. Keep the technical details for the Q&A section near the end.

---

## 1. The brief, mapped to the video

| Required in the video | Segment | Time |
| --- | --- | --- |
| Introduction of the project **and group members** | 1 | 0:00–0:40 |
| Overview **and demonstration of the existing web application** | 2 | 0:40–2:10 |
| **Purpose** of developing the mobile application | 3 | 2:10–2:45 |
| Mobile interface + **at least five adapted core features** | 4 | 2:45–4:45 |
| **At least two mobile-specific features** | 5 | 4:45–5:45 |
| How the app **connects/integrates**, with data sharing or sync shown | 6 | 5:45–6:45 |
| **Platform, tools and technologies** used | 7 | 6:45–7:30 |
| **Testing, challenges and solutions** | 8 | 7:30–8:30 |
| **Conclusion and future improvements** | 9 | 8:30–9:15 |

Your five adapted core features (pick exactly these five and name them on screen):

1. Sign-in with roles (member vs. officer/adviser)
2. Dashboard with live totals
3. Events and registration
4. Fees and payments
5. Attendance records

Your two mobile-specific features (show both, mention the extras in one line):

1. **Camera QR check-in** (officer scans the member's phone)
2. **Camera receipt upload** (member photographs a receipt)
   Extras if time allows: offline saved data, phone reminders/alerts, dark/light theme.

---

## 2. Before you record

### 2.1 Start everything (10 minutes before)

```powershell
# 1. Backend (Apache + MySQL + PHP files)
cd C:\IMMSCA_Mb
powershell -ExecutionPolicy Bypass -File scripts\start-backend.ps1

# 2. Website (leave this terminal open)
npm run dev:http          # http://localhost:5173

# 3. Check the phone is visible
C:\Android\Sdk\platform-tools\adb.exe devices
```

- [ ] Website opens at `http://localhost:5173` and you can sign in as `ADV-0001`.
- [ ] Phone app opens and can sign in as `2024-0001`.
- [ ] **If the phone says "Network unavailable"** (common on school Wi-Fi): run `powershell -ExecutionPolicy Bypass -File scripts\usb-reverse.ps1`, set the app's API base URL to `http://localhost/my-app-server`, then reconnect the phone by USB. Do this **before** recording and do not open the Server settings screen on camera.
- [ ] Phone and PC on the same network (or USB reverse working).

### 2.2 Prepare the data so no screen is empty

| Shot | What must exist |
| --- | --- |
| Web demo | At least 6 members, 2 events, 2 fees, some payments, some attendance |
| Event registration | Leadership Summit still upcoming and not yet registered by `2024-0001` |
| Receipt upload | Membership Fee unpaid; one receipt photo in the phone gallery |
| Receipt review | One **pending** proof visible to the adviser |
| QR check-in | General Assembly dated **today**, with an open time slot |
| Integration shots | Web account open in a second tab, already signed in, ready to refresh |

If the data is messy, reset it once: `scripts\start-backend.ps1 -Seed` (this wipes and rebuilds the demo data).

### 2.3 Recording setup

- [ ] Phone: **Do Not Disturb** on, notification previews hidden, portrait lock, brightness ~70 %.
- [ ] PC: clean browser window, bookmarks bar hidden, zoom **110–125 %** so text is readable in the video.
- [ ] Screen recorder at 1080p; microphone close to the speaker.
- [ ] Record each segment as its own clip (`01-intro`, `02-web`, …) so a mistake costs one segment, not the whole take.
- [ ] Hide personal data: messages, email, other accounts, file paths with your name.

---

## 3. Slide deck (10 slides)

Simple white/dark slides, large text, one idea each. The app is the star; slides only frame it.

### 3.1 Ready-made slide images

Six of the narrative slides are already rendered in [`presentation-slides/`](presentation-slides/) (1600 × 900, same navy/green/orange style as the group's deck):

| Image | Use it for |
| --- | --- |
| `01-cover.png` | Title: project name, group members, course/section |
| `02-project-overview.png` | The two parts: website + Android app |
| `03-why-mobile-app.png` | Purpose of the mobile app |
| `04-platform-tools-technologies.png` | Platform, tools, technologies |
| `05-testing-challenges-solutions.png` | Testing, challenges, solutions |
| `06-conclusion-future.png` | Conclusion and future improvements |

Insert them full-slide in PowerPoint/Google Slides. The remaining beats (problem, features, integration) are covered by the live app and website demo, so they do not need a slide.

### 3.2 Slide outline

| # | Title | Text to put on the slide |
| --- | --- | --- |
| 1 | IMSCCA | Project name · «group members» · «course/section» · «adviser» · date |
| 2 | The problem | Paper lists, group chats, receipt screenshots · lost records · slow reports |
| 3 | Our solution | One website + one Android app · one database · members and officers |
| 4 | Who uses it | Member · Officer · President · Adviser (one line each) |
| 5 | The mobile app | Five core features + camera, reminders, offline |
| 6 | Two phone-only features | QR check-in · receipt photo (plus offline + alerts) |
| 7 | How it connects | Phone and website save to the same database |
| 8 | Tools we used | Expo/React Native · PHP · MySQL · Android Studio · VS Code |
| 9 | Testing | Code check · build · server tests · real-phone checklist |
| 10 | Conclusion | One system, two ways to use it · next: offline saving, closed-app push, HTTPS |

No slide needs more than six short lines. Do not paste code or terminal output on slides — show those on the computer itself.

---

## 4. Full script (plain words)

`[SHOW]` = what is on screen. `[SAY]` = what you say. Pause while things load; do not narrate a spinner.

### 1 — Introduction (0:00–0:40)

`[SHOW]` Slide 1, then cut to the phone home screen.

`[SAY]`
> "Good day. We are «name», «name», and «name», from «course and section». Our project is IMSCCA — a club management system for our organization.
>
> It has two parts: a **website** used by the officers for the office work, and an **Android app** for members and officers who are on the go. In this video we will show the website, show the app, and explain how they work together. We will also cover the tools we used, what we tested, what problems we hit, and what we would improve."

### 2 — The existing web application (0:40–2:10)

`[SHOW]` Slide 2 quickly, then the website at `http://localhost:5173`. Sign in as `ADV-0001` on camera.

`[SAY]`
> "First, the website. This is the original system the organization uses. I'll sign in as the adviser.
>
> The dashboard gives the officers the current picture: how many members there are, how much has been collected, what is still pending, and the attendance rate.
>
> Under **Members**, the adviser can search the directory, open a profile, invite a new member, and assign roles.
>
> Under **Requirements**, the officers create events, activities, and fees. These are the things members have to complete.
>
> Under **Transactions**, the system keeps each member's balance, and officers record payments here.
>
> **Attendance** shows who came to each event, and **Reports** turns all of it into collection and attendance figures without manual counting.
>
> Everything you see is stored in one database. That is the important part for the next half of the video."

Keep the web tour to about five screens, roughly 10 seconds each. Do not open every page.

### 3 — Why we built the mobile app (2:10–2:45)

`[SHOW]` Slide 5, then the phone.

`[SAY]`
> "The website works, but the work does not only happen at a desk. Members want to check their balance or register for an event from their phone. Officers need to check attendance at the door, and they cannot bring a laptop to every venue.
>
> So we built a mobile version with the same features, plus things only a phone can do: scan a QR code with the camera, photograph a receipt, and keep working when the signal is weak. Our goal was simple — **the phone should not be a separate system**. It should be another way into the same records."

### 4 — The mobile app: five core features (2:45–4:45)

`[SHOW]` Phone. Sign in as `2024-0001` / `Member123!`.

`[SAY]`
> "This is the app on a real Android phone. I'll sign in as a member.
>
> **One — sign-in and roles.** Members and officers use the same login screen, but they see different screens. A member gets Home, Events, Fees, Attendance, and Profile. An officer gets the management tabs instead.
>
> **Two — the dashboard.** This is my balance, how much I have paid, my upcoming events, and my attendance rate. The cards also open their pages, so I can go straight to the details.
>
> **Three — events and registration.** I can filter upcoming, registered, and past events. I'll open the Leadership Summit and register. The status changes immediately, and the officers can already see it on the website.
>
> **Four — fees and payments.** This is my membership fee, with the amount paid and what is still owed, plus my payment history.
>
> **Five — attendance.** Here are my records: how many events I attended, was late for, missed, or was excused from, and my attendance rate."

Note: the **receipt upload** belongs to the next segment so it is not counted twice.

### 5 — Two phone-only features (4:45–5:45)

`[SHOW]` Back to Fees → Membership Fee → Take photo → Upload. Then later, the QR scanner (segment 6 uses it live).

`[SAY]`
> "Now the features that only make sense on a phone.
>
> **First, the camera receipt.** Instead of sending a screenshot in a group chat, I can photograph the receipt right here, add a short note if I want, and upload it. It appears as **pending**, waiting for an officer to check it. Because the photo is attached to my fee record, it cannot get lost in a chat.
>
> **Second, the QR code.** This is my personal code, on my profile. At an event, the officer scans it with the app's camera instead of asking me to sign a paper sheet. I'll show that from the officer's side in a moment.
>
> The app also saves the last loaded information, so if the signal drops I can still see my balance, and it can remind me about events and unpaid fees."

### 6 — Integration: same records, two devices (5:45–6:45)

`[SHOW]` Two devices side by side. Phone: member's event registration or receipt. PC: the web app open on **Requirements → Edit Leadership Summit → Attendees** (or the mobile officer's event details → **Registered (N)**). Refresh the page so the change appears.

`[SAY]`
> "This is the part we want to show clearly: the app and the website are not two systems.
>
> A while ago I registered for the Leadership Summit on the phone. Here on the website, without doing anything else, the officer's **Attendees** list already shows my name. That is the same record, read from the same database. The mobile officer sees the same name under **Registered**, and the alert feed says “New event registration” — there is no web list and mobile list to reconcile.
>
> It works in the other direction too. If the officer records a payment on the website, my phone shows the new balance and payment history the next time I open Fees.
>
> Receipts, attendance, and alerts work the same way: the phone sends the data to the same server the website uses, and both sides see the result. There is no copying, no importing, and no second list to keep updated."

**Alternative if you have only one device:** record the phone registration, then switch to the PC and refresh; that single direction is enough, but say that it works both ways.

### 7 — Platform, tools, and technologies (6:45–7:30)

`[SHOW]` Slide 8, then the phone and website side by side.

`[SAY]`
> "For the build:
>
> The mobile app was written in **TypeScript** using **React Native** with **Expo**, in **Visual Studio Code**. We used Expo because it gives us the camera, notifications, and the Android build from one project.
>
> The website is **React** with **Vite** and **Tailwind**.
>
> The server is **PHP 8.2** running on **Apache** through **XAMPP**, and the database is **MySQL/MariaDB**.
>
> For Android we used the **Android Studio SDK** and **Gradle** to produce a signed APK, and **adb** to install it on the phone over USB. The app is installed as a normal Android app — it is not a website opened in a browser."

### 8 — Testing, challenges, and solutions (7:30–8:30)

`[SHOW]` Slide 9, then the terminal output (code check and successful build) and the phone's About screen showing 1.4.1.

`[SAY]`
> "For testing we did four things. We checked the code for errors — none. We built the final app package — successful. We tested the server directly: signing in, registering, payments, receipts, QR, and attendance — all worked. And we installed the app on a real Android phone and tested the main flows.
>
> We also hit real problems. First, the phone could not reach the computer over the school Wi-Fi, because the network blocks device-to-device connections. We solved it by forwarding the connection over the USB cable.
>
> Second, the website login did not carry over to the app. We solved it by giving the app a secure login pass from the server, so the server still checks every request.
>
> Third, building the Android file on Windows failed because of long folder paths. We solved it by building from a short folder path.
>
> And after each review, we fixed the layout issues our adviser marked — cut-off text, icons that were hard to see, and duplicate buttons."

### 9 — Conclusion and future improvements (8:30–9:15)

`[SHOW]` Slide 10, then the member dashboard.

`[SAY]`
> "To summarize: IMSCCA gives the organization **one system, one database, and two ways to use it** — the website for office work, and the Android app for members and officers in the field.
>
> For the future, we would like to add: saving a payment while offline and sending it when the signal returns; notifications even when the app is fully closed; a secure HTTPS connection for production; and publishing the app through the Play Store so members can install it without a cable.
>
> Thank you for watching."

---

## 5. If you only have 5 minutes

| Segment | Time |
| --- | --- |
| Intro + problem (one slide) | 0:30 |
| Web demo: dashboard + transactions only | 0:35 |
| Purpose of the app | 0:20 |
| Mobile: login, dashboard, register, fee | 1:10 |
| Mobile-only: receipt photo + QR scan | 0:50 |
| Integration: refresh the web list | 0:30 |
| Tools (one sentence each) | 0:25 |
| Testing + one challenge | 0:30 |
| Conclusion + future | 0:30 |
| **Total** | **5:20** |

Drop: the Members page tour, Requirements editor, Reports, offline demo, and the theme toggle. Put them on a slide instead.

---

## 6. Checklist of shots you must not miss

- [ ] Group members' names and faces (or names on the title slide) — required by the brief.
- [ ] Website: sign-in + dashboard + at least three working pages.
- [ ] Website: transactions or registrations list visible.
- [ ] Phone: app icon, launch, version 1.4.1.
- [ ] Phone: member login and member dashboard.
- [ ] Phone: event registration changing state.
- [ ] Phone: fee balance and payment history.
- [ ] Phone: attendance record.
- [ ] Phone: receipt photo uploaded → pending.
- [ ] Phone: QR code shown.
- [ ] Officer: QR scanned → member identified → attendance recorded.
- [ ] Same record visible on the website (refresh on camera).
- [ ] Tools slide.
- [ ] Testing evidence: code check + successful build.
- [ ] Conclusion slide.

---

## 7. If the panel asks (plain answers)

| Question | Answer |
| --- | --- |
| Is this a real app or a website inside an app? | A real Android app, installed from an APK. It uses the phone camera, notifications, and local storage, and parts of it work offline. |
| Where is the data stored? | In one MySQL database on the server. The website and the phone both read and write that same database. |
| How does the phone know who is signed in? | The server gives the app a secure login pass when the member signs in. The app sends it with every request, and the server still checks the role each time. |
| What happens without internet? | Screens that were already opened show the last saved information with an offline notice. Sending a payment or a check-in needs a connection and says so. |
| Can someone fake attendance? | The QR belongs to one member, an officer must scan and confirm it, duplicates are refused, and the adviser can correct records with a reason that is saved in the history. |
| How do you know it works? | Code check with zero errors, a successful release build, direct server tests, and a checklist run on a real Android phone. |
| Why is the file about 54 MB? | It includes the camera and notification libraries and support for two common phone processor types, so it runs on more devices. |
| Why not on the Play Store? | It is a school deliverable, so we built and signed it ourselves. The same build could be uploaded to Play later. |
| Why is it not on iPhone? | The project scope was Android. The code is cross-platform, but iOS needs a Mac and a separate build. |

---

## 8. Recording and export

- Record silent screen clips first, then add the voice-over while watching them — it is far easier to sound calm and keep the taps in sync.
- Or record live if you have rehearsed twice. Keep each segment under 60 seconds.
- Add small labels: "Website", "Member app", "Officer app", "Same data".
- Zoom 1.2–1.5× when showing small text such as balances and badges.
- Cut loading waits; keep the result on screen for a beat so it can be read.
- 1080p, H.264 MP4, 30 fps. Normalize the voice so it is clear on phone speakers.
- Filename: `IMSCCA-video-«Section»-«LastName».mp4`.
- Play the final file start to finish before submitting, and keep a backup copy.

---

## 9. Printable cue card

```text
IMSCCA VIDEO — CUE CARD  (target 9:00)

1  INTRO (0:40)
   names · course/section · project = website + Android app

2  WEB APP (1:30)
   sign in ADV-0001 · dashboard · members · requirements
   transactions · attendance · reports
   "one database"

3  WHY MOBILE (0:35)
   members on phones · officers at the venue · camera · weak signal
   "not a separate system"

4  MOBILE — 5 CORE (2:00)
   2024-0001 · roles · dashboard · register Leadership Summit
   fee + balance + history · attendance 2x2 + rate

5  MOBILE-ONLY (1:00)
   photograph receipt -> pending · My QR
   (+ offline saved data, reminders)

6  INTEGRATION (1:00)
   refresh web registrations -> member appears
   officer records payment -> phone balance updates
   "same record, same database"

7  TOOLS (0:45)
   React Native + Expo + TypeScript (VS Code)
   React + Vite + Tailwind (website)
   PHP 8.2 + Apache + MySQL (XAMPP)
   Android SDK + Gradle + adb -> signed APK

8  TESTING + CHALLENGES (1:00)
   code check 0 errors · build ok · server tests · real phone
   Wi-Fi isolation -> USB forwarding
   login transfer -> secure pass
   long paths -> short folder

9  CLOSE (0:45)
   4 features shown + 2 phone-only + sync
   future: offline saving · closed-app push · HTTPS · Play Store
   thank you
```
