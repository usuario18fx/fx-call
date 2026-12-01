import { fxT, useFxLanguage } from '@/src/fxLanguage';
import { CameraView, useCameraPermissions } from "expo-camera";
import { useFocusEffect } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";

import { Body, Button, Heading, Icon, IconName, Label, MetalTexture } from "./ui";
import { MetalPanel } from "./CrownAuthShell";
import { ExperienceBrand, experienceStyles } from "./RoomExperience";
import { colors, interaction, radius, spacing } from "@/src/theme";

export type StudioStart = { camera: boolean; microphone: boolean };

function StudioControl({ icon, label, selected, disabled, onPress, testID }: {
  icon: IconName; label: string; selected?: boolean; disabled?: boolean; onPress: () => void; testID: string;
}) {
  return <Pressable testID={testID} accessibilityLabel={label} accessibilityRole="button" accessibilityState={{ selected, disabled }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [styles.control, { opacity: disabled ? interaction.disabled : selected === false ? interaction.inactive : interaction.enabled, backgroundColor: selected ? colors.studioGlow : colors.studioSurface, transform: [{ scale: pressed ? 0.97 : 1 }] }]}>
    <MetalTexture opacity={selected ? 0.55 : 0.38} />
    <Icon name={icon} size={22} color={selected ? colors.studioAccent : colors.onSurfaceSecondary} />
  </Pressable>;
}

