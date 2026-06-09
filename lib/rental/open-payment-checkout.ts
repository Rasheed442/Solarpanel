import { Linking } from "react-native";
import {
  openBrowserAsync,
  WebBrowserPresentationStyle
} from "expo-web-browser";

export async function openPaymentCheckout(url: string): Promise<void> {
  const canOpen = await Linking.canOpenURL(url);
  if (canOpen) {
    await Linking.openURL(url);
    return;
  }

  await openBrowserAsync(url, {
    presentationStyle: WebBrowserPresentationStyle.FULL_SCREEN,
    showInRecents: true
  });
}
