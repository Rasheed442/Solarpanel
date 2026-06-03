import { authConfig } from "@/lib/auth/config";
import * as Facebook from "expo-auth-session/providers/facebook";
import type { AuthSessionResult } from "expo-auth-session";
import React, { useEffect } from "react";

type FacebookAuthBridgeProps = {
  onRegisterPrompt: (prompt: () => Promise<AuthSessionResult>) => void;
  onResponse: (response: AuthSessionResult) => void;
};

export function FacebookAuthBridge({
  onRegisterPrompt,
  onResponse
}: FacebookAuthBridgeProps) {
  const [, facebookResponse, promptFacebookAsync] = Facebook.useAuthRequest({
    clientId: authConfig.facebook.appId,
    scopes: ["public_profile", "email"]
  });

  useEffect(() => {
    onRegisterPrompt(promptFacebookAsync);
  }, [onRegisterPrompt, promptFacebookAsync]);

  useEffect(() => {
    if (facebookResponse) {
      onResponse(facebookResponse);
    }
  }, [facebookResponse, onResponse]);

  return null;
}
