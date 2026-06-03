import { authConfig } from "@/lib/auth/config";
import * as Google from "expo-auth-session/providers/google";
import type { AuthSessionResult } from "expo-auth-session";
import React, { useEffect } from "react";

type GoogleAuthBridgeProps = {
  onRegisterPrompt: (prompt: () => Promise<AuthSessionResult>) => void;
  onResponse: (response: AuthSessionResult) => void;
};

export function GoogleAuthBridge({
  onRegisterPrompt,
  onResponse
}: GoogleAuthBridgeProps) {
  const [, googleResponse, promptGoogleAsync] = Google.useAuthRequest({
    expoClientId: authConfig.google.expoClientId || undefined,
    iosClientId: authConfig.google.iosClientId || undefined,
    androidClientId: authConfig.google.androidClientId || undefined,
    webClientId: authConfig.google.webClientId || undefined,
    scopes: ["profile", "email"]
  });

  useEffect(() => {
    onRegisterPrompt(promptGoogleAsync);
  }, [onRegisterPrompt, promptGoogleAsync]);

  useEffect(() => {
    if (googleResponse) {
      onResponse(googleResponse);
    }
  }, [googleResponse, onResponse]);

  return null;
}
