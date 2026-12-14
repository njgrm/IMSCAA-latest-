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
| `08-reports-attendance.png` | Event Attendance report |
| `09-history.png` | History |
| `10-registrations.png` | Registrations |
| `11-alerts.png` | Alert bell |
| `12-member-dashboard.png` | Member dashboard |
| `13-my-payments.png` | My Payments |
| `14-my-events.png` | Upcoming Events |

## Mobile

`mobile/` receives screenshots from the physical phone. With the phone connected over USB:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\capture-phone-screenshot.ps1 -Name 01-login
```

Repeat with the names below, opening the matching screen before each capture:

| Name | Screen |
| --- | --- |
| `01-login` | Login with theme toggle |
| `02-member-dashboard` | Member dashboard |
| `03-events` | Events list |
| `04-fee-details` | Fee details with receipt upload |
| `05-attendance` | Attendance records |
| `06-my-qr` | Personal QR code |
| `07-officer-dashboard` | Officer dashboard |
| `08-qr-scanner` | QR scanner result |
| `09-notifications` | Alerts feed |
| `10-settings` | Settings |

Then add them to section 6.2 of the documentation:

```markdown
![Login](docs/screenshots/mobile/01-login.png)
```

Screenshots must come from the installed APK, not from a mockup or Expo Go, so the documentation matches the submitted build.
