import type { AuthProvider, AuthUser } from "./types";

type GoogleUserInfo = {
  sub: string;
  email?: string;
  name?: string;
  picture?: string;
};

type FacebookUserInfo = {
  id: string;
  email?: string;
  name?: string;
  picture?: { data?: { url?: string } };
};

export async function fetchGoogleProfile(
  accessToken: string
): Promise<AuthUser> {
  const response = await fetch(
    "https://www.googleapis.com/oauth2/v3/userinfo",
    {
      headers: { Authorization: `Bearer ${accessToken}` }
    }
  );

  if (!response.ok) {
    throw new Error("Could not load your Google profile.");
  }

  const data = (await response.json()) as GoogleUserInfo;

  return {
    id: data.sub,
    email: data.email ?? null,
    name: data.name ?? null,
    photoUrl: data.picture ?? null,
    provider: "google"
  };
}

export async function fetchFacebookProfile(
  accessToken: string
): Promise<AuthUser> {
  const params = new URLSearchParams({
    fields: "id,name,email,picture",
    access_token: accessToken
  });

  const response = await fetch(
    `https://graph.facebook.com/me?${params.toString()}`
  );

  if (!response.ok) {
    throw new Error("Could not load your Facebook profile.");
  }

  const data = (await response.json()) as FacebookUserInfo;

  return {
    id: data.id,
    email: data.email ?? null,
    name: data.name ?? null,
    photoUrl: data.picture?.data?.url ?? null,
    provider: "facebook"
  };
}

export function mapAppleCredential(
  credential: import("expo-apple-authentication").AppleAuthenticationCredential
): AuthUser {
  const fullName = credential.fullName;
  const name = fullName
    ? [fullName.givenName, fullName.familyName].filter(Boolean).join(" ")
    : null;

  return {
    id: credential.user,
    email: credential.email ?? null,
    name: name || null,
    photoUrl: null,
    provider: "apple" as AuthProvider
  };
}
