import { fxT, useFxLanguage } from '@/src/fxLanguage';
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { participantApi } from "@/src/api";
import { useAuth } from "@/src/auth";
import { FxCallOnboarding } from "@/src/components/FxCallOnboarding";
import { AttentionBorder, AttentionConsent } from "@/src/components/AttentionPrivacy";
import { useAttention, type AttentionState } from "@/src/privacy/useAttention";
import { useAttentionMonitor } from "@/src/privacy/useAttentionMonitor";
import { ChatMessage, ChatSheet } from "@/src/components/ChatSheet";
import { Badge, Body, Button, Heading, Icon, IconButton, Label, Loading, MetalTexture, useToast } from "@/src/components/ui";
import { Watermark } from "@/src/components/Watermark";
import { PRIVACY_WARNING } from "@/src/privacy/labels";
import { getCaptureCapabilities, startShield } from "@/src/privacy/shield";
import { useRoomSocket } from "@/src/realtime";
import { colors, fonts, radius, spacing } from "@/src/theme";
import { getLK, liveKitAvailable, pickAudioRoute, supportsAudioRoute } from "@/src/video/lk";
import { Tile, useCall } from "@/src/video/useCall";
import { VideoTile } from "@/src/video/VideoTile";
import { feedback, useFeedbackPrefs } from "@/src/feedback";

type Me = {
  server_time?: string;
  participant: { id: string; display_name: string; role: string; status: string; warnings: number; video_restricted: boolean; attention?: AttentionState; camera_pause_deadline?: string | null; camera_hidden_from?: string[]; waiting_reason?: string };
  room: { id: string; title: string; status: string; kind?: "private" | "public"; max_participants?: number; settings: { watermark: boolean; capture_protection: boolean } };
  video_configured: boolean;
};

const EMPTY_CAMERA_AUDIENCE: string[] = [];

const QUALITY_ICON: Record<string, any> = { excellent: "signal-high", good: "signal-medium", poor: "signal-low", lost: "signal-zero", unknown: "signal" };

function TileView({ t, style, big, attention }: { t: Tile; style?: any; big?: boolean; attention?: AttentionState }) {
  return (
    <View style={[styles.tile, t.speaking && styles.speaking, style]} testID={`video-tile-${t.isLocal ? "local" : t.id}`}>
      {t.videoTrack ? (
        <VideoTile track={t.videoTrack} mirror={t.isLocal} fit={big ? "contain" : "cover"} style={StyleSheet.absoluteFill} />
      ) : (
        <View style={styles.avatarWrap}>
          <View style={styles.avatar}><Text style={styles.avatarText}>{t.name.slice(0, 1).toUpperCase()}</Text></View>
        </View>
      )}
      {attention?.choice !== "open" && (attention?.outside || attention?.waiting) ? <AttentionBorder waiting={attention.waiting} /> : null}
      <View style={styles.tileLabel}>
        {attention?.choice !== "open" && attention?.outside ? <Text style={styles.tileName}>Fuera del área · no indica captura</Text> : null}
        {!t.micOn ? <Icon name="mic-off" size={13} color={colors.onError} /> : null}
        <Text style={styles.tileName} numberOfLines={1}>{t.isLocal ? "You" : t.name}{t.role === "host" ? " · Host" : ""}</Text>
        <Icon name={QUALITY_ICON[t.quality] ?? "signal"} size={13} color={t.quality === "poor" || t.quality === "lost" ? colors.onWarning : colors.onSurface} />
      </View>
    </View>
  );
}

