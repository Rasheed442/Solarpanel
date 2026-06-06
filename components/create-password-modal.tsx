import {
  hasFieldErrors,
  initRent,
  registerUser,
  RentalApiError,
  validatePasswordForm,
  type PasswordFieldErrors,
  type RentalFormData
} from "@/lib/rental/unlock-powerbank";
import { Ionicons } from "@expo/vector-icons";
import { openBrowserAsync } from "expo-web-browser";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type CreatePasswordModalProps = {
  visible: boolean;
  rentalData: RentalFormData | null;
  onClose: () => void;
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
};

type FlowStep = "form" | "processing" | "success" | "error";

export function CreatePasswordModal({
  visible,
  rentalData,
  onClose,
  onSuccess,
  onError
}: CreatePasswordModalProps) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<PasswordFieldErrors>({});
  const [step, setStep] = useState<FlowStep>("form");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const scrollRef = useRef<ScrollView>(null);

  const scrollToInput = () => {
    setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 150);
  };

  useEffect(() => {
    if (visible) {
      setPassword("");
      setConfirmPassword("");
      setShowPassword(false);
      setShowConfirmPassword(false);
      setFieldErrors({});
      setStep("form");
      setStatusMessage(null);
    }
  }, [visible, rentalData?.email]);

  const handleComplete = async () => {
    if (!rentalData) return;

    const errors = validatePasswordForm(password, confirmPassword);
    if (hasFieldErrors(errors)) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setStep("processing");
    setStatusMessage(null);

    try {
      const registerResult = await registerUser({
        name: rentalData.fullName,
        email: rentalData.email,
        password
      });

      const rentResult = await initRent({
        deviceId: rentalData.deviceId,
        email: rentalData.email,
        hours: rentalData.duration.hours
      });

      await openBrowserAsync(rentResult.authorization_url);

      setStep("success");
      setStatusMessage(
        `${registerResult.message} Reference: ${rentResult.reference}`
      );
    } catch (error) {
      const message =
        error instanceof RentalApiError
          ? error.message
          : "Something went wrong. Please try again.";
      setStep("error");
      setStatusMessage(message);
      onError(message);
    }
  };

  const isProcessing = step === "processing";

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
          <KeyboardAvoidingView
            style={styles.keyboardAvoid}
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            keyboardVerticalOffset={Platform.OS === "ios" ? 12 : 0}
          >
            <ScrollView
              ref={scrollRef}
              contentContainerStyle={styles.scrollContent}
              keyboardShouldPersistTaps="handled"
              automaticallyAdjustKeyboardInsets
              showsVerticalScrollIndicator={false}
              bounces={false}
            >
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <Text style={styles.cardTitle}>Create Password</Text>
                  <TouchableOpacity
                    style={styles.closeBtn}
                    onPress={onClose}
                    disabled={isProcessing}
                  >
                    <Ionicons name="close" size={20} color="#fff" />
                  </TouchableOpacity>
                </View>

                <Text style={styles.cardSubtitle}>
                  Please create a password to complete your account setup and
                  proceed with payment.
                </Text>

                {step === "processing" ? (
                  <View style={styles.processingBox}>
                    <ActivityIndicator size="large" color="#00ff88" />
                    <Text style={styles.processingTitle}>POWERING UP</Text>
                    <Text style={styles.processingText}>
                      Please wait while we securely set up your account and
                      connect to Paystack.
                    </Text>
                  </View>
                ) : step === "success" ? (
                  <View style={styles.statusBox}>
                    <Ionicons
                      name="checkmark-circle"
                      size={48}
                      color="#00ff88"
                    />
                    <Text style={styles.statusTitle}>Success</Text>
                    <Text style={styles.statusText}>{statusMessage}</Text>
                    <TouchableOpacity
                      style={styles.doneBtn}
                      onPress={() =>
                        onSuccess(
                          statusMessage ??
                            "Payment started. Complete checkout to release your power bank."
                        )
                      }
                    >
                      <Text style={styles.doneBtnText}>Done</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <>
                    <View style={styles.inputWrap}>
                      <TextInput
                        style={[
                          styles.input,
                          fieldErrors.password && styles.inputError
                        ]}
                        value={password}
                        onChangeText={(value) => {
                          setPassword(value);
                          setFieldErrors((prev) => ({
                            ...prev,
                            password: undefined,
                            form: undefined
                          }));
                        }}
                        placeholder="Password"
                        placeholderTextColor="rgba(255,255,255,0.35)"
                        secureTextEntry={!showPassword}
                        autoCapitalize="none"
                        autoCorrect={false}
                        editable={!isProcessing}
                        onFocus={scrollToInput}
                      />
                      <TouchableOpacity
                        style={styles.eyeBtn}
                        onPress={() => setShowPassword((prev) => !prev)}
                      >
                        <Ionicons
                          name={
                            showPassword ? "eye-off-outline" : "eye-outline"
                          }
                          size={20}
                          color="rgba(255,255,255,0.5)"
                        />
                      </TouchableOpacity>
                    </View>
                    {fieldErrors.password ? (
                      <Text style={styles.fieldError}>
                        {fieldErrors.password}
                      </Text>
                    ) : null}

                    <View style={[styles.inputWrap, styles.inputWrapSpaced]}>
                      <TextInput
                        style={[
                          styles.input,
                          fieldErrors.confirmPassword && styles.inputError
                        ]}
                        value={confirmPassword}
                        onChangeText={(value) => {
                          setConfirmPassword(value);
                          setFieldErrors((prev) => ({
                            ...prev,
                            confirmPassword: undefined,
                            form: undefined
                          }));
                        }}
                        placeholder="Confirm Password"
                        placeholderTextColor="rgba(255,255,255,0.35)"
                        secureTextEntry={!showConfirmPassword}
                        autoCapitalize="none"
                        autoCorrect={false}
                        editable={!isProcessing}
                        onFocus={scrollToInput}
                      />
                      <TouchableOpacity
                        style={styles.eyeBtn}
                        onPress={() =>
                          setShowConfirmPassword((prev) => !prev)
                        }
                      >
                        <Ionicons
                          name={
                            showConfirmPassword
                              ? "eye-off-outline"
                              : "eye-outline"
                          }
                          size={20}
                          color="rgba(255,255,255,0.5)"
                        />
                      </TouchableOpacity>
                    </View>
                    {fieldErrors.confirmPassword ? (
                      <Text style={styles.fieldError}>
                        {fieldErrors.confirmPassword}
                      </Text>
                    ) : null}

                    {step === "error" && statusMessage ? (
                      <View style={styles.inlineErrorBox}>
                        <Ionicons
                          name="alert-circle"
                          size={18}
                          color="#ff6b6b"
                        />
                        <Text style={styles.inlineErrorText}>
                          {statusMessage}
                        </Text>
                      </View>
                    ) : null}

                    <TouchableOpacity
                      style={styles.submitBtn}
                      activeOpacity={0.85}
                      onPress={handleComplete}
                      disabled={isProcessing}
                    >
                      <Text style={styles.submitBtnText}>Complete & Pay</Text>
                    </TouchableOpacity>
                  </>
                )}
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.85)"
  },
  safeArea: {
    flex: 1
  },
  keyboardAvoid: {
    flex: 1
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingVertical: 24
  },
  card: {
    backgroundColor: "#0d0d0d",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "rgba(0, 255, 136, 0.35)",
    padding: 22
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10
  },
  cardTitle: {
    color: "#00ff88",
    fontSize: 20,
    fontFamily: "Geist Bold",
    fontWeight: "700"
  },
  closeBtn: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center"
  },
  cardSubtitle: {
    color: "rgba(255,255,255,0.55)",
    fontSize: 14,
    fontFamily: "Geist",
    lineHeight: 20,
    marginBottom: 20
  },
  input: {
    backgroundColor: "rgba(255,255,255,0.06)",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    paddingHorizontal: 16,
    paddingVertical: 16,
    paddingRight: 48,
    color: "#fff",
    fontSize: 15,
    fontFamily: "Geist",
    marginBottom: 4
  },
  inputWrap: {
    position: "relative"
  },
  inputWrapSpaced: {
    marginTop: 12
  },
  inputError: {
    borderColor: "rgba(255, 107, 107, 0.6)"
  },
  eyeBtn: {
    position: "absolute",
    right: 14,
    top: 18
  },
  fieldError: {
    color: "#ff6b6b",
    fontSize: 12,
    fontFamily: "Geist",
    marginBottom: 8,
    marginLeft: 4
  },
  inlineErrorBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    backgroundColor: "rgba(255, 107, 107, 0.1)",
    borderRadius: 10,
    padding: 12,
    marginTop: 8,
    marginBottom: 4
  },
  inlineErrorText: {
    flex: 1,
    color: "#ff6b6b",
    fontSize: 13,
    fontFamily: "Geist",
    lineHeight: 18
  },
  submitBtn: {
    marginTop: 16,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: "center",
    backgroundColor: "#00ff88"
  },
  submitBtnText: {
    color: "#000",
    fontSize: 16,
    fontFamily: "Geist Bold",
    fontWeight: "700"
  },
  processingBox: {
    alignItems: "center",
    paddingVertical: 28,
    gap: 14
  },
  processingTitle: {
    color: "#00ff88",
    fontSize: 22,
    fontFamily: "Geist Bold",
    fontWeight: "700",
    letterSpacing: 1
  },
  processingText: {
    color: "rgba(255,255,255,0.55)",
    fontSize: 14,
    fontFamily: "Geist",
    textAlign: "center",
    lineHeight: 20
  },
  statusBox: {
    alignItems: "center",
    paddingVertical: 20,
    gap: 10
  },
  statusTitle: {
    color: "#00ff88",
    fontSize: 20,
    fontFamily: "Geist Bold",
    fontWeight: "700"
  },
  statusText: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 14,
    fontFamily: "Geist",
    textAlign: "center",
    lineHeight: 20
  },
  doneBtn: {
    marginTop: 12,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: "rgba(0, 255, 136, 0.15)",
    borderWidth: 1,
    borderColor: "#00ff88"
  },
  doneBtnText: {
    color: "#00ff88",
    fontSize: 14,
    fontFamily: "Geist Bold",
    fontWeight: "700"
  }
});
