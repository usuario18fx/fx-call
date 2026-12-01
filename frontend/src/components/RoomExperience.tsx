import { fxT, useFxLanguage } from '@/src/fxLanguage';
import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import { StyleSheet, View } from "react-native";

import { Badge, Body, Button, Heading, Icon, Label, Logo, Switch } from "./ui";
import { colors, fonts, radius, spacing } from "@/src/theme";

/** Branded lobby, reused in creation, the host's private overview and guest waiting. */
export function WaitingRoomPreview({ title, count, preview = false, hostName, children, kind = "private" }: {
  title: string; count?: number; preview?: boolean; hostName?: string; children?: React.ReactNode; kind?: "private" | "public";
}) {
  useFxLanguage();
  return <LinearGradient colors={[colors.studioSurface, colors.studioGlow, colors.studioBg]} style={styles.lobby} testID="branded-waiting-room">
    <View style={[styles.corner, styles.topLeft]} />
    <View style={[styles.corner, styles.topRight]} />
    <View style={[styles.corner, styles.bottomLeft]} />
    <View style={[styles.corner, styles.bottomRight]} />
    <View style={styles.lobbyHead}>
      <Logo size={64} />
      <Label color={colors.studioMuted}>{preview ? "VISTA PREVIA / INVITADOS" : kind === "public" ? "ACCESO POR ENLACE / LOBBY" : "ACCESO PRIVADO / LOBBY"}</Label>
    </View>
    <View style={styles.lobbyCenter}>
      <Label color={colors.studioMuted}>FX CALL · SALA DE ESPERA</Label>
      <Heading size={30} style={styles.lobbyTitle}>{title || fxT("Reunión privada")}</Heading>
      <Body style={styles.lobbyDescription}>{hostName ? `Tu solicitud está en la lista. ${hostName} te dejará entrar cuando te admita.` : preview ? "Así verán tus invitados la sala mientras esperan a ser admitidos." : "Revisa a tus invitados antes de admitirlos en la reunión."}</Body>
      {count !== undefined ? <View style={styles.waitStatus}><View style={styles.dot} /><Body style={styles.waitText}>{count === 0 ? "Sin solicitudes pendientes" : `${count} ${count === 1 ? "persona esperando aprobación" : "personas esperando aprobación"}`}</Body></View> : <Badge label={preview ? "Vista previa · aún no se ha creado" : "Solicitud pendiente"} icon="hourglass" tone="brand" />}
      {children}
    </View>
  </LinearGradient>;
}

export function ExperienceBrand({ kind, capacity = 25, description }: { kind: "private" | "public"; capacity?: number; description?: React.ReactNode }) {
  useFxLanguage();
  return <View style={styles.brand}>
    <View style={styles.brandIcon}><Icon name={kind === "public" ? "radio" : "shield-check"} size={24} color={colors.studioAccent} /></View>
    <View style={{ flex: 1, minWidth: 0, gap: spacing.xs }}>
      <Label color={colors.studioMuted}>FX CALL / {kind === "public" ? "NOVA STUDIO" : "PRIVATE ACCESS"}</Label>
      <Heading size={18}>{kind === "public" ? "Estudio público" : capacity === 2 ? fxT("Videollamada 1 a 1") : "Tu sala privada"}</Heading>
      {description ? (
        <View style={styles.brandDescription}>
          {description}
        </View>
      ) : null}
    </View>
    <Badge label={kind === "public" ? "Por enlace" : capacity === 2 ? "1 a 1" : "Hasta 25"} tone="neutral" />
  </View>;
}

export function ExperienceRow({ title, description, value, onChange, locked = false, testID }: {
  title: string; description: string; value?: boolean; onChange?: (value: boolean) => void; locked?: boolean; testID: string;
}) {
  return <View style={styles.option} testID={testID}>
    <View style={{ flex: 1, gap: spacing.xs }}><Body style={{ color: colors.onSurfaceSecondary }}>{title}</Body><Body style={styles.optionDescription}>{description}</Body></View>
    {locked ? <Icon name="lock" color={colors.studioAccent} size={18} /> : onChange ? <Switch accessibilityLabel={title} value={value} onValueChange={onChange} trackColor={{ true: colors.studioAccent, false: colors.studioStroke }} thumbColor={colors.onSurfaceSecondary} /> : <Icon name="check" color={colors.studioAccent} size={18} />}
  </View>;
}

