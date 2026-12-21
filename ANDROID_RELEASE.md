# Boojum Android release

This document covers the signed Android artifacts, phone testing, future updates, and the remaining production / Play Console work.

## Signed artifacts

| File | Path |
| --- | --- |
| Signed release APK | `/home/alex/Documents/boojum/Boojum-frontend/android/app/build/outputs/apk/release/app-release.apk` |
| Signed release AAB | `/home/alex/Documents/boojum/Boojum-frontend/android/app/build/outputs/bundle/release/app-release.aab` |

App identity:

- Name: `Boojum`
- Application ID: `com.boojumgames.app`
- Version name: `1.0`
- Version code: `1`
- Min SDK: 24
- Target / compile SDK: 36

Upload certificate:

- Alias: `boojum-upload`
- Keystore: `/home/alex/keystores/boojum-upload.jks`
- SHA-256: `d5b3a8cc6bdbc131dc8477d46493bee269c8d996aa7b03aa3a5361be8807dc42`
- SHA-1: `d533e7a03ccf2c2bc428a1ab6db245188fc0c6ad`

The APK verified with APK Signature Scheme v2. The AAB verified with `jarsigner`. Both are signed with the upload keystore above.

## Supply the upload password securely

Do not paste the password into chat, email, or a shell command.

From `Boojum-frontend`:

```bash
npm run android:sign-setup
```

That script prompts with hidden input, writes Git-ignored `android/keystore.properties` with mode `600`, and checks that the keystore unlocks. The password and keystore stay out of Git.

You can also set these environment variables in a private shell session:

- `BOOJUM_UPLOAD_STORE_FILE`
- `BOOJUM_UPLOAD_STORE_PASSWORD`
- `BOOJUM_UPLOAD_KEY_ALIAS`
- `BOOJUM_UPLOAD_KEY_PASSWORD`

If the key password and keystore password are identical, `BOOJUM_UPLOAD_KEY_PASSWORD` can be omitted.

## Install the APK on your Android phone

1. Copy `app-release.apk` to the phone, or connect the phone with USB debugging enabled.
2. On the phone, allow installs from the file manager or browser if Android asks.
3. USB install:

```bash
adb install -r /home/alex/Documents/boojum/Boojum-frontend/android/app/build/outputs/apk/release/app-release.apk
```

4. Open **Boojum** from the launcher.

The release APK talks to the production API. Username login, Google Sign-In, account deletion, reporting, and multiplayer against production will fail until the backend and frontend changes below are deployed.

## Manual testing checklist

Use the signed release APK on a physical phone after the production backend and frontend are deployed.

- [ ] App installs and shows the Boojum icon and splash screen
- [ ] Status bar, navigation bar, and safe-area padding look correct
- [ ] Guest home, lobby, and bottom navigation work
- [ ] Username/password login with an existing website account
- [ ] Google Sign-In opens the system browser, not an embedded WebView
- [ ] Existing Google website account signs into the same Boojum user
- [ ] Join a live room and play against a website user
- [ ] Submit words by swiping the board
- [ ] Hardware back closes overlays, then leaves the room, then minimises the app
- [ ] Keyboard does not cover login or chat inputs
- [ ] Background the app, resume, and confirm the game reconnects without duplicate players
- [ ] Report and block a chat or forum message
- [ ] Delete a throwaway account from Dashboard → Account Details
- [ ] Premium purchase buttons are hidden; existing Premium access still works
- [ ] Privacy policy opens and mentions the Android app and account deletion

## Build future Android updates

1. Increase `versionCode` and, if needed, `versionName` in `android/app/build.gradle`.
2. Keep the same upload keystore and alias.
3. From `Boojum-frontend`:

```bash
export ANDROID_HOME="$HOME/Android/Sdk"
export JAVA_HOME="$HOME/.local/jdks/jdk-21"
npm run test
npm run android:release-apk
npm run android:bundle
```

4. Confirm signatures:

```bash
$ANDROID_HOME/build-tools/$(ls "$ANDROID_HOME/build-tools" | tail -1)/apksigner verify --print-certs \
  android/app/build/outputs/apk/release/app-release.apk

jarsigner -verify android/app/build/outputs/bundle/release/app-release.aab
```

Play Store updates must use a higher `versionCode` and the same upload key.

## Production deployment still required

Production has **not** been updated. Do not deploy until you confirm.

Current production status:

- `https://api.boojumgames.com` does not allow origin `https://localhost`
- `POST /api/google/exchange-code/` returns 404
- Production frontend JavaScript does not contain `/oauth/android-callback`
- Production `userprofile` migrations stop at `0026_clear_legacy_stripe_ids`

### Backend (`Boojum-backend` → Heroku app `booum-backend`)

Deploy these local changes:

- CORS / CSRF origins: `https://localhost`, `http://localhost`, `capacitor://localhost`
- `POST /api/google/exchange-code/`
- `POST /api/account/delete/`
- `POST /api/moderation/report/`
- `userprofile.0027_contentreport`
- `boojum/asgi.py` local `.env` load order

After the Heroku deploy, apply the migration:

```bash
heroku run python manage.py migrate userprofile -a booum-backend
```

Confirm:

```bash
heroku run python manage.py showmigrations userprofile -a booum-backend
```

`0027_contentreport` must show `[X]`.

### Frontend (`Boojum-frontend` → Vercel)

Deploy the React changes so these routes and features go live:

- `/oauth/android-callback`
- Account deletion UI
- Report / block UI
- Updated privacy policy

Vercel already rewrites unknown paths to `index.html`, so the callback route will work after deploy.

## Google Cloud Console

The existing Google OAuth web client is unchanged. A live authorize request using the production client ID accepted both redirect URIs:

- `https://www.boojumgames.com/oauth/android-callback`
- `https://boojumgames.com/oauth/android-callback`

Still confirm in Google Cloud Console that those two URIs are listed on the **same existing Web client** used by the website. Do not create a replacement client; existing Google users must keep the same Google account mapping.

If a URI is missing, add it under Authorized redirect URIs. No Android package-name / SHA-1 client is required for this browser + PKCE flow.

## Google Play Console

Still required before submission:

- Create the Play app for `com.boojumgames.app`
- Upload the signed AAB
- Enrol in Play App Signing and keep the upload keystore safe
- Set the privacy policy URL to `https://www.boojumgames.com/privacy-policy`
- Complete the Data safety form
- Provide a public account-deletion URL if asked; in-app deletion is already implemented
- Complete content rating, target audience, and ads declarations
- Declare that the app contains user-generated content and describe reporting / blocking
- Do **not** sell Premium inside the Android app unless Google Play Billing is added. Stripe checkout is hidden in the Android UI.

## Unresolved issues and untested items

- Production login, Google Sign-In, account deletion, reporting, and multiplayer are blocked until the backend and frontend are deployed.
- Google Sign-In on a physical phone has not been tested end to end.
- Physical-phone install of the signed APK has not been tested in this session.
- Django unit tests could not create a test database in this environment (`permission denied to create database`).
- Existing ESLint currently reports pre-existing errors; the release check used here is the production TypeScript/Vite build.
- If Android kills the app while the Google browser is open, the PKCE session can be lost and the user must start Google Sign-In again.
- Lobby chat, game chat, forum posts, and doodle comments can be reported. Staff review reports in Django admin.
- Play Billing is not implemented. Premium purchases remain on the website.
- The signed APK/AAB currently use version code `1`. Increment this before any later Play upload.
