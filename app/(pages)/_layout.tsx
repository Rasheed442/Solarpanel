import { Stack } from "expo-router";
import React from "react";

export default function PagesLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="dashboard" />
      <Stack.Screen name="account" />
      <Stack.Screen name="accountopening" />
    </Stack>
  );
}
