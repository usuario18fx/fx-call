import React, { useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Screen, FxHeaderAction } from "@/src/components/Screen";
import { JoinMeetingModal } from "@/src/components/JoinMeetingModal";
import { Icon } from "@/src/components/ui";
import { fxT, useFxLanguage } from "@/src/fxLanguage";
import { useRoomNavigation } from "@/src/components/RoomNavigation";

export default function RoomScreen() {
  useFxLanguage();
  const { mode, setMenuOpen } = useRoomNavigation();

  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [isVideoDisabled, setIsVideoDisabled] = useState(true);
  const [showAlwaysPreview, setShowAlwaysPreview] = useState(true);
  const [isJoinModalOpen, setIsJoinModalOpen] = useState(false);

  const [selectedMic] = useState("Micrófono integrado (Micrófono interno)");
  const [selectedCam] = useState("No hay ninguna cámara conectada");

  return (
    <Screen
      testID="room-screen"
      right={
        <FxHeaderAction
          testID="options-button"
          label={fxT("OPCIONES")}
          icon="chevron-down"
          onPress={() => setMenuOpen(true)}
        />
      }
    >
      <View style={styles.container}>
        
        {/* Banner de acceso privado */}
        <View style={styles.securityCard}>
          <LinearGradient
            colors={["#0C1C28", "#08121A"]}
            style={styles.securityGradient}
          >
            <View style={styles.securityHeader}>
              <View style={styles.securityLeft}>
                <View style={styles.shieldBox}>
                  <Icon name="shield-check" size={18} color="#34D399" />
                </View>
                <View>
                  <Text style={styles.securityBrand}>FX CALL / PRIVATE ACCESS</Text>
                  <Text style={styles.securityTitle}>
                    {mode === "direct"
                      ? "VIDEOLLAMADA 1 A 1"
                      : mode === "public"
                      ? "PÚBLICA · SALA DE ESPERA"
                      : "MULTIMEDIA STUDIO"}
                  </Text>
                </View>
              </View>
              <View style={styles.pillBadge}>
                <Text style={styles.pillText}>1 A 1</Text>
              </View>
            </View>

            <Text style={styles.securitySub}>
              Prepara tu cámara antes de invitar a una persona. Mantén pulsado ROOM para cambiar de espacio; también puedes usar Opciones.
            </Text>
          </LinearGradient>
        </View>

        {/* Ventana de preparación Pre-Call (Zoom Direct Access) */}
        <View style={styles.previewWindow}>
          <LinearGradient colors={["#0A141D", "#060D12"]} style={styles.windowGradient}>
            
            <View style={styles.windowTopBar}>
              <View style={styles.trafficLights}>
                <View style={[styles.dot, { backgroundColor: "#FF5F56" }]} />
                <View style={[styles.dot, { backgroundColor: "#FFBD2E" }]} />
                <View style={[styles.dot, { backgroundColor: "#27C93F" }]} />
              </View>
              <Text style={styles.windowTitle}>Reunión de Zoom de Fx User</Text>
              <Icon name="help-circle" size={16} color="#64748B" />
            </View>

            <View style={styles.stage}>
              {isVideoDisabled ? (
                <View style={styles.avatarWrap}>
                  <View style={styles.avatarCircle}>
                    <Text style={styles.avatarText}>Fx</Text>
                  </View>
                  <Text style={styles.cameraOffNotice}>TU CÁMARA ESTÁ APAGADA</Text>
                </View>
              ) : (
                <View style={styles.liveCameraFeed}>
                  <Text style={styles.liveText}>Cámara activa (1080p HDR)</Text>
                </View>
              )}

              {/* Botones flotantes sobre la preview */}
              <View style={styles.floatingControls}>
                <Pressable
                  onPress={() => setIsAudioMuted(!isAudioMuted)}
                  style={[styles.floatingBtn, isAudioMuted && styles.floatingBtnDanger]}
                >
                  <Icon name={isAudioMuted ? "mic-off" : "mic"} size={16} color={isAudioMuted ? "#F87171" : "#34D399"} />
                  <Text style={styles.floatingBtnText}>{isAudioMuted ? "Muted" : "Audio"}</Text>
                </Pressable>

                <Pressable
                  onPress={() => setIsVideoDisabled(!isVideoDisabled)}
                  style={[styles.floatingBtn, isVideoDisabled && styles.floatingBtnWarn]}
                >
                  <Icon name={isVideoDisabled ? "video-off" : "video"} size={16} color={isVideoDisabled ? "#FBBF24" : "#38BDF8"} />
                  <Text style={styles.floatingBtnText}>{isVideoDisabled ? "Sin Video" : "Video"}</Text>
                </Pressable>

                <Pressable style={styles.floatingBtn}>
                  <Icon name="images" size={16} color="#38BDF8" />
                  <Text style={styles.floatingBtnText}>Fondos</Text>
                </Pressable>
              </View>
            </View>

            {/* Selectores de dispositivos */}
            <View style={styles.devicesRow}>
              <View style={styles.devicePicker}>
                <Icon name="mic" size={14} color="#38BDF8" />
                <Text style={styles.deviceText} numberOfLines={1}>{selectedMic}</Text>
                <Icon name="chevron-down" size={14} color="#64748B" />
              </View>

              <View style={styles.devicePicker}>
                <Icon name="video" size={14} color="#FBBF24" />
                <Text style={styles.deviceText} numberOfLines={1}>{selectedCam}</Text>
                <Icon name="chevron-down" size={14} color="#64748B" />
              </View>
            </View>

            {/* Opciones y botón Iniciar */}
            <View style={styles.bottomRow}>
              <Pressable
                onPress={() => setShowAlwaysPreview(!showAlwaysPreview)}
                style={styles.checkboxRow}
              >
                <View style={[styles.checkbox, showAlwaysPreview && styles.checkboxActive]}>
                  {showAlwaysPreview && <Icon name="check" size={12} color="#FFFFFF" />}
                </View>
                <Text style={styles.checkboxLabel}>Mostrar siempre esta vista previa al unirse</Text>
              </Pressable>

              <View style={styles.ctaGroup}>
                <Pressable
                  onPress={() => setIsJoinModalOpen(true)}
                  style={styles.joinSecondaryBtn}
                >
                  <Text style={styles.joinSecondaryText}>Unirse con ID</Text>
                </Pressable>

                <Pressable style={styles.startBtn}>
                  <Text style={styles.startBtnText}>Iniciar</Text>
                </Pressable>
              </View>
            </View>

          </LinearGradient>
        </View>

      </View>

      <JoinMeetingModal
        visible={isJoinModalOpen}
        onClose={() => setIsJoinModalOpen(false)}
        onJoin={(id, name, noAudio, noVideo) => {
          setIsJoinModalOpen(false);
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { gap: 16 },
  securityCard: { borderRadius: 16, overflow: "hidden", borderWidth: 1, borderColor: "rgba(56, 189, 248, 0.25)" },
  securityGradient: { padding: 16 },
  securityHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 },
  securityLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  shieldBox: { width: 32, height: 32, borderRadius: 8, backgroundColor: "rgba(52, 211, 153, 0.15)", borderWidth: 1, borderColor: "rgba(52, 211, 153, 0.3)", alignItems: "center", justifyContent: "center" },
  securityBrand: { fontSize: 9, fontWeight: "800", color: "#38BDF8", letterSpacing: 2 },
  securityTitle: { fontSize: 14, fontWeight: "800", color: "#F1F5F9", letterSpacing: 1.5 },
  pillBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, backgroundColor: "rgba(56, 189, 248, 0.15)", borderWidth: 1, borderColor: "rgba(56, 189, 248, 0.3)" },
  pillText: { fontSize: 10, fontWeight: "800", color: "#38BDF8" },
  securitySub: { fontSize: 12, color: "#94A3B8", lineHeight: 18 },
  previewWindow: { borderRadius: 18, overflow: "hidden", borderWidth: 1, borderColor: "rgba(255, 255, 255, 0.08)" },
  windowGradient: { padding: 16 },
  windowTopBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: "rgba(255, 255, 255, 0.05)" },
  trafficLights: { flexDirection: "row", gap: 6 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  windowTitle: { fontSize: 12, fontWeight: "700", color: "#CBD5E1" },
  stage: { height: 240, borderRadius: 14, backgroundColor: "#03070A", borderWidth: 1, borderColor: "rgba(255, 255, 255, 0.05)", alignItems: "center", justifyContent: "center", position: "relative", overflow: "hidden" },
  avatarWrap: { alignItems: "center", justifyContent: "center" },
  avatarCircle: { width: 90, height: 90, borderRadius: 45, backgroundColor: "#EA580C", alignItems: "center", justifyContent: "center", marginBottom: 12, shadowColor: "#EA580C", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.4, shadowRadius: 10 },
  avatarText: { fontSize: 34, fontWeight: "900", color: "#FFFFFF" },
  cameraOffNotice: { fontSize: 10, fontWeight: "700", color: "#64748B", letterSpacing: 1.2 },
  liveCameraFeed: { flex: 1, width: "100%", backgroundColor: "#0B1520", alignItems: "center", justifyContent: "center" },
  liveText: { fontSize: 12, fontWeight: "700", color: "#38BDF8" },
  floatingControls: { position: "absolute", bottom: 12, flexDirection: "row", gap: 8 },
  floatingBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8, backgroundColor: "rgba(15, 23, 42, 0.85)", borderWidth: 1, borderColor: "rgba(255, 255, 255, 0.1)" },
  floatingBtnDanger: { backgroundColor: "rgba(69, 10, 10, 0.85)", borderColor: "rgba(248, 113, 113, 0.4)" },
  floatingBtnWarn: { backgroundColor: "rgba(69, 38, 10, 0.85)", borderColor: "rgba(251, 191, 36, 0.4)" },
  floatingBtnText: { fontSize: 11, fontWeight: "700", color: "#FFFFFF" },
  devicesRow: { flexDirection: "row", gap: 10, marginTop: 12 },
  devicePicker: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 12, paddingVertical: 9, borderRadius: 8, backgroundColor: "#091219", borderWidth: 1, borderColor: "rgba(56, 189, 248, 0.2)" },
  deviceText: { fontSize: 11, color: "#CBD5E1", flex: 1, marginHorizontal: 8 },
  bottomRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: "rgba(255, 255, 255, 0.05)" },
  checkboxRow: { flexDirection: "row", alignItems: "center" },
  checkbox: { width: 16, height: 16, borderRadius: 4, borderWidth: 1.5, borderColor: "#475569", backgroundColor: "#070E14", alignItems: "center", justifyContent: "center", marginRight: 8 },
  checkboxActive: { backgroundColor: "#0284C7", borderColor: "#38BDF8" },
  checkboxLabel: { fontSize: 11, color: "#94A3B8" },
  ctaGroup: { flexDirection: "row", gap: 8 },
  joinSecondaryBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8, backgroundColor: "#1E293B" },
  joinSecondaryText: { fontSize: 12, fontWeight: "700", color: "#CBD5E1" },
  startBtn: { paddingHorizontal: 22, paddingVertical: 8, borderRadius: 8, backgroundColor: "#0284C7" },
  startBtnText: { fontSize: 12, fontWeight: "800", color: "#FFFFFF" },
});