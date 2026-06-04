import { SignInHeader } from "@/components/signin-header";
import { Ionicons } from "@expo/vector-icons";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useState } from "react";
import { TextInput, TouchableOpacity, View } from "react-native";

const cardShadow = {
  shadowColor: "#000",
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.08,
  shadowRadius: 10,
  elevation: 4
};

export default function SignInEmailScreen() {
  const [email, setEmail] = useState("");

  return (
    <View className="flex-1 bg-[#050505]">
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar style="light" />

      <SignInHeader title="Email" />

      <View className="flex-1 px-6 pt-10">
        <View
          className="flex-row items-center bg-neutral-900 rounded-xl border border-white/10 px-4 py-4"
          style={cardShadow}
        >
          <Ionicons name="mail-outline" size={22} color="#00ff88" />
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="Email"
            placeholderTextColor="rgba(255,255,255,0.3)"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            className="flex-1 text-[16px] font-geist text-white ml-3 py-0"
          />
          <TouchableOpacity
            className="w-8 h-8 justify-center items-center"
            activeOpacity={0.7}
          >
            <Ionicons name="arrow-forward" size={18} color="#00ff88" />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}
