import { useAuth } from "@/contexts/auth-context";
import { Image } from "expo-image";
import { Stack, useRouter } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type Slide = {
  description: string;
  image: any;
};

const slides: Slide[] = [
  {
    description:
      "Locate the nearest Same-Charge station via our application, scan the QR-code on the station.",
    image: require("@/assets/images/accountopening /locatewifi.png")
  },
  {
    description:
      "Take the power bank. Enjoy the freedom of staying connected without worrying about low battery life.",
    image: require("@/assets/images/accountopening /barscanner.png")
  },
  {
    description:
      "Our versatile power banks, designed with Type-C, micro-USB, and Lightning connectors to charge a variety of personal devices.",
    // The third image is missing in the assets folder, so we fallback to barscanner.png as a placeholder.
    // The user can easily swap this path once they add the third image.
    image: require("@/assets/images/accountopening /solarModern.png")
  }
];

const Setup = () => {
  const [activeSlide, setActiveSlide] = useState(0);
  const contentOpacity = useRef(new Animated.Value(1)).current;
  const contentTranslateX = useRef(new Animated.Value(0)).current;

  const router = useRouter();
  const { user, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading && user?.token) {
      router.replace("/dashboard");
    }
  }, [isLoading, router, user?.token]);

  const handleSkip = () => {
    router.push("/accountopening");
  };

  const showNextSlide = useCallback(() => {
    Animated.parallel([
      Animated.timing(contentOpacity, {
        toValue: 0,
        duration: 180,
        useNativeDriver: true
      }),
      Animated.timing(contentTranslateX, {
        toValue: -24,
        duration: 180,
        useNativeDriver: true
      })
    ]).start(() => {
      setActiveSlide((cur) => (cur + 1) % slides.length);
      contentTranslateX.setValue(24);

      Animated.parallel([
        Animated.timing(contentOpacity, {
          toValue: 1,
          duration: 240,
          useNativeDriver: true
        }),
        Animated.timing(contentTranslateX, {
          toValue: 0,
          duration: 240,
          useNativeDriver: true
        })
      ]).start();
    });
  }, [contentOpacity, contentTranslateX]);

  const handleNext = () => {
    if (activeSlide === slides.length - 1) {
      router.replace("/dashboard");
    } else {
      showNextSlide();
    }
  };

  const slide = slides[activeSlide];

  return (
    <SafeAreaView style={styles.safeArea}>
      <Stack.Screen options={{ headerShown: false }} />

      {/* Header Row */}
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={handleSkip} activeOpacity={0.7}>
          <Text style={styles.skipText}>SKIP</Text>
        </TouchableOpacity>
      </View>

      {/* Slide Content stage */}
      <Animated.View
        style={[
          styles.contentStage,
          {
            opacity: contentOpacity,
            transform: [{ translateX: contentTranslateX }]
          }
        ]}
      >
        {/* Circle Backdrop */}
        <View style={styles.circleContainer}>
          <Image
            source={slide.image}
            style={styles.illustrationImage}
            contentFit="contain"
          />
        </View>

        {/* Description Text */}
        <Text style={styles.descriptionText}>{slide.description}</Text>
      </Animated.View>

      {/* Pagination Indicators */}
      <View style={styles.paginationRow}>
        {slides.map((_, index) => {
          const isActive = index === activeSlide;
          return (
            <View
              key={index}
              style={[
                styles.paginationDot,
                isActive
                  ? styles.paginationDotActive
                  : styles.paginationDotInactive
              ]}
            />
          );
        })}
      </View>

      {/* Bottom Button */}
      <TouchableOpacity
        style={styles.bottomButton}
        onPress={handleNext}
        activeOpacity={0.8}
      >
        <Text style={styles.buttonText}>
          {activeSlide === slides.length - 1 ? "Got it!" : "NEXT"}
        </Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
};

export default Setup;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#050505",
    justifyContent: "space-between",
    paddingBottom: 24
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    paddingHorizontal: 24,
    paddingTop: 12
  },
  skipText: {
    fontSize: 16,
    fontFamily: "Geist Bold",
    color: "#00ff88",
    letterSpacing: 0.5
  },
  contentStage: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 32
  },
  circleContainer: {
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: "rgba(255, 255, 255, 0.04)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden"
  },
  illustrationImage: {
    width: "70%",
    height: "70%"
  },
  descriptionText: {
    fontSize: 19,
    fontFamily: "Geist Medium",
    color: "#ffffff",
    textAlign: "center",
    lineHeight: 28,
    marginTop: 40,
    paddingHorizontal: 12
  },
  paginationRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginVertical: 24
  },
  paginationDot: {
    height: 6,
    borderRadius: 3,
    marginHorizontal: 4
  },
  paginationDotActive: {
    width: 24,
    backgroundColor: "#00ff88"
  },
  paginationDotInactive: {
    width: 6,
    backgroundColor: "rgba(255, 255, 255, 0.2)"
  },
  bottomButton: {
    backgroundColor: "#00ff88",
    height: 56,
    borderRadius: 28,
    marginHorizontal: 24,
    justifyContent: "center",
    alignItems: "center"
  },
  buttonText: {
    color: "#000000",
    fontSize: 16,
    fontFamily: "Geist Bold",
    letterSpacing: 0.5
  }
});
