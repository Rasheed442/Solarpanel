import {
  openBrowserAsync,
  WebBrowserPresentationStyle
} from "expo-web-browser";

/** Fallback when a screen cannot host the in-app WebView modal. */
export async function openPaymentCheckout(url: string): Promise<void> {
  await openBrowserAsync(url, {
    presentationStyle: WebBrowserPresentationStyle.FULL_SCREEN,
    showInRecents: false
  });
}