// Mounting a fresh active screen after readmission also creates a fresh media engine.
export default function CallScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const toast = useToast();
  const [checkingCamera, setCheckingCamera] = useState(false);
  const checkCamera = async () => {
    setCheckingCamera(true);
    try {
      if (!liveKitAvailable()) throw new Error("Abre FX CALL en un navegador compatible o en la app instalada.");
      const track = await getLK().createLocalVideoTrack();
      track.stop();
      toast("Cámara disponible. El anfitrión debe volver a admitirte.", "success");
    } catch { toast("Habilita el permiso de cámara en los ajustes del navegador o del dispositivo.", "error"); }
    finally { setCheckingCamera(false); }
  };
  const me = useQuery({ queryKey: ["me", id], queryFn: () => participantApi<Me>(id, "/me"), refetchInterval: 2000 });
  if (me.data?.participant.status === "pending" && me.data.room.status === "active") {
    const fromAttention = me.data.participant.attention?.waiting;
    return <View style={styles.center} testID="attention-waiting-room">
      {fromAttention ? <AttentionBorder waiting /> : null}
      <Icon name="lock" size={32} color={colors.privacyWaiting} />
      <Heading size={22}>Sala de espera</Heading>
      <Body style={{ textAlign: "center" }}>{fromAttention ? "Llegaste al límite de 3 avisos del modo privado. Tu conexión con la llamada está cerrada. Esto no significa que hayas hecho una captura." : me.data.participant.waiting_reason === "camera_pause_expired" ? "Tu pausa de cámara llegó a los 3 minutos. Activa la cámara y espera a que el anfitrión vuelva a admitirte." : me.data.participant.waiting_reason === "camera_required" ? "Necesitas una cámara disponible y su permiso para entrar. Habilítala y espera la aprobación del anfitrión." : "Espera a que el anfitrión te admita."}</Body>
      {me.data.participant.role === "host"
        ? <Button testID="attention-host-dashboard" label="Volver al panel de anfitrión" onPress={() => router.replace(`/host/${id}`)} />
        : <Label>El anfitrión debe volver a admitirte.</Label>}
      {me.data.participant.role !== "host" && me.data.room.kind !== "public" ? <Button testID="waiting-check-camera" label="Comprobar permiso de cámara" icon="video" loading={checkingCamera} onPress={() => { void checkCamera(); }} /> : null}
      <Button testID="attention-waiting-exit" label="Salir" variant="secondary" onPress={() => router.replace("/")} />
    </View>;
  }
  return <ActiveCallScreen />;
}

