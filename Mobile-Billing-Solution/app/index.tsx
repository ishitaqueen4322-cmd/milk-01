import React from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Platform,
  StatusBar,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const webTopInset = Platform.OS === "web" ? 67 : 0;
  const webBottomInset = Platform.OS === "web" ? 34 : 0;

  const handlePress = (route: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push(route as any);
  };

  return (
    <LinearGradient
      colors={[Colors.primaryGradientStart, Colors.primaryGradientMid, Colors.primaryGradientEnd]}
      style={styles.container}
    >
      <StatusBar barStyle="light-content" />
      <View
        style={[
          styles.content,
          {
            paddingTop: (Platform.OS === "web" ? webTopInset : insets.top) + 40,
            paddingBottom: (Platform.OS === "web" ? webBottomInset : insets.bottom) + 20,
          },
        ]}
      >
        <View style={styles.header}>
          <View style={styles.iconCircle}>
            <MaterialCommunityIcons name="cow" size={48} color={Colors.accent} />
          </View>
          <Text style={styles.title}>Milk Delivery Pro</Text>
          <Text style={styles.subtitle}>Manage your daily milk deliveries</Text>
        </View>

        <View style={styles.buttons}>
          <Pressable
            style={({ pressed }) => [
              styles.button,
              styles.ownerButton,
              pressed && styles.buttonPressed,
            ]}
            onPress={() => handlePress("/owner-login")}
          >
            <View style={styles.buttonIcon}>
              <Ionicons name="shield-checkmark" size={24} color={Colors.white} />
            </View>
            <View style={styles.buttonTextContainer}>
              <Text style={styles.buttonTitle}>Owner Login</Text>
              <Text style={styles.buttonDesc}>Manage customers & entries</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="rgba(255,255,255,0.6)" />
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.button,
              styles.customerButton,
              pressed && styles.buttonPressed,
            ]}
            onPress={() => handlePress("/customer-login")}
          >
            <View style={[styles.buttonIcon, { backgroundColor: "rgba(0,180,216,0.2)" }]}>
              <Ionicons name="person" size={24} color={Colors.accent} />
            </View>
            <View style={styles.buttonTextContainer}>
              <Text style={[styles.buttonTitle, { color: Colors.cardText }]}>Customer Login</Text>
              <Text style={styles.buttonDesc2}>View your milk records & bills</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={Colors.cardSubtext} />
          </Pressable>
        </View>

        <Text style={styles.footer}>v2.0 - Ultra Pro</Text>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: "space-between",
  },
  header: {
    alignItems: "center",
    marginTop: 40,
  },
  iconCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: "rgba(0,180,216,0.12)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
    borderWidth: 2,
    borderColor: "rgba(0,180,216,0.25)",
  },
  title: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    color: Colors.white,
    textAlign: "center",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.6)",
    textAlign: "center",
  },
  buttons: {
    gap: 16,
  },
  button: {
    flexDirection: "row",
    alignItems: "center",
    padding: 18,
    borderRadius: 16,
    gap: 14,
  },
  ownerButton: {
    backgroundColor: "rgba(255,255,255,0.1)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.15)",
  },
  customerButton: {
    backgroundColor: Colors.white,
  },
  buttonPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  buttonIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  buttonTextContainer: {
    flex: 1,
  },
  buttonTitle: {
    fontSize: 17,
    fontFamily: "Inter_600SemiBold",
    color: Colors.white,
    marginBottom: 2,
  },
  buttonDesc: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.55)",
  },
  buttonDesc2: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: Colors.cardSubtext,
  },
  footer: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.3)",
    textAlign: "center",
  },
});
