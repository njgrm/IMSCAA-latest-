# Submission Checklist

Everything needed for the Endterm project, in the order of the required deliverables. Use this as the cover sheet of the submission package.

## 1. Working existing web application

| Item | Where |
| --- | --- |
| Source | `src/` (React + TypeScript + Vite), `src/my-app-server/` (PHP API) |
| Database | `db_imscca/db_imscca.sql` + `db_imscca/migrations/` |
| Run it | See [How to run](#how-to-run) below |
| Demo accounts | Adviser `ADV-0001` / `Admin123!` · President `PRES-0001` / `Officer123!` · Officer `OFF-0001` / `Officer123!` · Member `2024-0001` … `2024-0006` / `Member123!` |

## 2. Developed mobile application

| Item | Value |
| --- | --- |
| Source | `mobile/` (Expo SDK 58, React Native 0.88, TypeScript) |
| Version | 1.4.1 (versionCode 6) |
| Package | `com.imscca.mobile` |
| Core features | Sign-in and roles, dashboard, events and registration, fees and payments, attendance, members and requirements, reports and history |
| Mobile-only features | QR check-in, camera receipt upload, reminders and alerts, offline reading |

## 3. Source code of both applications

- Repository: <https://github.com/njgrm/IMSCAA-latest->
- Branch: `main`
- The APK, `node_modules/`, `android/`, `ios/`, and the keystore are intentionally excluded by `.gitignore`.

## 4. APK / installation file

| Item | Value |
| --- | --- |
| File | `IMSCCA-mobile-v1.4.1.apk` |
| Size | 56,271,495 bytes (53.7 MB) |
| SHA-256 | `071303F66F3229355BD91F32989254AEAAEC7049A5570D62449982883DF8FE33` |
| Minimum Android | 7.0 (API 24) |
| Signing | APK Signature Scheme v2, `CN=IMSCCA Mobile` |

Verify a copy before submitting:

```powershell
(Get-Item .\IMSCCA-mobile-v1.4.1.apk).Length
(Get-FileHash .\IMSCCA-mobile-v1.4.1.apk -Algorithm SHA256).Hash
```

## 5. Project documentation

- `IMSCCA-Project-Documentation.docx` (Word, 37 pages, 28 screenshots)
- `IMSCCA-Project-Documentation.pdf` (same content)
- Markdown source: `PROJECT_DOCUMENTATION.md`
- Screenshot evidence: `docs/screenshots/` (web and mobile)

## 6. Video presentation

Submitted separately from this package.

- Recording plan and narration script: `VIDEO_PRESENTATION.md`
- Slides: `presentation-slides/` (16:9 PNGs)
- Duration: 5–10 minutes, following the Endterm video outline.

---

## How to run

### Web application

```powershell
# 1. Start Apache + MySQL, deploy the PHP backend, print the LAN URL
cd C:\IMMSCA_Mb
powershell -ExecutionPolicy Bypass -File scripts\start-backend.ps1

# 2. Start the web client (second terminal)
npm run dev:http
```

Open <http://localhost:5173> and sign in with a demo account.

If the database needs to be rebuilt: `powershell -ExecutionPolicy Bypass -File scripts\start-backend.ps1 -Seed`.

### Mobile application

1. Install `IMSCCA-mobile-v1.4.1.apk` on an Android 7.0+ phone (allow **Install unknown apps**).
2. On the sign-in screen, open **Server settings** and enter `http://<PC-LAN-IP>/my-app-server`, then **Test** and **Save**.
3. If the school Wi-Fi blocks the phone from reaching the PC:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\usb-reverse.ps1
```

Then set the app address to `http://localhost/my-app-server` while the phone is connected by USB.

### Remote demo (instructor cannot join the LAN)

- **In-person demo (recommended):** run the backend on the laptop, install the APK on the phone, and demonstrate both.
- **Tunnel:** expose the web app and API with a tunnel (for example Cloudflare Tunnel or `ngrok http 5173`) and use that address in the app's Server settings.
- **APK only:** the app opens and shows saved data, but signing in needs the backend, so a backend must be reachable for a full demo.

---

## Package layout

```
IMSCCA-submission/
├─ 01-APK/
│   └─ IMSCCA-mobile-v1.4.1.apk
├─ 02-Documentation/
│   ├─ IMSCCA-Project-Documentation.docx
│   ├─ IMSCCA-Project-Documentation.pdf
│   └─ screenshots/            (web + mobile)
├─ 03-Source/
│   ├─ web/                    (src/, package.json, db_imscca/)
│   └─ mobile/                 (app.json, src/, package.json)
├─ README.txt                  (how to run + demo accounts)
└─ SHA256SUMS.txt
```

The video presentation is submitted separately and is not part of this archive.

## Before submitting

- [ ] Push the latest commits to GitHub (`git status` shows nothing ahead of `origin/main`).
- [ ] Rebuild the APK only if the source changed after v1.4.1; otherwise submit the existing file.
- [ ] Confirm the APK size and SHA-256 match the table above.
- [ ] Open the Word document once and check the page numbers and screenshots.
- [ ] Confirm the separately submitted video link opens in an incognito window.
- [ ] Remove personal files from the package (`~$*.docx` lock files, temporary screenshots).
- [ ] Include the group members' names in the documentation and video.
