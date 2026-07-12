import { ManagerStreetChat } from "@/components/manager-street-chat";
import { PaymentCheckoutModal } from "@/components/payment-checkout-modal";
import { useAuth } from "@/contexts/auth-context";
import {
  fetchManagerStreetCabinets,
  type ManagerStreetCabinet
} from "@/lib/manager-street/api";
import { initRent, RentalApiError } from "@/lib/rental/unlock-powerbank";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { Stack, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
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

interface CommissionStats {
  commissionEarned: number;
  facilitatedRentals: number;
  commissionRate: number;
}

export function ManagerStreetDashboard() {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const [cabinets, setCabinets] = useState<ManagerStreetCabinet[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState<CommissionStats>({
    commissionEarned: 0,
    facilitatedRentals: 0,
    commissionRate: 10
  });
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [selectedPowerbox, setSelectedPowerbox] = useState<string>("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [selectedDuration, setSelectedDuration] = useState<number>(1);
  const [isPowerboxDropdownOpen, setIsPowerboxDropdownOpen] = useState(false);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [paymentCheckoutUrl, setPaymentCheckoutUrl] = useState<string | null>(null);

  // Animated values for drawer
  const drawerAnim = useRef(new Animated.Value(-290)).current;
  const backdropAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    setIsLoading(true);
    try {
      const cabinetsData = await fetchManagerStreetCabinets(user);
      setCabinets(cabinetsData);
      
      // TODO: Fetch actual commission stats from API
      setStats({
        commissionEarned: 45000,
        facilitatedRentals: 23,
        commissionRate: 10
      });
    } catch (error) {
      console.error("Failed to load dashboard data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFacilitateScan = () => {
    setIsScannerOpen(true);
  };

  const handleRentPress = () => {
    setIsScannerOpen(true);
  };

  const closeScanner = () => {
    setIsScannerOpen(false);
  };

  const handleViewPowerboxes = () => {
    router.push("/(pages)/my-powerboxes");
  };

  const handleViewRentalHistory = () => {
    router.push("/(pages)/rental-history");
  };

  // Drawer functions
  const openDrawer = () => {
    setIsDrawerOpen(true);
    Animated.parallel([
      Animated.timing(drawerAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true
      }),
      Animated.timing(backdropAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true
      })
    ]).start();
  };

  const closeDrawer = () => {
    Animated.parallel([
      Animated.timing(drawerAnim, {
        toValue: -290,
        duration: 250,
        useNativeDriver: true
      }),
      Animated.timing(backdropAnim, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true
      })
    ]).start(() => setIsDrawerOpen(false));
  };

  const handleLogout = () => {
    closeDrawer();
    setShowLogoutModal(true);
  };

  const confirmLogout = async () => {
    setShowLogoutModal(false);
    await signOut();
    router.replace("/dashboard");
  };

  const handleFacilitateRental = async () => {
    if (!selectedPowerbox || !customerEmail) {
      // Show error - need to select powerbox and enter email
      return;
    }

    const selectedCabinet = cabinets.find(c => c.id === selectedPowerbox);
    if (!selectedCabinet) {
      return;
    }

    setIsProcessingPayment(true);
    try {
      const rentResult = await initRent(
        {
          deviceId: selectedCabinet.deviceId,
          email: customerEmail,
          hours: selectedDuration
        },
        user?.token
      );

      setPaymentCheckoutUrl(rentResult.authorization_url);
    } catch (error) {
      const message =
        error instanceof RentalApiError
          ? error.message
          : "Could not start payment. Please try again.";
      // TODO: Show toast message
      console.error(message);
    } finally {
      setIsProcessingPayment(false);
    }
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#00ff88" />
        <Text style={styles.loadingText}>Loading dashboard...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar style="light" translucent backgroundColor="transparent" />

      <SafeAreaView style={styles.safeArea} edges={["top"]}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={openDrawer} style={styles.menuButton}>
            <Ionicons name="menu" size={24} color="#00ff88" />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.welcomeText}>Street Operator Portal</Text>
            <Text style={styles.subText}>Welcome back, {user?.name || "Operator"}</Text>
          </View>
          <TouchableOpacity style={styles.notificationBtn}>
            <Ionicons name="notifications-outline" size={24} color="#00ff88" />
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.scrollView}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Commission Stats */}
          <View style={styles.statsContainer}>
            <View style={styles.statCard}>
              <View style={styles.statIconContainer}>
                <Ionicons name="cash-outline" size={24} color="#00ff88" />
              </View>
              <Text style={styles.statLabel}>Commission Earned</Text>
              <Text style={styles.statValue}>₦{stats.commissionEarned.toLocaleString()}</Text>
            </View>

            <View style={styles.statCard}>
              <View style={styles.statIconContainer}>
                <Ionicons name="swap-horizontal-outline" size={24} color="#00ff88" />
              </View>
              <Text style={styles.statLabel}>Facilitated Rentals</Text>
              <Text style={styles.statValue}>{stats.facilitatedRentals}</Text>
            </View>

            <View style={styles.statCard}>
              <View style={styles.statIconContainer}>
                <Ionicons name="percent-outline" size={24} color="#00ff88" />
              </View>
              <Text style={styles.statLabel}>Commission Rate</Text>
              <Text style={styles.statValue}>{stats.commissionRate}%</Text>
            </View>
          </View>

          {/* Action Buttons */}
          <View style={styles.actionButtonsContainer}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={handleFacilitateScan}
            >
              <View style={styles.actionButtonIcon}>
                <MaterialCommunityIcons name="qrcode-scan" size={28} color="#000" />
              </View>
              <Text style={styles.actionButtonText}>Facilitate Scans</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionButton}
              onPress={handleViewPowerboxes}
            >
              <View style={styles.actionButtonIcon}>
                <MaterialCommunityIcons name="battery-charging" size={28} color="#000" />
              </View>
              <Text style={styles.actionButtonText}>My Powerboxes</Text>
            </TouchableOpacity>
          </View>

          {/* Facilitate Customer Rental */}
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            keyboardVerticalOffset={0}
          >
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Facilitate Customer Rental</Text>
              </View>
              <View style={styles.facilitateCard}>
              {/* Powerbox Selection */}
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Select Powerbox</Text>
                <TouchableOpacity
                  style={styles.dropdownTrigger}
                  onPress={() => setIsPowerboxDropdownOpen(!isPowerboxDropdownOpen)}
                  activeOpacity={0.8}
                >
                  <Text style={[
                    styles.dropdownTriggerText,
                    !selectedPowerbox && styles.dropdownTriggerTextPlaceholder
                  ]}>
                    {selectedPowerbox
                      ? cabinets.find(c => c.id === selectedPowerbox)?.address.split(",")[0]?.trim() || cabinets.find(c => c.id === selectedPowerbox)?.address
                      : "Select a powerbox"
                    }
                  </Text>
                  <Ionicons
                    name={isPowerboxDropdownOpen ? "chevron-up" : "chevron-down"}
                    size={20}
                    color="#00ff88"
                  />
                </TouchableOpacity>

                {isPowerboxDropdownOpen && (
                  <View style={styles.dropdownList}>
                    <ScrollView
                      style={styles.dropdownScroll}
                      nestedScrollEnabled
                    >
                      {cabinets.map((cabinet) => (
                        <TouchableOpacity
                          key={cabinet.id}
                          style={[
                            styles.dropdownItem,
                            selectedPowerbox === cabinet.id && styles.dropdownItemSelected
                          ]}
                          onPress={() => {
                            setSelectedPowerbox(cabinet.id);
                            setIsPowerboxDropdownOpen(false);
                          }}
                          activeOpacity={0.8}
                        >
                          <Text style={[
                            styles.dropdownItemText,
                            selectedPowerbox === cabinet.id && styles.dropdownItemTextSelected
                          ]}>
                            {cabinet.address}
                          </Text>
                          {selectedPowerbox === cabinet.id && (
                            <Ionicons name="checkmark" size={18} color="#00ff88" />
                          )}
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </View>
                )}
              </View>

              {/* Customer Email */}
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Customer Email</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="Enter customer email"
                  placeholderTextColor="rgba(255, 255, 255, 0.4)"
                  value={customerEmail}
                  onChangeText={setCustomerEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>

              {/* Rental Duration */}
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Rental Duration</Text>
                <View style={styles.durationSelector}>
                  {[1, 2, 3, 4, 5, 6].map((hours) => (
                    <TouchableOpacity
                      key={hours}
                      style={[
                        styles.durationOption,
                        selectedDuration === hours && styles.durationOptionSelected
                      ]}
                      onPress={() => setSelectedDuration(hours)}
                    >
                      <Text style={[
                        styles.durationOptionText,
                        selectedDuration === hours && styles.durationOptionTextSelected
                      ]}>
                        {hours}h
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Price Summary */}
              <View style={styles.priceSummary}>
                <View style={styles.priceRow}>
                  <Text style={styles.priceLabel}>Original Price</Text>
                  <Text style={styles.priceValue}>₦{(selectedDuration * 500).toLocaleString()}</Text>
                </View>
                <View style={styles.priceRow}>
                  <Text style={styles.priceLabel}>Commission Saved</Text>
                  <Text style={styles.priceValueCommission}>-₦{((selectedDuration * 500) * 0.05).toLocaleString()}</Text>
                </View>
                <View style={styles.priceDivider} />
                <View style={styles.priceRow}>
                  <Text style={styles.priceLabelTotal}>Net Price Debit</Text>
                  <Text style={styles.priceValueTotal}>₦{((selectedDuration * 500) * 0.95).toLocaleString()}</Text>
                </View>
              </View>

              {/* Action Button */}
              <TouchableOpacity
                style={[
                  styles.facilitateButton,
                  isProcessingPayment && styles.facilitateButtonDisabled
                ]}
                onPress={handleFacilitateRental}
                disabled={isProcessingPayment || !selectedPowerbox || !customerEmail}
                activeOpacity={0.8}
              >
                {isProcessingPayment ? (
                  <ActivityIndicator size={20} color="#000" />
                ) : (
                  <Ionicons name="flash-outline" size={20} color="#000" />
                )}
                <Text style={styles.facilitateButtonText}>
                  {isProcessingPayment ? "Processing..." : "Instantly Pop & Debit Manual"}
                </Text>
              </TouchableOpacity>
            </View>
            </View>
          </KeyboardAvoidingView>

          {/* Scans & Rentals History */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Scans & Rentals History</Text>
              <TouchableOpacity onPress={handleViewRentalHistory}>
                <Text style={styles.seeAllText}>See All</Text>
              </TouchableOpacity>
            </View>
            
            {cabinets.slice(0, 3).map((cabinet) => (
              <View key={cabinet.id} style={styles.historyCard}>
                <View style={styles.historyCardLeft}>
                  <View style={styles.historyIcon}>
                    <MaterialCommunityIcons name="qrcode" size={20} color="#00ff88" />
                  </View>
                  <View>
                    <Text style={styles.historyTitle}>{cabinet.address}</Text>
                    <Text style={styles.historySubtitle}>{cabinet.deviceId}</Text>
                  </View>
                </View>
                {/* <View style={styles.historyCardRight}>
                  <Text style={styles.historyStatus}>Completed</Text>
                  <Text style={styles.historyDate}>Today</Text>
                </View> */}
              </View>
            ))}
          </View>

          {/* My Powerboxes Summary */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>My Powerboxes</Text>
              <TouchableOpacity onPress={handleViewPowerboxes}>
                <Text style={styles.seeAllText}>See All</Text>
              </TouchableOpacity>
            </View>
            
            <View style={styles.powerboxesGrid}>
              {cabinets.slice(0, 4).map((cabinet) => {
                const availableCount = cabinet.powerbanks.filter(
                  (pb) => pb.status === "available"
                ).length;
                return (
                  <View key={cabinet.id} style={styles.powerboxCard}>
                    <View style={styles.powerboxHeader}>
                      <Text style={styles.powerboxName} numberOfLines={1}>
                        {cabinet.address.split(",")[0]?.trim() || cabinet.address}
                      </Text>
                      <View
                        style={[
                          styles.statusBadge,
                          { backgroundColor: availableCount > 0 ? "#00ff88" : "#ff4d4d" }
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusText,
                            { color: availableCount > 0 ? "#000" : "#fff" }
                          ]}
                        >
                          {availableCount} available
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.powerboxDeviceId}>{cabinet.deviceId}</Text>
                    <View style={styles.powerboxStats}>
                      <View style={styles.powerboxStat}>
                        <Text style={styles.powerboxStatValue}>
                          {cabinet.powerbanks.length}
                        </Text>
                        <Text style={styles.powerboxStatLabel}>Total</Text>
                      </View>
                      <View style={styles.powerboxStatDivider} />
                      <View style={styles.powerboxStat}>
                        <Text style={styles.powerboxStatValue}>{availableCount}</Text>
                        <Text style={styles.powerboxStatLabel}>Available</Text>
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>

      {/* Chat System */}
      <ManagerStreetChat />

      {/* Rent Button - for normal rental flow */}
      <TouchableOpacity
        style={styles.rentButton}
        onPress={handleRentPress}
        activeOpacity={0.8}
      >
        <MaterialCommunityIcons name="qrcode-scan" size={28} color="#fff" />
        <Text style={styles.rentButtonText}>Rent</Text>
      </TouchableOpacity>

      {/* Side Drawer */}
      {isDrawerOpen && (
        <View style={StyleSheet.absoluteFillObject}>
          <TouchableOpacity
            style={[styles.drawerBackdrop, { opacity: backdropAnim }]}
            activeOpacity={1}
            onPress={closeDrawer}
          />
          <Animated.View
            style={[
              styles.drawerMenuContainer,
              { transform: [{ translateX: drawerAnim }] }
            ]}
          >
            <SafeAreaView style={styles.drawerSafeArea} edges={["top", "bottom"]}>
              <Text style={styles.drawerTitle}>Same Charge</Text>
              <View style={styles.drawerList}>
                <TouchableOpacity
                  style={styles.drawerItem}
                  activeOpacity={0.6}
                  onPress={handleViewPowerboxes}
                >
                  <View style={styles.drawerItemLeft}>
                    <Ionicons name="battery-charging-outline" size={22} color="#00ff88" />
                    <Text style={styles.drawerItemText}>My Powerboxes</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color="#9CA3AF" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.drawerItem}
                  activeOpacity={0.6}
                  onPress={handleViewRentalHistory}
                >
                  <View style={styles.drawerItemLeft}>
                    <Ionicons name="time-outline" size={22} color="#00ff88" />
                    <Text style={styles.drawerItemText}>Rental History</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color="#9CA3AF" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.drawerItem}
                  activeOpacity={0.6}
                  onPress={handleFacilitateScan}
                >
                  <View style={styles.drawerItemLeft}>
                    <Ionicons name="qr-code-outline" size={22} color="#00ff88" />
                    <Text style={styles.drawerItemText}>Facilitate Scan</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color="#9CA3AF" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.drawerItem}
                  activeOpacity={0.6}
                  onPress={() => router.push("/(pages)/dashboard")}
                >
                  <View style={styles.drawerItemLeft}>
                    <Ionicons name="map-outline" size={22} color="#00ff88" />
                    <Text style={styles.drawerItemText}>View Map</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color="#9CA3AF" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.drawerItem}
                  activeOpacity={0.6}
                  onPress={handleLogout}
                >
                  <View style={styles.drawerItemLeft}>
                    <Ionicons name="log-out-outline" size={22} color="#ff6b6b" />
                    <Text style={[styles.drawerItemText, styles.logoutText]}>Logout</Text>
                  </View>
                </TouchableOpacity>
              </View>
            </SafeAreaView>
          </Animated.View>
        </View>
      )}

      {/* Logout Modal */}
      <Modal
        visible={showLogoutModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowLogoutModal(false)}
      >
        <View style={styles.logoutModalOverlay}>
          <View style={styles.logoutModalContent}>
            <View style={styles.logoutModalIcon}>
              <Ionicons name="log-out-outline" size={32} color="#ff4444" />
            </View>
            <Text style={styles.logoutModalTitle}>Log Out</Text>
            <Text style={styles.logoutModalMessage}>
              Are you sure you want to log out?
            </Text>
            <View style={styles.logoutModalButtons}>
              <TouchableOpacity
                style={styles.logoutModalCancelButton}
                onPress={() => setShowLogoutModal(false)}
                activeOpacity={0.8}
              >
                <Text style={styles.logoutModalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.logoutModalConfirmButton}
                onPress={confirmLogout}
                activeOpacity={0.8}
              >
                <Text style={styles.logoutModalConfirmText}>Log Out</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Payment Checkout Modal */}
      <PaymentCheckoutModal
        visible={!!paymentCheckoutUrl}
        url={paymentCheckoutUrl || ""}
        onClose={() => setPaymentCheckoutUrl(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#070b12"
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: "#070b12",
    justifyContent: "center",
    alignItems: "center"
  },
  loadingText: {
    color: "#ffffff",
    marginTop: 16,
    fontSize: 16
  },
  safeArea: {
    flex: 1,
    backgroundColor: "#070b12"
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 16,
    zIndex: 10
  },
  menuButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(0, 255, 136, 0.1)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
    borderWidth: 1,
    borderColor: "rgba(0, 255, 136, 0.3)"
  },
  headerCenter: {
    flex: 1
  },
  welcomeText: {
    color: "#ffffff",
    fontSize: 20,
    fontFamily: "Geist Bold",
    fontWeight: "700"
  },
  subText: {
    color: "rgba(255, 255, 255, 0.6)",
    fontSize: 13,
    marginTop: 2
  },
  notificationBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(0, 255, 136, 0.1)",
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 12
  },
  scrollView: {
    flex: 1
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 100
  },
  statsContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 20,
    gap: 8
  },
  statCard: {
    flex: 1,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)"
  },
  statIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(0, 255, 136, 0.1)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12
  },
  statLabel: {
    color: "rgba(255, 255, 255, 0.6)",
    fontSize: 12,
    marginBottom: 4
  },
  statValue: {
    color: "#ffffff",
    fontSize: 18,
    fontFamily: "Geist Bold",
    fontWeight: "700"
  },
  actionButtonsContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 24
  },
  actionButton: {
    flex: 1,
    backgroundColor: "#00ff88",
    borderRadius: 16,
    padding: 20,
    marginHorizontal: 4,
    alignItems: "center"
  },
  actionButtonIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "rgba(0, 0, 0, 0.2)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12
  },
  actionButtonText: {
    color: "#000000",
    fontSize: 14,
    fontFamily: "Geist Bold",
    fontWeight: "700"
  },
  section: {
    marginBottom: 24
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12
  },
  sectionTitle: {
    color: "#ffffff",
    fontSize: 18,
    fontFamily: "Geist Bold",
    fontWeight: "700"
  },
  seeAllText: {
    color: "#00ff88",
    fontSize: 14
  },
  card: {
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)"
  },
  cardContent: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16
  },
  cardIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(0, 255, 136, 0.1)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16
  },
  cardText: {
    flex: 1
  },
  cardTitle: {
    color: "#ffffff",
    fontSize: 16,
    fontFamily: "Geist Medium",
    marginBottom: 4
  },
  cardDescription: {
    color: "rgba(255, 255, 255, 0.6)",
    fontSize: 14
  },
  historyCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    overflow: "hidden",
    overflow:"scroll",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)"
  },
  historyCardLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1
  },
  historyIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(0, 255, 136, 0.1)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12
  },
  historyTitle: {
    color: "#ffffff",
    fontSize: 14,
    fontFamily: "Geist Medium",
    marginBottom: 2
  },
  historySubtitle: {
    color: "rgba(255, 255, 255, 0.5)",
    fontSize: 12
  },
  historyCardRight: {
    alignItems: "flex-end"
  },
  historyStatus: {
    color: "#00ff88",
    fontSize: 12,
    fontFamily: "Geist Medium",
    marginBottom: 2
  },
  historyDate: {
    color: "rgba(255, 255, 255, 0.5)",
    fontSize: 12
  },
  powerboxesGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginHorizontal: -4
  },
  powerboxCard: {
    width: "50%",
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderRadius: 12,
    padding: 12,
    margin: 4,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)"
  },
  powerboxHeader: {
    marginBottom: 8
  },
  powerboxName: {
    color: "#ffffff",
    fontSize: 13,
    fontFamily: "Geist Medium",
    marginBottom: 6
  },
  statusBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8
  },
  statusText: {
    fontSize: 10,
    fontFamily: "Geist Medium",
    fontWeight: "600"
  },
  powerboxDeviceId: {
    color: "rgba(255, 255, 255, 0.5)",
    fontSize: 11,
    marginBottom: 12
  },
  powerboxStats: {
    flexDirection: "row",
    alignItems: "center"
  },
  powerboxStat: {
    flex: 1
  },
  powerboxStatValue: {
    color: "#ffffff",
    fontSize: 16,
    fontFamily: "Geist Bold",
    fontWeight: "700"
  },
  powerboxStatLabel: {
    color: "rgba(255, 255, 255, 0.5)",
    fontSize: 10
  },
  powerboxStatDivider: {
    width: 1,
    height: 24,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    marginHorizontal: 8
  },
  // Drawer styles
  drawerBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0, 0, 0, 0.5)"
  },
  drawerMenuContainer: {
    position: "absolute",
    top: 0,
    left: 0,
    bottom: 0,
    width: 290,
    backgroundColor: "#0a0a0a",
    borderWidth: 1,
    borderRightWidth: 0,
    borderColor: "rgba(255, 255, 255, 0.1)"
  },
  drawerSafeArea: {
    flex: 1,
    paddingTop: 60
  },
  drawerTitle: {
    color: "#ffffff",
    fontSize: 28,
    fontFamily: "Geist Bold",
    fontWeight: "700",
    paddingHorizontal: 24,
    paddingBottom: 24
  },
  drawerList: {
    paddingHorizontal: 12
  },
  drawerItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 16,
    paddingHorizontal: 12,
    borderRadius: 12
  },
  drawerItemLeft: {
    flexDirection: "row",
    alignItems: "center"
  },
  drawerItemText: {
    color: "#ffffff",
    fontSize: 16,
    fontFamily: "Geist Medium",
    marginLeft: 12
  },
  logoutText: {
    color: "#ff6b6b"
  },
  // Logout modal styles
  logoutModalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24
  },
  logoutModalContent: {
    backgroundColor: "#0a0a0a",
    borderRadius: 20,
    padding: 24,
    width: "100%",
    maxWidth: 320,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)"
  },
  logoutModalIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "rgba(255, 68, 68, 0.1)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
    alignSelf: "center"
  },
  logoutModalTitle: {
    color: "#ffffff",
    fontSize: 22,
    fontFamily: "Geist Bold",
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 12
  },
  logoutModalMessage: {
    color: "rgba(255, 255, 255, 0.6)",
    fontSize: 15,
    fontFamily: "Geist",
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 24
  },
  logoutModalButtons: {
    flexDirection: "row",
    gap: 12
  },
  logoutModalCancelButton: {
    flex: 1,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)"
  },
  logoutModalCancelText: {
    color: "#ffffff",
    fontSize: 15,
    fontFamily: "Geist Medium",
    fontWeight: "500"
  },
  logoutModalConfirmButton: {
    flex: 1,
    backgroundColor: "#ff4444",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center"
  },
  logoutModalConfirmText: {
    color: "#ffffff",
    fontSize: 15,
    fontFamily: "Geist Bold",
    fontWeight: "700"
  },
  // Rent button styles
  rentButton: {
    position: "absolute",
    bottom: 24,
    right: 24,
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#00ff88",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#00ff88",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8
  },
  rentButtonText: {
    color: "#000000",
    fontSize: 12,
    fontFamily: "Geist Bold",
    fontWeight: "700",
    marginTop: 2
  },
  // Facilitate Customer Rental styles
  facilitateCard: {
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)"
  },
  formGroup: {
    marginBottom: 20
  },
  formLabel: {
    color: "#ffffff",
    fontSize: 14,
    fontFamily: "Geist Medium",
    marginBottom: 8
  },
  dropdownTrigger: {
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)"
  },
  dropdownTriggerText: {
    color: "#ffffff",
    fontSize: 14,
    fontFamily: "Geist Medium",
    flex: 1
  },
  dropdownTriggerTextPlaceholder: {
    color: "rgba(255, 255, 255, 0.4)"
  },
  dropdownList: {
    backgroundColor: "#0a0a0a",
    borderRadius: 12,
    marginTop: 8,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
    maxHeight: 200,
    overflow: "hidden"
  },
  dropdownScroll: {
    maxHeight: 200
  },
  dropdownItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.05)"
  },
  dropdownItemSelected: {
    backgroundColor: "rgba(0, 255, 136, 0.1)"
  },
  dropdownItemText: {
    color: "rgba(255, 255, 255, 0.8)",
    fontSize: 14,
    fontFamily: "Geist Medium",
    flex: 1
  },
  dropdownItemTextSelected: {
    color: "#00ff88"
  },
  formInput: {
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: "#ffffff",
    fontSize: 14,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)"
  },
  durationSelector: {
    flexDirection: "row",
    gap: 8
  },
  durationOption: {
    flex: 1,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)"
  },
  durationOptionSelected: {
    backgroundColor: "rgba(0, 255, 136, 0.15)",
    borderColor: "#00ff88"
  },
  durationOptionText: {
    color: "rgba(255, 255, 255, 0.6)",
    fontSize: 14,
    fontFamily: "Geist Medium"
  },
  durationOptionTextSelected: {
    color: "#00ff88"
  },
  priceSummary: {
    backgroundColor: "rgba(0, 0, 0, 0.3)",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16
  },
  priceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8
  },
  priceLabel: {
    color: "rgba(255, 255, 255, 0.6)",
    fontSize: 13
  },
  priceValue: {
    color: "#ffffff",
    fontSize: 15,
    fontFamily: "Geist Medium"
  },
  priceValueCommission: {
    color: "#00ff88",
    fontSize: 15,
    fontFamily: "Geist Medium"
  },
  priceDivider: {
    height: 1,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    marginVertical: 12
  },
  priceLabelTotal: {
    color: "#ffffff",
    fontSize: 15,
    fontFamily: "Geist Bold",
    fontWeight: "700"
  },
  priceValueTotal: {
    color: "#00ff88",
    fontSize: 18,
    fontFamily: "Geist Bold",
    fontWeight: "700"
  },
  facilitateButton: {
    backgroundColor: "#00ff88",
    borderRadius: 12,
    paddingVertical: 16,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8
  },
  facilitateButtonDisabled: {
    opacity: 0.5
  },
  facilitateButtonText: {
    color: "#000000",
    fontSize: 16,
    fontFamily: "Geist Bold",
    fontWeight: "700"
  }
});
