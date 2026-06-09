export type AuthProvider = "google" | "facebook" | "apple" | "email";

export type AuthUser = {
  id: string;
  email: string | null;
  name: string | null;
  photoUrl: string | null;
  provider: AuthProvider;
  token?: string | null;
  role?: string | null;
};

export type SignInResult =
  | { success: true; user: AuthUser }
  | { success: false; error: string; cancelled?: boolean };
