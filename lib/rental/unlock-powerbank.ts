const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL ?? "https://api.samecharge.net";

export type RentalDuration = {
  id: string;
  label: string;
  hours: number;
  priceNgn: number;
};

export type CabinetPricing = {
  hours: number;
  price: number;
};

export type CabinetPowerbank = {
  id: string;
  status: string;
  slot: number | null;
};

export type AvailableCabinet = {
  id: string;
  deviceId: string;
  barcode: string | null;
  address: string;
  latitude: number;
  longitude: number;
  operationMode: string;
  availableCount: number;
  managerName: string;
  managerPhone: string;
};

export type CabinetDetails = AvailableCabinet & {
  pricing: CabinetPricing[];
  powerbanks: CabinetPowerbank[];
};

export type RentalFormData = {
  deviceId: string;
  fullName: string;
  email: string;
  phone: string;
  duration: RentalDuration;
};

export type RentalFieldErrors = Partial<
  Record<"phone" | "duration" | "form", string>
>;

export type PasswordFieldErrors = Partial<
  Record<"password" | "confirmPassword" | "form", string>
>;

export type RegisterUserResponse = {
  message: string;
  userId: string;
};

export type InitRentResponse = {
  authorization_url: string;
  reference: string;
};

type InitRentApiResponse = InitRentResponse & {
  authorizationUrl?: string;
};

type ApiErrorBody = {
  message?: string;
  error?: string;
  errors?: Record<string, string[]>;
};

export class RentalApiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RentalApiError";
  }
}

/** @deprecated Use RentalApiError */
export class UnlockPowerBankError extends RentalApiError {}

function getApiBaseUrl(): string {
  if (!API_BASE_URL) {
    throw new RentalApiError(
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

async function parseJsonResponse<T>(response: Response): Promise<T> {
  const contentType = response.headers.get("content-type") ?? "";
  const raw = await response.text();

  if (!raw.trim()) {
    throw new RentalApiError("Empty response from the server.");
  }

  if (contentType.includes("text/html") || raw.trimStart().startsWith("<!")) {
    throw new RentalApiError(
      "Received a web page instead of API data. Set EXPO_PUBLIC_API_BASE_URL to your API host (e.g. https://api.samecharge.net)."
    );
  }

  try {
    return JSON.parse(raw) as T;
  } catch {
    throw new RentalApiError("Invalid response from the server.");
  }
}

async function apiGet<T>(path: string): Promise<T> {
  const response = await fetch(`${getApiBaseUrl()}${path}`);
  if (!response.ok) {
    throw new RentalApiError(
      await parseErrorMessage(response, "Request failed. Please try again.")
    );
  }

  return parseJsonResponse<T>(response);
}

async function apiPost<T>(
  path: string,
  body: unknown,
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json"
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    method: "POST",
    headers,
    body: JSON.stringify(body)
  });

  if (!response.ok) {
    throw new RentalApiError(
      await parseErrorMessage(response, "Request failed. Please try again.")
    );
  }

  return parseJsonResponse<T>(response);
}

/** Extract deviceId from Same-Charge QR URLs like https://samecharge.net/rent?deviceId=RL-LAG-001 */
export function parseDeviceIdFromQr(qrData: string): string | null {
  const trimmed = qrData.trim();

  try {
    const url = new URL(trimmed);
    const fromQuery =
      url.searchParams.get("deviceId") ?? url.searchParams.get("device_id");
    if (fromQuery) return fromQuery;
  } catch {
    // Not a URL — fall through to raw ID check.
  }

  if (/^RL[A-Z0-9-]+$/i.test(trimmed)) {
    return trimmed;
  }

  return null;
}

export function pricingToDurations(pricing: CabinetPricing[]): RentalDuration[] {
  return pricing.map((item) => ({
    id: `${item.hours}h`,
    hours: item.hours,
    priceNgn: item.price,
    label: `${item.hours} Hour${item.hours === 1 ? "" : "s"} - ₦${item.price.toLocaleString("en-NG")}`
  }));
}

export async function fetchAvailableCabinets(): Promise<AvailableCabinet[]> {
  const data = await apiGet<AvailableCabinet[]>("/api/cabinets/available");

  if (!Array.isArray(data)) {
    throw new RentalApiError("Invalid cabinet list received from the server.");
  }

  return data;
}

export async function fetchCabinet(deviceId: string): Promise<CabinetDetails> {
  const encodedId = encodeURIComponent(deviceId);
  const data = await apiGet<CabinetDetails>(`/api/cabinets/${encodedId}`);

  if (!data.deviceId || !Array.isArray(data.pricing)) {
    throw new RentalApiError("Invalid cabinet data received from the server.");
  }

  return data;
}

export function hasFieldErrors<T extends Record<string, string | undefined>>(
  errors: T
): boolean {
  return Object.values(errors).some(Boolean);
}

export function validateRentalForm(
  data: Partial<RentalFormData>
): RentalFieldErrors {
  const errors: RentalFieldErrors = {};

  if (!data.fullName?.trim() || !data.email?.trim()) {
    errors.form = "Please sign in to continue with your rental.";
  }

  if (!data.phone?.trim()) {
    errors.phone = "Please enter your phone number.";
  } else if (data.phone.replace(/\D/g, "").length < 7) {
    errors.phone = "Please enter a valid phone number.";
  }

  if (!data.duration) {
    errors.duration = "Please select a rental duration.";
  }

  return errors;
}

export function validatePasswordForm(
  password: string,
  confirmPassword: string
): PasswordFieldErrors {
  const errors: PasswordFieldErrors = {};

  if (!password) {
    errors.password = "Please enter a password.";
  } else if (password.length < 8) {
    errors.password = "Password must be at least 8 characters.";
  }

  if (!confirmPassword) {
    errors.confirmPassword = "Please confirm your password.";
  } else if (password !== confirmPassword) {
    errors.confirmPassword = "Passwords do not match.";
  }

  return errors;
}

export async function registerUser(payload: {
  name: string;
  email: string;
  password: string;
}): Promise<RegisterUserResponse> {
  const data = await apiPost<RegisterUserResponse>("/api/auth/register", {
    name: payload.name.trim(),
    email: payload.email.trim(),
    password: payload.password
  });

  if (!data.userId) {
    throw new RentalApiError("Registration failed. No user ID was returned.");
  }

  return data;
}

export async function initRent(
  payload: {
    deviceId: string;
    email: string;
    hours: number;
  },
  token?: string | null
): Promise<InitRentResponse> {
  const data = await apiPost<InitRentApiResponse>(
    "/api/rent/init",
    {
      deviceId: payload.deviceId,
      email: payload.email.trim(),
      hours: payload.hours
    },
    token
  );

  const authorization_url =
    data.authorization_url ?? data.authorizationUrl ?? "";
  const reference = data.reference ?? "";

  if (!authorization_url || !reference) {
    throw new RentalApiError(
      "Payment could not be started. Missing checkout details."
    );
  }

  return { authorization_url, reference };
}
