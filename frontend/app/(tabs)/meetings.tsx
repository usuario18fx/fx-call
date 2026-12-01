import { fxT, useFxLanguage } from '@/src/fxLanguage';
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
  useFxLanguage();
  const { user } = useAuth();
  const router = useRouter();
  const toast = useToast();
  const [menuOpen, setMenuOpen] = useState(false);
  const [activePanel, setActivePanel] = useState<"create" | "join" | "rooms" | null>(null);
  const [roomFilter, setRoomFilter] = useState<
    "all" | "private" | "public" | "waiting"
  >("all");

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
      const r = await api<{ id: string }>("/rooms", { body: { title: title.trim() || (kind === "private" ? fxT("Reunión privada") : fxT("Sala pública")), kind, invite_defaults: { expires: expiry, require_approval: approval } } });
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
    if (!token) return setJoinError(fxT("Pega un enlace completo de invitación de FX CALL."));
    setJoinError(null);
    router.push(`/room/${token}`);
  };

  const createPanel = (
      <MetalPanel testID="start-call-card">
        <Heading size={20}>{fxT("Crear una sala")}</Heading>
        <ChipRow options={[{ key: "private", label: fxT("Privada · hasta 25") }, { key: "public", label: fxT("Pública · estudio") }]} value={kind} onChange={setKind} testPrefix="room-kind" tone="studio" />
        <CrownField testID="new-room-title-input" label={fxT("Nombre de la sala")} value={title} onChangeText={setTitle} placeholder={kind === "private" ? fxT("Reunión privada") : fxT("FX CALL · Sesión pública")} maxLength={80} />
        {kind === "private" ? <>
          <WaitingRoomPreview title={title || fxT("Reunión privada")} preview />
          <Label color={colors.studioMuted}>TIPO DE LLAMADA</Label>
          <Badge label={fxT("Video · cámara obligatoria para invitados")} tone="brand" icon="video" />
          <Label color={colors.studioMuted}>{fxT("LA INVITACIÓN EXPIRA EN")}</Label>
          <ChipRow options={[{ key: "15m", label: "15 min" }, { key: "1h", label: fxT("1 hora") }, { key: "1d", label: fxT("24 horas") }, { key: "1w", label: fxT("7 días") }]} value={expiry} onChange={setExpiry} testPrefix="room-default-expiry" tone="studio" />
          <Label color={colors.studioMuted}>PRIVACIDAD Y ACCESO</Label>
          <ExperienceRow testID="new-room-approval" title={fxT("Requerir aprobación del anfitrión")} description={fxT("Se aplicará por defecto a las invitaciones que generes.")} value={approval} onChange={setApproval} />
          <ExperienceRow testID="new-room-waiting" title={fxT("Sala de espera disponible")} description={fxT("Recibe solicitudes y retornos por privacidad o pausa de cámara.")} locked />
          <ExperienceRow testID="new-room-camera-off" title={fxT("Empezar con mi cámara apagada")} description={fxT("Solo para ti, como anfitrión. Los invitados necesitan cámara.")} value={startCameraOff} onChange={setStartCameraOff} />
          <Body style={{ color: colors.studioMuted, fontSize: 12 }}>{fxT("Hasta 25 personas incluido el anfitrión. Los invitados pueden pausar su cámara hasta 3 minutos por vez; después vuelven a espera. No se ofrece modo solo audio para invitados.")}</Body>
          <Button testID="start-call-button" variant="studio" label={fxT("Crear sala privada")} icon="lock" loading={busy} onPress={() => { void create(); }} />
        </> : <PublicStudio title={title || fxT("FX CALL · Sesión pública")} creating busy={busy} configured={false} canEnter={!busy} onEnter={(start) => { void create(start); }} />}
      </MetalPanel>
  );

  const joinPanel = (
      <Card style={{ gap: spacing.md }} testID="join-call-card">
        <Icon name="link" size={24} color={colors.onSurface} />
        <Heading size={20}>{fxT("Unirse con enlace")}</Heading>
        <Field testID="join-link-input" label={fxT("Enlace de invitación")} value={link} onChangeText={setLink} autoCapitalize="none" placeholder="https://…/room/…" onSubmitEditing={join} />
        <ErrorText testID="join-link-error">{joinError}</ErrorText>
        <Button testID="join-call-button" label={fxT("Continuar a la sala")} icon="log-in" variant="secondary" onPress={join} />
      </Card>
  );

  const activeRooms = rooms.data?.filter((room) => room.status === "active") ?? [];
  const waitingCount = activeRooms.reduce((total, room) => total + room.pending_count, 0);
  const syncDetail = rooms.isError ? fxT("Sin conexión") : rooms.isLoading || !rooms.data ? fxT("Sincronizando…") : null;
  const openDetail = (kind: "private" | "public") => {
    const count = activeRooms.filter((room) => (room.kind ?? "private") === kind).length;
    return syncDetail ?? `${count} ${count === 1 ? fxT("abierta") : fxT("abiertas")}`;
  };
  const summaries = [
    { key: "private", tone: "violet" as MetalTone, title: fxT("Salas privadas"), detail: openDetail("private") },
    { key: "public", tone: "teal" as MetalTone, title: fxT("Salas públicas"), detail: openDetail("public") },
    { key: "waiting", tone: "amber" as MetalTone, title: fxT("Lista de espera"), detail: syncDetail ?? `${waitingCount} ${waitingCount === 1 ? fxT("pendiente") : fxT("pendientes")}` },
  ];
  const filteredRooms = (rooms.data ?? []).filter((room) => {
    if (roomFilter === "all") return true;
    if (room.status !== "active") return false;

    if (roomFilter === "waiting") {
      return room.pending_count > 0;
    }

    return (room.kind ?? "private") === roomFilter;
  });

  const list = (
    <View style={{ gap: spacing.md, width: "100%" }} testID="meeting-rooms-panel">
      <Label>{fxT("Mis salas")}</Label>
      {rooms.isLoading ? (
        [0, 1, 2].map((i) => <View key={i} style={styles.skeleton} />)
      ) : rooms.isError ? (
        <Card style={{ gap: spacing.md }}>
          <Body>{fxT("No se pudieron sincronizar tus salas. Revisa la conexión.")}</Body>
          <Button testID="rooms-retry-button" label={fxT("Reintentar")} variant="secondary" compact onPress={() => rooms.refetch()} />
        </Card>
      ) : !filteredRooms.length ? (
        <Card style={{ alignItems: "center", gap: spacing.md, paddingVertical: spacing.xxl }} testID="rooms-empty">
          <Icon name="shield" size={36} color={colors.muted} />
          <Body style={{ textAlign: "center", color: colors.muted }}>{roomFilter === "all" ? (fxT("Todavía no tienes salas. Crea una para invitar a otras personas.")) : summaries.find((item) => item.key === roomFilter)?.detail}</Body>
        </Card>
      ) : (
        filteredRooms.map((r) => (
          <Pressable key={r.id} testID={`room-row-${r.id}`} onPress={() => {
            if (roomFilter === "waiting") {
              router.push({
                pathname: "/host/[id]",
                params: { id: r.id, panel: "waiting" }
              });
            } else {
              router.push(`/host/${r.id}`);
            }
          }} style={({ pressed }) => [styles.row, pressed && { opacity: 0.8 }]}>
            <MetalPanel
      compact
      tone={
        roomFilter === "waiting"
          ? "amber"
          : r.kind === "public"
            ? "teal"
            : "violet"
      }
    >
      <View style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 16,
        paddingVertical: 8,
      }}>
        <View style={{ flex: 1, minWidth: 0, gap: spacing.sm }}>
              <Body style={{ color: colors.onSurfaceSecondary, fontSize: 16 }} numberOfLines={1}>{r.title}</Body>
              <Label>{timeAgo(r.created_at)}</Label>
              <View style={{ flexDirection: "row", gap: spacing.xs, flexWrap: "wrap" }}>
                <Badge label={r.status === "active" ? fxT("Abierta") : fxT("Finalizada")} tone={r.status === "active" ? "success" : "neutral"} />
                <Badge label={r.kind === "public" ? fxT("Pública · estudio") : fxT("Privada")} tone="neutral" />
                {r.locked ? <Badge label={fxT("Bloqueada")} tone="warning" icon="lock" /> : null}
                {r.pending_count ? <Badge label={`${r.pending_count} en espera`} tone="brand" /> : null}
                {r.alert_count ? <Badge label={`${r.alert_count} avisos`} tone="error" icon="triangle-alert" /> : null}
              </View>
            </View>
            <Icon name="chevron-right" size={20} color={colors.muted} />
          
      </View>
    </MetalPanel>
</Pressable>
        ))
      )}
    </View>
  );

  const panels = [
    { key: "create", label: fxT("Crear sala"), icon: "plus" },
    { key: "join", label: fxT("Unirse con enlace"), icon: "link" },
    { key: "rooms", label: fxT("Mis salas"), icon: "video" },
  ] as const;

  return (
    <Screen
      testID="meetings-screen"
      maxWidth={760}
      refreshControl={<RefreshControl refreshing={rooms.isRefetching} onRefresh={async () => { await rooms.refetch(); }} tintColor={colors.onSurface} />}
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
          <Pressable
            key={summary.key}
            testID={`meeting-go-${summary.key}`}
            accessibilityRole="button"
            accessibilityLabel={`${summary.title}. ${summary.detail}`}
            accessibilityState={{
              expanded: activePanel === "rooms" &&
                roomFilter === summary.key
            }}
            onPress={() => {
              const selected = summary.key as
                "private" | "public" | "waiting";

              setRoomFilter(selected);
              setActivePanel("rooms");
              setMenuOpen(false);
            }}
            style={({ pressed }) => ({
              width: "100%",
              opacity: pressed ? 0.82 : 1
            })}
          >
          <MetalPanel key={summary.key} compact tone={summary.tone} testID={`meeting-summary-${summary.key}`}><View style={styles.summaryCard}>
            <Body style={styles.summaryTitle} numberOfLines={2}>{summary.title}</Body>
            <Body style={styles.summaryDetail} numberOfLines={2}>{summary.detail}</Body>
          </View></MetalPanel>
          </Pressable>
        ))}
      </View>
      {menuOpen ? (
        <Card style={{ gap: spacing.sm }} testID="meeting-panel-menu">
          <Label>{fxT("PANELES")}</Label>
          {panels.map((panel) => (
            <Button key={panel.key} testID={`meeting-open-${panel.key}`} label={panel.label} icon={panel.icon} variant="secondary" onPress={() => { setRoomFilter("all");
            setActivePanel(panel.key);
            setMenuOpen(false); }} />
          ))}
        </Card>
      ) : null}
      {activePanel ? (
        <View style={{ gap: spacing.md }} testID="meeting-active-panel">
          <View style={styles.panelHeader}>
            <Heading size={20} style={{ flex: 1 }}>{activePanel === "rooms" && roomFilter !== "all"
              ? summaries.find((item) => item.key === roomFilter)?.title
              : panels.find((panel) => panel.key === activePanel)?.label}</Heading>
            <Pressable testID="meeting-close-panel" accessibilityRole="button" accessibilityLabel="Cerrar panel" onPress={() => setActivePanel(null)} hitSlop={8} style={{
      width: 40,
      height: 40,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: "transparent",
      borderWidth: 0,
    }}>
              <Icon name="x" size={25} color="#A34B40" />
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
  summaryTitle: {
flex: 1, flexShrink: 1,  color: colors.onSurfaceSecondary,
    fontFamily: "Cinzel",
    fontSize: 17,
    letterSpacing: 1.5,
    fontWeight: "500",
    textTransform: "uppercase",
  },
  summaryDetail: {
flexShrink: 1, maxWidth: "45%", textAlign: "right",  color: colors.muted,
    fontFamily: "Cinzel",
    fontSize: 11,
    letterSpacing: 1.2,
    fontWeight: "500",
    textTransform: "uppercase",
  },
  panelHeader: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  row: {
    width: "100%",
    backgroundColor: "transparent",
    borderWidth: 0,
    padding: 0,
  },
  skeleton: { height: 92, borderRadius: radius.lg, backgroundColor: colors.surfaceTertiary, width: "100%" },
});
