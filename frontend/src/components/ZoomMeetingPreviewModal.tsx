import React, { useState } from "react";
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Icon } from "@/src/components/ui";

export type RoomOptionType = "private" | "public" | "waiting";

interface ZoomMeetingPreviewModalProps {
  visible: boolean;
  onClose: () => void;
  roomType: RoomOptionType;
  onStartMeeting: (roomType: RoomOptionType) => void;
}

export function ZoomMeetingPreviewModal({
  visible,
  onClose,
  roomType,
  onStartMeeting,
}: ZoomMeetingPreviewModalProps) {
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [isVideoDisabled, setIsVideoDisabled] = useState(true);
  const [showAlwaysPreview, setShowAlwaysPreview] = useState(true);

  const getRoomDetails = () => {
    switch (roomType) {
      case "private":
        return {
          title: "Reunión Privada 1 a 1 de Fx User",
          badge: "PRIVADA 1:1",
          badgeColor: "#C084FC",
          borderColor: "rgba(168, 85, 247, 0.4)",
        };
      case "public":
        return {
          title: "Reunión Pública · Fx User",
          badge: "PÚBLICA",
          badgeColor: "#34D399",
          borderColor: "rgba(52, 211, 153, 0.4)",
        };
      case "waiting":
        return {
          title: "Lista de Espera y Admisión · Fx User",
          badge: "LISTA DE ESPERA",
          badgeColor: "#FBBF24",
          borderColor: "rgba(251, 191, 36, 0.4)",
        };
    }
  };

  const details = getRoomDetails();

  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        
        <View style={[styles.card, { borderColor: details.borderColor }]}>
          <LinearGradient colors={["#0D1722", "#070E14"]} style={styles.cardGradient}>
            
            {/* Mac Title Bar (Zoom Style) */}
            <View style={styles.windowTopBar}>
              <View style={styles.trafficLights}>
                <Pressable onPress={onClose} style={[styles.dot, { backgroundColor: "#FF5F56" }]} />
                <View style={[styles.dot, { backgroundColor: "#FFBD2E" }]} />
                <View style={[styles.dot, { backgroundColor: "#27C93F" }]} />
              </View>
              <Text style={styles.windowTitle} numberOfLines={1}>
{details.title}
</Text>
              <Pressable onPress={onClose}>
                <Icon name="x" size={16} color="#94A3B8" />
              </Pressable>
            </View>

            {/* Video / Avatar Stage */}
            <View style={styles.stage}>
              {isVideoDisabled ? (
                <View style={styles.avatarWrap}>
                  <View style={styles.avatarCircle}>
                    <Text style={styles.avatarText}>
Fx
</Text>
                  </View>
                  <Text style={styles.cameraOffNotice}>
TU CÁMARA ESTÁ APAGADA
</Text>
                </View>
              ) : (
                <View style={styles.liveCameraFeed}>
                  <Text style={styles.liveText}>
Cámara activa (1080p HDR)
</Text>
                </View>
              )}

              {/* Floating Quick Action Buttons */}
              <View style={styles.floatingControls}>
                <Pressable onPress={() => setIsAudioMuted(!isAudioMuted)} style={[styles.floatingBtn, isAudioMuted && styles.floatingBtnDanger]} >
                  <Icon name={isAudioMuted ? "mic-off" : "mic"} size={16} color={isAudioMuted ? "#F87171" : "#34D399"} />
                  <Text style={styles.floatingBtnText}>
{isAudioMuted ? "Muted" : "Audio"}
</Text>
                </Pressable>

                <Pressable onPress={() => setIsVideoDisabled(!isVideoDisabled)} style={[styles.floatingBtn, isVideoDisabled && styles.floatingBtnWarn]} >
                  <Icon name={isVideoDisabled ? "video-off" : "video"} size={16} color={isVideoDisabled ? "#FBBF24" : "#38BDF8"} />
                  <Text style={styles.floatingBtnText}>
{isVideoDisabled ? "Sin Video" : "Video"}
</Text>
                </Pressable>

                <Pressable style={styles.floatingBtn}>
                  <Icon name="images" size={16} color="#38BDF8" />
                  <Text style={styles.floatingBtnText}>
Fondos
</Text>
                </Pressable>
              </View>
            </View>

            {/* Selectores de Dispositivos */}
            <View style={styles.devicesRow}>
              <View style={styles.devicePicker}>
                <Icon name="mic" size={14} color="#38BDF8" />
                <Text style={styles.deviceText} numberOfLines={1}>
Micrófono integrado
</Text>
                <Icon name="chevron-down" size={14} color="#64748B" />
              </View>

              <View style={styles.devicePicker}>
                <Icon name="video" size={14} color="#FBBF24" />
                <Text style={styles.deviceText} numberOfLines={1}>
Cámara FaceTime HD
</Text>
                <Icon name="chevron-down" size={14} color="#64748B" />
              </View>
            </View>

            {/* Checkbox y Botones de Acción */}
            <View style={styles.bottomRow}>
              <Pressable onPress={() => setShowAlwaysPreview(!showAlwaysPreview)} style={styles.checkboxRow} >
                <View style={[styles.checkbox, showAlwaysPreview && styles.checkboxActive]}>
                  {showAlwaysPreview && <Icon name="check" size={12} color="#FFFFFF" />}
                </View>
                <Text style={styles.checkboxLabel}>
Mostrar siempre esta vista previa
</Text>
              </Pressable>

              <View style={styles.ctaGroup}>
                <Pressable onPress={onClose} style={styles.cancelBtn}>
                  <Text style={styles.cancelText}>
Cancelar
</Text>
                </Pressable>

                <Pressable onPress={() => onStartMeeting(roomType)} style={styles.startBtn} >
                  <Text style={styles.startBtnText}>
Iniciar
</Text>
                </Pressable>
              </View>
            </View>

          </LinearGradient>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.85)",
    justifyContent: "center",
    alignItems: "center",
    padding: 16,
  },
  card: {
    width: "100%",
    maxWidth: 540,
    borderRadius: 18,
    overflow: "hidden",
    borderWidth: 1,
    elevation: 24,
  },
  cardGradient: {
    padding: 18,
  },
  windowTopBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.08)",
  },
  trafficLights: {
    flexDirection: "row",
    gap: 6,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  windowTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: "#E2E8F0",
    flex: 1,
    marginHorizontal: 12,
    textAlign: "center",
  },
  stage: {
    height: 220,
    borderRadius: 12,
    backgroundColor: "#03070A",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.05)",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    overflow: "hidden",
  },
  avatarWrap: {
    alignItems: "center",
    justifyContent: "center",
  },
  avatarCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#EA580C",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  avatarText: {
    fontSize: 30,
    fontWeight: "900",
    color: "#FFFFFF",
  },
  cameraOffNotice: {
    fontSize: 10,
    fontWeight: "700",
    color: "#64748B",
    letterSpacing: 1,
  },
  liveCameraFeed: {
    flex: 1,
    width: "100%",
    backgroundColor: "#0B1520",
    alignItems: "center",
    justifyContent: "center",
  },
  liveText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#38BDF8",
  },
  floatingControls: {
    position: "absolute",
    bottom: 10,
    flexDirection: "row",
    gap: 8,
  },
  floatingBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: "rgba(15, 23, 42, 0.85)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
  },
  floatingBtnDanger: {
    backgroundColor: "rgba(69, 10, 10, 0.85)",
    borderColor: "rgba(248, 113, 113, 0.4)",
  },
  floatingBtnWarn: {
    backgroundColor: "rgba(69, 38, 10, 0.85)",
    borderColor: "rgba(251, 191, 36, 0.4)",
  },
  floatingBtnText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  devicesRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 12,
  },
  devicePicker: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: "#091219",
    borderWidth: 1,
    borderColor: "rgba(56, 189, 248, 0.2)",
  },
  deviceText: {
    fontSize: 11,
    color: "#CBD5E1",
    flex: 1,
    marginHorizontal: 6,
  },
  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.05)",
  },
  checkboxRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  checkbox: {
    width: 16,
    height: 16,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: "#475569",
    backgroundColor: "#070E14",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 6,
  },
  checkboxActive: {
    backgroundColor: "#0284C7",
    borderColor: "#38BDF8",
  },
  checkboxLabel: {
    fontSize: 11,
    color: "#94A3B8",
  },
  ctaGroup: {
    flexDirection: "row",
    gap: 8,
  },
  cancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: "#1E293B",
  },
  cancelText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#CBD5E1",
  },
  startBtn: {
    paddingHorizontal: 20,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: "#0284C7",
  },
  startBtnText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#FFFFFF",
  },
});
