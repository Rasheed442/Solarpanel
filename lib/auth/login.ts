const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL ?? "https://api.samecharge.net";

export type LoginRequest = {
  email: string;
  password: string;
};

export type LoginResponse = {
  token: string;
  name: string;
  email: string;
  role?: string;
  message?: string;
  userId?: string;
  id?: string;
};

type ApiErrorBody = {
  message?: string;
  error?: string;
  errors?: Record<string, string[]>;
};

export class LoginError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "LoginError";
  }
}

function getApiBaseUrl(): string {
  if (!API_BASE_URL) {
    throw new LoginError(
      "API is not configured. Set EXPO_PUBLIC_API_BASE_URL in .env."
    );
  }
  return API_BASE_URL.replace(/\/$/, "");
}

async function parseErrorMessage(
  response: Response,
  fallback: string
): Promise<string> {
  const data = (await response.json().catch(() => null)) as ApiErrorBody | null;
  if (!data) return fallback;

  if (data.message) return data.message;
  if (data.error) return data.error;

  if (data.errors) {
    const first = Object.values(data.errors).flat()[0];
    if (first) return first;
  }

  return fallback;
}

export function validateLoginForm(email: string, password: string): string | null {
  if (!email.trim()) {
    return "Please enter your email address.";
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return "Please enter a valid email address.";
  }
  if (!password) {
    return "Please enter your password.";
  }
  return null;
}

export async function loginWithEmail(
  payload: LoginRequest
): Promise<LoginResponse> {
  const validationError = validateLoginForm(payload.email, payload.password);
  if (validationError) {
    throw new LoginError(validationError);
  }

  const response = await fetch(`${getApiBaseUrl()}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: payload.email.trim(),
      password: payload.password
    })
  });

  if (!response.ok) {
    throw new LoginError(
      await parseErrorMessage(response, "Sign-in failed. Please try again.")
    );
  }

  const raw = await response.text();
  if (!raw.trim()) {
    throw new LoginError("Invalid response from the server.");
  }

  try {
    return JSON.parse(raw) as LoginResponse;
  } catch {
    throw new LoginError("Invalid response from the server.");
  }
}
