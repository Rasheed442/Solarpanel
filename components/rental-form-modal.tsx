import {
  fetchCabinet,
  hasFieldErrors,
  pricingToDurations,
  validateRentalForm,
  type CabinetDetails,
  type RentalDuration,
  type RentalFieldErrors,
  type RentalFormData
} from "@/lib/rental/unlock-powerbank";
import { Ionicons } from "@expo/vector-icons";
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

type RentalFormModalProps = {
  visible: boolean;
  deviceId: string;
  userName?: string | null;
  userEmail?: string | null;
  isSubmitting?: boolean;
  onClose: () => void;
  onContinue: (data: RentalFormData) => void;
  onSignInRequired?: () => void;
};

function formatCoordinates(latitude: number, longitude: number): string {
  return `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
}

export function RentalFormModal({
  visible,
  deviceId,
  userName,
  userEmail,
  isSubmitting = false,
  onClose,
  onContinue,
  onSignInRequired
}: RentalFormModalProps) {
  const [cabinet, setCabinet] = useState<CabinetDetails | null>(null);
  const [isLoadingCabinet, setIsLoadingCabinet] = useState(false);
  const [cabinetError, setCabinetError] = useState<string | null>(null);

  const [phone, setPhone] = useState("");
  const [durations, setDurations] = useState<RentalDuration[]>([]);
  const [selectedDuration, setSelectedDuration] = useState<RentalDuration | null>(
    null
  );
  const [showDurationPicker, setShowDurationPicker] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<RentalFieldErrors>({});
  const scrollRef = useRef<ScrollView>(null);

  const scrollToInput = () => {
    setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 150);
  };

  const loadCabinet = async () => {
    setIsLoadingCabinet(true);
    setCabinetError(null);

    try {
      const data = await fetchCabinet(deviceId);
      const pricingOptions = pricingToDurations(data.pricing);
      setCabinet(data);
      setDurations(pricingOptions);
      setSelectedDuration(pricingOptions[0] ?? null);
    } catch (error) {
      setCabinet(null);
      setDurations([]);
      setSelectedDuration(null);
      setCabinetError(
        error instanceof Error
          ? error.message
          : "Could not load powerbox details."
      );
    } finally {
      setIsLoadingCabinet(false);
    }
  };

  useEffect(() => {
    if (visible && deviceId) {
      setPhone("");
      setFieldErrors({});
      setShowDurationPicker(false);
      loadCabinet();
    }
  }, [visible, deviceId, userName, userEmail]);

  const handleSubmit = () => {
    const errors = validateRentalForm({
      fullName: userName ?? undefined,
      email: userEmail ?? undefined,
      phone,
      duration: selectedDuration ?? undefined
    });

    if (hasFieldErrors(errors)) {
      setFieldErrors(errors);
      return;
    }

    if (!selectedDuration || !userName?.trim() || !userEmail?.trim()) return;

    setFieldErrors({});
    onContinue({
      deviceId: cabinet?.deviceId ?? deviceId,
      fullName: userName.trim(),
      email: userEmail.trim(),
      phone: phone.trim(),
      duration: selectedDuration
    });
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
            <Ionicons name="close" size={22} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Rent Power Bank</Text>
          <View style={styles.closeBtn} />
        </View>

        <KeyboardAvoidingView
          style={styles.keyboardAvoid}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          keyboardVerticalOffset={Platform.OS === "ios" ? 4 : 0}
        >
          <ScrollView
            ref={scrollRef}
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets
            showsVerticalScrollIndicator={false}
          >
          <Text style={styles.sectionLabel}>Selected Powerbox</Text>

          {isLoadingCabinet ? (
            <View style={styles.loadingCard}>
              <ActivityIndicator color="#00ff88" />
              <Text style={styles.loadingText}>Loading powerbox details...</Text>
            </View>
          ) : cabinetError ? (
            <View style={styles.errorCard}>
              <Ionicons name="alert-circle" size={22} color="#ff6b6b" />
              <Text style={styles.errorText}>{cabinetError}</Text>
              <TouchableOpacity style={styles.retryBtn} onPress={loadCabinet}>
                <Text style={styles.retryBtnText}>Try Again</Text>
              </TouchableOpacity>
            </View>
          ) : cabinet ? (
            <View style={styles.powerboxCard}>
              <View style={styles.powerboxTopRow}>
                <Text style={styles.deviceId}>{cabinet.deviceId}</Text>
                <Text style={styles.banksCount}>
                  {cabinet.availableCount} Banks
                </Text>
              </View>
              <View style={styles.powerboxMetaRow}>
                <Ionicons name="location" size={14} color="#ff4d4d" />
                <Text style={styles.powerboxMetaText}>{cabinet.address}</Text>
              </View>
              <Text style={styles.coordinatesText}>
                {formatCoordinates(cabinet.latitude, cabinet.longitude)}
              </Text>
            </View>
          ) : null}

          {!isLoadingCabinet && !cabinetError && cabinet ? (
            <>
              <Text style={styles.sectionLabel}>Rental Duration</Text>
              <TouchableOpacity
                style={[
                  styles.durationField,
                  fieldErrors.duration && styles.inputError
                ]}
                activeOpacity={0.8}
                onPress={() => setShowDurationPicker((prev) => !prev)}
              >
                <Text style={styles.durationFieldText}>
                  {selectedDuration?.label ?? "Select duration"}
                </Text>
                <Ionicons
                  name={showDurationPicker ? "chevron-up" : "chevron-down"}
                  size={18}
                  color="rgba(255,255,255,0.5)"
                />
              </TouchableOpacity>
              {fieldErrors.duration ? (
                <Text style={styles.fieldError}>{fieldErrors.duration}</Text>
              ) : null}
              {showDurationPicker ? (
                <View style={styles.durationList}>
                  {durations.map((duration) => {
                    const isSelected = duration.id === selectedDuration?.id;
                    return (
                      <TouchableOpacity
                        key={duration.id}
                        style={[
                          styles.durationOption,
                          isSelected && styles.durationOptionSelected
                        ]}
                        onPress={() => {
                          setSelectedDuration(duration);
                          setShowDurationPicker(false);
                          setFieldErrors((prev) => ({
                            ...prev,
                            duration: undefined
                          }));
                        }}
                      >
                        <Text
                          style={[
                            styles.durationOptionText,
                            isSelected && styles.durationOptionTextSelected
                          ]}
                        >
                          {duration.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              ) : null}

              <Text style={styles.sectionLabel}>Your Account</Text>
              {userName && userEmail ? (
                <View style={styles.userCard}>
                  <Text style={styles.userName}>{userName}</Text>
                  <Text style={styles.userEmail}>{userEmail}</Text>
                </View>
              ) : (
                <TouchableOpacity
                  style={styles.userCardMissing}
                  activeOpacity={0.8}
                  onPress={onSignInRequired}
                >
                  <Ionicons
                    name="log-in-outline"
                    size={20}
                    color="#ff6b6b"
                    style={styles.userCardMissingIcon}
                  />
                  <Text style={styles.userCardMissingText}>
                    Please sign in to rent a power bank.
                  </Text>
                  <Text style={styles.userCardMissingAction}>Tap to sign in</Text>
                </TouchableOpacity>
              )}
              {fieldErrors.form ? (
                <Text style={styles.fieldError}>{fieldErrors.form}</Text>
              ) : null}

              <TextInput
                style={[styles.input, fieldErrors.phone && styles.inputError]}
                value={phone}
                onChangeText={(value) => {
                  setPhone(value);
                  setFieldErrors((prev) => ({ ...prev, phone: undefined }));
                }}
                placeholder="Phone Number"
                placeholderTextColor="rgba(255,255,255,0.35)"
                keyboardType="phone-pad"
                onFocus={scrollToInput}
              />
              {fieldErrors.phone ? (
                <Text style={styles.fieldError}>{fieldErrors.phone}</Text>
              ) : null}

              <TouchableOpacity
                style={[
                  styles.submitBtn,
                  (isSubmitting || !userName || !userEmail) &&
                    styles.submitBtnDisabled
                ]}
                activeOpacity={0.85}
                onPress={handleSubmit}
                disabled={isSubmitting || !userName || !userEmail}
              >
                {isSubmitting ? (
                  <ActivityIndicator color="#000" />
                ) : (
                  <Text style={styles.submitBtnText}>Continue to Payment</Text>
                )}
              </TouchableOpacity>
            </>
          ) : null}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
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
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.08)"
  },
  closeBtn: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center"
  },
  headerTitle: {
    color: "#fff",
    fontSize: 17,
    fontFamily: "Geist Bold",
    fontWeight: "700"
  },
  keyboardAvoid: { flex: 1 },
  scroll: { flex: 1 },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 120,
    flexGrow: 1
  },
  sectionLabel: {
    color: "rgba(255,255,255,0.45)",
    fontSize: 13,
    fontFamily: "Geist",
    marginBottom: 10
  },
  loadingCard: {
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    borderRadius: 14,
    padding: 28,
    alignItems: "center",
    gap: 12,
    marginBottom: 28
  },
  loadingText: {
    color: "rgba(255,255,255,0.6)",
    fontSize: 14,
    fontFamily: "Geist"
  },
  errorCard: {
    borderWidth: 1,
    borderColor: "rgba(255, 107, 107, 0.35)",
    borderRadius: 14,
    padding: 20,
    alignItems: "center",
    gap: 10,
    marginBottom: 28,
    backgroundColor: "rgba(255, 107, 107, 0.08)"
  },
  errorText: {
    color: "#ff6b6b",
    fontSize: 14,
    fontFamily: "Geist",
    textAlign: "center",
    lineHeight: 20
  },
  retryBtn: {
    marginTop: 4,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: "rgba(255,255,255,0.08)"
  },
  retryBtnText: {
    color: "#fff",
    fontSize: 13,
    fontFamily: "Geist Medium"
  },
  powerboxCard: {
    borderWidth: 1.5,
    borderColor: "#00ff88",
    borderRadius: 14,
    padding: 16,
    marginBottom: 28,
    backgroundColor: "rgba(0, 255, 136, 0.04)"
  },
  powerboxTopRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12
  },
  deviceId: {
    flex: 1,
    color: "#00ff88",
    fontSize: 18,
    fontFamily: "Geist Bold",
    fontWeight: "700"
  },
  banksCount: {
    color: "rgba(255,255,255,0.55)",
    fontSize: 13,
    fontFamily: "Geist Medium"
  },
  powerboxMetaRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 6,
    marginTop: 10
  },
  powerboxMetaText: {
    flex: 1,
    color: "rgba(255,255,255,0.7)",
    fontSize: 13,
    fontFamily: "Geist",
    lineHeight: 18
  },
  coordinatesText: {
    color: "rgba(255,255,255,0.45)",
    fontSize: 12,
    fontFamily: "Geist",
    marginTop: 8,
    marginLeft: 20
  },
  durationField: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "rgba(255,255,255,0.06)",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    paddingHorizontal: 16,
    paddingVertical: 16,
    marginBottom: 4
  },
  durationFieldText: {
    color: "#fff",
    fontSize: 15,
    fontFamily: "Geist"
  },
  durationList: {
    marginTop: 8,
    marginBottom: 16,
    borderRadius: 12,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)"
  },
  durationOption: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: "rgba(255,255,255,0.04)"
  },
  durationOptionSelected: {
    backgroundColor: "rgba(0, 255, 136, 0.12)"
  },
  durationOptionText: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 15,
    fontFamily: "Geist"
  },
  durationOptionTextSelected: {
    color: "#00ff88",
    fontFamily: "Geist Medium"
  },
  userCard: {
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    backgroundColor: "rgba(255,255,255,0.04)"
  },
  userName: {
    color: "#fff",
    fontSize: 16,
    fontFamily: "Geist Bold",
    fontWeight: "700",
    marginBottom: 4
  },
  userEmail: {
    color: "rgba(255,255,255,0.6)",
    fontSize: 14,
    fontFamily: "Geist"
  },
  userCardMissing: {
    borderWidth: 1,
    borderColor: "rgba(255, 107, 107, 0.35)",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    backgroundColor: "rgba(255, 107, 107, 0.08)",
    alignItems: "center"
  },
  userCardMissingIcon: {
    marginBottom: 8
  },
  userCardMissingText: {
    color: "#ff6b6b",
    fontSize: 14,
    fontFamily: "Geist",
    textAlign: "center"
  },
  userCardMissingAction: {
    color: "#00ff88",
    fontSize: 13,
    fontFamily: "Geist Medium",
    marginTop: 8
  },
  input: {
    backgroundColor: "rgba(255,255,255,0.06)",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    paddingHorizontal: 16,
    paddingVertical: 16,
    marginTop: 12,
    marginBottom: 4,
    color: "#fff",
    fontSize: 15,
    fontFamily: "Geist"
  },
  inputError: {
    borderColor: "rgba(255, 107, 107, 0.6)"
  },
  fieldError: {
    color: "#ff6b6b",
    fontSize: 12,
    fontFamily: "Geist",
    marginBottom: 4,
    marginLeft: 4
  },
  submitBtn: {
    backgroundColor: "#00ff88",
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 20
  },
  submitBtnDisabled: {
    opacity: 0.7
  },
  submitBtnText: {
    color: "#000",
    fontSize: 16,
    fontFamily: "Geist Bold",
    fontWeight: "700"
  }
});
