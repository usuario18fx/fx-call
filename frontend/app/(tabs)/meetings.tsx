import React, { useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Screen, FxHeaderAction } from "@/src/components/Screen";
import { ZoomMeetingPreviewModal, type RoomOptionType } from "@/src/components/ZoomMeetingPreviewModal";
import { fxT, useFxLanguage } from "@/src/fxLanguage";
import { useRoomNavigation } from "@/src/components/RoomNavigation";

export default function MeetingsScreen() {
  useFxLanguage();
  const { setMenuOpen } = useRoomNavigation();

  const [activeModalRoom, setActiveModalRoom] = useState<RoomOptionType | null>(null);

  return (
    <Screen
      testID="meetings-screen"
      right={
        <FxHeaderAction
          testID="options-button"
          label={fxT("Opciones")}
          icon="menu"
          onPress={() => setMenuOpen(true)}
        />
      }
    >
      <View style={styles.container}>
        
        {/* 1. SALAS PRIVADAS */}
        <Pressable
          onPress={() => setActiveModalRoom("private")}
          style={({ pressed }) => [styles.plaqueWrap, pressed && { opacity: 0.85, transform: [{ scale: 0.99 }] }]}
        >
          <LinearGradient
            colors={["#35144F", "#1D0B2E", "#12051E"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.plaqueCard, styles.plaqueViolet]}
          >
            <View style={styles.plaqueContent}>
              <Text style={[styles.plaqueTitle, styles.plaqueTitleViolet]}>SALAS PRIVADAS</Text>
              <Text style={styles.plaqueStatus}>SINCRONIZANDO...</Text>
            </View>
          </LinearGradient>
        </Pressable>

        {/* 2. SALAS PÚBLICAS */}
        <Pressable
          onPress={() => setActiveModalRoom("public")}
          style={({ pressed }) => [styles.plaqueWrap, pressed && { opacity: 0.85, transform: [{ scale: 0.99 }] }]}
        >
          <LinearGradient
            colors={["#0A423D", "#062926", "#031715"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.plaqueCard, styles.plaqueTeal]}
          >
            <View style={styles.plaqueContent}>
              <Text style={[styles.plaqueTitle, styles.plaqueTitleTeal]}>SALAS PÚBLICAS</Text>
              <Text style={styles.plaqueStatus}>SINCRONIZANDO...</Text>
            </View>
          </LinearGradient>
        </Pressable>

        {/* 3. LISTA DE ESPERA */}
        <Pressable
          onPress={() => setActiveModalRoom("waiting")}
          style={({ pressed }) => [styles.plaqueWrap, pressed && { opacity: 0.85, transform: [{ scale: 0.99 }] }]}
        >
          <LinearGradient
            colors={["#4F350E", "#2B1D06", "#191003"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.plaqueCard, styles.plaqueAmber]}
          >
            <View style={styles.plaqueContent}>
              <Text style={[styles.plaqueTitle, styles.plaqueTitleAmber]}>LISTA DE ESPERA</Text>
              <Text style={styles.plaqueStatus}>SINCRONIZANDO...</Text>
            </View>
          </LinearGradient>
        </Pressable>

      </View>

      {/* Modal estilo Zoom emergente al seleccionar cualquier opción */}
      {activeModalRoom && (
        <ZoomMeetingPreviewModal
          visible={!!activeModalRoom}
          roomType={activeModalRoom}
          onClose={() => setActiveModalRoom(null)}
          onStartMeeting={(type) => {
            setActiveModalRoom(null);
          }}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { gap: 16, paddingTop: 12 },
  plaqueWrap: { width: "100%", borderRadius: 14, elevation: 8 },
  plaqueCard: { borderRadius: 14, paddingVertical: 22, paddingHorizontal: 24, borderWidth: 1.5 },
  plaqueViolet: { borderColor: "rgba(168, 85, 247, 0.45)" },
  plaqueTeal: { borderColor: "rgba(20, 184, 166, 0.45)" },
  plaqueAmber: { borderColor: "rgba(245, 158, 11, 0.45)" },
  plaqueContent: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  plaqueTitle: { fontSize: 16, fontWeight: "900", letterSpacing: 2, textTransform: "uppercase" },
  plaqueTitleViolet: { color: "#E9D5FF" },
  plaqueTitleTeal: { color: "#CCFBF1" },
  plaqueTitleAmber: { color: "#FEF3C7" },
  plaqueStatus: { fontSize: 10, fontWeight: "700", color: "#64748B", letterSpacing: 1.5, fontFamily: "monospace" },
});