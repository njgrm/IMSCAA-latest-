# Screenshots

Screenshots used by [`../PROJECT_DOCUMENTATION.md`](../PROJECT_DOCUMENTATION.md) section 6.

## Web

`web/` holds the browser screenshots, captured on 2026-12-14 from the running application (`http://localhost:5173`) with the demo accounts:

| File | Page |
| --- | --- |
| `01-login.png` | Sign-in |
| `02-admin-dashboard.png` | Adviser dashboard |
| `03-members.png` | Members |
| `04-requirements.png` | Requirements |
| `05-transactions.png` | Transactions |
| `06-transaction-details.png` | Obligation details with a receipt |
| `07-attendance-list.png` | Attendance list |
| `08-reports-attendance-1.png` | Event Attendance report — table and summary |
| `08-reports-attendance-2.png` | Event Attendance report — status charts |
| `08-reports-attendance-3.png` | Event Attendance report — rate and trends |
| `09-history.png` | History |
| `10-registrations.png` | Registrations |
| `11-alerts.png` | Alert bell |
| `12-member-dashboard.png` | Member dashboard |
| `13-my-payments.png` | My Payments |
| `14-my-events.png` | Upcoming Events |

## Mobile

`mobile/` holds screenshots from the physical phone (Xiaomi/POCO 2409FPCC4G, Android 16), captured on 2026-12-15 from the installed APK:

| File | Screen |
| --- | --- |
| `01-login.png` | Login with theme toggle |
| `02-member-dashboard.png` | Member dashboard |
| `03-events.png` | Events list |
| `04-fee-details.png` | Fee details |
| `05-attendance.png` | Attendance records |
| `06-my-qr.png` | Personal QR code |
| `07-officer-dashboard.png` | Officer dashboard |
| `08-qr-scanner.png` | QR scanner |
| `09-notifications.png` | Alerts feed |
| `10-settings.png` | Settings |

To recapture one, open the screen on the phone and run:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\capture-phone-screenshot.ps1 -Name 01-login
```

Screenshots must come from the installed APK, not from a mockup or Expo Go, so the documentation matches the submitted build.
