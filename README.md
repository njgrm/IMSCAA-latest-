# IMSCCA

IMSCCA is a club operations system for member invitations, requirements, fees, approvals, attendance, QR check-in, history, and operational reports.

## Mobile application (Android APK)

The React Native / Expo client lives in [`mobile/`](mobile/) and connects to this same PHP/MySQL backend. It is built as a signed **.apk** (locally with Gradle, or with EAS), not a PWA. Its dark/light design follows the web app: `#111827` surfaces, IMSCCA green/orange accents, the real logo, web-style dashboard cards, and one sun/moon theme toggle on the dashboard (the choice applies app-wide). See [`MOBILE_APP.md`](MOBILE_APP.md) for features, setup, APK build steps, testing, and the video outline.

**New session?** Read [`AGENTS.md`](AGENTS.md) → [`MOBILE_PROGRESS.md`](MOBILE_PROGRESS.md) → [`MOBILE_TESTING.md`](MOBILE_TESTING.md). The progress file records the current APK, next action, and what has actually been tested on a phone.

**Submission documents:** [`PROJECT_DOCUMENTATION.md`](PROJECT_DOCUMENTATION.md) is the full project documentation (project description, web application, mobile features, technologies, screenshots, integration, testing, deliverables). The screenshots it embeds live in [`docs/screenshots/`](docs/screenshots/). A Word copy is generated as `IMSCCA-Project-Documentation.docx` by `python scripts/build-docx.py`. [`VIDEO_PRESENTATION.md`](VIDEO_PRESENTATION.md) is the recording plan, narration script, and shot list.

```powershell
# starts Apache + MySQL, deploys the PHP backend, seeds demo data, prints the phone URL
powershell -ExecutionPolicy Bypass -File scripts\start-backend.ps1 -Seed

cd mobile
npm install
npx expo start
```

A signed **APK** is already built: `IMSCCA-mobile-v1.4.1.apk` (53.7 MB, SHA-256 `071303F6…8FE33`). On a phone on the same Wi-Fi, open <http://192.168.1.46/imscca.html> to download and install it. For USB diagnosis/install, run `powershell -ExecutionPolicy Bypass -File scripts\install-apk.ps1`.

## Local startup

1. Start Apache and MySQL from XAMPP.
2. Deploy the canonical PHP backend: `powershell -ExecutionPolicy Bypass -File scripts/deploy-backend.ps1`.
3. Start the frontend and notification server together: `npm run dev:all`.
4. Open <https://localhost:5173> on the PC. From a phone on the same Wi-Fi, open <https://192.168.1.46:5173>.

`npm run dev` serves HTTPS through mkcert because browser camera/QR access requires a secure context. The first run asks to trust a local development CA; accept it. **If you do not want to install the CA**, run `npm run dev:http` and open <http://localhost:5173> (or <http://192.168.1.46:5173> from the phone). Camera/QR scanning from a LAN phone requires HTTPS, so use the mobile APK for QR check-in in that case.

The individual development commands remain available:

- `npm run dev` starts Vite on port 5173 over HTTPS.
- `npm run dev:http` starts Vite over plain HTTP without the local CA.
- `npm run dev:socket` starts Socket.IO on port 3001.
- `npm run dev:tunnel` starts Vite for a forwarded port without its unsupported HMR WebSocket.
- `npm run dev:all:tunnel` starts both Socket.IO and tunnel-mode Vite.

When Apache runs as the Windows service `Apache2.4` (SYSTEM account), the socket secret lives in `C:\Windows\TEMP` and a normal user cannot read it. Start live updates with the helper instead of `npm run dev:socket`:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\start-socket.ps1
```

It copies the secret to `C:\xampp\tmp` (readable by both accounts) and starts Node against that folder, which removes the “Live updates are disconnected” toast. If PowerShell blocks `npm`, use `npm.cmd` or run `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned` once.

Vite proxies `/my-app-server` to XAMPP Apache and `/socket.io` to port 3001. Generated registration links therefore use the current localhost or Dev Tunnel origin.
Tunnel mode disables only Vite hot reload; IMSCCA Socket.IO notifications remain enabled.
The combined launcher requires ports `5173` and `3001` to be free and exits with a clear message instead of silently starting duplicate processes on another port.

## Database

- Clean installation: import `db_imscca/db_imscca.sql`.
- Existing installation: back up the database, then apply migrations in `db_imscca/migrations` in filename order.
- Optional environment variables: `IMSCCA_DB_HOST`, `IMSCCA_DB_NAME`, `IMSCCA_DB_USER`, `IMSCCA_DB_PASSWORD`, `IMSCCA_TIMEZONE`, and `IMSCCA_SESSION_PATH`.

The default XAMPP configuration uses database `db_imscca`, user `root`, a blank password, and timezone `Asia/Manila`.

## Event lifecycle

Run the idempotent worker manually:

```powershell
D:\XAMPP\php\php.exe src\my-app-server\lifecycle_worker.php
```

Install the one-minute Windows scheduled task from an elevated PowerShell terminal:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\install-lifecycle-task.ps1
```

## Member imports

CSV files must be UTF-8 and use this exact header:

```csv
school_id,email,first_name,middle_name,last_name,course,year,section
```

Preview validates every row. Commit creates identity-bound, one-time member registration links and never creates shared passwords.

## Verification

```powershell
npm run build
npm run lint
Get-ChildItem src\my-app-server\*.php | ForEach-Object { D:\XAMPP\php\php.exe -l $_.FullName }
```
