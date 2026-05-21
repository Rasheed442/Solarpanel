import { FontAwesome, Ionicons } from "@expo/vector-icons";
import { Stack, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function AccountOpeningScreen() {
  const router = useRouter();
  const [agreed, setAgreed] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState("English");

  const handleBack = () => {
    router.back();
  };

  const handleSocialSignIn = (provider: string) => {
    alert(`Sign-in with ${provider} simulated!`);
  };

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar style="light" />

      {/* Green Header */}
      <View style={styles.header}>
        <SafeAreaView edges={["top"]} style={styles.headerSafeArea}>
          <View style={styles.headerRow}>
            <TouchableOpacity onPress={handleBack} style={styles.backBtn} activeOpacity={0.7}>
              <Ionicons name="chevron-back" size={24} color="#fff" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Energo</Text>
            <View style={{ width: 40 }} />
          </View>
        </SafeAreaView>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Welcome Section */}
        <Text style={styles.hiText}>Hi</Text>
        <Text style={styles.subTitle}>Join Energo with your social account</Text>

        {/* Social Buttons */}
        <View style={styles.socialGroup}>
          <TouchableOpacity
            style={styles.socialBtn}
            onPress={() => handleSocialSignIn("Google")}
            activeOpacity={0.8}
          >
            <FontAwesome name="google" size={20} color="#DB4437" style={styles.socialIcon} />
            <Text style={styles.socialBtnText}>Sign-in with Google</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.socialBtn}
            onPress={() => handleSocialSignIn("Facebook")}
            activeOpacity={0.8}
          >
            <FontAwesome name="facebook" size={20} color="#4267B2" style={styles.socialIcon} />
            <Text style={styles.socialBtnText}>Sign-in with Facebook</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.socialBtn}
            onPress={() => handleSocialSignIn("Apple")}
            activeOpacity={0.8}
          >
            <FontAwesome name="apple" size={20} color="black" style={styles.socialIcon} />
            <Text style={styles.socialBtnText}>Sign-in with Apple</Text>
          </TouchableOpacity>
        </View>

        {/* Divider */}
        <Text style={styles.dividerText}>Or sign-in with</Text>

        {/* Action Buttons */}
        <View style={styles.actionGroup}>
          <TouchableOpacity style={styles.greenBtn} activeOpacity={0.85}>
            <View style={styles.greenBtnLeft}>
              <Ionicons name="phone-portrait-outline" size={20} color="#fff" />
              <Text style={styles.greenBtnText}>Phone</Text>
            </View>
            <Ionicons name="arrow-forward" size={20} color="#fff" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.greenBtn} activeOpacity={0.85}>
            <View style={styles.greenBtnLeft}>
              <Ionicons name="mail-outline" size={20} color="#fff" />
              <Text style={styles.greenBtnText}>Email</Text>
            </View>
            <Ionicons name="arrow-forward" size={20} color="#fff" />
          </TouchableOpacity>
        </View>

        {/* Language Selection */}
        <Text style={styles.langLabel}>Select preferable language</Text>
        <TouchableOpacity style={styles.languageSelector} activeOpacity={0.7}>
          <Ionicons name="globe-outline" size={18} color="#10B981" />
          <Text style={styles.languageText}>{selectedLanguage}</Text>
          <Ionicons name="chevron-down" size={14} color="black" />
        </TouchableOpacity>

        {/* Checkbox Section */}
        <TouchableOpacity
          style={styles.checkboxContainer}
          onPress={() => setAgreed(!agreed)}
          activeOpacity={0.8}
        >
          <View style={[styles.checkbox, agreed && styles.checkboxChecked]}>
            {agreed && <Ionicons name="checkmark" size={14} color="#fff" />}
          </View>
          <Text style={styles.checkboxLabel}>
            I agree to Energo{" "}
            <Text style={styles.greenLink}>Terms & Conditions</Text> and{" "}
            <Text style={styles.greenLink}>Privacy Policy</Text>
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff"
  },
  header: {
    backgroundColor: "#10B981",
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0
  },
  headerSafeArea: {
    paddingBottom: 12
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 8,
    height: 48
  },
  backBtn: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center"
  },
  headerTitle: {
    color: "#fff",
    fontSize: 20,
    fontFamily: "Geist Bold",
    fontWeight: "700"
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 40,
    alignItems: "center"
  },
  hiText: {
    fontSize: 26,
    fontFamily: "Geist Bold",
    fontWeight: "700",
    color: "#1F2937",
    marginTop: 32,
    textAlign: "center"
  },
  subTitle: {
    fontSize: 14,
    fontFamily: "Geist",
    color: "#4B5563",
    marginTop: 8,
    textAlign: "center"
  },
  socialGroup: {
    width: "100%",
    marginTop: 28
  },
  socialBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F9FAFB",
    height: 52,
    borderRadius: 12,
    marginVertical: 6,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1
  },
  socialIcon: {
    marginRight: 12
  },
  socialBtnText: {
    fontSize: 15,
    fontFamily: "Geist Medium",
    color: "#1F2937",
    fontWeight: "500"
  },
  dividerText: {
    fontSize: 14,
    fontFamily: "Geist Medium",
    color: "#9CA3AF",
    marginTop: 28,
    marginBottom: 16
  },
  actionGroup: {
    width: "100%"
  },
  greenBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#10B981",
    height: 52,
    borderRadius: 26,
    paddingHorizontal: 20,
    marginVertical: 6,
    shadowColor: "#10B981",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3
  },
  greenBtnLeft: {
    flexDirection: "row",
    alignItems: "center"
  },
  greenBtnText: {
    color: "#fff",
    fontSize: 15,
    fontFamily: "Geist Bold",
    fontWeight: "600",
    marginLeft: 12
  },
  langLabel: {
    fontSize: 13,
    fontFamily: "Geist Medium",
    color: "#9CA3AF",
    marginTop: 32,
    marginBottom: 8
  },
  languageSelector: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F9FAFB",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "#E5E7EB"
  },
  languageText: {
    fontSize: 14,
    fontFamily: "Geist Medium",
    color: "#1F2937",
    marginHorizontal: 8
  },
  checkboxContainer: {
    flexDirection: "row",
    alignItems: "flex-start",
    width: "100%",
    marginTop: 36,
    paddingHorizontal: 12
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: "#D1D5DB",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
    marginTop: 2
  },
  checkboxChecked: {
    backgroundColor: "#10B981",
    borderColor: "#10B981"
  },
  checkboxLabel: {
    flex: 1,
    fontSize: 13,
    fontFamily: "Geist",
    color: "#6B7280",
    lineHeight: 18
  },
  greenLink: {
    color: "#10B981",
    fontWeight: "600"
  }
});
