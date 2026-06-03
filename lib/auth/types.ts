export type AuthProvider = "google" | "facebook" | "apple";

export type AuthUser = {
  id: string;
  email: string | null;
  name: string | null;
  photoUrl: string | null;
  provider: AuthProvider;
};

export type SignInResult =
  | { success: true; user: AuthUser }
  | { success: false; error: string; cancelled?: boolean };