export function PrivateRoomOverview({ capacity = 25, title, waitingCount, inviteCount, active, canEnter, startCameraOff, setStartCameraOff, onEnter, onInvites, onWaiting }: {
  capacity?: number; title: string; waitingCount: number; inviteCount: number; active: boolean; canEnter: boolean;
  startCameraOff: boolean; setStartCameraOff: (off: boolean) => void;
  onEnter: () => void; onInvites: () => void; onWaiting: () => void;
}) {
  return <View style={styles.section} testID="private-room-overview">
    <ExperienceBrand kind="private" capacity={capacity} />
    <WaitingRoomPreview title={title} count={waitingCount} />
    <View style={styles.card}>
      <View style={styles.sectionTitle}><Heading size={20}>Privacidad y acceso</Heading><Icon name="shield" size={20} color={colors.studioAccent} /></View>
      <ExperienceRow title="Sala de espera" description="Los invitados pendientes solo entran cuando son admitidos." locked testID="private-waiting-policy" />
      <ExperienceRow title="Cámara obligatoria para invitados" description="Cada pausa admite hasta 3 minutos; después se vuelve a espera. El anfitrión queda exento." locked testID="private-camera-policy" />
      <ExperienceRow title="Entrar con mi cámara apagada" description="Preferencia del anfitrión. No modifica la regla de los invitados." value={startCameraOff} onChange={setStartCameraOff} testID="host-start-camera-off" />
      <View style={styles.actions}>
        <Button testID="enter-private-call-button" variant="studio" label="Entrar a la reunión" icon="video" onPress={onEnter} disabled={!active || !canEnter} style={{ flexGrow: 1 }} />
        <Button testID="private-review-waiting" label={`Revisar espera · ${waitingCount}`} icon="users" onPress={onWaiting} variant="secondary" />
      </View>
    </View>
    <View style={styles.card}>
      <Label color={colors.studioAccent}>INVITACIONES PRIVADAS</Label>
      <Body>{inviteCount} {inviteCount === 1 ? "enlace vigente" : "enlaces vigentes"}. Define aprobación, duración y usos para cada invitación.</Body>
      <Button testID="private-open-invitations" label="Crear o gestionar invitaciones" icon="link" variant="secondary" onPress={onInvites} disabled={!active} />
    </View>
  </View>;
}

export const experienceStyles = StyleSheet.create({
  card: { backgroundColor: colors.studioSurface, borderWidth: 1, borderColor: colors.studioStroke, borderRadius: radius.md, padding: spacing.lg, gap: spacing.md },
  section: { gap: spacing.lg, width: "100%" },
  caption: { fontFamily: fonts.text, color: colors.studioMuted, fontSize: 10, letterSpacing: 1.6, textTransform: "uppercase" },
});

const styles = StyleSheet.create({
  brandDescription: {
    marginTop: 6,
    width: "100%",
    maxWidth: 760,
  },
  ...experienceStyles,
  brand: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: spacing.md, backgroundColor: colors.studioSurface, padding: spacing.lg, borderWidth: 1, borderColor: colors.studioStroke, borderRadius: radius.md },
  brandIcon: {
    width: 44,
    height: 44,
    backgroundColor: "transparent",
    borderWidth: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  lobby: { minHeight: 310, borderWidth: 1, borderColor: colors.studioStroke, borderRadius: radius.md, padding: spacing.xl, gap: spacing.md, overflow: "hidden", width: "100%" },
  lobbyHead: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: spacing.md },
  lobbyCenter: { alignItems: "center", gap: spacing.md, paddingVertical: spacing.lg },
  lobbyTitle: { textAlign: "center", textTransform: "none", letterSpacing: 0.6 },
  lobbyDescription: { color: colors.studioMuted, maxWidth: 400, textAlign: "center", fontSize: 13 },
  waitStatus: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.sm },
  waitText: { color: colors.studioAccent, fontSize: 12 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.studioAccent },
  corner: { position: "absolute", width: 16, height: 16, borderColor: colors.studioStroke },
  topLeft: { top: 10, left: 10, borderTopWidth: 1, borderLeftWidth: 1 },
  topRight: { top: 10, right: 10, borderTopWidth: 1, borderRightWidth: 1 },
  bottomLeft: { bottom: 10, left: 10, borderBottomWidth: 1, borderLeftWidth: 1 },
  bottomRight: { bottom: 10, right: 10, borderBottomWidth: 1, borderRightWidth: 1 },
  option: { flexDirection: "row", alignItems: "center", gap: spacing.lg, paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.studioStroke },
  optionDescription: { color: colors.studioMuted, fontSize: 12, lineHeight: 18 },
  sectionTitle: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing.md },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
});
