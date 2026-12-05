import { fxT, useFxLanguage } from '@/src/fxLanguage';
import { Tabs, useRouter } from "expo-router";
import React from "react";
import { MetalPanel } from "@/src/components/CrownAuthShell";
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { RoomNavigationProvider, useRoomNavigation, type RoomMode } from "@/src/components/RoomNavigation";
import { Body, Heading, Icon, MetalTexture } from "@/src/components/ui";
import { colors, fonts, interaction, spacing } from "@/src/theme";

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
          <View style={styles.heading}>
            <Heading size={22}>ROOM</Heading>
            <Pressable testID="close-room-menu" accessibilityRole="button" accessibilityLabel={fxT("Cerrar")} onPress={() => setMenuOpen(false)} style={styles.closeButton}>
              <Icon name="x" size={24} color={colors.authText} />
            </Pressable>
          </View>
          <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={styles.roomOptions} showsVerticalScrollIndicator={false}>
            {([
              { mode: "onlive", title: "ONLIVE", description: "Perfiles disponibles", tone: "blue" },
              { mode: "direct", title: "1x1", description: "Videollamada privada", tone: "violet" },
              { mode: "public", title: "GENERAL", description: "Salas públicas", tone: "teal" },
              { mode: "multimedia", title: "GALLERY", description: "Fotos · Videos · Álbumes", tone: "amber" },
            ] as const).map(item => (
              <Pressable key={item.mode} testID={"room-mode-" + item.mode} accessibilityRole="button" accessibilityLabel={item.title + ". " + fxT(item.description)} onPress={() => select(item.mode)} style={({ pressed }) => ({ width: "100%", opacity: pressed ? 0.82 : 1 })}>
                <MetalPanel compact tone={item.tone} testID={"room-plaque-" + item.mode}>
                  <View style={styles.roomOptionRow}>
                    <Body style={[styles.roomOptionTitle, width < 440 && { fontSize: 15 }]} numberOfLines={1}>{item.title}</Body>
                    <Body style={[styles.roomOptionDetail, width < 440 && { fontSize: 9 }]} numberOfLines={2}>{fxT(item.description)}</Body>
                  </View>
                </MetalPanel>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  </>;
}

export default function TabsLayout() {
  return <RoomNavigationProvider><RoomTabs /></RoomNavigationProvider>;
}


const styles = StyleSheet.create({
  engravedLabelWrap: { position: "relative", justifyContent: "center", alignItems: "center", paddingHorizontal: 2 },
  engravedLabel: { fontFamily: fonts.display, textAlign: "center", textTransform: "uppercase", textShadowOffset: { width: 0, height: 1.5 }, textShadowRadius: 1 },
  engravedBevel: { position: "absolute", top: -0.8, left: 2, right: 2, textShadowColor: "#02080D", textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 0 },

  closeButton: { width: 44, height: 44, justifyContent: "center", alignItems: "center" },
  roomOptions: { gap: spacing.md, paddingBottom: 6 },
  roomOptionRow: { minHeight: 42, flexDirection: "row", alignItems: "center", gap: spacing.md },
  roomOptionTitle: { flex: 1, flexShrink: 1, color: colors.onSurfaceSecondary, fontFamily: "Cinzel", fontSize: 17, letterSpacing: 1.5, fontWeight: "500", textTransform: "uppercase" },
  roomOptionDetail: { flexShrink: 1, maxWidth: "45%", textAlign: "right", color: colors.muted, fontFamily: "Cinzel", fontSize: 11, letterSpacing: 1.2, fontWeight: "500", textTransform: "uppercase" },
  overlay: { flex: 1, justifyContent: "flex-end", alignItems: "center", backgroundColor: colors.scrim, paddingHorizontal: spacing.lg },
  sheet: { width: "100%", maxWidth: 760, maxHeight: "90%", backgroundColor: "#101010", padding: 12, gap: spacing.md, borderRadius: 6 },
  heading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.md },
});

export const unstable_settings = {
  initialRouteName: "room",
};
