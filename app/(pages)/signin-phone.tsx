import { CountryPickerModal } from "@/components/country-picker-modal";
import { SignInHeader } from "@/components/signin-header";
import {
  countryCodeToFlag,
  defaultCountry,
  type Country
} from "@/constants/countries";
import { Ionicons } from "@expo/vector-icons";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useState } from "react";
import {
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

function CaptchaDisplay() {
  return (
    <View className="flex-row items-center mr-3">
      <Text
        className="text-[22px] font-geist-bold"
        style={{ color: "#3B82F6", transform: [{ skewX: "-8deg" }] }}
      >
        7
      </Text>
      <Text
        className="text-[22px] font-geist-bold mx-0.5"
        style={{ color: "#8B5CF6", transform: [{ skewX: "6deg" }] }}
      >
        +
      </Text>
      <Text
        className="text-[22px] font-geist-bold"
        style={{ color: "#10B981", transform: [{ skewX: "-5deg" }] }}
      >
        9
      </Text>
      <Text
        className="text-[22px] font-geist-bold ml-0.5"
        style={{ color: "#EC4899", transform: [{ skewX: "4deg" }] }}
      >
        =
      </Text>
      <Text
        className="text-[22px] font-geist-bold"
        style={{ color: "#EF4444", transform: [{ skewX: "-6deg" }] }}
      >
        ?
      </Text>
    </View>
  );
}

export default function SignInPhoneScreen() {
  const [selectedCountry, setSelectedCountry] = useState<Country>(defaultCountry);
  const [phoneNumber, setPhoneNumber] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [countryPickerVisible, setCountryPickerVisible] = useState(false);

  return (
    <View className="flex-1 bg-white">
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar style="light" />

      <SignInHeader title="Phone" />

      <View className="flex-1 px-6 pt-10">
        <View
          className="bg-white rounded-xl border border-slate-100 overflow-hidden"
          style={cardShadow}
        >
          <View className="flex-row items-center px-4 py-4">
            <TouchableOpacity
              className="flex-row items-center shrink-0"
              onPress={() => setCountryPickerVisible(true)}
              activeOpacity={0.7}
            >
              <Text className="text-[26px] mr-2">
                {countryCodeToFlag(selectedCountry.iso2)}
              </Text>
              <Text className="text-[16px] font-geist-medium text-slate-800 mr-3">
                {selectedCountry.dialCode}
              </Text>
            </TouchableOpacity>
            <TextInput
              value={phoneNumber}
              onChangeText={setPhoneNumber}
              placeholder="Phone number"
              placeholderTextColor="#C7C7CD"
              keyboardType="phone-pad"
              className="flex-1 text-[16px] font-geist text-slate-800 py-0"
            />
          </View>

          <View className="h-px bg-slate-100 mx-4" />

          <View className="flex-row items-center px-4 py-4">
            <CaptchaDisplay />
            <TextInput
              value={verificationCode}
              onChangeText={setVerificationCode}
              placeholder="Verification Code"
              placeholderTextColor="#C7C7CD"
              keyboardType="number-pad"
              className="flex-1 text-[16px] font-geist text-slate-800 py-0"
            />
            <TouchableOpacity
              className="w-8 h-8 justify-center items-center"
              activeOpacity={0.7}
            >
              <Ionicons name="arrow-forward" size={18} color="#C7C7CD" />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <CountryPickerModal
        visible={countryPickerVisible}
        onClose={() => setCountryPickerVisible(false)}
        onSelect={setSelectedCountry}
      />
    </View>
  );
}
