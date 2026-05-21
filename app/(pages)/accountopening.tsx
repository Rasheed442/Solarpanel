import { logo2 } from "@/constants";
import { Image } from "expo-image";
import { router, Stack } from "expo-router";
import React from "react";

import {
    SafeAreaView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from "react-native";

function accountopening() {
  return (
    <SafeAreaView className="flex-1 bg-white p-4" style={styles.safeArea}>
      <Stack.Screen options={{ headerShown: false }} />

      <View className="flex-1 p-4">
        <View className="flex flex-row items-center justify-between">
          <TouchableOpacity
            className="text-3xl"
            onPress={() => router.push("/setup")}
          >
            <Text className="text-[22px]">Go Back</Text>
          </TouchableOpacity>

          <Image
            source={logo2}
            style={{ width: 50, height: 50 }}
            contentFit="contain"
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

export default accountopening;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#fff"
  }
});
