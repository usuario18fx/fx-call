import { fxT, useFxLanguage } from '@/src/fxLanguage';
import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { Modal, ScrollView, StyleSheet, Text, View } from "react-native";

import { api, saveParticipantKey } from "@/src/api";
import { PublicStudio, type StudioStart } from "@/src/components/PublicStudio";
import { PrivateRoomOverview } from "@/src/components/RoomExperience";
import { Screen } from "@/src/components/Screen";
import { Badge, Body, Button, Card, Heading, Icon, Label, Loading, MetalTexture, useToast } from "@/src/components/ui";
import { ChipRow, EventRow, Invite, InvitePanel, InviteLinkDialog, type CreatedInvite, Participant, ParticipantRow, SecEvent, Settings, SettingsPanel } from "@/src/components/host-panels";
import { deviceInfo } from "@/src/device";
import { EVENT_LABEL } from "@/src/privacy/labels";
import { useRoomSocket } from "@/src/realtime";
import { colors, fonts, spacing } from "@/src/theme";

type Dashboard = {
  room: { id: string; title: string; kind?: "private" | "public"; max_participants?: number; invite_defaults?: { expires: string; require_approval: boolean }; status: string; locked: boolean; settings: Settings };
  participants: Participant[]; events: SecEvent[]; invites: Invite[];
  blocks: { id: string; email: string; display_name: string }[]; video_configured: boolean;
};
type Tab = "people" | "waiting" | "alerts" | "invites" | "settings";

