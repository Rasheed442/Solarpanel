import {
  countries,
  countryCodeToFlag,
  type Country
} from "@/constants/countries";
import React, { useMemo, useState } from "react";
import {
  FlatList,
  Modal,
  Pressable,
  Text,
  TextInput,
  View
} from "react-native";

type CountryPickerModalProps = {
  visible: boolean;
  onClose: () => void;
  onSelect: (country: Country) => void;
};

const cardShadow = {
  shadowColor: "#000",
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.12,
  shadowRadius: 12,
  elevation: 8
};

export function CountryPickerModal({
  visible,
  onClose,
  onSelect
}: CountryPickerModalProps) {
  const [search, setSearch] = useState("");

  const filteredCountries = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return countries;
    return countries.filter(
      (c) =>
        c.name.toLowerCase().includes(query) ||
        c.dialCode.includes(query) ||
        c.dialCode.replace("+", "").includes(query.replace("+", ""))
    );
  }, [search]);

  const handleClose = () => {
    setSearch("");
    onClose();
  };

  const handleSelect = (country: Country) => {
    setSearch("");
    onSelect(country);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <Pressable
        className="flex-1 bg-black/75 justify-center px-5"
        onPress={handleClose}
      >
        <Pressable
          className="bg-[#121212] rounded-2xl overflow-hidden border border-white/10"
          style={[{ maxHeight: "78%" }, cardShadow]}
          onPress={(e) => e.stopPropagation()}
        >
          <View className="px-5 pt-5 pb-2">
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search by country name or dial..."
              placeholderTextColor="rgba(255,255,255,0.4)"
              className="text-[16px] font-geist text-white pb-3"
              autoCorrect={false}
              autoCapitalize="none"
            />
            <View className="h-px bg-white/10" />
          </View>

          <FlatList
            data={filteredCountries}
            keyExtractor={(item) => item.iso2}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingBottom: 16 }}
            renderItem={({ item }) => (
              <Pressable
                className="flex-row items-center px-5 py-3.5"
                onPress={() => handleSelect(item)}
              >
                <View className="w-10 h-10 rounded-full bg-white/5 justify-center items-center mr-4">
                  <Text className="text-[22px]">{countryCodeToFlag(item.iso2)}</Text>
                </View>
                <View className="flex-1">
                  <Text className="text-[16px] font-geist-bold text-white">
                    {item.name}
                  </Text>
                  <Text className="text-[14px] font-geist text-white/50 mt-0.5">
                    {item.dialCode}
                  </Text>
                </View>
              </Pressable>
            )}
          />
        </Pressable>
      </Pressable>
    </Modal>
  );
}
