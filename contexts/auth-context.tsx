import { FacebookAuthBridge } from "@/components/auth/facebook-auth-bridge";
import { GoogleAuthBridge } from "@/components/auth/google-auth-bridge";
import {
  getFacebookSetupMessage,
  getGoogleSetupMessage,
  isFacebookConfigured,
  isGoogleConfigured
} from "@/lib/auth/config";
import {
  fetchFacebookProfile,
  fetchGoogleProfile,
  mapAppleCredential
} from "@/lib/auth/fetch-profile";
import { loginWithEmail } from "@/lib/auth/login";
import type { AuthUser, SignInResult } from "@/lib/auth/types";
import * as AppleAuthentication from "expo-apple-authentication";
import type { AuthSessionResult } from "expo-auth-session";
import * as SecureStore from "expo-secure-store";
import * as WebBrowser from "expo-web-browser";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import { Platform } from "react-native";

WebBrowser.maybeCompleteAuthSession();

const AUTH_STORAGE_KEY = "same_charge_auth_user";

type AuthContextValue = {
  user: AuthUser | null;
  isLoading: boolean;
  isSigningIn: boolean;
  signInWithGoogle: () => Promise<SignInResult>;
  signInWithFacebook: () => Promise<SignInResult>;
  signInWithApple: () => Promise<SignInResult>;
  signInWithEmail: (email: string, password: string) => Promise<SignInResult>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

async function persistUser(user: AuthUser | null) {
  if (!user) {
    await SecureStore.deleteItemAsync(AUTH_STORAGE_KEY);
    return;
  }
  await SecureStore.setItemAsync(AUTH_STORAGE_KEY, JSON.stringify(user));
}

async function readStoredUser(): Promise<AuthUser | null> {
  const raw = await SecureStore.getItemAsync(AUTH_STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSigningIn, setIsSigningIn] = useState(false);

  const googlePromptRef = useRef<(() => Promise<AuthSessionResult>) | null>(
    null
  );
  const facebookPromptRef = useRef<(() => Promise<AuthSessionResult>) | null>(
    null
  );
  const googleResolverRef = useRef<((result: SignInResult) => void) | null>(
    null
  );
  const facebookResolverRef = useRef<((result: SignInResult) => void) | null>(
    null
  );

  const googleConfigured = isGoogleConfigured();
  const facebookConfigured = isFacebookConfigured();

  useEffect(() => {
    readStoredUser()
      .then(setUser)
      .finally(() => setIsLoading(false));
  }, []);

  const completeSignIn = useCallback(async (nextUser: AuthUser) => {
    await persistUser(nextUser);
    setUser(nextUser);
    return { success: true as const, user: nextUser };
  }, []);

  const finishOAuth = useCallback(
    (
      resolverRef: React.MutableRefObject<((result: SignInResult) => void) | null>,
      result: SignInResult
    ) => {
      resolverRef.current?.(result);
      resolverRef.current = null;
      setIsSigningIn(false);
    },
    []
  );

  const handleGoogleResponse = useCallback(
    async (googleResponse: AuthSessionResult) => {
      if (!googleResolverRef.current) return;

      if (googleResponse.type === "cancel" || googleResponse.type === "dismiss") {
        finishOAuth(googleResolverRef, {
          success: false,
          error: "Sign-in cancelled.",
          cancelled: true
        });
        return;
      }

      if (googleResponse.type !== "success") {
        finishOAuth(googleResolverRef, {
          success: false,
          error: "Google sign-in failed. Please try again."
        });
        return;
      }

      try {
        const accessToken =
          googleResponse.authentication?.accessToken ??
          googleResponse.params?.access_token;

        if (!accessToken) {
          throw new Error("Google did not return an access token.");
        }

        const profile = await fetchGoogleProfile(accessToken);
        const result = await completeSignIn(profile);
        finishOAuth(googleResolverRef, result);
      } catch {
        finishOAuth(googleResolverRef, {
          success: false,
          error: "Google sign-in failed. Please try again."
        });
      }
    },
    [completeSignIn, finishOAuth]
  );

  const handleFacebookResponse = useCallback(
    async (facebookResponse: AuthSessionResult) => {
      if (!facebookResolverRef.current) return;

      if (
        facebookResponse.type === "cancel" ||
        facebookResponse.type === "dismiss"
      ) {
        finishOAuth(facebookResolverRef, {
          success: false,
          error: "Sign-in cancelled.",
          cancelled: true
        });
        return;
      }

      if (facebookResponse.type !== "success") {
        finishOAuth(facebookResolverRef, {
          success: false,
          error: "Facebook sign-in failed. Please try again."
        });
        return;
      }

      try {
        const accessToken =
          facebookResponse.authentication?.accessToken ??
          facebookResponse.params?.access_token;

        if (!accessToken) {
          throw new Error("Facebook did not return an access token.");
        }

        const profile = await fetchFacebookProfile(accessToken);
        const result = await completeSignIn(profile);
        finishOAuth(facebookResolverRef, result);
      } catch {
        finishOAuth(facebookResolverRef, {
          success: false,
          error: "Facebook sign-in failed. Please try again."
        });
      }
    },
    [completeSignIn, finishOAuth]
  );

  const registerGooglePrompt = useCallback(
    (prompt: () => Promise<AuthSessionResult>) => {
      googlePromptRef.current = prompt;
    },
    []
  );

  const registerFacebookPrompt = useCallback(
    (prompt: () => Promise<AuthSessionResult>) => {
      facebookPromptRef.current = prompt;
    },
    []
  );

  const signInWithGoogle = useCallback((): Promise<SignInResult> => {
    if (!googleConfigured) {
      return Promise.resolve({
        success: false,
        error: getGoogleSetupMessage()
      });
    }

    if (!googlePromptRef.current) {
      return Promise.resolve({
        success: false,
        error: "Google sign-in is still initializing. Please try again."
      });
    }

    return new Promise((resolve) => {
      googleResolverRef.current = resolve;
      setIsSigningIn(true);
      googlePromptRef.current?.();
    });
  }, [googleConfigured]);

  const signInWithFacebook = useCallback((): Promise<SignInResult> => {
    if (!facebookConfigured) {
      return Promise.resolve({
        success: false,
        error: getFacebookSetupMessage()
      });
    }

    if (!facebookPromptRef.current) {
      return Promise.resolve({
        success: false,
        error: "Facebook sign-in is still initializing. Please try again."
      });
    }

    return new Promise((resolve) => {
      facebookResolverRef.current = resolve;
      setIsSigningIn(true);
      facebookPromptRef.current?.();
    });
  }, [facebookConfigured]);

  const signInWithApple = useCallback(async (): Promise<SignInResult> => {
    if (Platform.OS !== "ios") {
      return {
        success: false,
        error: "Sign in with Apple is only available on iOS devices."
      };
    }

    const available = await AppleAuthentication.isAvailableAsync();
    if (!available) {
      return {
        success: false,
        error:
          "Apple Sign In is not available. Use a development build on a physical iOS device."
      };
    }

    setIsSigningIn(true);

    try {
      const credential = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL
        ]
      });

      return await completeSignIn(mapAppleCredential(credential));
    } catch (error: unknown) {
      if (
        error &&
        typeof error === "object" &&
        "code" in error &&
        error.code === "ERR_REQUEST_CANCELED"
      ) {
        return {
          success: false,
          error: "Sign-in cancelled.",
          cancelled: true
        };
      }

      return {
        success: false,
        error: "Apple sign-in failed. Please try again."
      };
    } finally {
      setIsSigningIn(false);
    }
  }, [completeSignIn]);

  const signInWithEmail = useCallback(
    async (email: string, password: string): Promise<SignInResult> => {
      setIsSigningIn(true);
      try {
        const data = await loginWithEmail({ email, password });

        if (!data.token) {
          return {
            success: false,
            error: "Sign-in failed. No token was returned."
          };
        }

        return await completeSignIn({
          id: data.userId ?? data.id ?? data.email,
          email: data.email,
          name: data.name,
          photoUrl: null,
          provider: "email",
          token: data.token,
          role: data.role ?? null
        });
      } catch (error) {
        return {
          success: false,
          error:
            error instanceof Error
              ? error.message
              : "Sign-in failed. Please try again."
        };
      } finally {
        setIsSigningIn(false);
      }
    },
    [completeSignIn]
  );

  const signOut = useCallback(async () => {
    await persistUser(null);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      isLoading,
      isSigningIn,
      signInWithGoogle,
      signInWithFacebook,
      signInWithApple,
      signInWithEmail,
      signOut
    }),
    [
      user,
      isLoading,
      isSigningIn,
      signInWithGoogle,
      signInWithFacebook,
      signInWithApple,
      signInWithEmail,
      signOut
    ]
  );

  return (
    <AuthContext.Provider value={value}>
      {googleConfigured && (
        <GoogleAuthBridge
          onRegisterPrompt={registerGooglePrompt}
          onResponse={handleGoogleResponse}
        />
      )}
      {facebookConfigured && (
        <FacebookAuthBridge
          onRegisterPrompt={registerFacebookPrompt}
          onResponse={handleFacebookResponse}
        />
      )}
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
