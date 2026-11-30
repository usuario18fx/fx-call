import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Pressable, RefreshControl, StyleSheet, View } from "react-native";

import { api } from "@/src/api";
import { useAuth } from "@/src/auth";
import { CrownField, MetalPanel, type MetalTone } from "@/src/components/CrownAuthShell";
import { ChipRow } from "@/src/components/host-panels";
import { PublicStudio, type StudioStart } from "@/src/components/PublicStudio";
import { ExperienceRow, WaitingRoomPreview } from "@/src/components/RoomExperience";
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
  const [menuOpen, setMenuOpen] = useState(false);
  const [activePanel, setActivePanel] = useState<"create" | "join" | "rooms" | null>(null);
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
      const r = await api<{ id: string }>("/rooms", { body: { title: title.trim() || (kind === "private" ? "Reunión privada" : "Sala pública"), kind, invite_defaults: { expires: expiry, require_approval: approval } } });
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
    if (!token) return setJoinError("Pega un enlace completo de invitación de FX CALL.");
    setJoinError(null);
    router.push(`/room/${token}`);
  };

  const createPanel = (
      <MetalPanel testID="start-call-card">
        <Heading size={20}>Crear una sala</Heading>
        <ChipRow options={[{ key: "private", label: "Privada · hasta 25" }, { key: "public", label: "Pública · estudio" }]} value={kind} onChange={setKind} testPrefix="room-kind" tone="studio" />
        <CrownField testID="new-room-title-input" label="Nombre de la sala" value={title} onChangeText={setTitle} placeholder={kind === "private" ? "Reunión privada" : "FX CALL · Sesión pública"} maxLength={80} />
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
      </MetalPanel>
  );

  const joinPanel = (
      <Card style={{ gap: spacing.md }} testID="join-call-card">
        <Icon name="link" size={24} color={colors.onSurface} />
        <Heading size={20}>Unirse con enlace</Heading>
        <Field testID="join-link-input" label="Enlace de invitación" value={link} onChangeText={setLink} autoCapitalize="none" placeholder="https://…/room/…" onSubmitEditing={join} />
        <ErrorText testID="join-link-error">{joinError}</ErrorText>
        <Button testID="join-call-button" label="Continuar a la sala" icon="log-in" variant="secondary" onPress={join} />
      </Card>
  );

  const list = (
    <View style={{ gap: spacing.md, width: "100%" }} testID="meeting-rooms-panel">
      <Label>Mis salas</Label>
      {rooms.isLoading ? (
        [0, 1, 2].map((i) => <View key={i} style={styles.skeleton} />)
      ) : rooms.isError ? (
        <Card style={{ gap: spacing.md }}>
          <Body>No se pudieron sincronizar tus salas. Revisa la conexión.</Body>
          <Button testID="rooms-retry-button" label="Reintentar" variant="secondary" compact onPress={() => rooms.refetch()} />
        </Card>
      ) : !rooms.data?.length ? (
        <Card style={{ alignItems: "center", gap: spacing.md, paddingVertical: spacing.xxl }} testID="rooms-empty">
          <Icon name="shield" size={36} color={colors.muted} />
          <Body style={{ textAlign: "center", color: colors.muted }}>Todavía no tienes salas. Crea una para invitar a otras personas.</Body>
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
                {r.locked ? <Badge label="Bloqueada" tone="warning" icon="lock" /> : null}
                {r.pending_count ? <Badge label={`${r.pending_count} en espera`} tone="brand" /> : null}
                {r.alert_count ? <Badge label={`${r.alert_count} avisos`} tone="error" icon="triangle-alert" /> : null}
              </View>
            </View>
            <Icon name="chevron-right" size={20} color={colors.muted} />
          </Pressable>
        ))
      )}
    </View>
  );

  const activeRooms = rooms.data?.filter((room) => room.status === "active") ?? [];
  const waitingCount = activeRooms.reduce((total, room) => total + room.pending_count, 0);
  const syncDetail = rooms.isError ? "Sin conexión" : rooms.isLoading || !rooms.data ? "Sincronizando…" : null;
  const openDetail = (kind: "private" | "public") => {
    const count = activeRooms.filter((room) => (room.kind ?? "private") === kind).length;
    return syncDetail ?? `${count} ${count === 1 ? "abierta" : "abiertas"}`;
  };
  const summaries = [
    { key: "private", tone: "violet" as MetalTone, title: "Salas privadas", detail: openDetail("private") },
    { key: "public", tone: "teal" as MetalTone, title: "Salas públicas", detail: openDetail("public") },
    { key: "waiting", tone: "amber" as MetalTone, title: "Lista de espera", detail: syncDetail ?? `${waitingCount} ${waitingCount === 1 ? "pendiente" : "pendientes"}` },
  ];
  const panels = [
    { key: "create", label: "Crear sala", icon: "plus" },
    { key: "join", label: "Unirse con enlace", icon: "link" },
    { key: "rooms", label: "Mis salas", icon: "video" },
  ] as const;

  return (
    <Screen
      testID="meetings-screen"
      maxWidth={760}
      refreshControl={<RefreshControl refreshing={rooms.isRefetching} onRefresh={() => rooms.refetch()} tintColor={colors.onSurface} />}
    >
      <View style={styles.top}>
        <Logo size={48} />
        <View style={{ flex: 1 }}>
          <Heading size={26}>MEETING</Heading>
          <Label>{user?.display_name || "FX CALL"}</Label>
        </View>
        <Pressable testID="meeting-menu-button" accessibilityRole="button" accessibilityLabel="Abrir paneles de Meeting" accessibilityState={{ expanded: menuOpen }} onPress={() => setMenuOpen((open) => !open)} hitSlop={8} style={({ pressed }) => [styles.menuButton, pressed && { backgroundColor: colors.surfaceTertiary }]}>
          <Icon name="menu" size={24} color={colors.onSurfaceSecondary} />
        </Pressable>
      </View>
      <View style={styles.summaries} testID="meeting-summary-cards">
        {summaries.map((summary) => (
          <MetalPanel key={summary.key} compact tone={summary.tone} testID={`meeting-summary-${summary.key}`}><View style={styles.summaryCard}>
            <Body style={styles.summaryTitle} numberOfLines={2}>{summary.title}</Body>
            <Body style={styles.summaryDetail} numberOfLines={2}>{summary.detail}</Body>
          </View></MetalPanel>
        ))}
      </View>
      {menuOpen ? (
        <Card style={{ gap: spacing.sm }} testID="meeting-panel-menu">
          <Label>PANELES</Label>
          {panels.map((panel) => (
            <Button key={panel.key} testID={`meeting-open-${panel.key}`} label={panel.label} icon={panel.icon} variant="secondary" onPress={() => { setActivePanel(panel.key); setMenuOpen(false); }} />
          ))}
        </Card>
      ) : null}
      {activePanel ? (
        <View style={{ gap: spacing.md }} testID="meeting-active-panel">
          <View style={styles.panelHeader}>
            <Heading size={20} style={{ flex: 1 }}>{panels.find((panel) => panel.key === activePanel)?.label}</Heading>
            <Pressable testID="meeting-close-panel" accessibilityRole="button" accessibilityLabel="Cerrar panel" onPress={() => setActivePanel(null)} hitSlop={8} style={styles.menuButton}>
              <Icon name="x" size={22} color={colors.onSurfaceSecondary} />
            </Pressable>
          </View>
          {activePanel === "create" ? createPanel : activePanel === "join" ? joinPanel : list}
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  menuButton: { width: 48, height: 48, alignItems: "center", justifyContent: "center", borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
  summaries: { gap: spacing.md },
  summaryCard: { minHeight: 42, flexDirection: "row", alignItems: "center", gap: spacing.md },
  summaryTitle: { flex: 1, flexShrink: 1, fontSize: 16, color: colors.onSurfaceSecondary },
  summaryDetail: { flexShrink: 1, maxWidth: "45%", textAlign: "right", fontSize: 13, color: colors.muted },
  panelHeader: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border, width: "100%" },
  skeleton: { height: 92, borderRadius: radius.lg, backgroundColor: colors.surfaceTertiary, width: "100%" },
});