export default function HostDashboard() {
  useFxLanguage();
  const { id, startCam, startMic, panel } = useLocalSearchParams<{ id: string; startCam?: string; startMic?: string; panel?: string }>();
  const router = useRouter();
  const toast = useToast();
  const [managementOpen, setManagementOpen] = useState(panel === "waiting" || panel === "invites");
  const [inviteResult, setInviteResult] = useState<{ roomId: string; invite: CreatedInvite } | null>(null);
  const [sessionInviteLinks, setSessionInviteLinks] = useState<{ roomId: string; links: Record<string, string> }>({ roomId: id, links: {} });
  const activeInviteResult = inviteResult?.roomId === id ? inviteResult.invite : null;
  const linksForRoom = sessionInviteLinks.roomId === id ? sessionInviteLinks.links : {};
  useEffect(() => { setInviteResult(null); setSessionInviteLinks({ roomId: id, links: {} }); }, [id]);
  const [startCameraOff, setStartCameraOff] = useState(startCam !== "on");
  const [tab, setTab] = useState<Tab>(panel === "waiting" ? "waiting" : panel === "invites" ? "invites" : "people");
  useEffect(() => {
    if (panel === "waiting" || panel === "invites") { setTab(panel); setManagementOpen(true); }
  }, [id, panel]);
  const [keyReady, setKeyReady] = useState(false);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const q = useQuery({ queryKey: ["dashboard", id], queryFn: () => api<Dashboard>(`/rooms/${id}/dashboard`), refetchInterval: 5000 });

  useEffect(() => {
    // Host gets a participant credential for the authenticated realtime channel + media.
    if (q.data?.room.status !== "active" || keyReady) return;
    api<{ participant_key: string }>(`/rooms/${id}/host-key`, { body: deviceInfo() })
      .then((r) => saveParticipantKey(id, r.participant_key))
      .then(() => setKeyReady(true))
      .catch(() => {});
  }, [id, q.data?.room.status, keyReady]);

  const live = useRoomSocket(id, keyReady, (m) => {
    if (m.type === "security_event") toast(`${EVENT_LABEL[m.event.event_type] ?? "Privacy warning"} — ${m.event.username}`, "error");
    if (m.type === "join_request" && m.status === "pending") toast(`${m.name} is requesting to join`, "info");
    q.refetch();
  });

  if (q.isLoading) return <Loading label="Loading security dashboard" />;
  if (q.isError || !q.data)
    return (
      <Screen back title={fxT("Dashboard")}>
        <Card style={{ gap: spacing.md }}>
          <Body>Connection to security server interrupted.</Body>
          <Button testID="dashboard-retry-button" label={fxT("Retry")} variant="secondary" onPress={() => q.refetch()} />
        </Card>
      </Screen>
    );

  const d = q.data;
  const active = d.room.status === "active";
  const people = d.participants.filter((p) => p.status === "approved");
  const waiting = d.participants.filter((p) => p.status === "pending");
  const others = d.participants.filter((p) => ["removed", "blocked", "rejected"].includes(p.status));
  const alerts = d.events.filter((e) => e.event_type !== "recording_stopped").length;

  const setLock = async () => {
    await api(`/rooms/${id}/lock`, { body: { locked: !d.room.locked } }).catch((e) => toast(e.message, "error"));
    q.refetch();
  };
  const endAll = async () => {
    setConfirmEnd(false);
    await api(`/rooms/${id}/end`, { body: {} }).catch((e) => toast(e.message, "error"));
    q.refetch();
  };

  const TABS = [
    { key: "people" as Tab, label: `Participants · ${people.length}` },
    { key: "waiting" as Tab, label: `Waiting · ${waiting.length}` },
    { key: "alerts" as Tab, label: `Alerts · ${alerts}` },
    { key: "invites" as Tab, label: fxT("Invitations") },
    { key: "settings" as Tab, label: fxT("Settings") },
  ];

  const renderPanel = (t: Tab) => {
    if (t === "people")
      return people.length + others.length === 0 ? (
        <Card style={styles.empty}><Icon name="shield" size={32} color={colors.muted} /><Body style={{ color: colors.muted }}>Room is empty. Waiting for guests.</Body></Card>
      ) : (
        <View style={{ gap: spacing.md }}>
          {people.map((p) => <ParticipantRow key={p.id} p={p} roomId={id} onDone={() => q.refetch()} />)}
          {others.length ? <Label>Removed, blocked & rejected</Label> : null}
          {others.map((p) => <ParticipantRow key={p.id} p={p} roomId={id} onDone={() => q.refetch()} />)}
          {d.blocks.length ? <Label>Blocked people</Label> : null}
          {d.blocks.map((b) => (
            <Card key={b.id} style={styles.blockRow} testID={`block-row-${b.id}`}>
              <Body style={{ flex: 1 }}>{b.display_name} · {b.email}</Body>
              <Button testID={`unblock-${b.id}`} compact variant="ghost" label="Unblock" onPress={async () => { await api(`/blocks/${b.id}`, { method: "DELETE" }); q.refetch(); }} />
            </Card>
          ))}
        </View>
      );
    if (t === "waiting")
      return waiting.length === 0 ? (
        <Card style={styles.empty} testID="waiting-empty"><Icon name="armchair" size={32} color={colors.muted} /><Body style={{ color: colors.muted }}>No one is waiting.</Body></Card>
      ) : (
        <View style={{ gap: spacing.md }}>{waiting.map((p) => <ParticipantRow key={p.id} waiting p={p} roomId={id} onDone={() => q.refetch()} />)}</View>
      );
    if (t === "alerts")
      return (
        <Card style={{ paddingVertical: spacing.sm }} testID="alerts-timeline">
          {d.events.length === 0 ? (
            <Body style={{ color: colors.muted, paddingVertical: spacing.lg }}>No capture events reported. Detection is only available on participants using the iOS or Android app.</Body>
          ) : d.events.map((e) => <EventRow key={e.id} e={e} />)}
        </Card>
      );
    if (t === "invites") return <InvitePanel roomId={id} roomKind={d.room.kind ?? "private"} initialExpiry={d.room.invite_defaults?.expires ?? "1h"} initialApproval={d.room.invite_defaults?.require_approval ?? true} invites={d.invites} onDone={() => q.refetch()}
      sessionLinks={linksForRoom}
      onCreated={(invite) => {
        setSessionInviteLinks(old => ({ roomId: id, links: { ...(old.roomId === id ? old.links : {}), [invite.id]: invite.url } }));
        setInviteResult({ roomId: id, invite });
      }}
      onRevoked={(inviteId) => setSessionInviteLinks(old => {
        if (old.roomId !== id) return old;
        const links = { ...old.links }; delete links[inviteId]; return { roomId: id, links };
      })} />;
    return <SettingsPanel roomId={id} roomKind={d.room.kind ?? "private"} settings={d.room.settings} onDone={() => q.refetch()} />;
  };

  const openManagement = (next: Tab) => { setTab(next); setManagementOpen(true); };
  const enterCall = (start: StudioStart) => router.push({ pathname: "/call/[id]", params: { id, startCam: start.camera ? "on" : "off", startMic: start.microphone ? "on" : "off" } });

  return (
    <Screen back title={d.room.title} testID="host-dashboard" maxWidth={760}>
      {d.room.kind === "public" ? (
        <PublicStudio title={d.room.title} connectedCount={people.filter((person) => person.in_call).length} waitingCount={waiting.length}
          configured={d.video_configured} canEnter={keyReady} active={active} initialCamera={startCam === "on"} initialMicrophone={startMic === "on"} onEnter={enterCall}
          onManage={openManagement} onInvites={() => openManagement("invites")} />
      ) : (
        <PrivateRoomOverview capacity={d.room.max_participants} title={d.room.title} waitingCount={waiting.length} inviteCount={d.invites.filter((invite) => invite.state === "valid").length}
          active={active} canEnter={keyReady && d.video_configured} startCameraOff={startCameraOff} setStartCameraOff={setStartCameraOff}
          onEnter={() => enterCall({ camera: !startCameraOff, microphone: true })}
          onInvites={() => openManagement("invites")} onWaiting={() => openManagement("waiting")} />
      )}
      {!d.video_configured && d.room.kind !== "public" ? <Card style={{ borderColor: colors.warning }} testID="video-not-configured"><Body>Video no configurado. Añade las credenciales de LiveKit en el servidor para poder entrar.</Body></Card> : null}
      <View style={styles.statusRow}>
        <Badge testID="room-status-badge" label={active ? "Sala abierta" : "Sala finalizada"} tone={active ? "success" : "neutral"} />
        <Badge testID="room-lock-badge" label={d.room.locked ? "Acceso bloqueado" : "Admite invitaciones"} tone={d.room.locked ? "warning" : "brand"} icon={d.room.locked ? "lock" : "lock-open"} />
        <Badge label={live ? "Control conectado" : "Reconectando control"} tone={live ? "success" : "warning"} icon="radio" testID="realtime-badge" />
        <Badge label="Compartir pantalla bloqueado" tone="neutral" icon="monitor-off" />
      </View>
      <View style={styles.controls}>
        <Button testID="open-host-management" label="Administración y seguridad" icon="settings" variant="secondary" compact onPress={() => openManagement("people")} />
        {active ? <Button testID="lock-room-button" label={d.room.locked ? "Desbloquear acceso" : "Bloquear acceso"} icon={d.room.locked ? "lock-open" : "lock"} variant="ghost" compact onPress={setLock} /> : null}
        {active ? <Button testID="end-call-all-button" label="Finalizar para todos" icon="phone-off" variant="danger" compact onPress={() => setConfirmEnd(true)} /> : null}
      </View>
      {!active ? <Body style={{ color: colors.muted }}>La reunión finalizó. Su historial de seguridad continúa disponible según la política de retención.</Body> : null}
      <Modal visible={managementOpen} transparent animationType="fade" onRequestClose={() => activeInviteResult ? setInviteResult(null) : setManagementOpen(false)}>
        <View style={styles.modalBg}>
          {activeInviteResult ? <View style={styles.invitePopup}><ScrollView style={{ flexGrow: 0 }} keyboardShouldPersistTaps="handled"><InviteLinkDialog invite={activeInviteResult} onClose={() => setInviteResult(null)} /></ScrollView></View> : <View style={styles.managementModal} testID="host-management-sheet">
            <MetalTexture opacity={0.72} />
            <View style={styles.managementHeader}><Heading size={18}>Administración</Heading><Button testID="close-host-management" label={fxT("Cerrar")} compact variant="ghost" icon="x" onPress={() => setManagementOpen(false)} /></View>
            <ChipRow options={TABS} value={tab} onChange={setTab} testPrefix="dashboard-tab" />
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg }}>{renderPanel(tab)}</ScrollView>
          </View>}
        </View>
      </Modal>

      <Modal visible={confirmEnd} transparent animationType="fade" onRequestClose={() => setConfirmEnd(false)}>
        <View style={styles.modalBg}>
          <Card style={styles.modal} testID="end-confirm-modal">
            <Text style={styles.modalTitle}>End for everyone?</Text>
            <Body>All participants are disconnected and every invitation stops working.</Body>
            <Button testID="end-confirm-button" label="End meeting" variant="danger" onPress={endAll} />
            <Button testID="end-cancel-button" label="Cancel" variant="ghost" onPress={() => setConfirmEnd(false)} />
          </Card>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  statusRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  controls: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  empty: { alignItems: "center", gap: spacing.md, paddingVertical: spacing.xxl },
  blockRow: { flexDirection: "row", alignItems: "center", padding: spacing.md, gap: spacing.md },
  invitePopup: { width: "100%", maxWidth: 460, maxHeight: "90%", flexShrink: 1 },
  managementModal: { width: "100%", maxWidth: 760, maxHeight: "90%", flex: 1, backgroundColor: colors.studioBg, borderWidth: 1, borderColor: colors.studioStroke, borderRadius: 6, overflow: "hidden" },
  managementHeader: { padding: spacing.lg, flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing.md },
  modalBg: { flex: 1, backgroundColor: colors.scrim, alignItems: "center", justifyContent: "center", padding: spacing.xl },
  modal: { width: "100%", maxWidth: 420, gap: spacing.md },
  modalTitle: { fontFamily: fonts.display, fontSize: 24, color: colors.onSurfaceSecondary, textTransform: "uppercase", letterSpacing: 2 },
});
