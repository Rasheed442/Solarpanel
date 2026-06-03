import { Platform } from "react-native";

export const authConfig = {
  google: {
    expoClientId: process.env.EXPO_PUBLIC_GOOGLE_EXPO_CLIENT_ID ?? "",
    iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID ?? "",
    androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID ?? "",
    webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ?? ""
  },
  facebook: {
    appId: process.env.EXPO_PUBLIC_FACEBOOK_APP_ID ?? ""
  }
};

export function isGoogleConfigured(): boolean {
  const { expoClientId, iosClientId, androidClientId, webClientId } =
    authConfig.google;
  if (Platform.OS === "ios") return Boolean(iosClientId || expoClientId);
  if (Platform.OS === "android")
    return Boolean(androidClientId || expoClientId);
  return Boolean(webClientId || expoClientId);
}

export function isFacebookConfigured(): boolean {
  return Boolean(authConfig.facebook.appId);
}

export function getGoogleSetupMessage(): string {
  return "Add Google OAuth client IDs to .env (see .env.example), then restart Expo.";
}

export function getFacebookSetupMessage(): string {
  return "Add EXPO_PUBLIC_FACEBOOK_APP_ID to .env (see .env.example), then restart Expo.";
}
