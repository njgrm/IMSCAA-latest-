# IMSCCA — Project Documentation

### Integrated Management System for Campus Club Affairs: An Existing Web-Based Application with a Mobile Version

| Field | Details |
| --- | --- |
| **Institution** | Carlos Hilado Memorial State University — Alijis Campus, Bacolod City |
| **College** | College of Computer Studies |
| **Course** | ITEAPV — Application Development and Emerging Technologies |
| **Instructor** | Mr. Dexter Hormigoso |
| **Project title** | IMSCCA — Integrated Management System for Campus Club Affairs |
| **Prepared by** | Curio, Josh Nathan I. · Gilera, Rowena G. · Gromea, Nehje John S. |
| **Document version** | 3.0 |
| **Software covered** | Web application (current) and Android application 1.4.1 |
| **Date** | December 15, 2026 |

> **About this document.** IMSCCA started as a web application for managing a campus club. For this project, the group preserved that system and added a mobile version that uses the same records. This document describes the project, the existing web application, the new mobile application, the technologies used, how the two connect, the screens of both systems, and the results of testing.
>
> The documentation follows the required outline: project description, existing web application, mobile app features, technologies used, screenshots, integration process, and testing results.

---

## Documentation map

| Required content | Where it is |
| --- | --- |
| Project description and existing web application | Chapters I and II |
| Mobile application features | Chapter III |
| Technologies used | Chapter III, last section |
| System architecture and integration process | Chapter IV |
| Screenshots and supporting evidence | Chapter V |
| Testing procedures and results | Chapter VI |
| Conclusion and recommendations | Chapter VII |

---

## Table of contents

