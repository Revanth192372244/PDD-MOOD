# SerenePulse Mobile App (React Native + Expo)

Cross-platform **Android & iOS** mobile application built with **React Native (Expo SDK 58)** that connects directly to the **exact same FastAPI backend (`../backend`) and MongoDB Atlas database** as the React web application (`../frontend`).

```text
React Web App (frontend/)      ─┐
                                ├──► FastAPI REST API (backend/) ──► MongoDB Atlas
React Native App (mobile/)     ─┘
```

## Features Included

- **Platform-Independent Auth** — Register, Login, Forgot/Reset Password, and persistent sessions using `expo-secure-store` (iOS Keychain / Android Keystore) with automatic rotating refresh tokens (`client_type: "mobile"`).
- **Dashboard** — Time-aware greeting, today's mood KPI, weekly average score, total logs, tracking streak card, 10-second Quick Mood Check-In, SVG weekly trend area chart, mood distribution donut chart, personalized wellness insights, and recent moods/journals.
- **Mood Log & History** — All 10 mood states, intensity slider (1–10), sleep & stress ratings, custom emotion tags & activities, duplicate-entry protection, search, mood filter chips, edit, and delete confirmation.
- **Private Personal Journal** — Create, edit, delete, search, tag emotions, and link entries to mood records. Strictly owner-isolated.
- **Mood Analytics** — Date presets (`7D`, `30D`, `90D`, `All`), daily/weekly/monthly trend toggles, Score vs. Intensity switch, donut distribution, frequent emotion bars, day-of-week patterns, intensity buckets, and activity correlations (rendered natively via `react-native-svg`).
- **Profile, Settings & Privacy** — Profile updates, password change, notification & privacy toggles, JSON data export / native Share sheet, permanent account deletion (`DELETE` confirmation), and an in-app **Backend Server URL** editor with live `/api/health` connection testing.

## Quick Start (Expo Go on Your Phone)

### 1. Make sure the shared FastAPI backend is running on your PC
```powershell
cd "d:\Revanth PDD\MOOD PDD\backend"
.\venv\Scripts\uvicorn.exe app.main:app --reload --host 0.0.0.0 --port 8000
```
*(Notice `--host 0.0.0.0` so phones on the same Wi-Fi network can reach port `8000`!)*

### 2. Configure the API URL (if needed)
- `mobile/.env` is pre-configured with your PC's Wi-Fi IPv4 address. Copy `.env.example` to `.env` on another machine:
  - **Physical Phone (Expo Go on same Wi-Fi):** `http://<YOUR_COMPUTER_LAN_IP>:8000/api`
  - **Android Emulator:** `http://10.0.2.2:8000/api`
  - **iOS Simulator:** `http://localhost:8000/api`
- You can also override and test the URL **inside the app** via the **Backend URL pill** on the Login screen or **Profile → FastAPI Backend URL**.

### 3. Start Expo
```powershell
cd "d:\Revanth PDD\MOOD PDD\mobile"
npx expo start
```
- **On your phone:** Install **Expo Go** (Android Play Store / iOS App Store) and scan the QR code shown in the terminal (ensure phone and PC are on the **same Wi-Fi**).
- **Android Emulator:** Press `a` in the Expo terminal.
- **Web Preview:** Run `npx expo start --web` (port `8081` is included in `ALLOWED_ORIGINS`).
- **If Windows Firewall blocks port `8000`:** Allow inbound TCP `8000` on your *Private* network, or run `npx expo start --tunnel` alongside an HTTPS backend tunnel.

## Security Notes

- Mobile clients send `client_type: "mobile"` and store `access_token` + `refresh_token` inside hardware-backed **Expo SecureStore** (Keychain/Keystore), never `AsyncStorage`.
- Never embed `MONGODB_URI`, `JWT_SECRET_KEY`, or Atlas credentials in the mobile app.
- Production builds must use **HTTPS** for `EXPO_PUBLIC_API_BASE_URL`.
