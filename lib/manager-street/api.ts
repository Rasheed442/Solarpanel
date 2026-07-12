import type { AuthUser } from "@/lib/auth/types";

const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL ?? "https://api.samecharge.net";

export interface Powerbank {
  id: string;
  powerbankId: string;
  status: "available" | "rented" | "maintenance";
  batteryLevel: number;
  slot: number;
}

export interface Pricing {
  id: number;
  hours: number;
  price: number;
}

export interface ManagerStreetCabinet {
  id: string;
  deviceId: string;
  address: string;
  latitude: number;
  longitude: number;
  operationMode: "manual" | "automatic";
  powerbanks: Powerbank[];
  pricing: Pricing[];
}

export interface ManagerStreetRentRequest {
  deviceId: string;
  email: string;
  hours: number;
  slot: number;
  reference: string;
}

export interface ManagerStreetRentResponse {
  message: string;
  rentalId: string;
  powerbankId: string;
  expectedReturnTime: string;
  cabinet: {
    deviceId: string;
    address: string;
    latitude: number;
    longitude: number;
    managerPhone: string;
  };
}

export async function fetchManagerStreetCabinets(
  user: AuthUser | null
): Promise<ManagerStreetCabinet[]> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (user?.token) {
    headers["Authorization"] = `Bearer ${user.token}`;
  }

  const response = await fetch(
    `${API_BASE_URL}/api/manager-street/cabinets`,
    {
      headers,
    }
  );

  if (!response.ok) {
    throw new Error("Failed to fetch manager-street cabinets");
  }

  return response.json();
}

export async function rentPowerBankManagerStreet(
  data: ManagerStreetRentRequest,
  user: AuthUser | null
): Promise<ManagerStreetRentResponse> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (user?.token) {
    headers["Authorization"] = `Bearer ${user.token}`;
  }

  const response = await fetch(`${API_BASE_URL}/api/rent`, {
    method: "POST",
    headers,
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    throw new Error("Failed to rent power bank");
  }

  return response.json();
}