- [Chapter I — Introduction](#chapter-i--introduction)
- [Chapter II — The Existing Web Application](#chapter-ii--the-existing-web-application)
- [Chapter III — The Mobile Application](#chapter-iii--the-mobile-application)
- [Chapter IV — System Architecture and Integration](#chapter-iv--system-architecture-and-integration)
- [Chapter V — Screenshots](#chapter-v--screenshots)
- [Chapter VI — Testing Procedures and Results](#chapter-vi--testing-procedures-and-results)
- [Chapter VII — Conclusion and Recommendations](#chapter-vii--conclusion-and-recommendations)
- [References](#references)
- [Member's Information](#members-information)

---

## Chapter I — Introduction

### Background of the Study

Campus clubs run on many small, repeated tasks: keeping a member list, announcing activities, collecting fees, checking who attended, and reporting to an adviser. When these tasks are done on paper, in chat threads, and in spreadsheets, records get lost, duplicated, or disputed.

IMSCCA was built to replace that manual work with one web application backed by a single database. It manages membership, requirements (events, activities, and fees), payments, attendance with QR codes, approvals, reports, and a history of every important action.

This project continues that system. Instead of starting over, the group checked the web application, improved the parts that needed work, and added a mobile version so members and officers can use the same records on a phone.

### Statement of the Problem

Managing a campus club manually makes it hard to keep accurate and trustworthy records. Member information, event requirements, fee collections, and attendance are often scattered across paper forms, chat messages, and separate spreadsheets. This causes the following problems:

- Officers cannot quickly tell who is registered for an event, who has paid, and who still owes a balance.
- Attendance checking by roll call or signature sheet is slow and open to proxy signing.
- Changes such as deleting a record, correcting an amount, or voiding a payment leave no reliable trail.
- The adviser has no simple way to review and approve sensitive requests, and reports must be compiled by hand.
- Members must ask an officer for information that should be available to them directly.

The web application addresses most of these problems at a desk. However, the work does not only happen at a desk. Members want to check their balance or register for an event from their phone, and officers need to record attendance at the venue without bringing a laptop. This is the gap that the mobile version fills.

### Objectives of the Project

**General objective.** To improve the existing IMSCCA web application and extend it with a mobile application that shares the same data, so the organization can manage membership, requirements, payments, attendance, approvals, and reporting more conveniently.

**Specific objectives.** The group aims to:

1. Review the existing web application and confirm that its modules work from start to finish.
2. Identify and fix problems in functionality, usability, accuracy, and error handling.
3. Develop a mobile version that carries at least five core features of the web application.
4. Add at least two features that are useful only on a phone, such as QR scanning, camera upload, notifications, and offline access.
5. Connect the mobile application to the existing server and database so that both systems share the same records.
6. Test both systems and document the results, including the problems found and the fixes applied.
7. Recommend improvements for future development.

### Significance of the Project

- **Members** can check their balance, fees, attendance, and events without messaging an officer.
- **Officers** can record attendance and review payments using a phone at the venue.
- **The adviser** keeps the approval workflow, the audit history, and the reports.
- **The organization** keeps one database, so a record entered on the phone appears on the website and the other way around.

### Scope and Delimitation

**In scope**

- The existing web application, preserved and improved.
- A mobile application for Android 7.0 and newer, distributed as an installable APK.
- The same features as the web application, adapted to a phone.
- Mobile-only features: QR check-in, receipt camera, reminders and alerts, and offline reading.
- A local network deployment: the phone reaches the computer that runs the server.

**Out of scope**

- An iPhone version. The code is cross-platform, but only the Android APK is submitted.
- Publishing to the Google Play Store. The APK is signed for direct installation.
- Online payment. The system records payments; it does not process them.
- Sending data without a connection. The phone can read saved data offline, but new records need a connection.

### Target Users

IMSCCA has four kinds of users. The menu each user sees depends on the assigned role.

| User | What they do in the system | Modules they can reach |
| --- | --- | --- |
| **Adviser** (super admin) | Reviews and approves deletion or correction requests, manages roles, and checks reports and history | All modules, including Approvals |
| **President** | Broad administration of members, requirements, transactions, attendance, and reports; creates invitations and QR codes | Dashboard, Members, Requirements, Transactions, Attendance, Reports, History |
| **Officer** | Assists with member, event, payment, and attendance operations | Same as the president, without adviser-only approvals |
| **Member** (student) | Views personal fees, payment history, attendance, and events, and presents a QR code at check-in | Dashboard, My Payments, Upcoming Events, History |

In short, officers and the adviser use the system to manage the club, while members use it to check what they owe and to prove attendance.

### Definition of Terms

| Term | Meaning |
| --- | --- |
| **Requirement** | Anything a member must satisfy: an event, an activity, or a fee |
| **Obligation** | The amount a particular member owes for a fee |
| **Receipt or proof** | A photo of a payment receipt uploaded by a member for review |
| **Attendance record** | One member's status for one event: present, late, absent, or excused |
| **QR code** | The personal square code each member shows at check-in |
| **APK** | The installer file for an Android application |
| **Role** | The type of account: adviser, president, officer, or member |

---

## Chapter II — The Existing Web Application

### Overview

IMSCCA is a browser-based system. It opens with a sign-in page, then shows a dashboard with a navigation menu on the left, a top bar with the alert bell and the profile menu, and pages for each module. Actions are confirmed with short messages at the corner of the screen, and important records are written to the history log.

The system is organized into seven modules plus the member dashboard.

### Modules and Functions

| Module | Main functions |
| --- | --- |
| **Requirements** | Create, preview, edit, and delete activities, events, and fees. Each requirement has a title, description, dates, location, status, and image. Members can be assigned when the requirement is created. A fee adds an amount due. The Manual Sync button updates statuses (Scheduled, Ongoing, Completed) from the dates. |
| **Members** | Lists the School ID, name, email, role, course, year, and section. Administrators can invite a member, import a CSV file, create an invite link, edit or delete a member, and generate a member's QR code. The list can be filtered by keyword, role, course, year, and section. |
| **Transactions** | Creates payment obligations from fee requirements and shows Total assessed, Collected, and Outstanding. Each obligation can be opened to record a payment, correct the amount with a reason, or void it with a reason. Uploaded receipts are shown with Verify and Reject buttons. |
| **Attendance** | Configuration sets the time slots of an event. The QR Scanner reads a member's code, shows a confirmation dialog, and records the status. The List page shows counts for Present, Late, Excused, and Absent, and allows editing, deleting, and automatic absence processing. |
| **Approvals** | Officers send deletion requests with a reason. The adviser filters the pending requests and approves or denies them. |
| **Reports** | Event Attendance and Transactional Fees reports with a date range, summary cards, charts, and PDF export. |
| **History** | A record of sign-ins, scans, requirement changes, approvals, and voids, with filters for action, record type, user, and date. |
| **Member dashboard** | Shows the member's QR code, total paid, pending and completed items, payment progress, and upcoming events. |

### Other Functions Across the System

- Sign in and sign out, with a confirmation before signing out.
- A dark and light theme that the user can switch at any time.
- Short confirmation messages after each action.
- Search and filters on the lists.
- A notification bell that shows new alerts from both the website and the mobile app.

### Main Functionalities

IMSCCA provides ten main functionalities:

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

### Improvements Made to the Web Application

The review of the web application produced several improvements. These are the changes that matter to users:

| Area | Before | Now |
| --- | --- | --- |
| Member pages | Members could only see the dashboard and history | Members have **My Payments** and **Upcoming Events**, and the dashboard cards open them |
| Payment receipts | Receipts were handled outside the system | Members can upload a receipt in the browser, and officers can verify or reject it |
| Event registrations | No single page listed who signed up | A **Registrations** page lists every event and its registrants |
| Notifications | Only short on-screen messages | A notification bell keeps the latest alerts |
| Fee obligations | Obligations were created by hand | Assigning members to a fee creates their obligations automatically |
| Record details | Payments and balances only | Obligation details show receipts, reference numbers, and a printable acknowledgment |

### System Requirements for the Web Application

IMSCCA needs only a modern web browser. Officers who scan QR codes also need a working camera.

| Item | Requirement |
| --- | --- |
| Device | Laptop, desktop, tablet, or smartphone |
| Browser | Current Microsoft Edge, Google Chrome, or any modern browser with JavaScript enabled |
| Screen | 1366 × 768 or larger is recommended |
| Network | A stable connection to the computer that runs the server |
| Camera | Needed only for QR scanning |
| Account | A registered School ID and password |

---

## Chapter III — The Mobile Application

### Purpose of the Mobile Version

The web application works, but the work does not only happen at a desk. Members want to check their balance or register for an event from their phone. Officers need to record attendance at the door, and they cannot bring a laptop to every venue.

The mobile application therefore provides the same features in a form that fits a phone, and adds things that only a phone can do: scan a QR code with the camera, photograph a receipt, remind the user about deadlines, and show saved information when the signal is weak.

The goal is simple: **the phone should not be a separate system**. It is another way into the same records.

### Mobile Interface and Navigation

The application opens with a sign-in page that shows the IMSCCA logo, the School ID and password fields, a theme button, and the link for new members.

After signing in, the bottom of the screen shows tabs that depend on the role:

- **Member:** Home, Events, Fees, Attendance, Profile
- **Officer, president, and adviser:** Home, Members, Reqs, Money, More

The dashboard shows four colored summary cards, a short list of quick actions, and the next event. The other tabs open lists, and tapping an item opens its details. A back arrow returns to the previous screen. The design follows the web application: dark navy surfaces, green buttons, orange accents, the real logo, and the same card style.

### Adapted Core Features

The mobile application carries more than the required five core features.

| # | Feature | What the member or officer can do |
| --- | --- | --- |
| 1 | **Sign in and roles** | Sign in with a School ID and password. Members and officers see different tabs and screens. The session is remembered until sign-out. |
| 2 | **Dashboard** | See the total paid, pending amount, completed items, upcoming events, attendance rate, and the next event. The cards open their pages. |
| 3 | **Events and registration** | Browse upcoming, registered, and past events; open an event; register or cancel a registration. |
| 4 | **Fees and payments** | See each fee, the amount paid, the balance, and the payment history. Officers can record a payment from the phone. |
| 5 | **Attendance** | See the attendance rate and the number of present, late, absent, and excused records for each event. |
| 6 | **Members and requirements** | Officers can search the member list, invite a member, and create or edit events, activities, and fees. |
| 7 | **Reports and history** | Officers can open the reports and the audit history; advisers can review approvals. |

### Mobile-Specific Features

The project requires at least two features that make sense only on a phone. The application has four.

| Feature | Where it is | What it does |
| --- | --- | --- |
| **QR check-in** | More → QR Scanner | The officer points the camera at the member's QR code. The app identifies the member, the officer chooses the event and time slot, and the attendance is recorded. Scanning the same code again is refused. |
| **Camera receipt upload** | Fee details | The member photographs a receipt or chooses a photo, adds an optional note, and uploads it. The officer sees it as pending and can verify or reject it. |
| **Reminders and alerts** | Notifications | The app reminds the member one day and one hour before an event and three days and one day before an unpaid fee. It also lists alerts such as a verified receipt or a recorded payment. |
| **Offline reading** | All list screens | The last loaded information stays available without a connection, with a notice that the data is saved. |

### Mobile UI and UX Design

The interface was designed for a phone first: large touch targets, one main action per screen, short labels, and text that never gets cut off.

- **Colors:** page `#111827`, cards `#1F2937`, borders `#374151`, green `#2E9B63` and `#3FBF7F`, orange `#F45D05`.
- **Theme:** one sun or moon button on the dashboard and on the sign-in page switches the whole application; the choice is remembered.
- **Type:** titles and names use at most two lines; narrow labels shrink instead of splitting a word.
- **Spacing:** 16-point screen margins, 12 to 16 points inside cards, and extra space at the bottom of lists so the last card is not covered by the floating button.
- **Icons:** the same icon family as the web pages, with clear contrast on dark backgrounds.

### System Requirements for the Mobile Application

| Item | Requirement |
| --- | --- |
| Operating system | Android 7.0 or newer |
| Storage | About 60 MB free for installation |
| Connection | Wi-Fi to the same network as the server, or a USB connection with port forwarding |
| Camera | Needed for QR scanning and receipt capture |
| Notifications | Allowed by the user for reminders |
| Installation | The signed APK, installed directly or over USB |

### Technologies and Tools Used

| Layer | Technology or tool | Purpose |
| --- | --- | --- |
| Mobile application | React Native 0.88 with Expo SDK 58, TypeScript | Builds the Android interface and gives access to the camera and notifications |
| Mobile navigation | Expo Router | Organizes the screens and bottom tabs |
| Mobile storage | AsyncStorage and Expo SecureStore | Saves the session and the last loaded data |
| Web application | React 19, TypeScript, Tailwind CSS, Vite | Builds the browser interface |
| Server | PHP 8.2 on Apache, with PDO | Receives requests, checks roles, and returns data |
| Database | MariaDB 10.4 | Stores members, requirements, transactions, attendance, and history |
| Live updates | Node.js with Socket.IO | Sends real-time updates to the website |
| Charts and PDF | Charting library and jsPDF | Draws report charts and exports PDF files |
| Android build | Android Studio SDK, Gradle, JDK 17 | Produces the signed APK |
| Device tools | adb | Installs the APK and reads device logs |
| Editor and version control | Visual Studio Code, Git and GitHub | Writing, reviewing, and keeping the source code |

---

## Chapter IV — System Architecture and Integration

### How the Mobile App Connects

IMSCCA has one server and one database. Both the website and the mobile application use them. The mobile app does not keep its own copy of the rules.

```
Member or officer
   │
   ├── Website (browser) ─┐
   │                      ├──► PHP server on Apache ──► MariaDB database
   └── Mobile app (APK) ──┘
```

The website talks to the server through the browser session. The mobile app talks to the same server through the same addresses, using a secure pass that identifies the signed-in user.

### Signing In Securely

1. The member enters a School ID and password in the app.
2. The server checks the password and creates a secure pass for that device.
3. The app keeps the pass in the phone's protected storage and sends it with every request.
4. The server uses the pass to identify the user, then applies the same role and club checks it uses for the website.
5. Signing out cancels the pass, so the phone can no longer read the account.

The raw pass is never stored in the database, and it expires after thirty days.

### Data Sharing and Synchronization

Because there is only one database, a record entered on one side is immediately available on the other. There is no exporting, importing, or copying.

| Action | Where it is done | Where it appears |
| --- | --- | --- |
| Register for an event | Phone | The website's Registrations page and the requirement's registrant count |
| Assign members to a fee | Website | The member's phone shows the new balance |
| Record a payment | Website or phone | Both systems show the payment; the member receives an alert |
| Upload a receipt | Phone or website | The officer's obligation details show it as pending |
| Record attendance | Officer's phone | The member's Attendance screen and the website's list |
| Create an event | Website or phone | Members receive an alert and see it in Events |

The lists refresh when a screen is opened or pulled down, so a change made on the other device appears the next time the screen loads.

### Integration Process, Step by Step

1. **Prepare the server.** Start Apache and the database on the computer that will host IMSCCA.
2. **Deploy the backend.** Copy the server files to the web folder and confirm that the sign-in page responds.
3. **Point the phone to the server.** In the app, open Server settings and enter the computer's address, for example `http://192.168.1.46/my-app-server`.
4. **Sign in.** The app receives its secure pass and loads the user's role.
5. **Use the same features.** The app sends the same requests as the website: requirements, fees, payments, attendance, and reports.
6. **Keep the device connected.** If the school network blocks device-to-device traffic, run the USB forwarding script and use `http://localhost/my-app-server` instead.
7. **Verify the shared data.** Register on the phone and refresh the website; the same record appears in both.

### Database and API Overview

The database keeps the club, users, requirements, obligations, payments, attendance records, time slots, registrations, approvals, notifications, and audit history.

The mobile application required four new tables:

| Table | Purpose |
| --- | --- |
| `mobile_api_tokens` | The secure passes for signed-in phones |
| `payment_proofs` | Receipt photos and their review status |
| `app_notifications` | The alert feed shown in the app and on the website |
| `push_tokens` | The device tokens used for push notifications |

The server exposes small PHP scripts that perform one action each, such as listing requirements, recording a payment, or verifying a receipt. Both clients call the same scripts, so a rule changed on the server applies to both.

### When the Connection Is Weak

- The app saves the last successful response for each screen and shows it with a saved-data notice.
- Actions that create or change records need a connection and show a clear message when they fail.
- A duplicate QR scan is refused, so attendance cannot be recorded twice.
- An expired pass returns the user to the sign-in page instead of leaving a broken screen.

---

## Chapter V — Screenshots

All screenshots were captured from the running systems. The web screens were taken from the browser on December 14, 2026, and the mobile screens from the installed application on a Xiaomi POCO 2409FPCC4G running Android 16 on December 15, 2026.

### Web Application Screens

**Figure 5.1 — Sign-in page.** The page shows the IMSCCA logo, the School ID and password fields, the theme button, and the link for new members.

![Sign-in page](docs/screenshots/web/01-login.png)

**Figure 5.2 — Adviser dashboard.** The four summary cards show the number of members, transactions, pending payments, and the attendance rate. The alert bell is at the top right.

![Adviser dashboard](docs/screenshots/web/02-admin-dashboard.png)

**Figure 5.3 — Members page.** Administrators can search, invite a member, import a CSV file, filter the list, and manage each account.

![Members page](docs/screenshots/web/03-members.png)

**Figure 5.4 — Requirements page.** Activities, events, and fees are listed with their type, status, and dates.

![Requirements page](docs/screenshots/web/04-requirements.png)

**Figure 5.5 — Transactions page.** The cards show the total assessed, collected, and outstanding amounts, and each row is one member's obligation.

![Transactions page](docs/screenshots/web/05-transactions.png)

**Figure 5.6 — Obligation details.** The dialog shows the amount due, paid, and remaining, the uploaded receipt with its status, and the payment history.

![Obligation details](docs/screenshots/web/06-transaction-details.png)

**Figure 5.7 — Attendance list.** The page shows the number of present, late, excused, and absent records, the date range, and the automatic absence button.

![Attendance list](docs/screenshots/web/07-attendance-list.png)

**Figure 5.8 — Event Attendance report (part 1).** The chosen date range, the generated table, and the summary cards.

![Attendance report table](docs/screenshots/web/08-reports-attendance-1.png)

**Figure 5.9 — Event Attendance report (part 2).** The attendance status breakdown and the distribution by event.

![Attendance report charts](docs/screenshots/web/08-reports-attendance-2.png)

**Figure 5.10 — Event Attendance report (part 3).** The attendance rate per event and the attendance trend over time.

![Attendance report trends](docs/screenshots/web/08-reports-attendance-3.png)

**Figure 5.11 — History page.** The audit log lists who did what and when, with filters for action, record type, user, and date.

![History page](docs/screenshots/web/09-history.png)

**Figure 5.12 — Registrations page.** The page summarizes the total registrations and lists each event with the number of members who signed up.

![Registrations page](docs/screenshots/web/10-registrations.png)

**Figure 5.13 — Alert bell.** Alerts from the mobile application appear here, such as an uploaded receipt or a new registration.

![Alert bell](docs/screenshots/web/11-alerts.png)

**Figure 5.14 — Member dashboard.** The member sees the amount paid, pending items, upcoming events, and the personal QR code.

![Member dashboard](docs/screenshots/web/12-member-dashboard.png)

**Figure 5.15 — My Payments page.** Each fee shows the amount paid, the balance, the due date, and the receipt action.

![My Payments page](docs/screenshots/web/13-my-payments.png)

**Figure 5.16 — Upcoming Events page.** Members can register or cancel a registration directly from this page.

![Upcoming Events page](docs/screenshots/web/14-my-events.png)

### Mobile Application Screens

**Figure 5.17 — Sign-in screen.** The mobile sign-in page shows the logo, the two fields, the theme button, and the link for new members.

![Mobile sign-in](docs/screenshots/mobile/01-login.png)

**Figure 5.18 — Member dashboard.** The four colored cards show the total paid, pending amount, completed items, and upcoming events. Quick actions and the next event follow below.

![Mobile member dashboard](docs/screenshots/mobile/02-member-dashboard.png)

**Figure 5.19 — Events screen.** The member sees upcoming events with their date, venue, and registration status.

![Mobile events](docs/screenshots/mobile/03-events.png)

**Figure 5.20 — Fee details.** The screen shows the balance, the amount already paid, the due date, and the receipt section.

![Mobile fee details](docs/screenshots/mobile/04-fee-details.png)

**Figure 5.21 — Attendance screen.** The attendance rate and the present, late, absent, and excused counts are shown at the top.

![Mobile attendance](docs/screenshots/mobile/05-attendance.png)

**Figure 5.22 — My QR code.** The member shows this screen to the officer at check-in.

![Mobile QR code](docs/screenshots/mobile/06-my-qr.png)

**Figure 5.23 — Officer dashboard.** The officer sees the same summary cards as the website, with quick actions for check-in, adding a requirement, members, and reports.

![Mobile officer dashboard](docs/screenshots/mobile/07-officer-dashboard.png)

**Figure 5.24 — QR scanner.** The camera screen is ready to read a member's personal code.

![Mobile QR scanner](docs/screenshots/mobile/08-qr-scanner.png)

**Figure 5.25 — Notifications screen.** The screen lists the scheduled reminders and the latest alerts, with unread markers and a mark-all-read action.

![Mobile notifications](docs/screenshots/mobile/09-notifications.png)

**Figure 5.26 — Settings screen.** The member or officer can change the theme, check the server address, clear the cache, and manage notifications.

![Mobile settings](docs/screenshots/mobile/10-settings.png)

**Figure 5.27 — Application icon.**

![IMSCCA icon](mobile/assets/icon.png)

**Figure 5.28 — Splash screen.**

![IMSCCA splash](mobile/assets/splash-icon.png)

---

## Chapter VI — Testing Procedures and Results

### Testing Environment

| Item | Details |
| --- | --- |
| Date | December 2026 |
| Computer | Windows laptop, Apache 2.4, PHP 8.2, MariaDB 10.4 |
| Browser | Microsoft Edge and Google Chrome |
| Phone | Xiaomi POCO 2409FPCC4G, Android 16, arm64 |
| Application | IMSCCA 1.4.1, installed from the signed APK |
| Accounts used | Adviser, president, officer, and member demo accounts |
| Network | Same Wi-Fi, with USB forwarding when the school network blocked the phone |

### Testing Procedures

The group tested the systems in five ways:

1. **Code checks.** The mobile code was checked for type errors, and the web code was built for production. Both finished without errors.
2. **Server checks.** Every changed PHP file was checked for syntax errors, then called with real accounts to confirm the response.
3. **Feature tests.** Each module was used from start to finish: creating a requirement, assigning it, paying it, verifying a receipt, scanning a QR code, and recording attendance.
4. **Screenshot walkthrough.** Every screen shown in Chapter V was opened to confirm that it loads, displays real records, and keeps its layout.
5. **Device tests.** The APK was installed on the phone, and the main screens and flows were opened on the device.

### Test Cases and Results

| # | Test case | Verified on | Result |
| --- | --- | --- | --- |
| 1 | Install the APK on the phone | Phone | **Passed** — installs, shows the logo, opens to sign-in |
| 2 | Sign in as a member | Phone | **Passed** — member dashboard shows the correct balance |
| 3 | Sign in as an officer | Phone | **Passed** — officer dashboard shows the club totals |
| 4 | Register for an event | Server and website | **Passed** — status changes and officers see the registration |
| 5 | Cancel a registration | Server and website | **Passed** — status returns to not registered |
| 6 | Open a fee and its history | Phone | **Passed** — balance, paid amount, and due date are correct |
| 7 | Upload a receipt | Server and browser | **Passed** — receipt is stored and shown as pending |
| 8 | Verify a receipt | Website | **Passed** — status becomes verified and the member is alerted |
| 9 | Record a payment | Server and website | **Passed** — balance updates and the payment is listed |
| 10 | Check in with a QR code | Server; scanner opened on phone | **Passed** — member is identified and attendance is recorded |
| 11 | Scan the same code twice | Server | **Passed** — the second scan is refused with a warning |
| 12 | Open the notifications screen | Phone | **Passed** — reminders and alerts are listed with unread markers |
| 13 | Open the app while the server is unreachable | Phone | **Passed** — saved data is shown with a notice |
| 14 | Switch the theme | Phone | **Passed** — the whole app changes and remembers the choice |

### Issues Found and Fixes

| Issue | What caused it | Fix |
| --- | --- | --- |
| The app said "Event not found" when registering for an activity | The server only accepted events, not activities | The registration now accepts both types |
| A fee assigned to members did not appear in their balance | The fee was saved only as a registration | Obligations are now created automatically, and existing fees were filled in |
| Attendance labels were split and the excused status was hard to see | The summary used one long row | The summary now uses four tiles in a 2 × 2 grid with a separate Excused filter |
| Text was cut off on cards and long names | Long labels did not wrap | Names and titles wrap to two lines, and narrow labels shrink |
| Icons were hard to see on dark backgrounds | A fixed dark color was used for icons | Icons now follow the selected theme |
| Two add buttons appeared on some pages | A header button and a floating button did the same thing | Only the floating button remains |
| The Android build failed on Windows | The folder path was too long for the build tool | The build uses a short folder path |
| The phone could not reach the computer | The school Wi-Fi blocks device-to-device traffic | A USB forwarding script lets the phone use the computer's server |

### Device Verification

The signed APK was installed on the Xiaomi POCO 2409FPCC4G over USB without an error. The application opened to the sign-in page, and the member and officer accounts were used on the device to open the dashboard, events, fees, attendance records, the personal QR code, the scanner, notifications, and settings. Switching the theme was also checked on the device, and the saved-data notice appeared when the server was unreachable. The phone connected to the server through USB forwarding because the school Wi-Fi blocked the direct connection.

### Summary of Results

- All fourteen test cases passed.
- The cases marked **Phone** were checked directly on the device; the others were checked through the same server requests and web pages that the app uses.
- Both systems share the same records: a change on one side appears on the other.
- The issues found during the review were fixed and rechecked.

---

## Chapter VII — Conclusion and Recommendations

### Problems and Limitations Identified

1. **Database and attendance structure.** The first design did not support every attendance status, so the database and the related server files had to be changed.
2. **Approval processing.** The approval page needed extra logic to tell pending requests from requests that were already decided, and to apply the approved change correctly.
3. **Synchronization.** Some pages had to be refreshed after an approval before the new values appeared.
4. **Network limitations.** The school network blocks communication between devices, so the phone needed a USB connection to reach the server.
5. **Background notifications.** Notifications appear while the app is open; delivery while the app is fully closed needs an additional service account and configuration.

### Conclusion

IMSCCA now provides one system, one database, and two ways to use it: the web application for office work and the Android application for members and officers in the field. The web application gained member self-service pages, receipt review, event registrations, alerts, and automatic fee obligations. The mobile application carries the core features and adds QR check-in, receipt capture, reminders, and offline reading without duplicating the rules of the web system.

Both systems were tested together. Fourteen test cases passed, and the problems found during the review were fixed.

### Recommendations

1. Publish the system on a permanent server with HTTPS and regular backups.
2. Configure push notifications for messages that arrive while the app is closed.
3. Add an offline queue so a payment or registration can be saved and sent when the signal returns.
4. Add stronger password rules, session timeouts, and optional two-factor sign-in.
5. Test with a full membership list and with real users for usability.
6. Check colors, labels, and keyboard navigation against the accessibility guidelines.
7. Add automated tests for the main flows so future changes can be checked quickly.

---

## References

1. Alabi, A., Lateef, H., Tewogbade, A., Ozoh, P., & Balogun, F. (2026). Design and implementation of an enhanced QR code based attendance system. *Journal of Computing and Social Informatics, 5*(1). https://doi.org/10.33736/jcsi.10752.2026
2. Azmi, P. A. S. U., & Ibrahim, N. (2021). UTHM students' event management system. *Applied Information Technology and Computer Science, 2*(2), 697–716.
3. Data Privacy Act of 2012, Republic Act No. 10173 (2012). https://www.officialgazette.gov.ph/2012/08/15/republic-act-no-10173/
4. Denso Wave. (n.d.). *What is a QR code?* https://www.qrcode.com/en/about/
5. International Organization for Standardization & International Electrotechnical Commission. (2023). *ISO/IEC 25010:2023 — Systems and software quality models.*
6. Nielsen, J. (1994). *10 usability heuristics for user interface design.* Nielsen Norman Group. https://www.nngroup.com/articles/ten-usability-heuristics/
7. Pantilon, L. N. B. (2025). Effect of Quick Response (QR) code identification cards on students' attendance monitoring. *International Journal of Multidisciplinary: Applied Business and Education Research, 6*(11), 5618–5625.
8. World Wide Web Consortium. (2024). *Web Content Accessibility Guidelines (WCAG) 2.2.* https://www.w3.org/TR/WCAG22/
9. Expo. *Expo SDK 58 documentation.* https://docs.expo.dev/versions/v58.0.0/
10. PHP Group. *PHP 8.2 manual.* https://www.php.net/manual/en/

---

## Member's Information

| Name | Role | Contribution |
| --- | --- | --- |
| Josh Nathan Curio | Technical Editor | Formatted the paper according to the required guidelines and edited the technical write-ups. |
| Rowena Gilera | Project Manager | Led the group, managed and reviewed the documentation, and ensured consistency. |
| Nehje John Gromea | Programmer | Developed the core backend logic, database operations, and system functionality; handled dynamic page updates and the user interface. |
