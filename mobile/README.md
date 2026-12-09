# IMSCCA Mobile (Expo / React Native)

Native Android client for the IMSCCA web system. Full documentation: [`../MOBILE_APP.md`](../MOBILE_APP.md).

## Commands

```bash
npm install
npx expo start                 # development
npx tsc --noEmit               # typecheck
npx expo-doctor                # 20 dependency/config checks
npx expo export -p android     # verify the production bundle
npx eas-cli@latest build -p android --profile preview   # build the APK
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
npx expo prebuild -p android --no-install
powershell -ExecutionPolicy Bypass -File C:\IMMSCA_Mb\scripts\build-apk.ps1 -MobileDir C:\im -ShortCMakePath
```

The local build writes `../IMSCCA-mobile-v1.0.0.apk` and `dist/IMSCCA-mobile-v1.0.0.apk`.
A ready APK is already at <http://192.168.254.104/imscca.html>.
