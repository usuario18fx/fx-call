import { fxT, useFxLanguage } from '@/src/fxLanguage';
import { Tabs, useRouter } from "expo-router";
import React from "react";
import { MetalPanel } from "@/src/components/CrownAuthShell";
import { Modal, Platform, Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { RoomNavigationProvider, useRoomNavigation, type RoomMode } from "@/src/components/RoomNavigation";
import { Body, Button, Heading, Icon } from "@/src/components/ui";
import { colors, fonts, interaction, radius, spacing } from "@/src/theme";

// Classic tabs on every platform: native iOS tabs don't expose the same long-press contract.
function RoomTabs() {
  useFxLanguage();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { setMode, menuOpen, setMenuOpen } = useRoomNavigation();
  const select = (mode: RoomMode) => {
    setMode(mode);
    setMenuOpen(false);
    router.navigate("/(tabs)/room");
  };
  return <>
    <Tabs screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: colors.authText,
      tabBarActiveBackgroundColor: "#19394B",
      tabBarInactiveBackgroundColor: "transparent",
      tabBarInactiveTintColor: "#91A7B5",
      tabBarStyle: { backgroundColor: "#0C1922", borderTopColor: "#365363", borderTopWidth: 1, paddingTop: 5, paddingHorizontal: Math.max(8, (width - 760) / 2), ...(Platform.OS === "web" ? { height: 60 } : {}) },
      tabBarLabelPosition: width < 440 ? "below-icon" : "beside-icon",
      tabBarItemStyle: { borderRadius: 6, marginHorizontal: 3, marginBottom: 5 },
      tabBarLabelStyle: { fontFamily: fonts.display, fontSize: 12, letterSpacing: 0.8, textTransform: "uppercase" },
    }}>
      <Tabs.Screen name="room" listeners={{ tabPress: () => { setMode("direct"); setMenuOpen(false); }, tabLongPress: () => setMenuOpen(true) }} options={{ title: "ROOM", tabBarButtonTestID: "tab-room", tabBarAccessibilityLabel: "ROOM. Mantén pulsado para Pública y Multimedia", tabBarIcon: ({ color, focused }) => <View style={{ opacity: focused ? interaction.enabled : interaction.inactive }}><Icon name="video" size={22} color={color} /></View> }} />
      <Tabs.Screen name="meetings" options={{ title: "MEETING", tabBarButtonTestID: "tab-meetings", tabBarIcon: ({ color, focused }) => <View style={{ opacity: focused ? interaction.enabled : interaction.inactive }}><Icon name="calendar" size={22} color={color} /></View> }} />
      <Tabs.Screen name="account" options={{ title: "ACCOUNT", tabBarButtonTestID: "tab-account", tabBarIcon: ({ color, focused }) => <View style={{ opacity: focused ? interaction.enabled : interaction.inactive }}><Icon name="circle-user-round" size={22} color={color} /></View> }} />
    </Tabs>
    <Modal visible={menuOpen} transparent animationType="fade" onRequestClose={() => setMenuOpen(false)}>
      <View style={styles.overlay}>
        <Pressable accessibilityRole="button" accessibilityLabel="Cerrar opciones de ROOM" onPress={() => setMenuOpen(false)} style={StyleSheet.absoluteFill} />
        <View accessibilityViewIsModal style={[styles.sheet, { marginBottom: Math.max(insets.bottom, spacing.lg) }]} testID="room-mode-menu">
          <MetalPanel tone="gray">
          <View style={styles.heading}><Heading size={22}>ROOM</Heading><Button testID="close-room-menu" label={fxT("Cerrar")} compact variant="ghost" icon="x" onPress={() => setMenuOpen(false)} /></View>
          <Body style={{ color: colors.muted }}>{fxT("Elige tu espacio")}</Body>
          <Button testID="room-mode-direct" label={fxT("Videollamada 1 a 1")} icon="video" variant="secondary" onPress={() => select("direct")} />
          <Button testID="room-mode-public" label={fxT("Pública · lista de espera")} icon="users" variant="secondary" onPress={() => select("public")} />
          <Button testID="room-mode-multimedia" label={fxT("Multimedia")} icon="images" variant="secondary" onPress={() => select("multimedia")} />
          </MetalPanel>
        </View>
      </View>
    </Modal>
  </>;
}

export default function TabsLayout() {
  return <RoomNavigationProvider><RoomTabs /></RoomNavigationProvider>;
}


const getRoomOptionToneStyle = (tone?: "violet" | "teal" | "amber") => {
  switch (tone) {
    case "violet":
      return styles.roomOptionViolet;
    case "teal":
      return styles.roomOptionTeal;
    case "amber":
      return styles.roomOptionAmber;
    default:
      return null;
  }
};

const getRoomOptionTextStyle = (tone?: "violet" | "teal" | "amber") => {
  switch (tone) {
    case "violet":
      return styles.roomOptionTextViolet;
    case "teal":
      return styles.roomOptionTextTeal;
    case "amber":
      return styles.roomOptionTextAmber;
    default:
      return null;
  }
};

const styles = StyleSheet.create({
  closeOnlyXButton: {
    minWidth: 58,
    width: 58,
    paddingHorizontal: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  closeOnlyXText: {
    color: "#9F3A32",
    fontSize: 28,
    lineHeight: 28,
    fontWeight: "700",
    letterSpacing: 0.4,
  },
  roomOptionViolet: {
    borderColor: "rgba(153, 92, 255, 0.65)",
    backgroundColor: "rgba(52, 14, 84, 0.58)",
  },
  roomOptionTeal: {
    borderColor: "rgba(67, 208, 190, 0.65)",
    backgroundColor: "rgba(9, 73, 72, 0.58)",
  },
  roomOptionAmber: {
    borderColor: "rgba(212, 158, 70, 0.65)",
    backgroundColor: "rgba(84, 52, 10, 0.58)",
  },
  roomOptionTextViolet: {
    color: "#F2E8FF",
  },
  roomOptionTextTeal: {
    color: "#DFFCF8",
  },
  roomOptionTextAmber: {
    color: "#FFF1D1",
  },

  overlay: { flex: 1, justifyContent: "flex-end", alignItems: "center", backgroundColor: colors.scrim, paddingHorizontal: spacing.lg },
  sheet: { width: "100%", maxWidth: 480, backgroundColor: "transparent", borderRadius: 6 },
  heading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.md },
});

export const unstable_settings = {
  initialRouteName: "room",
};
