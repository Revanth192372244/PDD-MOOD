# SerenePulse Mobile Appium Tests (Node.js)

Dedicated Node.js folder housing both:
1. **Appium 2 / WebdriverIO configs & specs** for real Android (UiAutomator2) & iOS (XCUITest) emulators/devices.
2. **Automated CI Mobile Suite (`run-mobile-suite.js`)** executing **65 real checks**:
   - **Live Mobile API E2E** against the FastAPI backend using `client_type: "mobile"`, Bearer JWT, rotating refresh tokens, reuse detection, CRUD, journal linking, analytics, cross-user isolation, export, and cascading deletion.
   - **Appium & React Native/Expo Contract Validation** inspecting `mobile/app.json`, `package.json`, SecureStore usage, navigator tabs, screens, charts, and Appium WebdriverIO configs/specs.

## Run Commands

### CI / Headless Mobile Suite (No emulator required)
```bash
MOBILE_API_BASE_URL=http://localhost:8000/api node run-mobile-suite.js
```

### Real Android Emulator / Device (Appium 2)
```bash
npm install -D @wdio/cli @wdio/local-runner @wdio/mocha-framework @wdio/spec-reporter webdriverio
appium &
npm run test:android
```

### Real iOS Simulator (macOS + Appium 2)
```bash
npm run test:ios
```
