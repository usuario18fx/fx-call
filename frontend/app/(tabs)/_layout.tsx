import { fxT, useFxLanguage } from '@/src/fxLanguage';
import { Tabs, useRouter } from "expo-router";
import React from "react";
import { 
  Modal, 
  Platform, 
  Pressable, 
  StyleSheet, 
  Text, 
  View, 
  useWindowDimensions 
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { RoomNavigationProvider, useRoomNavigation, type RoomMode } from "@/src/components/RoomNavigation";
import { Button, Heading, Icon } from "@/src/components/ui";

function ModernTabLabel({ label, focused, compact }: { label: string; focused: boolean; compact: boolean }) {
  const size = compact ? 11 : 13;
  return (
    <View style={styles.tabLabelContainer}>
      <Text
        style={[
          styles.tabLabelText,
          {
            fontSize: size,
            color: focused ? "#38BDF8" : "#8EA2B0",
            fontWeight: focused ? "800" : "600",
            letterSpacing: compact ? 0.8 : 1.2,
          },
        ]}
      >{label}</Text>
      {focused ? <View style={styles.tabActiveDot} /> : null}
    </View>
  );
}

function RoomTabs() {
  useFxLanguage();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { mode, setMode, menuOpen, setMenuOpen } = useRoomNavigation();

  const select = (newMode: RoomMode) => {
    setMode(newMode);
    setMenuOpen(false);
    router.navigate("/(tabs)/room");
  };

  return (
    <>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: "#38BDF8",
          tabBarInactiveTintColor: "#6F8898",
          tabBarStyle: {
            backgroundColor: "#070E14",
            borderTopColor: "rgba(56, 189, 248, 0.2)",
            borderTopWidth: 1,
            paddingTop: 8,
            paddingBottom: Math.max(insets.bottom, 8),
            height: Platform.OS === "web" ? 64 : 64 + insets.bottom,
            paddingHorizontal: Math.max(16, (width - 760) / 2),
            shadowColor: "#000",
            shadowOffset: { width: 0, height: -4 },
            shadowOpacity: 0.5,
            shadowRadius: 12,
            elevation: 10,
          },
          tabBarItemStyle: {
            borderRadius: 12,
            marginHorizontal: 4,
            paddingVertical: 4,
          },
        }}
      >
        <Tabs.Screen
          name="room"
          listeners={{
            tabPress: () => {
              setMode("direct");
              setMenuOpen(false);
            },
            tabLongPress: () => setMenuOpen(true),
          }}
          options={{
            title: "ROOM",
            tabBarButtonTestID: "tab-room",
            tabBarAccessibilityLabel: "ROOM · Presiona para videollamada o mantén pulsado para modos",
            tabBarLabel: ({ focused }) => (
              <ModernTabLabel label="ROOM" focused={focused} compact={width < 440} />
            ),
            tabBarIcon: ({ color, focused }) => (
              <View style={[styles.iconWrap, focused ? styles.iconWrapActive : null]}><Icon name="video" size={20} color={focused ? "#38BDF8" : color} /></View>
            ),
          }}
        />

        <Tabs.Screen
          name="meetings"
          options={{
            title: "MEETING",
            tabBarButtonTestID: "tab-meetings",
            tabBarLabel: ({ focused }) => (
              <ModernTabLabel label="MEETING" focused={focused} compact={width < 440} />
            ),
            tabBarIcon: ({ color, focused }) => (
              <View style={[styles.iconWrap, focused ? styles.iconWrapActive : null]}><Icon name="calendar" size={20} color={focused ? "#38BDF8" : color} /></View>
            ),
          }}
        />

        <Tabs.Screen
          name="account"
          options={{
            title: "ACCOUNT",
            tabBarButtonTestID: "tab-account",
            tabBarLabel: ({ focused }) => (
              <ModernTabLabel label="ACCOUNT" focused={focused} compact={width < 440} />
            ),
            tabBarIcon: ({ color, focused }) => (
              <View style={[styles.iconWrap, focused ? styles.iconWrapActive : null]}><Icon name="circle-user-round" size={20} color={focused ? "#38BDF8" : color} /></View>
            ),
          }}
        />
      </Tabs>

      {/* Modal selector de espacio */}
      <Modal
        visible={menuOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuOpen(false)}
      >
        <View style={styles.overlay}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cerrar opciones de ROOM"
            onPress={() => setMenuOpen(false)}
            style={StyleSheet.absoluteFill}
          />
          <View style={[styles.sheet, { marginBottom: Math.max(insets.bottom, 24) }]} testID="room-mode-menu">
            <LinearGradient
              colors={["#0F2230", "#09131C", "#060A0E"]}
              style={styles.modalGradient}
            >
              <View style={styles.headingRow}>
                <View>
                  <Text style={styles.modalSubHeader}>FX CALL · QUANTUM CHAMBERS</Text>
                  <Heading size={20} style={{ color: "#F8FAFC" }}>{fxT("Seleccionar Espacio")}</Heading>
                </View>
                <Button
                  testID="close-room-menu"
                  label={fxT("Cerrar")}
                  compact
                  variant="ghost"
                  icon="x"
                  onPress={() => setMenuOpen(false)}
                />
              </View>

              <View style={styles.optionsList}>
                <Pressable
                  onPress={() => select("direct")}
                  style={[
                    styles.modeOptionCard,
                    mode === "direct" ? styles.modeOptionCardActive : null,
                  ]}
                >
                  <View style={[styles.modeIconBox, { backgroundColor: "rgba(56, 189, 248, 0.15)" }]}>
                    <Icon name="video" size={22} color="#38BDF8" />
                  </View>
                  <View style={styles.modeTextCol}>
                    <Text style={styles.modeTitle}>{fxT("Videollamada 1 a 1")}</Text>
                    <Text style={styles.modeDescription}>{fxT("Cifrado cuántico de extremo a extremo")}</Text>
                  </View>
                </Pressable>

                <Pressable
                  onPress={() => select("public")}
                  style={[
                    styles.modeOptionCard,
                    mode === "public" ? styles.modeOptionCardActive : null,
                  ]}
                >
                  <View style={[styles.modeIconBox, { backgroundColor: "rgba(52, 211, 153, 0.15)" }]}>
                    <Icon name="users" size={22} color="#34D399" />
                  </View>
                  <View style={styles.modeTextCol}>
                    <Text style={styles.modeTitle}>{fxT("Pública · Sala de Espera")}</Text>
                    <Text style={styles.modeDescription}>{fxT("Control de acceso, cola y lobby de admisión")}</Text>
                  </View>
                </Pressable>

                <Pressable
                  onPress={() => select("multimedia")}
                  style={[
                    styles.modeOptionCard,
                    mode === "multimedia" ? styles.modeOptionCardActive : null,
                  ]}
                >
                  <View style={[styles.modeIconBox, { backgroundColor: "rgba(168, 85, 247, 0.15)" }]}>
                    <Icon name="images" size={22} color="#C084FC" />
                  </View>
                  <View style={styles.modeTextCol}>
                    <Text style={styles.modeTitle}>{fxT("Multimedia Studio")}</Text>
                    <Text style={styles.modeDescription}>{fxT("Compartir pantalla 4K, decks y pizarra interactiva")}</Text>
                  </View>
                </Pressable>
              </View>
            </LinearGradient>
          </View>
        </View>
      </Modal>
    </>
  );
}

