import { google } from "@/constants";
import { useAuth } from "@/contexts/auth-context";
import { FontAwesome, Ionicons } from "@expo/vector-icons";
import { Stack, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Image,
  ScrollView,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function AccountOpeningScreen() {
  const router = useRouter();
  const {
    isSigningIn,
    signInWithGoogle,
    signInWithFacebook,
    signInWithApple
  } = useAuth();
  const [agreed, setAgreed] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState("English");
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [activeProvider, setActiveProvider] = useState<string | null>(null);
  const toastAnim = useRef(new Animated.Value(-120)).current;

  const handleBack = () => {
    router.back();
  };

  const showToast = (message: string) => {
    setToastMessage(message);
    Animated.sequence([
      Animated.timing(toastAnim, {
        toValue: 40,
        duration: 300,
        useNativeDriver: true
      }),
      Animated.delay(2200),
      Animated.timing(toastAnim, {
        toValue: -120,
        duration: 300,
        useNativeDriver: true
      })
    ]).start(() => setToastMessage(null));
  };

  const requireAgreement = () => {
    if (agreed) return true;
    showToast(
      "Please agree to Terms & Conditions and Privacy Policy before signing in."
    );
    return false;
  };

  const handleSocialSignIn = async (provider: "Google" | "Facebook" | "Apple") => {
    if (!requireAgreement()) return;

    setActiveProvider(provider);

    const result =
      provider === "Google"
        ? await signInWithGoogle()
        : provider === "Facebook"
          ? await signInWithFacebook()
          : await signInWithApple();

    setActiveProvider(null);

    if (result.success) {
      router.replace("/dashboard");
      return;
    }

    if (!result.cancelled) {
      showToast(result.error);
    }
  };

  const handlePhoneOrEmail = (route: "/signin-phone" | "/signin-email") => {
    if (!requireAgreement()) return;
    router.push(route);
  };

  const isProviderLoading = (provider: string) =>
    isSigningIn && activeProvider === provider;

  return (
    <View className="flex-1 bg-[#050505]">
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar style="light" />

      <View className="bg-[#050505] border-b border-white/10">
        <SafeAreaView edges={["top"]} className="pb-3 pt-3">
          <View className="flex-row items-center justify-between px-2 h-12">
            <TouchableOpacity
              onPress={handleBack}
              className="w-10 h-10 justify-center items-center"
              activeOpacity={0.7}
            >
              <Ionicons name="chevron-back" size={24} color="#00ff88" />
            </TouchableOpacity>
            <Text className="text-[#00ff88] text-[22px] font-geist-bold">
              Same Charge
            </Text>
            <View className="w-10" />
          </View>
        </SafeAreaView>
      </View>

      <ScrollView className="px-6 pb-10" showsVerticalScrollIndicator={false}>
        <Text className="text-[26px] font-geist font-medium text-white mt-8 text-center">
          Hi
        </Text>
        <Text className="text-[18px] font-geist font-light text-white/60 mt-2 text-center">
          Join Same-Charge with your social account
        </Text>

        <View className="w-full mt-7">
          <TouchableOpacity
            style={{
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 1 },
              shadowOpacity: 0.1,
              shadowRadius: 2,
              elevation: 1
            }}
            className="flex-row gap-4 items-center px-4 bg-neutral-900 border border-white/10 h-[52px] rounded my-1.5"
            onPress={() => handleSocialSignIn("Google")}
            activeOpacity={0.8}
            disabled={isSigningIn}
          >
            {isProviderLoading("Google") ? (
              <ActivityIndicator color="#00ff88" style={{ marginRight: 8 }} />
            ) : (
              <Image source={google} style={{ width: 20, height: 20 }} alt="" />
            )}
            <Text className="text-base font-geist-medium text-white">
              Sign-in with Google
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={{
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 1 },
              shadowOpacity: 0.1,
              shadowRadius: 2,
              elevation: 1
            }}
            className="flex-row items-center px-4 bg-neutral-900 border border-white/10 h-[52px] rounded my-1.5"
            onPress={() => handleSocialSignIn("Facebook")}
            activeOpacity={0.8}
            disabled={isSigningIn}
          >
            {isProviderLoading("Facebook") ? (
              <ActivityIndicator color="#00b4ff" style={{ marginRight: 12 }} />
            ) : (
              <FontAwesome
                name="facebook"
                size={20}
                color="#00b4ff"
                className="mr-3"
              />
            )}
            <Text className="text-base font-geist-medium text-white">
              Sign-in with Facebook
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={{
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 1 },
              shadowOpacity: 0.1,
              shadowRadius: 2,
              elevation: 1
            }}
            className="flex-row items-center px-4 bg-neutral-900 border border-white/10 h-[52px] rounded my-1.5"
            onPress={() => handleSocialSignIn("Apple")}
            activeOpacity={0.8}
            disabled={isSigningIn}
          >
            {isProviderLoading("Apple") ? (
              <ActivityIndicator color="#ffffff" style={{ marginRight: 12 }} />
            ) : (
              <FontAwesome
                name="apple"
                size={20}
                color="white"
                className="mr-3"
              />
            )}
            <Text className="text-base font-geist-medium text-white">
              Sign-in with Apple
            </Text>
          </TouchableOpacity>
        </View>

        <Text className="text-[18px] font-geist font-light text-white/60 my-4">
          Or sign-in with
        </Text>

        <View className="w-full">
          {/* <TouchableOpacity
            className="flex-row items-center justify-between bg-[#00ff88] h-[52px] rounded-full px-5 my-1.5 "
            onPress={() => handlePhoneOrEmail("/signin-phone")}
            activeOpacity={0.85}
            disabled={isSigningIn}
          >
            <View className="flex-row items-center">
              <Ionicons name="phone-portrait-outline" size={20} color="#000" />
              <Text className="text-base font-geist-bold text-black font-semibold ml-3">
                Phone
              </Text>
            </View>
            <Ionicons name="arrow-forward" size={20} color="#000" />
          </TouchableOpacity> */}

          <TouchableOpacity
            className="flex-row items-center justify-between bg-[#00ff88] h-[52px] rounded-full px-5 my-1.5 "
            onPress={() => handlePhoneOrEmail("/signin-email")}
            activeOpacity={0.85}
            disabled={isSigningIn}
          >
            <View className="flex-row items-center">
              <Ionicons name="mail-outline" size={20} color="#000" />
              <Text className="text-base font-geist-bold text-black font-semibold ml-3">
                Email
              </Text>
            </View>
            <Ionicons name="arrow-forward" size={20} color="#000" />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          onPress={() => router.push("/register")}
          activeOpacity={0.8}
          className="mt-6"
        >
          <Text className="text-center text-[16px] font-geist text-white/60">
            Click-here to Register if you don't have a Same Charge account to get started
          </Text>
        </TouchableOpacity>

        {/* <Text className="text-[17px] font-geist text-center font-light text-white/40 mt-8 mb-2">
          Select preferable language
        </Text>
        <View className="flex items-center">
          <TouchableOpacity
            className="flex-row items-center justify-center bg-neutral-900 px-4 py-3 rounded-full border border-white/10"
            activeOpacity={0.7}
          >
            <Ionicons name="globe-outline" size={18} color="#00ff88" />
            <Text className="text-[15px] font-geist text-white mx-2">
              {selectedLanguage}
            </Text>
            <Ionicons name="chevron-down" size={14} color="white" />
          </TouchableOpacity>
        </View> */}

        <TouchableOpacity
          className="flex-row items-start leading-10 w-full mt-9 px-3"
          onPress={() => setAgreed(!agreed)}
          activeOpacity={0.8}
        >
          <View
            className={`w-5 h-5 rounded-md justify-center items-center   ${agreed ? "bg-[#00ff88] border-[#00ff88]" : "border-[1.5px] border-white/30"}`}
          >
            {agreed && <Ionicons name="checkmark" size={14} color="#000" />}
          </View>
          <Text className="text-center text-[14px] font-geist text-white/60">
            I agree to Same-Charge{" "}
            <Text className="text-[#00ff88] font-light">
              Terms & Conditions
            </Text>{" "}
            and{" "}
            <Text className="text-[#00ff88] font-light">Privacy Policy</Text>
          </Text>
        </TouchableOpacity>
      </ScrollView>
      {toastMessage && (
        <Animated.View
          style={{
            position: "absolute",
            left: 20,
            right: 20,
            top: 0,
            transform: [{ translateY: toastAnim }],
            zIndex: 9999
          }}
        >
          <View
            style={{
              backgroundColor: "#DC2626",
              padding: 14,
              borderRadius: 5,
              alignItems: "center",
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 6 },
              shadowOpacity: 0.25,
              shadowRadius: 12,
              elevation: 10
            }}
          >
            <Text style={{ color: "#fff", fontWeight: "400", fontSize: 14 }}>
              {toastMessage}
            </Text>
          </View>
        </Animated.View>
      )}
    </View>
  );
}
