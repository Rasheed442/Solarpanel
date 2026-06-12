export function isPaystackCheckoutComplete(url: string): boolean {
  try {
    const parsed = new URL(url);

    if (parsed.hostname.includes("checkout.paystack.com")) {
      return false;
    }

    if (
      parsed.searchParams.has("trxref") ||
      parsed.searchParams.has("reference") ||
      parsed.searchParams.has("transaction_id")
    ) {
      return true;
    }

    if (
      /samecharge\.(net|com)/i.test(parsed.hostname) &&
      /callback|verify|payment|rent/i.test(parsed.pathname)
    ) {
      return true;
    }
  } catch {
    return false;
  }

  return false;
}
