import { Tabs, useRouter } from "expo-router";
import React from "react";
import { Modal, Platform, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { RoomNavigationProvider, useRoomNavigation, type RoomMode } from "@/src/components/RoomNavigation";
import { Body, Button, Heading, Icon } from "@/src/components/ui";
import { colors, fonts, interaction, radius, spacing } from "@/src/theme";

// Classic tabs on every platform: native iOS tabs don't expose the same long-press contract.
function RoomTabs() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { setMode, menuOpen, setMenuOpen } = useRoomNavigation();
  const select = (mode: RoomMode) => {
    setMode(mode);
    setMenuOpen(false);
    router.navigate("/(tabs)/room");
  };
  return <>
    <Tabs initialRouteName="room" screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: colors.onSurfaceSecondary,
      tabBarInactiveTintColor: colors.muted,
      tabBarStyle: { backgroundColor: colors.surfaceTertiary, borderTopColor: colors.border, ...(Platform.OS === "web" ? { height: 64 } : {}) },
      tabBarItemStyle: { alignSelf: "center" },
      tabBarLabelStyle: { fontFamily: fonts.text, fontSize: 11, letterSpacing: 1, textTransform: "uppercase" },
    }}>
      <Tabs.Screen name="room" listeners={{ tabPress: () => { setMode("direct"); setMenuOpen(false); }, tabLongPress: () => setMenuOpen(true) }} options={{ title: "ROOM", tabBarButtonTestID: "tab-room", tabBarAccessibilityLabel: "ROOM. Mantén pulsado para Pública y Multimedia", tabBarIcon: ({ color, focused }) => <View style={{ opacity: focused ? interaction.enabled : interaction.inactive }}><Icon name="video" size={22} color={color} /></View> }} />
      <Tabs.Screen name="meetings" options={{ title: "MEETING", tabBarButtonTestID: "tab-meetings", tabBarIcon: ({ color, focused }) => <View style={{ opacity: focused ? interaction.enabled : interaction.inactive }}><Icon name="calendar" size={22} color={color} /></View> }} />
      <Tabs.Screen name="account" options={{ title: "ACCOUNT", tabBarButtonTestID: "tab-account", tabBarIcon: ({ color, focused }) => <View style={{ opacity: focused ? interaction.enabled : interaction.inactive }}><Icon name="circle-user-round" size={22} color={color} /></View> }} />
    </Tabs>
    <Modal visible={menuOpen} transparent animationType="fade" onRequestClose={() => setMenuOpen(false)}>
      <View style={styles.overlay}>
        <Pressable accessibilityRole="button" accessibilityLabel="Cerrar opciones de ROOM" onPress={() => setMenuOpen(false)} style={StyleSheet.absoluteFill} />
        <View accessibilityViewIsModal style={[styles.sheet, { marginBottom: Math.max(insets.bottom, spacing.lg) }]} testID="room-mode-menu">
          <View style={styles.heading}><Heading size={22}>ROOM</Heading><Button testID="close-room-menu" label="Cerrar" compact variant="ghost" icon="x" onPress={() => setMenuOpen(false)} /></View>
          <Body style={{ color: colors.muted }}>Elige tu espacio</Body>
          <Button testID="room-mode-direct" label="Videollamada 1 a 1" icon="video" variant="secondary" onPress={() => select("direct")} />
          <Button testID="room-mode-public" label="Pública · lista de espera" icon="users" variant="secondary" onPress={() => select("public")} />
          <Button testID="room-mode-multimedia" label="Multimedia" icon="images" variant="secondary" onPress={() => select("multimedia")} />
        </View>
      </View>
    </Modal>
  </>;
}

export default function TabsLayout() {
  return <RoomNavigationProvider><RoomTabs /></RoomNavigationProvider>;
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: "flex-end", alignItems: "center", backgroundColor: colors.scrim, paddingHorizontal: spacing.lg },
  sheet: { width: "100%", maxWidth: 480, padding: spacing.lg, gap: spacing.md, backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg },
  heading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.md },
});
