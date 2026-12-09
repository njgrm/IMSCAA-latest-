# IMSCCA Mobile (Expo / React Native)

Native Android client for the IMSCCA web system. Full documentation: [`../MOBILE_APP.md`](../MOBILE_APP.md).  
**Starting a new session?** Read [`../AGENTS.md`](../AGENTS.md), then [`../MOBILE_PROGRESS.md`](../MOBILE_PROGRESS.md), then [`../MOBILE_TESTING.md`](../MOBILE_TESTING.md). This file only covers the mobile commands.

Current release: `IMSCCA-mobile-v1.1.0.apk` (53.6 MB, SHA-256 `EBEC29E684F3F29FDD89BC336793168866C44218B2BC1D20A7ACD8C07FD6736E`).

## Commands

```bash
npm install
npx expo start                 # development
npx tsc --noEmit               # typecheck
npx expo-doctor                # dependency/config checks (patch advisories possible)
npx expo export -p android     # verify the production bundle
```

## Backend

From the repository root:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\start-backend.ps1 -Seed
```

Then set **Settings → API BASE URL** to the printed phone URL (`http://<PC-LAN-IP>/my-app-server`).

Demo sign-ins:

- `ADV-0001` / `Admin123!`
- `PRES-0001` / `Officer123!`
- `2024-0001` / `Member123!`

## APK

`eas.json` builds an APK explicitly:

```json
"preview": { "distribution": "internal", "android": { "buildType": "apk" } }
```

Log in to Expo once, then build:

```bash
npx eas-cli@latest login
npx eas-cli@latest init
npx eas-cli@latest build -p android --profile preview
```

Or build locally without an Expo account:

```powershell
# Windows: copy to a short path, then build with the CMake staging workaround
robocopy C:\IMMSCA_Mb\mobile C:\im /E /XD C:\IMMSCA_Mb\mobile\android
cd C:\im
$env:CI='1'; npx expo prebuild -p android --no-install --clean
powershell -ExecutionPolicy Bypass -File C:\IMMSCA_Mb\scripts\build-apk.ps1 -MobileDir C:\im -ShortCMakePath
```

The local build writes `../IMSCCA-mobile-v<version>.apk` and `dist/IMSCCA-mobile-v<version>.apk`; the version comes from `app.json`. A ready v1.1.0 APK is at <http://192.168.254.104/imscca.html>.
