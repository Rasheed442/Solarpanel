import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type SignInHeaderProps = {
  title: string;
};

export function SignInHeader({ title }: SignInHeaderProps) {
  const router = useRouter();

  return (
    <View className="bg-[#050505] border-b border-white/10">
      <SafeAreaView edges={["top"]} className="pb-3 pt-3">
        <View className="flex-row items-center justify-between px-2 h-12">
          <TouchableOpacity
            onPress={() => router.back()}
            className="w-10 h-10 justify-center items-center"
            activeOpacity={0.7}
          >
            <Ionicons name="chevron-back" size={24} color="#00ff88" />
          </TouchableOpacity>
          <Text className="text-[#00ff88] text-[22px] font-geist-bold">{title}</Text>
          <View className="w-10" />
        </View>
      </SafeAreaView>
    </View>
  );
}
