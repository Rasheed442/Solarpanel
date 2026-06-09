import { SignInHeader } from "@/components/signin-header";
import { useAuth } from "@/contexts/auth-context";
import { Ionicons } from "@expo/vector-icons";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from "react-native";

const cardShadow = {
  shadowColor: "#000",
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.08,
  shadowRadius: 10,
  elevation: 4
};

export default function SignInEmailScreen() {
  const router = useRouter();
  const { returnToRental, deviceId } = useLocalSearchParams<{
    returnToRental?: string;
    deviceId?: string;
  }>();
  const { signInWithEmail, isSigningIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSignIn = async () => {
    setErrorMessage(null);
    const result = await signInWithEmail(email, password);

    if (result.success) {
      if (returnToRental === "1" && deviceId) {
        router.replace({
          pathname: "/dashboard",
          params: { openRental: deviceId }
        });
      } else {
        router.replace("/dashboard");
      }
      return;
    }

    setErrorMessage(result.error);
  };

  return (
    <View className="flex-1 bg-[#050505]">
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar style="light" />

      <SignInHeader title="Email" />

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 8 : 0}
      >
        <ScrollView
          className="flex-1 px-6 pt-10"
          contentContainerStyle={{ paddingBottom: 40 }}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
          showsVerticalScrollIndicator={false}
        >
          <View
            className="bg-neutral-900 rounded-xl border border-white/10 overflow-hidden"
            style={cardShadow}
          >
            <View className="flex-row items-center px-4 py-4">
              <Ionicons name="mail-outline" size={22} color="#00ff88" />
              <TextInput
                value={email}
                onChangeText={(value) => {
                  setEmail(value);
                  setErrorMessage(null);
                }}
                placeholder="Email"
                placeholderTextColor="rgba(255,255,255,0.3)"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                editable={!isSigningIn}
                className="flex-1 text-[16px] font-geist text-white ml-3 py-0"
              />
            </View>

            <View className="h-px bg-white/10 mx-4" />

            <View className="flex-row items-center px-4 py-4">
              <Ionicons name="lock-closed-outline" size={22} color="#00ff88" />
              <TextInput
                value={password}
                onChangeText={(value) => {
                  setPassword(value);
                  setErrorMessage(null);
                }}
                placeholder="Password"
                placeholderTextColor="rgba(255,255,255,0.3)"
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
                editable={!isSigningIn}
                onSubmitEditing={handleSignIn}
                returnKeyType="go"
                className="flex-1 text-[16px] font-geist text-white ml-3 py-0"
              />
              <TouchableOpacity
                className="w-8 h-8 justify-center items-center mr-1"
                activeOpacity={0.7}
                onPress={() => setShowPassword((prev) => !prev)}
              >
                <Ionicons
                  name={showPassword ? "eye-off-outline" : "eye-outline"}
                  size={18}
                  color="rgba(255,255,255,0.5)"
                />
              </TouchableOpacity>
              <TouchableOpacity
                className="w-8 h-8 justify-center items-center"
                activeOpacity={0.7}
                onPress={handleSignIn}
                disabled={isSigningIn}
              >
                {isSigningIn ? (
                  <ActivityIndicator size="small" color="#00ff88" />
                ) : (
                  <Ionicons name="arrow-forward" size={18} color="#00ff88" />
                )}
              </TouchableOpacity>
            </View>
          </View>

          {errorMessage ? (
            <Text className="text-[#ff6b6b] text-[14px] font-geist mt-4 px-1">
              {errorMessage}
            </Text>
          ) : null}

          <TouchableOpacity
            className="bg-[#00ff88] rounded-xl py-4 items-center mt-8"
            activeOpacity={0.85}
            onPress={handleSignIn}
            disabled={isSigningIn}
            style={{ opacity: isSigningIn ? 0.7 : 1 }}
          >
            {isSigningIn ? (
              <ActivityIndicator color="#000" />
            ) : (
              <Text className="text-[16px] font-geist-bold text-black">
                Sign In
              </Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
