import { fxT, useFxLanguage } from '@/src/fxLanguage';
import { Tabs, useRouter } from "expo-router";
import React from "react";
import { MetalPanel } from "@/src/components/CrownAuthShell";
import { Modal, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { RoomNavigationProvider, useRoomNavigation, type RoomMode } from "@/src/components/RoomNavigation";
import { Body, Button, Heading, Icon, MetalTexture } from "@/src/components/ui";
import { colors, fonts, interaction, radius, spacing } from "@/src/theme";

// Layered metallic lettering: a lit upper bevel, blue steel face and recessed shadow.
function EngravedTabLabel({ label, focused, compact }: { label: string; focused: boolean; compact: boolean }) {
  const size = compact ? 12 : 16;
  const type = { fontSize: size, lineHeight: size + 5, letterSpacing: compact ? 0.65 : 1.25 };
  return (
    <View pointerEvents="none" style={styles.engravedLabelWrap}>
      <Text accessible={false} importantForAccessibility="no-hide-descendants"
        style={[styles.engravedLabel, type, styles.engravedBevel, { color: focused ? "#A9CDD9" : "#7597A8" }]}>{label}</Text>
      <Text style={[styles.engravedLabel, type, { color: focused ? "#B7CDD7" : "#819AA9", textShadowColor: "#020609" }]}>{label}</Text>
    </View>
  );
}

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
      tabBarActiveBackgroundColor: "rgba(38,87,117,0.48)",
      tabBarBackground: () => <MetalTexture opacity={0.72} radius={0} />,
      tabBarInactiveBackgroundColor: "transparent",
      tabBarInactiveTintColor: "#91A7B5",
      tabBarStyle: { backgroundColor: "#0C1922", borderTopColor: "#365363", borderTopWidth: 1, paddingTop: 5, paddingHorizontal: Math.max(8, (width - 760) / 2), ...(Platform.OS === "web" ? { height: 60 } : {}) },
      tabBarLabelPosition: width < 440 ? "below-icon" : "beside-icon",
      tabBarItemStyle: { borderRadius: 6, marginHorizontal: 3, marginBottom: 5 },
      tabBarLabel: ({ focused, children }) => <EngravedTabLabel label={children} focused={focused} compact={width < 440} />,
    }}>
      <Tabs.Screen name="room" listeners={{ tabPress: (event) => { event.preventDefault(); setMenuOpen(true); }, tabLongPress: () => setMenuOpen(true) }} options={{ title: "ROOM", tabBarButtonTestID: "tab-room", tabBarAccessibilityLabel: "ROOM · Elegir OnLive, 1x1, General o Gallery", tabBarIcon: ({ color, focused }) => <View style={{ opacity: focused ? interaction.enabled : interaction.inactive }}><Icon name="video" size={22} color={color} /></View> }} />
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
          {([
            { mode: "onlive", title: "ONLIVE", description: "Perfiles disponibles para conectar", icon: "radio", tone: "teal" },
            { mode: "direct", title: "1x1", description: "Videollamada privada", icon: "video", tone: "violet" },
            { mode: "public", title: "GENERAL", description: "Salas públicas y lista de espera", icon: "users", tone: "teal" },
            { mode: "multimedia", title: "GALLERY", description: "Imágenes, videos y álbumes", icon: "images", tone: "amber" },
          ] as const).map(item => <Pressable key={item.mode} testID={"room-mode-" + item.mode} accessibilityRole="button" accessibilityLabel={item.title} onPress={() => select(item.mode)} style={[{ overflow: "hidden", borderWidth: 1, borderRadius: 6, padding: 14, flexDirection: "row", alignItems: "center", gap: 12 }, getRoomOptionToneStyle(item.tone)]}>
            <MetalTexture opacity={0.28} />
            <Icon name={item.icon} size={24} color={colors.authText} />
            <View style={{ flex: 1 }}>
              <Heading size={17} style={getRoomOptionTextStyle(item.tone)}>{item.title}</Heading>
              <Body style={{ fontSize: 12, color: colors.authText }}>{fxT(item.description)}</Body>
            </View>
            <Icon name="chevron-right" size={19} color={colors.authText} />
          </Pressable>)}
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
  engravedLabelWrap: { position: "relative", justifyContent: "center", alignItems: "center", paddingHorizontal: 2 },
  engravedLabel: { fontFamily: fonts.display, textAlign: "center", textTransform: "uppercase", textShadowOffset: { width: 0, height: 1.5 }, textShadowRadius: 1 },
  engravedBevel: { position: "absolute", top: -0.8, left: 2, right: 2, textShadowColor: "#02080D", textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 0 },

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
