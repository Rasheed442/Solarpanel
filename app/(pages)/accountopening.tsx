import { google } from "@/constants";
import { FontAwesome, Ionicons } from "@expo/vector-icons";
import { Stack, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useState } from "react";
import { Image, ScrollView, Text, TouchableOpacity, View } from "react-native";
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
    <View className="flex-1 bg-white">
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar style="light" />

      <View className="bg-emerald-500">
        <SafeAreaView edges={["top"]} className="pb-3 pt-3">
          <View className="flex-row items-center justify-between px-2 h-12">
            <TouchableOpacity
              onPress={handleBack}
              className="w-10 h-10 justify-center items-center"
              activeOpacity={0.7}
            >
              <Ionicons name="chevron-back" size={24} color="#fff" />
            </TouchableOpacity>
            <Text className="text-white text-[22px] font-geist-bold">
              Energo
            </Text>
            <View className="w-10" />
          </View>
        </SafeAreaView>
      </View>

      <ScrollView className="px-6 pb-10" showsVerticalScrollIndicator={false}>
        <Text className="text-[26px] font-geist font-medium text-slate-800 mt-8 text-center">
          Hi
        </Text>
        <Text className="text-[18px] font-geist font-light text-slate-500 mt-2 text-center">
          Join Energo with your social account
        </Text>

        <View className="w-full mt-7">
          <TouchableOpacity
            style={{
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 1 },
              shadowOpacity: 0.05,
              shadowRadius: 2,
              elevation: 1
            }}
            className="flex-row gap-4 items-center px-4 bg-[#e6f9e7] h-[52px] rounded-[12px] my-1.5 border border-slate-200"
            onPress={() => handleSocialSignIn("Google")}
            activeOpacity={0.8}
          >
            <Image source={google} style={{ width: 20, height: 20 }} alt="" />
            <Text className="text-base font-geist-medium text-slate-800">
              Sign-in with Google
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={{
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 1 },
              shadowOpacity: 0.05,
              shadowRadius: 2,
              elevation: 1
            }}
            className="flex-row items-center px-4 bg-[#e6f9e7] h-[52px] rounded-[12px] my-1.5 border border-slate-200"
            onPress={() => handleSocialSignIn("Facebook")}
            activeOpacity={0.8}
          >
            <FontAwesome
              name="facebook"
              size={20}
              color="#4267B2"
              className="mr-3"
            />
            <Text className="text-base font-geist-medium text-slate-800">
              Sign-in with Facebook
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={{
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 1 },
              shadowOpacity: 0.05,
              shadowRadius: 2,
              elevation: 1
            }}
            className="flex-row items-center px-4 bg-[#e6f9e7] h-[52px] rounded-[12px] my-1.5 border border-slate-200"
            onPress={() => handleSocialSignIn("Apple")}
            activeOpacity={0.8}
          >
            <FontAwesome
              name="apple"
              size={20}
              color="black"
              className="mr-3"
            />
            <Text className="text-base font-geist-medium text-slate-800">
              Sign-in with Apple
            </Text>
          </TouchableOpacity>
        </View>

        <Text className="text-[18px] font-geist-medium text-slate-400 mt-7 mb-4">
          Or sign-in with
        </Text>

        <View className="w-full">
          <TouchableOpacity
            className="flex-row items-center justify-between bg-emerald-500 h-[52px] rounded-full px-5 my-1.5 shadow-md"
            activeOpacity={0.85}
          >
            <View className="flex-row items-center">
              <Ionicons name="phone-portrait-outline" size={20} color="#fff" />
              <Text className="text-base font-geist-bold text-white font-semibold ml-3">
                Phone
              </Text>
            </View>
            <Ionicons name="arrow-forward" size={20} color="#fff" />
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-row items-center justify-between bg-emerald-500 h-[52px] rounded-full px-5 my-1.5 shadow-md"
            activeOpacity={0.85}
          >
            <View className="flex-row items-center">
              <Ionicons name="mail-outline" size={20} color="#fff" />
              <Text className="text-base font-geist-bold text-white font-semibold ml-3">
                Email
              </Text>
            </View>
            <Ionicons name="arrow-forward" size={20} color="#fff" />
          </TouchableOpacity>
        </View>

        <Text className="text-[17px] font-geist text-center font-light text-slate-400 mt-8 mb-2">
          Select preferable language
        </Text>
        <View className="flex items-center">
          <TouchableOpacity
            className="flex-row items-center justify-center bg-slate-50 px-4 py-3 rounded-full border border-slate-200"
            activeOpacity={0.7}
          >
            <Ionicons name="globe-outline" size={18} color="#10B981" />
            <Text className="text-[15px] font-geist  text-slate-800 mx-2">
              {selectedLanguage}
            </Text>
            <Ionicons name="chevron-down" size={14} color="black" />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          className="flex-row items-start leading-10 w-full mt-9 px-3"
          onPress={() => setAgreed(!agreed)}
          activeOpacity={0.8}
        >
          <View
            className={`w-5 h-5 rounded-md justify-center items-center mr-3 mt-0.5 ${agreed ? "bg-emerald-500 border-emerald-500" : "border-[1.5px] border-slate-300"}`}
          >
            {agreed && <Ionicons name="checkmark" size={14} color="#fff" />}
          </View>
          <Text className="flex-1 text-[16px] font-geist text-slate-500 leading-5">
            I agree to Energo{" "}
            <Text className="text-emerald-500 font-light">
              Terms & Conditions
            </Text>{" "}
            and{" "}
            <Text className="text-emerald-500 font-light">Privacy Policy</Text>
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}
