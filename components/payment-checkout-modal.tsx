import { isPaystackCheckoutComplete } from "@/lib/rental/paystack-checkout";
import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { WebView } from "react-native-webview";

interface PaymentCheckoutModalProps {
  visible: boolean;
  url: string;
  onClose: () => void;
  onComplete?: (finalUrl: string) => void;
}

export function PaymentCheckoutModal({
  visible,
  url,
  onClose,
  onComplete
}: PaymentCheckoutModalProps) {
  const [isLoading, setIsLoading] = useState(true);

  const handleNavigationChange = (nextUrl: string) => {
    if (isPaystackCheckoutComplete(nextUrl)) {
      onComplete?.(nextUrl);
    }
  };

  if (!url) return null;

  return (
          <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>

    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.closeBtn}
            onPress={onClose}
            accessibilityLabel="Close payment"
          >
            <Ionicons name="close" size={24} color="black" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Complete Payment</Text>
          <View style={styles.headerSpacer} />
        </View>

        <View style={styles.webviewContainer}>
          <WebView
            source={{ uri: url }}
            style={styles.webview}
            onLoadStart={() => setIsLoading(true)}
            onLoadEnd={() => setIsLoading(false)}
            onNavigationStateChange={(event) =>
              handleNavigationChange(event.url)
            }
            onShouldStartLoadWithRequest={(request) => {
              handleNavigationChange(request.url);
              return true;
            }}
            javaScriptEnabled
            domStorageEnabled
            sharedCookiesEnabled
            thirdPartyCookiesEnabled
            setSupportMultipleWindows={false}
            startInLoadingState
          />
          {isLoading ? (
            <View style={styles.loadingOverlay}>
              <ActivityIndicator size="large" color="#00ff88" />
              <Text style={styles.loadingText}>Loading Paystack checkout...</Text>
            </View>
          ) : null}
        </View>
    </Modal>
      </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#050505"
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 8,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.08)",
    paddingTop: 50
  },
  closeBtn: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center"
  },
  headerTitle: {
    color: "#ffffff",
    fontSize: 17,
    fontFamily: "Geist Bold",
    fontWeight: "700"
  },
  headerSpacer: {
    width: 40
  },
  webviewContainer: {
    flex: 1
  },
  webview: {
    flex: 1,
    backgroundColor: "#ffffff"
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#050505",
    gap: 12
  },
  loadingText: {
    color: "rgba(255, 255, 255, 0.7)",
    fontSize: 14,
    fontFamily: "Geist"
  }
});
