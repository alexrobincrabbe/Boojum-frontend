# Boojum Android (Capacitor)

This folder wraps the existing React web app with Capacitor so Android users can play in the same multiplayer rooms as website users.

- App name: `Boojum`
- Package ID: `com.boojumgames.app`
- Production API: `https://api.boojumgames.com/api`
- Production WebSockets: `wss://api.boojumgames.com`

The website build is unchanged. Android uses `npm run build:android`, which loads `.env.android`.

## Prerequisites

- Node.js 22+
- JDK 21 (`JAVA_HOME`)
- Android SDK with platform 36 and build-tools 36
- `ANDROID_HOME` pointing at the SDK

This machine currently uses:

```bash
export ANDROID_HOME="$HOME/Android/Sdk"
export JAVA_HOME="$HOME/.local/jdks/jdk-21"
```

## Everyday commands

```bash
npm run test                 # web production build
npm run lint                 # existing ESLint check
npm run build:android        # React build with production HTTPS/WSS URLs
npm run cap:sync             # build + copy into the Android project
npm run cap:open             # open Android Studio
npm run android:debug        # debug APK
npm run android:run          # install/run on emulator or device
npm run android:test         # install the debug APK and launch the app
npm run android:bundle       # release AAB (requires signing credentials)
```

Debug APK output:

`android/app/build/outputs/apk/debug/app-debug.apk`

## Google Sign-In on Android

The website Google Identity Services popup does not work inside an Android WebView. The Android app opens Google Sign-In in the system browser with PKCE, then returns through:

`https://www.boojumgames.com/oauth/android-callback`

That page deep-links back to `com.boojumgames.app://oauth/callback`.

Before Google Sign-In works in production:

1. Deploy the frontend so `/oauth/android-callback` is live.
2. Deploy the backend `/api/google/exchange-code/` endpoint.
3. In Google Cloud Console, add these authorized redirect URIs to the existing Web client:
   - `https://www.boojumgames.com/oauth/android-callback`
   - `https://boojumgames.com/oauth/android-callback`
4. Username/password login works without those Google Console changes.

Existing Google accounts continue to use the same backend `/api/google/login/` flow after the access token is obtained.

## Backend changes required in production

Deploy the Django changes in `Boojum-backend`:

- CORS / CSRF origins for Capacitor: `https://localhost`, `http://localhost`, `capacitor://localhost`
- `POST /api/google/exchange-code/`
- `POST /api/account/delete/`
- `POST /api/moderation/report/`
- Migration `userprofile.0027_contentreport`

WebSockets currently do not use an Origin validator, so Android clients can join the same rooms once CORS allows the REST calls.

Until the backend is deployed, Android login and gameplay against production will fail CORS checks from `https://localhost`.

## Local emulator testing against Django

The production APK talks to `https://api.boojumgames.com`. To test login and multiplayer against a local backend:

```bash
adb reverse tcp:8000 tcp:8000
# Temporarily set allowMixedContent to true in capacitor.config.ts for this HTTP test only.
VITE_API_BASE_URL=http://127.0.0.1:8000/api \
VITE_WS_BASE_URL=http://127.0.0.1:8000 \
npm run cap:sync
npm run android:debug
```

Debug builds allow cleartext traffic so the emulator can reach a local HTTP server. Release builds keep cleartext disabled. Restore `allowMixedContent: false` and `webContentsDebuggingEnabled: false`, then rebuild before shipping.

Local Daphne must load `.env` before WebSocket consumers import Cloudinary. `boojum/asgi.py` now does that so local Android gameplay can load profile pictures.

## Google Play policy notes

Implemented in the app/backend:

- Privacy policy page, updated for the Android app
- In-app account deletion
- Chat/forum reporting and local block
- Existing profanity filter

Still required outside this repo:

- Host the privacy policy at a public URL in Play Console (`https://www.boojumgames.com/privacy-policy`)
- Complete the Play Data safety form
- Provide a public account-deletion URL if Play asks for one; in-app deletion is already available
- Digital goods: Google Play Billing is required if Premium is sold inside the Android app. Stripe Checkout is hidden in the Android UI. Existing Premium entitlements still apply. Selling Premium in-app later needs Play Billing plus backend receipt validation.

## Signing a release APK or AAB

Never commit the keystore or `keystore.properties`. See `ANDROID_RELEASE.md` for the current upload keystore path, signed artifact locations, and Play submission notes.

```bash
npm run android:sign-setup
npm run android:release-apk
npm run android:bundle
```