/** Local camera preview only; no LiveKit connection is opened by this panel. */
export function PublicStudio({ mode = "public", title, description, connectedCount = 0, waitingCount = 0, configured, canEnter, active = true, creating = false, busy = false, initialCamera = false, initialMicrophone = false, onEnter, onManage, onInvites }: {
  mode?: "public" | "direct"; title: string; description?: React.ReactNode; connectedCount?: number; waitingCount?: number; configured: boolean; canEnter: boolean; active?: boolean; creating?: boolean; busy?: boolean; initialCamera?: boolean; initialMicrophone?: boolean;
  onEnter: (start: StudioStart) => void; onManage?: (tab: "people" | "waiting" | "settings") => void; onInvites?: () => void;
}) {
  const es = useFxLanguage() === "es";
  const [previewInfo, setPreviewInfo] = useState(false);
  const direct = mode === "direct";
  const [panelWidth, setPanelWidth] = useState(0);
  const wide = panelWidth >= 900;
  const [permission, requestPermission] = useCameraPermissions();
  const [cameraOn, setCameraOn] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [micOn, setMicOn] = useState(initialMicrophone);
  const [facing, setFacing] = useState<"front" | "back">("front");
  const [portrait, setPortrait] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const restoredPreview = useRef(false);
  const focused = useRef(true);
  useEffect(() => {
    // Carry an explicitly enabled preview across room creation, never ask on mount.
    if (focused.current && initialCamera && permission?.granted && !restoredPreview.current) {
      restoredPreview.current = true;
      setCameraOn(true);
    }
  }, [initialCamera, permission?.granted]);
  // Router stacks retain previous screens. Explicitly release the preview on blur.
  useFocusEffect(useCallback(() => {
    focused.current = true;
    return () => { focused.current = false; setCameraOn(false); setCameraReady(false); };
  }, []));
  const toggleCamera = async () => {
    if (cameraOn) { setCameraOn(false); setCameraReady(false); return; }
    setAsking(true);
    setError(null);
    try {
      const grant = permission?.granted ? permission : await requestPermission();
      if (!focused.current) return;
      if (!grant.granted) throw new Error("Permite el acceso a la cámara desde los ajustes del sitio o del dispositivo para activar la vista previa.");
      setCameraOn(true);
    } catch (e) { setError(e instanceof Error ? e.message : "No se pudo abrir la cámara."); }
    finally { setAsking(false); }
  };
  const enter = () => {
    const start = { camera: cameraOn && cameraReady, microphone: micOn };
    setCameraOn(false);
    setCameraReady(false);
    onEnter(start);
  };
  return <View style={experienceStyles.section} testID="public-studio" onLayout={(event) => setPanelWidth(event.nativeEvent.layout.width)}>
    <ExperienceBrand kind={direct ? "private" : "public"} capacity={direct ? 2 : 25} description={description} />
    <View style={{ flexDirection: wide ? "row" : "column", gap: spacing.lg, alignItems: "flex-start" }}>
      <View style={[styles.main, { flex: wide ? 1.65 : undefined }]}>
        <MetalTexture opacity={0.70} />
        <View style={styles.stageHeading}>
          <Heading size={18}>PREVIEW</Heading>
          <Pressable testID="studio-preview-info" accessibilityRole="button" accessibilityLabel={es ? "Información de vista previa" : "Preview information"} onPress={() => setPreviewInfo(true)} style={styles.infoButton}>
            <Icon name="circle-help" size={22} color={colors.studioMuted} />
          </Pressable>
        </View>
        <LinearGradient colors={[colors.studioBg, colors.studioGlow, colors.studioBg]} style={[styles.stage, { aspectRatio: portrait ? 9 / 16 : 16 / 9, maxWidth: portrait ? 300 : undefined, alignSelf: "center" }]}>
          {cameraOn ? <CameraView key={facing} style={StyleSheet.absoluteFill} facing={facing} mirror={facing === "front"} onCameraReady={() => setCameraReady(true)} onMountError={() => { setCameraOn(false); setCameraReady(false); setError("No se pudo iniciar la cámara. Comprueba que no esté ocupada por otra aplicación."); }} /> : <View style={styles.cameraPlaceholder}><View style={styles.cameraRing}><Icon name="video" size={30} color={colors.studioMuted} /></View><Label color={colors.studioMuted}>{fxT("Tu cámara está apagada")}</Label></View>}
          <View style={styles.stageOverlay}>
            <MetalTexture opacity={0.28} radius={0} />
            <View pointerEvents="none" style={styles.stageFooter}>
              <Label color={colors.onSurfaceSecondary}>{facing === "front" ? "FRONT" : "BACK"}</Label>
              <Label color={colors.studioAccent}>{es ? "SIN EMITIR" : "NOT LIVE"}</Label>
            </View>
            <View style={styles.controlBar}>
              <StudioControl testID="studio-camera" label={cameraOn ? "Apagar cam" : "Activar cam"} icon={cameraOn ? "video" : "video-off"} selected={cameraOn} disabled={asking} onPress={() => { void toggleCamera(); }} />
              <StudioControl testID="studio-mic" label={micOn ? "Mic al entrar" : "Entrar sin mic"} icon={micOn ? "mic" : "mic-off"} selected={micOn} onPress={() => setMicOn((value) => !value)} />
              <StudioControl testID="studio-flip" label={fxT("Girar")} icon="switch-camera" disabled={!cameraOn} onPress={() => { setCameraReady(false); setFacing((value) => value === "front" ? "back" : "front"); }} />
              <StudioControl testID="studio-stop" label={fxT("Detener")} icon="square" onPress={() => { setCameraOn(false); setCameraReady(false); setMicOn(false); }} />
            </View>
          </View>
        </LinearGradient>
        <View style={styles.formatRow}><Label color={colors.studioMuted}>FORMATO DE PREVIEW</Label><Button testID="studio-format" compact variant="secondary" label={portrait ? "9:16 · vertical" : "16:9 · horizontal"} icon="smartphone" onPress={() => setPortrait((value) => !value)} /></View>
        <Modal visible={previewInfo} transparent animationType="fade" onRequestClose={() => setPreviewInfo(false)}>
          <View style={styles.infoScrim}>
            <View style={styles.infoPanel} accessibilityViewIsModal>
              <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={{ paddingVertical: 4 }} keyboardShouldPersistTaps="handled">
                <MetalPanel tone="blue" compact showCrown={false} testID="studio-preview-info-panel">
                  <View style={styles.stageHeading}>
                    <Heading size={20}>PREVIEW</Heading>
                    <Pressable testID="studio-preview-info-close" accessibilityRole="button" accessibilityLabel={es ? "Cerrar" : "Close"} onPress={() => setPreviewInfo(false)} style={styles.infoButton}><Icon name="x" size={20} color="#B65B50" /></Pressable>
                  </View>
                  <Body>{fxT("La vista previa usa tu cámara local con permiso. No graba ni envía video a la sala. El micrófono se activa únicamente al entrar si lo seleccionas.")}</Body>
                  <Button testID="studio-preview-info-done" compact variant="secondary" label={es ? "Entendido" : "Got it"} onPress={() => setPreviewInfo(false)} />
                </MetalPanel>
              </ScrollView>
            </View>
          </View>
        </Modal>
        {error ? <Body style={{ color: colors.onError }} accessibilityLiveRegion="polite">{error}</Body> : null}
      </View>
      <View style={[styles.sidebar, { flex: wide ? 1 : undefined }]}>
        <View style={experienceStyles.card}><MetalTexture opacity={0.72} />
          <Label color={colors.studioAccent}>{direct ? fxT("VIDEOCALL 1 A 1 / CONFIGURACIÓN") : fxT("PUBLIC SESSION / CONFIGURACIÓN")}</Label>
          <Label color={colors.studioMuted}>{fxT("TÍTULO DE LA SALA")}</Label><Heading size={22} style={{ textTransform: "none", letterSpacing: 0.4 }}>{title || fxT("FX CALL · Sesión pública")}</Heading>
          <Label color={colors.studioMuted}>{fxT("VISIBILIDAD")}</Label><Body>{direct ? fxT("Privada por invitación · tú y una persona") : fxT("Pública por enlace · reunión de hasta 25 personas")}</Body>
          <View style={styles.stats}><View style={styles.stat}><Label color={colors.studioMuted}>{fxT("EN SALA")}</Label><Heading size={28}>{connectedCount}</Heading><Label color={colors.studioMuted}>{fxT("Participantes conectados*")}</Label></View><View style={styles.stat}><Label color={colors.studioMuted}>{fxT("MI ESTADO AQUÍ")}</Label><Heading size={20}>{fxT("Preview")}</Heading><Label color={colors.studioMuted}>{fxT("Sin conexión multimedia")}</Label></View></View>
          <Body style={styles.note}>{fxT("*Última sincronización del servidor. Esta pantalla no es una retransmisión externa ni inicia una emisión automáticamente.")}</Body>
        </View>
        {onManage ? <View style={experienceStyles.card}><MetalTexture opacity={0.72} />
          <Label color={colors.studioMuted}>{fxT("AUDIENCIA Y MODERACIÓN")}</Label>
          <Button testID="studio-audience" label={fxT("Administrar participantes")} icon="users" variant="secondary" onPress={() => onManage("people")} />
          <Button testID="studio-waiting" label={`Solicitudes de acceso · ${waitingCount}`} icon="user-check" variant="secondary" onPress={() => onManage("waiting")} />
          <Button testID="studio-privacy" label={fxT("Privacidad y seguridad")} icon="shield" variant="secondary" onPress={() => onManage("settings")} />
          <Body style={styles.note}>{fxT("Chat y selección de quién recibe tu cámara están disponibles dentro de la llamada.")}</Body>
        </View> : null}
        <View style={[experienceStyles.card, { borderColor: configured ? colors.studioStroke : colors.warning }]}>
          <MetalTexture opacity={0.72} />
          <Body style={styles.note}>{!active ? fxT("Esta sala ha finalizado.") : creating ? fxT("Primero se creará la sala. La vista previa no se publica.") : !configured ? fxT("El servicio LiveKit no está configurado. Puedes preparar la cámara, pero no entrar a la sesión todavía.") : fxT("Al entrar se abrirá la llamada real de FX CALL. No se comparte pantalla ni se publica fuera de esta sala.")}</Body>
          <Button testID="studio-enter" variant="studio" label={busy ? fxT("Creando sala…") : creating ? direct ? fxT("Crear sala 1 a 1 e invitar") : fxT("Crear estudio público") : !configured ? fxT("Video no configurado") : direct ? fxT("Entrar a sala 1 a 1") : fxT("Entrar a sala pública")} icon={direct ? "video" : "radio"} loading={busy} disabled={!active || !canEnter || (!creating && !configured) || asking || (cameraOn && !cameraReady)} onPress={enter} />
          {onInvites ? <Button testID="studio-invite" label={fxT("Invitar por enlace")} icon="link" variant="secondary" onPress={onInvites} disabled={!active} /> : null}
        </View>
      </View>
    </View>
  </View>;
}

