# Social sign-in setup (Google, Facebook, Apple)

Same-Charge uses Expo Auth Session for Google and Facebook, and `expo-apple-authentication` for Apple.

## 1. Environment variables

```bash
cp .env.example .env
```

Fill in client IDs, then restart with a clean cache:

```bash
npx expo start -c
```

## 2. Google

1. Open [Google Cloud Console](https://console.cloud.google.com/apis/credentials).
2. Create an OAuth 2.0 client for each platform you need:
   - **Web** → `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`
   - **iOS** → bundle ID `com.mobile.app`
   - **Android** → package `com.mobile.app`
   - **Expo** (for Expo Go) → `EXPO_PUBLIC_GOOGLE_EXPO_CLIENT_ID`
3. Authorized redirect URI for Expo Go:
   - Run `npx expo start` and note the redirect from logs, or use `https://auth.expo.io/@YOUR_EXPO_USERNAME/mobile`

## 3. Facebook

1. Create an app at [Meta for Developers](https://developers.facebook.com/).
2. Add **Facebook Login** → Settings → Valid OAuth Redirect URIs:
   - `https://auth.expo.io/@YOUR_EXPO_USERNAME/mobile`
3. Set `EXPO_PUBLIC_FACEBOOK_APP_ID` to the App ID.

## 4. Apple

1. In [Apple Developer](https://developer.apple.com/), enable **Sign in with Apple** for App ID `com.mobile.app`.
2. Build with EAS or `npx expo run:ios` (Apple Sign In does not work on Android).
3. Test on a real iOS device or simulator with an Apple ID.

## 5. Production builds

After adding native plugins, create a new development build:

```bash
npx expo prebuild
npx expo run:ios
# or
eas build --profile preview --platform ios
```

Google/Facebook in **Expo Go** only work when `EXPO_PUBLIC_GOOGLE_EXPO_CLIENT_ID` and Facebook redirect URIs are configured for your Expo account.
