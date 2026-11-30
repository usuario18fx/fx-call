import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Pressable, RefreshControl, StyleSheet, useWindowDimensions, View } from "react-native";

import { api } from "@/src/api";
import { useAuth } from "@/src/auth";
import { ChipRow } from "@/src/components/host-panels";
import { PublicStudio, type StudioStart } from "@/src/components/PublicStudio";
import { ExperienceRow, WaitingRoomPreview, experienceStyles } from "@/src/components/RoomExperience";
import { Screen } from "@/src/components/Screen";
import { Badge, Body, Button, Card, ErrorText, Field, Heading, Icon, Label, Logo, useToast } from "@/src/components/ui";
import { timeAgo } from "@/src/privacy/labels";
import { colors, radius, spacing } from "@/src/theme";

type RoomRow = { id: string; title: string; status: string; kind?: "private" | "public"; locked: boolean; created_at: string; pending_count: number; active_count: number; alert_count: number };

export function extractToken(input: string): string | null {
  const t = input.trim();
  const m = t.match(/\/room\/([A-Za-z0-9_-]{16,64})/);
  if (m) return m[1];
  return /^[A-Za-z0-9_-]{16,64}$/.test(t) ? t : null;
}

export default function Meetings() {
  const { user } = useAuth();
  const router = useRouter();
  const toast = useToast();
  const { width } = useWindowDimensions();
  const wide = width >= 900;
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<"private" | "public">("private");
  const [link, setLink] = useState("");
  const [expiry, setExpiry] = useState("1h");
  const [approval, setApproval] = useState(true);
  const [startCameraOff, setStartCameraOff] = useState(true);
  const [busy, setBusy] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);
  const rooms = useQuery({ queryKey: ["rooms"], queryFn: () => api<RoomRow[]>("/rooms"), enabled: !!user, refetchInterval: 15000 });

  const create = async (start?: StudioStart) => {
    setBusy(true);
    try {
      const r = await api<{ id: string }>("/rooms", { body: { title: title.trim() || (kind === "private" ? "Private meeting" : "Public meeting"), kind, invite_defaults: { expires: expiry, require_approval: approval } } });
      setTitle("");
      rooms.refetch();
      router.push({ pathname: "/host/[id]", params: { id: r.id, startCam: (start ? !start.camera : startCameraOff) ? "off" : "on", startMic: start?.microphone === false ? "off" : "on" } });
    } catch (e: any) {
      toast(e.message, "error");
    } finally {
      setBusy(false);
    }
  };

  const join = () => {
    const token = extractToken(link);
    if (!token) return setJoinError("Paste a full FX CALL invitation link.");
    setJoinError(null);
    router.push(`/room/${token}`);
  };

  const actions = (
    <View style={{ gap: spacing.lg, width: wide && kind === "private" ? undefined : "100%", flex: wide && kind === "private" ? 1 : undefined }}>
      <View style={experienceStyles.card} testID="start-call-card">
        <Heading size={20}>Crear una sala</Heading>
        <ChipRow options={[{ key: "private", label: "Privada · hasta 25" }, { key: "public", label: "Pública · estudio" }]} value={kind} onChange={setKind} testPrefix="room-kind" tone="studio" />
        <Field testID="new-room-title-input" label="Nombre de la sala" value={title} onChangeText={setTitle} placeholder={kind === "private" ? "Reunión privada" : "FX CALL · Sesión pública"} maxLength={80} />
        {kind === "private" ? <>
          <WaitingRoomPreview title={title || "Reunión privada"} preview />
          <Label color={colors.studioMuted}>TIPO DE LLAMADA</Label>
          <Badge label="Video · cámara obligatoria para invitados" tone="brand" icon="video" />
          <Label color={colors.studioMuted}>LA INVITACIÓN EXPIRA EN</Label>
          <ChipRow options={[{ key: "15m", label: "15 min" }, { key: "1h", label: "1 hora" }, { key: "1d", label: "24 horas" }, { key: "1w", label: "7 días" }]} value={expiry} onChange={setExpiry} testPrefix="room-default-expiry" tone="studio" />
          <Label color={colors.studioMuted}>PRIVACIDAD Y ACCESO</Label>
          <ExperienceRow testID="new-room-approval" title="Requerir aprobación del anfitrión" description="Se aplicará por defecto a las invitaciones que generes." value={approval} onChange={setApproval} />
          <ExperienceRow testID="new-room-waiting" title="Sala de espera disponible" description="Recibe solicitudes y retornos por privacidad o pausa de cámara." locked />
          <ExperienceRow testID="new-room-camera-off" title="Empezar con mi cámara apagada" description="Solo para ti, como anfitrión. Los invitados necesitan cámara." value={startCameraOff} onChange={setStartCameraOff} />
          <Body style={{ color: colors.studioMuted, fontSize: 12 }}>Hasta 25 personas incluido el anfitrión. Los invitados pueden pausar su cámara hasta 3 minutos por vez; después vuelven a espera. No se ofrece modo solo audio para invitados.</Body>
          <Button testID="start-call-button" variant="studio" label="Crear sala privada" icon="lock" loading={busy} onPress={() => { void create(); }} />
        </> : <PublicStudio title={title || "FX CALL · Sesión pública"} creating busy={busy} configured={false} canEnter={!busy} onEnter={(start) => { void create(start); }} />}
      </View>
      <Card style={{ gap: spacing.md }} testID="join-call-card">
        <Icon name="link" size={24} color={colors.onSurface} />
        <Heading size={20}>Join with a link</Heading>
        <Field testID="join-link-input" label="Invitation link" value={link} onChangeText={setLink} autoCapitalize="none" placeholder="https://…/room/…" onSubmitEditing={join} />
        <ErrorText testID="join-link-error">{joinError}</ErrorText>
        <Button testID="join-call-button" label="Join call" icon="log-in" variant="secondary" onPress={join} />
      </Card>
    </View>
  );

  const list = (
    <View style={{ gap: spacing.md, width: wide && kind === "private" ? undefined : "100%", flex: wide && kind === "private" ? 1.2 : undefined }}>
      <Label>Your rooms</Label>
      {rooms.isLoading ? (
        [0, 1, 2].map((i) => <View key={i} style={styles.skeleton} />)
      ) : rooms.isError ? (
        <Card style={{ gap: spacing.md }}>
          <Body>Unable to sync your rooms. Please verify your connection.</Body>
          <Button testID="rooms-retry-button" label="Retry" variant="secondary" compact onPress={() => rooms.refetch()} />
        </Card>
      ) : !rooms.data?.length ? (
        <Card style={{ alignItems: "center", gap: spacing.md, paddingVertical: spacing.xxl }} testID="rooms-empty">
          <Icon name="shield" size={36} color={colors.muted} />
          <Body style={{ textAlign: "center", color: colors.muted }}>No private meetings yet. Start a secure room to invite guests.</Body>
        </Card>
      ) : (
        rooms.data.map((r) => (
          <Pressable key={r.id} testID={`room-row-${r.id}`} onPress={() => router.push(`/host/${r.id}`)} style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surfaceTertiary }]}>
            <View style={{ flex: 1, gap: spacing.xs }}>
              <Body style={{ color: colors.onSurfaceSecondary, fontSize: 16 }} numberOfLines={1}>{r.title}</Body>
              <Label>{timeAgo(r.created_at)}</Label>
              <View style={{ flexDirection: "row", gap: spacing.xs, flexWrap: "wrap" }}>
                <Badge label={r.status === "active" ? "Abierta" : "Finalizada"} tone={r.status === "active" ? "success" : "neutral"} />
                <Badge label={r.kind === "public" ? "Pública · estudio" : "Privada"} tone="neutral" />
                {r.locked ? <Badge label="Locked" tone="warning" icon="lock" /> : null}
                {r.pending_count ? <Badge label={`${r.pending_count} waiting`} tone="brand" /> : null}
                {r.alert_count ? <Badge label={`${r.alert_count} alerts`} tone="error" icon="triangle-alert" /> : null}
              </View>
            </View>
            <Icon name="chevron-right" size={20} color={colors.muted} />
          </Pressable>
        ))
      )}
    </View>
  );

  return (
    <Screen
      testID="meetings-screen"
      refreshControl={<RefreshControl refreshing={rooms.isRefetching} onRefresh={() => { void rooms.refetch(); }} tintColor={colors.onSurface} />}
    >
      <View style={styles.top}>
        <Logo size={48} />
        <View style={{ flex: 1 }}>
          <Heading size={26}>FX Call</Heading>
          <Label>Welcome, {user?.display_name}</Label>
        </View>
        <Badge label="No screen sharing" icon="monitor-off" tone="brand" testID="no-screenshare-badge" />
      </View>
      <View style={{ flexDirection: wide && kind === "private" ? "row" : "column", gap: spacing.lg, alignItems: "flex-start" }}>
        {actions}
        {list}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border, width: "100%" },
  skeleton: { height: 92, borderRadius: radius.lg, backgroundColor: colors.surfaceTertiary, width: "100%" },
});