function ActiveCallScreen() {
  useFxLanguage();
  const { user: member, ready: authReady } = useAuth();
  const [measuredStage, setMeasuredStage] = useState(0);
  const { id, startCam, startMic } = useLocalSearchParams<{ id: string; startCam?: string; startMic?: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [layout, setLayout] = useState<"gallery" | "speaker">("gallery");
  const [chrome, setChrome] = useState(true);
  const [chatOpen, setChatOpen] = useState(false);
  const [audienceOpen, setAudienceOpen] = useState(false);
  const [audienceBusy, setAudienceBusy] = useState<string | null>(null);
  const toast = useToast();
  const [clock, setClock] = useState(Date.now());
  useEffect(() => { const timer = setInterval(() => setClock(Date.now()), 1000); return () => clearInterval(timer); }, []);
  const [warning, setWarning] = useState<string | null>(null);
  const [stamp, setStamp] = useState(() => new Date().toLocaleString());
  const client = useQueryClient();
  const [consentOpen, setConsentOpen] = useState(false);
  const [savingConsent, setSavingConsent] = useState(false);
  const [attentionNotice, setAttentionNotice] = useState<{ name: string; waiting: boolean } | null>(null);
  const { prefs, ready: feedbackReady, save: saveFeedbackPrefs } = useFeedbackPrefs();

  const me = useQuery({ queryKey: ["me", id], queryFn: () => participantApi<Me>(id, "/me"), refetchInterval: 5000 });
  const p = me.data?.participant;
  const approved = p?.status === "approved" && me.data?.room.status === "active";
  const cameraRequired = !!p && p.role !== "host" && me.data?.room.kind !== "public";
  const publicRoom = me.data?.room.kind === "public";
  const call = useCall(id, !!approved, cameraRequired, publicRoom, p?.camera_hidden_from ?? EMPTY_CAMERA_AUDIENCE, startCam !== "off", startMic !== "off");
  const serverOffset = me.data?.server_time ? Date.parse(me.data.server_time) - me.dataUpdatedAt : 0;
  const pauseSeconds = p?.camera_pause_deadline ? Math.max(0, Math.ceil((new Date(p.camera_pause_deadline).getTime() - (clock + serverOffset)) / 1000)) : null;
  useEffect(() => {
    if (!cameraRequired || !p?.camera_pause_deadline || pauseSeconds !== 0 || !approved) return;
    // Ask the server to check the persisted deadline; the worker also enforces it
    // if this tab is suspended or the user closes the app.
    void participantApi(id, "/camera-pause", { body: {} }).catch(() => {}).finally(() => { void me.refetch(); });
  }, [cameraRequired, p?.camera_pause_deadline, pauseSeconds === 0, approved, id]); // eslint-disable-line react-hooks/exhaustive-deps
  const changeAudience = async (targetId: string) => {
    setAudienceBusy(targetId);
    try {
      await call.setCameraAudience(targetId, !call.hiddenAudience.includes(targetId));
      await me.refetch();
    } catch (e) { toast(e instanceof Error ? e.message : "No se pudo guardar la audiencia", "error"); }
    finally { setAudienceBusy(null); }
  };
  const msgs = useQuery({ queryKey: ["messages", id], queryFn: () => participantApi<ChatMessage[]>(id, "/messages"), enabled: !!approved, refetchInterval: chatOpen ? 4000 : 20000 });
  const attention = useAttention(id, !!approved);
  const roster = useQuery({ queryKey: ["roster", id], queryFn: () => participantApi<{ id: string; display_name: string; attention?: AttentionState }[]>(id, "/roster"), enabled: !!approved, refetchInterval: 5000 });
  const attentionFor = (participantId: string) => participantId === p?.id ? attention.state : roster.data?.find((row) => row.id === participantId)?.attention;
  const introducedSeen = useRef(false);
  useEffect(() => {
    if (attention.state?.introduced && !attention.state.choice && !introducedSeen.current) {
      introducedSeen.current = true;
      setConsentOpen(true);
    }
  }, [attention.state]);
  useEffect(() => {
    if (!attentionNotice) return;
    const timer = setTimeout(() => setAttentionNotice(null), 8000);
    return () => clearTimeout(timer);
  }, [attentionNotice]);
  useAttentionMonitor(!!approved && call.status === "connected" && !!attention.state && attention.state.choice !== "open", consentOpen || audienceOpen || chatOpen, attention.send);
  const choosePrivacy = async (choice: "private" | "open") => {
    setSavingConsent(true);
    try {
      await attention.send(choice === "private" ? "lock" : "unlock");
      setConsentOpen(false);
    } catch { /* Remain in the dialog with an actionable error. */ }
    finally { setSavingConsent(false); }
  };
  const [seen, setSeen] = useState(0);
  const unread = Math.max(0, (msgs.data?.length ?? 0) - seen);

  useRoomSocket(id, !!p, (m) => {
    if (m.type === "attention_update") {
      if (m.participant_id === p?.id) client.setQueryData(["attention", id], m.attention);
      client.setQueryData<{ id: string; display_name: string; attention?: AttentionState }[]>(["roster", id], (rows) => rows?.map((row) => row.id === m.participant_id ? { ...row, attention: m.attention } : row));
      if (m.attention?.outside && m.attention?.choice !== "open") {
        const name = m.participant_id === p?.id ? "Tú" : roster.data?.find((row) => row.id === m.participant_id)?.display_name ?? "Un participante";
        setAttentionNotice({ name, waiting: !!m.attention.waiting });
      }
      if (m.attention?.waiting) void me.refetch();
    }
    if (m.type === "participant_update") { void me.refetch(); void roster.refetch(); }
    if (m.type === "message") msgs.refetch();
    if (m.type === "you_update") {
      if (m.actions?.includes("participant_warned")) setWarning("Your device reported a screen capture. The host has been notified.");
      if (m.actions?.includes("video_restricted") || m.actions?.includes("restrict-video")) setWarning("The host restricted your access to video.");
      me.refetch();
    }
    if (m.type === "room_ended" || m.type === "room_update") me.refetch();
  });

  // FX PRIVACY SHIELD — report genuine OS capture signals for this authenticated participant.
  useEffect(() => {
    if (!approved) return;
    const caps = getCaptureCapabilities();
    participantApi(id, "/state", { body: { capture: { screenshot: caps.screenshot, recording: caps.recording, source: caps.source.slice(0, 80) } } }).catch(() => {});
    return startShield(async (e) => {
      try {
        const r = await participantApi<{ actions: string[] }>(id, "/security-events", { body: { event_type: e.type, detection_source: e.source } });
        if (r.actions.includes("participant_warned")) setWarning("Your device reported a screen capture. The host has been notified.");
        me.refetch();
      } catch {
        // rate-limited or not admitted
      }
    });
  }, [approved, id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const t = setInterval(() => setStamp(new Date().toLocaleString()), 30000);
    return () => clearInterval(t);
  }, []);

  // --- Sound & haptics wiring ---

  const prevStatus = useRef(call.status);
  useEffect(() => {
    if (call.status === prevStatus.current) return;
    if (call.status === "connecting") feedback("connect");
    else if (call.status === "connected") feedback("join");
    else if (call.status === "reconnecting") feedback("reconnecting");
    else if (call.status === "error") feedback("error");
    else if (call.status === "ended") feedback("leave");
    prevStatus.current = call.status;
  }, [call.status]);

  const prevWarning = useRef<string | null>(null);
  useEffect(() => {
    if (warning && warning !== prevWarning.current) feedback("warning");
    prevWarning.current = warning;
  }, [warning]);

  const prevUnread = useRef(0);
  useEffect(() => {
    if (!chatOpen && unread > prevUnread.current) feedback("messageIn");
    prevUnread.current = unread;
  }, [unread, chatOpen]);

  const removed = p && ["removed", "blocked", "rejected"].includes(p.status);
  const ended = me.data?.room.status === "ended";
  useEffect(() => {
    if (removed || ended) call.leave();
  }, [removed, ended]); // eslint-disable-line react-hooks/exhaustive-deps

  const tiles = call.tiles;
  const main = useMemo(() => tiles.find((t) => !t.isLocal && t.speaking) ?? tiles.find((t) => !t.isLocal) ?? tiles[0], [tiles]);

  const exit = async () => {
    await call.leave();
    if (router.canGoBack()) router.back();
    else router.replace("/");
  };

  const onToggleMic = () => { feedback(call.micOn ? "toggleOff" : "toggleOn"); call.toggleMic(); };
  const onToggleCam = () => { feedback(call.camOn ? "toggleOff" : "toggleOn"); call.toggleCam(); };
  const onFlip = () => { feedback("tap"); call.flipCamera(); };
  const onAudioRoute = () => { feedback("tap"); pickAudioRoute().catch(() => {}); };
  const onLayout = () => { feedback("tap"); setLayout((l) => (l === "gallery" ? "speaker" : "gallery")); };
  const onOpenChat = () => { feedback("tap"); setChatOpen(true); setSeen(msgs.data?.length ?? 0); };
  const toggleSound = () => { const n = { ...prefs, sound: !prefs.sound }; void saveFeedbackPrefs(n).catch(() => setWarning("Could not save feedback settings on this device.")); };
  const toggleHaptic = () => { const n = { ...prefs, haptic: !prefs.haptic }; void saveFeedbackPrefs(n).catch(() => setWarning("Could not save feedback settings on this device.")); };

  if (me.isLoading) return <Loading label="Connecting to private room" />;
  if (me.isError || !p)
    return (
      <View style={[styles.center, { paddingTop: insets.top }]}>
        <Body>Your access to this meeting is not valid on this device.</Body>
        <Button testID="call-home-button" label="Go home" onPress={() => router.replace("/")} />
      </View>
    );

  if (removed || ended || call.status === "ended") {
    const msg = ended ? "The host ended this meeting." : p.status === "removed" ? "You were removed from this meeting." : p.status === "blocked" ? "The host blocked you from this meeting." : call.error ?? "You left the call.";
    return (
      <View style={[styles.center, { paddingTop: insets.top }]} testID="call-ended-view">
        <Icon name="phone-off" size={36} color={colors.muted} />
        <Heading size={22}>Call ended</Heading>
        <Body testID="call-ended-reason" style={{ textAlign: "center" }}>{msg}</Body>
        <Button testID="call-ended-home-button" label="Done" onPress={() => router.replace("/")} />
      </View>
    );
  }

  const n = tiles.length;
  const cols = n <= 1 ? 1 : n <= 4 ? 2 : width > 900 ? 4 : 3;
  const rows = Math.max(1, Math.ceil(n / cols));
  const stageH = Math.max(
    100,
    (measuredStage || height) - insets.top - insets.bottom
  );
  const isHost = p.role === "host";
  const onboardingGuest = !!(
    approved && authReady && !member && !isHost &&
    !publicRoom && me.data?.room.max_participants === 2
  );

  return (
    <View style={styles.root} testID="call-screen">
      <Pressable style={[styles.stage, { paddingTop: insets.top, paddingBottom: insets.bottom }]} onPress={() => setChrome((c) => !c)} testID="call-stage"
        onLayout={event => setMeasuredStage(
          event.nativeEvent.layout.height
        )}>
        {call.status === "unavailable" || call.status === "error" || !me.data?.video_configured ? (
          <View style={styles.center} testID="call-unavailable">
            <Icon name="video-off" size={36} color={colors.muted} />
            <Body style={{ textAlign: "center", maxWidth: 420 }}>{!me.data?.video_configured ? "The video service is not configured yet." : call.error}</Body>
            {call.status === "error" ? <Button testID="call-retry-button" label={fxT("Retry")} variant="secondary" onPress={call.retry} /> : null}
          </View>
        ) : layout === "gallery" || n <= 1 ? (
          <View style={styles.grid}>
            {tiles.map((t) => (
              <TileView key={t.id} t={t} attention={attentionFor(t.id)} style={{ width: `${100 / cols}%`, height: Math.max(140, stageH / rows) - 8 }} big={n === 1} />
            ))}
          </View>
        ) : (
          <View style={{ flex: 1 }}>
            {main ? <TileView t={main} attention={attentionFor(main.id)} big style={{ flex: 1 }} /> : null}
            <ScrollView horizontal style={styles.strip} contentContainerStyle={{ gap: spacing.sm, paddingHorizontal: spacing.sm }} showsHorizontalScrollIndicator={false}>
              {tiles.filter((t) => t !== main).map((t) => <TileView key={t.id} t={t} attention={attentionFor(t.id)} style={{ width: 120, height: 160 }} />)}
            </ScrollView>
          </View>
        )}
        {me.data?.room.settings.watermark ? <Watermark name={p.display_name} id={p.id} stamp={stamp} /> : null}
      </Pressable>

      {onboardingGuest && (
        <FxCallOnboarding
          connected={call.status === "connected"}
        />
      )}

      {attention.state?.outside && attention.state.choice !== "open" ? <AttentionBorder waiting={attention.state.waiting} /> : null}
      {attentionNotice ? <View pointerEvents="none" style={[styles.attentionNotice, { borderColor: attentionNotice.waiting ? colors.privacyWaiting : colors.privacyAttention }]} accessibilityLiveRegion="polite">
        <AttentionBorder waiting={attentionNotice.waiting} />
        <Body>{attentionNotice.name}: {attentionNotice.waiting ? "pasó a la sala de espera" : "salió del área de la llamada"}. No indica una captura.</Body>
      </View> : null}
      {attention.error ? <View style={styles.attentionNotice}><Body>{attention.error}</Body></View> : null}

      {call.status === "connecting" || call.status === "reconnecting" ? (
        <View style={[styles.statusPill, { top: insets.top + 64 }]} testID="call-connection-status">
          <Label color={colors.onSurfaceSecondary}>{call.status === "connecting" ? "Connecting securely…" : "Connection lost. Reconnecting securely…"}</Label>
        </View>
      ) : null}

      {warning ? (
        <Animated.View entering={FadeInDown} style={[styles.warning, { top: insets.top + spacing.sm }]} testID="privacy-warning-banner">
          <Text style={styles.warningTitle}>{PRIVACY_WARNING}</Text>
          <Body style={{ color: colors.onError }}>{warning}</Body>
          <Pressable testID="privacy-warning-dismiss" onPress={() => setWarning(null)} hitSlop={10} style={styles.warnClose}><Icon name="x" size={18} color={colors.onError} /></Pressable>
        </Animated.View>
      ) : null}

      {chrome ? (
        <>
          <Animated.View entering={FadeIn} style={[styles.topBar, { paddingTop: insets.top + spacing.sm }]}>
            <MetalTexture opacity={0.48} radius={0} />
            <View style={{ width: "100%", minWidth: 0 }}>
              <Heading size={16} style={{ letterSpacing: 1 }} testID="call-room-title">{me.data?.room.title}</Heading>
              <View style={{ flexDirection: "row", gap: spacing.xs, marginTop: 4, flexWrap: "wrap" }}>
                <Badge label={`${n}/25 in call`} tone="neutral" icon="users" />
                {cameraRequired ? <Badge label="Cámara obligatoria · pausa máx. 3 min" tone="neutral" icon="video" /> : null}
                <Badge label="Encrypted transport" tone="brand" icon="lock" />
                {Platform.OS === "web" ? <Badge label={attention.state?.choice === "private" ? `Privado · ${attention.state.strikes}/3 avisos` : attention.state?.choice === "open" ? "Sin avisos de salida" : "Elige tu privacidad"} icon={attention.state?.choice === "open" ? "lock-open" : "lock"} tone="neutral" /> : null}
                <Badge testID="shield-status-badge" label={Platform.OS === "web" ? "Capture detection unavailable" : "Capture protection requested"} tone={Platform.OS === "web" ? "neutral" : "success"} icon="shield" />
              </View>
            </View>
            <View style={styles.topActions}>
            {publicRoom ? <Button testID="camera-audience-open" label="Audiencia de mi cámara" compact variant="secondary" icon="users" onPress={() => setAudienceOpen(true)} /> : null}
            {Platform.OS === "web" ? <IconButton testID="attention-lock-button" size={44} label={attention.state?.choice === "open" ? "Modo privado desactivado. Cambiar consentimiento" : "Modo privado. Cambiar consentimiento"} icon={attention.state?.choice === "open" ? "lock-open" : "lock"} active={attention.state?.choice === "private"} disabled={!attention.state} onPress={() => setConsentOpen(true)} /> : null}
            <IconButton testID="toggle-sound-button" size={44} label="Sound" icon={prefs.sound ? "volume-2" : "volume-x"} active={prefs.sound} disabled={!feedbackReady} onPress={toggleSound} />
            <IconButton testID="toggle-haptic-button" size={44} label="Vibration" icon={prefs.haptic ? "bell" : "bell-off"} active={prefs.haptic} disabled={!feedbackReady} onPress={toggleHaptic} />
            {isHost ? <Button testID="call-dashboard-button" compact label="Security" icon="shield-alert" variant="secondary" onPress={() => router.push(`/host/${id}`)} /> : null}
            </View>
          </Animated.View>

          <Animated.View entering={FadeInDown} style={[
            styles.controls,
            onboardingGuest
              ? {
                  position: "relative",
                  bottom: 0,
                  marginBottom: insets.bottom + spacing.sm,
                  marginTop: spacing.sm,
                }
              : { bottom: insets.bottom + spacing.lg }
          ]} testID="call-controls">
            <IconButton testID="toggle-mic-button" label="Microphone" icon={call.micOn ? "mic" : "mic-off"} active={call.micOn} disabled={call.status !== "connected"} onPress={onToggleMic} />
            <IconButton testID="toggle-camera-button" label={cameraRequired ? call.camOn ? "Pausar cámara (máximo 3 minutos)" : "Reactivar cámara" : "Camera"} icon={call.camOn ? "video" : "video-off"} active={call.camOn} disabled={call.cameraBusy || call.status !== "connected"} onPress={onToggleCam} />
            {Platform.OS !== "web" ? <IconButton testID="flip-camera-button" label="Switch camera" icon="switch-camera" onPress={onFlip} /> : null}
            {supportsAudioRoute ? <IconButton testID="audio-route-button" label="Audio output" icon="volume-2" onPress={onAudioRoute} /> : null}
            <IconButton testID="layout-toggle-button" label="Layout" icon={layout === "gallery" ? "layout-grid" : "square-user"} onPress={onLayout} />
            <View>
              <IconButton testID="open-chat-button" label="Chat" icon="message-square" onPress={onOpenChat} />
              {unread ? <View style={styles.unread}><Text style={styles.unreadText}>{unread}</Text></View> : null}
            </View>
            <IconButton testID="end-call-button" label="Leave call" icon="phone-off" tone="danger" onPress={exit} />
          </Animated.View>
        </>
      ) : null}

      {cameraRequired && pauseSeconds !== null ? <View style={[styles.pauseNotice, { bottom: insets.bottom + 160 }]} accessibilityLiveRegion="polite"><Body>{pauseSeconds > 0 ? `Cámara en pausa · ${Math.floor(pauseSeconds / 60)}:${String(pauseSeconds % 60).padStart(2, "0")} restantes` : "Pausa terminada · volviendo a sala de espera"}</Body><Label>Reactiva tu cámara para permanecer en la llamada.</Label></View> : null}
      {call.error && call.status === "connected" ? <View style={styles.attentionNotice}><Body>{call.error}</Body></View> : null}
      <Modal visible={audienceOpen} transparent animationType="fade" onRequestClose={() => setAudienceOpen(false)}>
        <View style={styles.audienceScrim}>
          <View style={styles.audiencePanel}>
            <MetalTexture opacity={0.78} />
            <Heading size={20}>Audiencia de mi cámara</Heading>
            <Body>Oculta tu video a una persona concreta. Tu audio sigue disponible. Esto no borra lo que esa persona ya haya visto o grabado.</Body>
            <ScrollView contentContainerStyle={{ gap: spacing.md }}>
              {(roster.data ?? []).filter((row) => row.id !== p.id).map((row) => <View key={row.id} style={{ gap: spacing.sm }}>
                <Body>{row.display_name}</Body>
                <Button testID={`camera-audience-${row.id}`} label={call.hiddenAudience.includes(row.id) ? "Volver a mostrarle mi cámara" : "Ocultar mi cámara a esta persona"} icon={call.hiddenAudience.includes(row.id) ? "eye" : "eye-off"} variant="secondary" disabled={!!audienceBusy} loading={audienceBusy === row.id} onPress={() => { void changeAudience(row.id); }} />
              </View>)}
              {!(roster.data ?? []).some((row) => row.id !== p.id) ? <Label>Aún no hay otros participantes.</Label> : null}
            </ScrollView>
            <Button testID="camera-audience-close" label={fxT("Cerrar")} variant="ghost" onPress={() => setAudienceOpen(false)} />
          </View>
        </View>
      </Modal>
      <AttentionConsent visible={consentOpen} saving={savingConsent} error={attention.error} onChoose={(choice) => { void choosePrivacy(choice); }} onClose={() => setConsentOpen(false)} />
      <ChatSheet visible={chatOpen} onClose={() => { setChatOpen(false); setSeen(msgs.data?.length ?? 0); }} roomId={id} myId={p.id} messages={msgs.data ?? []} onSent={() => msgs.refetch()} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.stage },
  stage: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: spacing.lg, padding: spacing.xl, backgroundColor: colors.surface },
  grid: { flex: 1, flexDirection: "row", flexWrap: "wrap", alignContent: "center" },
  tile: { padding: 4, overflow: "hidden", borderRadius: radius.md, backgroundColor: colors.surfaceTertiary, borderWidth: 2, borderColor: "transparent" },
  speaking: { borderColor: colors.brandPrimary },
  avatarWrap: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center" },
  avatar: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.surfaceSecondary, alignItems: "center", justifyContent: "center" },
  avatarText: { fontFamily: fonts.display, fontSize: 32, color: colors.onSurfaceSecondary },
  tileLabel: { position: "absolute", left: spacing.sm, bottom: spacing.sm, flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: colors.scrim, paddingHorizontal: spacing.sm, height: 26, borderRadius: radius.pill, maxWidth: "90%" },
  tileName: { fontFamily: fonts.text, fontSize: 12, color: colors.onSurfaceSecondary, flexShrink: 1 },
  strip: { position: "absolute", bottom: 110, left: 0, right: 0, flexGrow: 0 },
  topBar: { position: "absolute", top: 0, left: 0, right: 0, gap: spacing.xs, paddingHorizontal: spacing.sm, paddingBottom: spacing.sm, backgroundColor: colors.scrim },
  topActions: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "flex-end", gap: spacing.xs },
  controls: { position: "absolute", alignSelf: "center", flexDirection: "row", gap: spacing.sm, padding: spacing.sm, borderRadius: radius.pill, backgroundColor: colors.surfaceTertiary, borderWidth: 1, borderColor: colors.border, flexWrap: "wrap", justifyContent: "center", maxWidth: "94%" },
  pauseNotice: { position: "absolute", alignSelf: "center", maxWidth: "94%", padding: spacing.md, gap: spacing.xs, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.privacyAttention, borderRadius: radius.md },
  audienceScrim: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: colors.scrim, padding: spacing.lg },
  audiencePanel: { maxHeight: "85%", width: "100%", maxWidth: 560, padding: spacing.lg, gap: spacing.md, backgroundColor: colors.surface, borderRadius: radius.lg },
  attentionNotice: { position: "absolute", top: "24%", alignSelf: "center", maxWidth: "90%", backgroundColor: colors.surface, padding: spacing.md, borderWidth: 1, borderRadius: radius.md, zIndex: 7 },
  statusPill: { position: "absolute", alignSelf: "center", backgroundColor: colors.surfaceSecondary, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, borderRadius: radius.pill },
  warning: { position: "absolute", left: spacing.lg, right: spacing.lg, backgroundColor: colors.error, borderRadius: radius.md, padding: spacing.lg, paddingRight: 48, gap: 4, maxWidth: 560, alignSelf: "center" },
  warningTitle: { fontFamily: fonts.display, fontSize: 20, color: colors.onError, letterSpacing: 1.5 },
  warnClose: { position: "absolute", right: spacing.md, top: spacing.md, width: 32, height: 32, alignItems: "center", justifyContent: "center" },
  unread: { position: "absolute", top: -2, right: -2, minWidth: 20, height: 20, borderRadius: 10, backgroundColor: colors.brandPrimary, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 },
  unreadText: { fontFamily: fonts.text, fontSize: 11, color: colors.onBrandPrimary },
});