const styles = StyleSheet.create({
  main: { width: "100%", minWidth: 0, gap: spacing.md, backgroundColor: colors.studioBg, borderWidth: 1, borderColor: colors.studioStroke, borderRadius: radius.md, padding: spacing.md },
  sidebar: { width: "100%", minWidth: 0, gap: spacing.lg },
  stageHeading: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: spacing.sm, paddingVertical: spacing.sm },
  stage: { width: "100%", minHeight: 200, borderRadius: radius.md, borderWidth: 1, borderColor: colors.studioStroke, overflow: "hidden" },
  cameraPlaceholder: { flex: 1, alignItems: "center", justifyContent: "center", gap: 6, paddingBottom: 62 },
  cameraRing: { borderWidth: 1, borderColor: colors.studioStroke, width: 58, height: 58, borderRadius: 29, alignItems: "center", justifyContent: "center" },
  stageOverlay: { position: "absolute", bottom: 0, left: 0, right: 0, backgroundColor: "rgba(4,12,18,0.76)", paddingHorizontal: 8, paddingBottom: 6, paddingTop: 3, gap: 4 },
  stageFooter: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 3 },
  controlBar: { flexDirection: "row", justifyContent: "center", gap: 8 },
  control: { width: 44, height: 44, borderRadius: 6, borderWidth: 1, borderColor: colors.studioStroke, alignItems: "center", justifyContent: "center" },
  infoButton: { width: 44, height: 44, justifyContent: "center", alignItems: "center" },
  infoScrim: { flex: 1, backgroundColor: colors.scrim, justifyContent: "center", alignItems: "center", padding: spacing.sm },
  infoPanel: { width: "100%", maxWidth: 440, maxHeight: "85%", flexShrink: 1 },
  formatRow: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: spacing.sm },
  stats: { flexDirection: "row", gap: spacing.sm },
  stat: { flex: 1, padding: spacing.md, gap: spacing.sm, borderWidth: 1, borderColor: colors.studioStroke, borderRadius: radius.sm },
  note: { fontSize: 12, lineHeight: 19, color: colors.studioMuted },
});