export default function TabsLayout() {
  return (
    <RoomNavigationProvider>
      <RoomTabs />
    </RoomNavigationProvider>
  );
}

const styles = StyleSheet.create({
  tabLabelContainer: { alignItems: "center", justifyContent: "center", marginTop: 2 },
  tabLabelText: { textTransform: "uppercase" },
  tabActiveDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: "#38BDF8", marginTop: 3 },
  iconWrap: { width: 32, height: 32, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  iconWrapActive: { backgroundColor: "rgba(56, 189, 248, 0.12)" },
  overlay: { flex: 1, justifyContent: "flex-end", alignItems: "center", backgroundColor: "rgba(0, 0, 0, 0.75)", paddingHorizontal: 16 },
  sheet: { width: "100%", maxWidth: 500, borderRadius: 20, overflow: "hidden", borderWidth: 1, borderColor: "rgba(56, 189, 248, 0.3)", elevation: 20 },
  modalGradient: { padding: 20 },
  headingRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 16 },
  modalSubHeader: { fontSize: 9, fontWeight: "800", color: "#38BDF8", letterSpacing: 2, marginBottom: 2 },
  optionsList: { gap: 10 },
  modeOptionCard: { flexDirection: "row", alignItems: "center", padding: 12, borderRadius: 14, backgroundColor: "rgba(14, 25, 36, 0.8)", borderWidth: 1, borderColor: "rgba(255, 255, 255, 0.08)" },
  modeOptionCardActive: { borderColor: "rgba(56, 189, 248, 0.6)", backgroundColor: "rgba(14, 38, 56, 0.9)" },
  modeIconBox: { width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center", marginRight: 12 },
  modeTextCol: { flex: 1 },
  modeTitle: { fontSize: 14, fontWeight: "700", color: "#F1F5F9", marginBottom: 2 },
  modeDescription: { fontSize: 11, color: "#94A3B8" },
});

export const unstable_settings = { initialRouteName: "room" };