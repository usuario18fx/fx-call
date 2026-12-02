import { fxT, useFxLanguage } from '@/src/fxLanguage';
import * as Clipboard from "expo-clipboard";
import React, { useState } from "react";
import { Platform, Pressable, ScrollView, Share, StyleSheet, Text, View } from "react-native";

import { api } from "@/src/api";
import { MetalPanel } from "@/src/components/CrownAuthShell";
import { feedback, type FeedbackName } from "@/src/feedback";
import { Badge, Body, Button, Card, Field, Heading, Icon, Label, MetalTexture, Switch, s, useToast } from "@/src/components/ui";
import { ACTION_LABEL, EVENT_LABEL, platformIcon, platformLabel, SOURCE_LABEL, timeAgo } from "@/src/privacy/labels";
import { colors, fonts, interaction, radius, spacing } from "@/src/theme";

export type Participant = {
  id: string; display_name: string; role: string; status: string; platform: string; os: string; model?: string;
  verified_identity: string; camera_on: boolean; mic_on: boolean; in_call: boolean; video_restricted: boolean; warnings: number;
  waiting_reason?: string | null; camera_pause_deadline?: string | null;
  capture?: { screenshot: boolean; recording: boolean; source: string }; email?: string;
};
export type SecEvent = {
  id: string; participant_id: string; username: string; device_type: string; os: string; detection_source: string;
  event_type: string; verified: boolean; verification_status: string; actions: string[]; created_at: string; verified_identity?: string;
};
export type Invite = { id: string; name: string; token_hint: string; require_approval: boolean; max_uses: number | null; uses: number; expires_at: string | null; revoked: boolean; state: string; created_at: string };
export type CreatedInvite = Invite & { url: string };
export type Settings = Record<"notify_host" | "warn_participant" | "restrict_video_on_capture" | "auto_remove_on_capture" | "block_rejoin_after_removal" | "watermark" | "capture_protection", boolean>;

/** Horizontal chip row — chrome, never wraps. */
export function ChipRow<T extends string>({ options, value, onChange, testPrefix }: { tone?: "default" | "studio"; options: { key: T; label: string }[]; value: T; onChange: (v: T) => void; testPrefix: string }) {
  const accent = colors.authHighlight;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ height: 56, flexGrow: 0 }} contentContainerStyle={{ gap: spacing.sm, alignItems: "center", paddingHorizontal: 2 }}>
      {options.map((o) => {
        const on = o.key === value;
        return (
          <Pressable key={o.key} testID={`${testPrefix}-${o.key}`} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => onChange(o.key)}
            style={[styles.chip, { backgroundColor: on ? "#15374C" : "#101C26", borderColor: on ? accent : colors.authMetal, opacity: on ? interaction.enabled : 0.85 }]}>
            <MetalTexture opacity={on ? 0.48 : 0.30} />
            <Text style={[styles.chipText, { color: on ? colors.authText : colors.authSoftText }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

function CaptureBadge({ p }: { p: Participant }) {
  if (p.platform === "web") return <Badge label="Detection unavailable · browser" tone="neutral" icon="eye-off" />;
  const c = p.capture;
  if (!c || (!c.screenshot && !c.recording)) return <Badge label="Detection unavailable" tone="warning" icon="eye-off" />;
  return <Badge label={`Detects ${[c.screenshot && "screenshots", c.recording && "recording"].filter(Boolean).join(" + ")}`} tone="success" icon="scan-eye" />;
}

export function ParticipantRow({ p, roomId, onDone, waiting }: { p: Participant; roomId: string; onDone: () => void; waiting?: boolean }) {
  const toast = useToast();
  const act = async (action: string) => {
    const sound: FeedbackName =
      action === "approve" ? "success"
        : action === "mute" ? "tap"
        : action === "block" || action === "remove" ? "warning"
        : "security";
    feedback(sound);
    try {
      await api(`/rooms/${roomId}/participants/${p.id}/${action}`, { body: {} });
      onDone();
    } catch (e: any) {
      toast(e.message, "error");
    }
  };
  const isHost = p.role === "host";
  return (
    <Card style={{ gap: spacing.sm, padding: spacing.md }} testID={`participant-row-${p.id}`}>
      <View style={styles.rowTop}>
        <Icon name={platformIcon(p.platform) as any} size={20} color={colors.onSurface} />
        <View style={{ flex: 1 }}>
          <Body style={{ color: colors.onSurfaceSecondary, fontSize: 15 }} numberOfLines={1}>{p.display_name}{isHost ? " · Host" : ""}</Body>
          <Label>{platformLabel(p.platform)} · {p.os}{p.model ? ` · ${p.model}` : ""}</Label>
        </View>
        {!waiting ? (
          <View style={{ flexDirection: "row", gap: spacing.sm }}>
            <Icon name={p.mic_on ? "mic" : "mic-off"} size={18} color={p.mic_on ? colors.onSurface : colors.onError} />
            <Icon name={p.camera_on ? "video" : "video-off"} size={18} color={p.camera_on ? colors.onSurface : colors.onError} />
          </View>
        ) : null}
      </View>
      <View style={styles.badges}>
        <Badge label={p.verified_identity === "account" ? "Verified account" : "Email verified"} tone="brand" icon="badge-check" />
        <CaptureBadge p={p} />
        {!waiting && p.in_call ? <Badge label="In call" tone="success" /> : null}
        {p.waiting_reason === "camera_pause_expired" ? <Badge label="Pausa de cámara agotada" tone="warning" /> : p.waiting_reason === "camera_required" ? <Badge label="Necesita cámara" tone="warning" /> : p.waiting_reason === "attention_policy" ? <Badge label="Avisos de salida · no es captura" tone="neutral" /> : null}
        {p.warnings ? <Badge label={`${p.warnings} warning${p.warnings > 1 ? "s" : ""}`} tone="warning" /> : null}
        {p.video_restricted ? <Badge label="Video restricted" tone="error" /> : null}
        {["removed", "blocked", "rejected"].includes(p.status) ? <Badge label={p.status} tone="error" /> : null}
      </View>
      {isHost ? null : waiting ? (
        <View style={styles.actions}>
          <Button testID={`approve-${p.id}`} compact label="Approve" icon="check" onPress={() => act("approve")} />
          <Button testID={`reject-${p.id}`} compact label="Reject" variant="secondary" onPress={() => act("reject")} />
          <Button testID={`block-${p.id}`} compact label="Block" variant="ghost" onPress={() => act("block")} />
        </View>
      ) : p.status === "approved" ? (
        <View style={styles.actions}>
          <Button testID={`mute-${p.id}`} compact label="Mute" icon="mic-off" variant="secondary" onPress={() => act("mute")} />
          <Button testID={`video-${p.id}`} compact label={p.video_restricted ? "Allow video" : "Restrict video"} variant="secondary" onPress={() => act(p.video_restricted ? "allow-video" : "restrict-video")} />
          <Button testID={`remove-${p.id}`} compact label="Remove" variant="danger" onPress={() => act("remove")} />
          <Button testID={`block-${p.id}`} compact label="Block" variant="ghost" onPress={() => act("block")} />
        </View>
      ) : null}
    </Card>
  );
}

export function EventRow({ e }: { e: SecEvent }) {
  const alert = e.event_type !== "recording_stopped";
  return (
    <View style={styles.event} testID={`security-event-${e.id}`}>
      <View style={[styles.dot, { backgroundColor: alert ? colors.error : colors.borderStrong }]} />
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={[styles.eventTitle, { color: alert ? colors.onError : colors.onSurface }]}>{EVENT_LABEL[e.event_type] ?? e.event_type}</Text>
        <Body style={{ color: colors.onSurfaceSecondary }}>{e.username} · {platformLabel(e.device_type)} · {e.os}</Body>
        <Label>{SOURCE_LABEL[e.detection_source] ?? e.detection_source} · {new Date(e.created_at).toLocaleTimeString()} · {timeAgo(e.created_at)}</Label>
        <Label>Participant {e.participant_id.slice(0, 8)} · {e.verified_identity === "account" ? "account" : "email-verified guest"}</Label>
        <View style={styles.badges}>
          <Badge label={e.verified ? "Verified device signal" : "Unverified"} tone={e.verified ? "success" : "warning"} icon="shield-check" />
          {e.actions.map((a) => <Badge key={a} label={ACTION_LABEL[a] ?? a} tone="warning" />)}
        </View>
      </View>
    </View>
  );
}

const USES = [{ key: "1", label: "One-time" }, { key: "5", label: "5 uses" }, { key: "25", label: "25 uses" }, { key: "0", label: "Unlimited" }] as const;
const EXPIRY = [{ key: "15m", label: "15 min" }, { key: "1h", label: "1 hour" }, { key: "1d", label: "1 day" }, { key: "1w", label: "1 week" }, { key: "custom", label: "Custom" }, { key: "never", label: "Never" }] as const;

function InviteLinkActions({ url, prefix }: { url: string; prefix: string }) {
  const es = useFxLanguage() === "es";
  const toast = useToast();
  const copy = async () => {
    try {
      await Clipboard.setStringAsync(url);
      toast(es ? "Enlace copiado" : "Link copied", "success");
    } catch {
      toast(es ? "No se pudo copiar. Selecciona el enlace." : "Could not copy. Select the link to copy it.", "error");
    }
  };
  const share = async () => {
    try {
      if (Platform.OS === "web") {
        if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
          await navigator.share({ title: "FX CALL · Private invitation", url });
        } else {
          await Clipboard.setStringAsync(url);
          toast(es ? "Enlace copiado. Pégalo en Telegram." : "Link copied. Paste it into Telegram.", "success");
        }
      } else {
        await Share.share({ message: url });
      }
    } catch (e) {
      if (e instanceof Error && e.name === "AbortError") return;
      toast(es ? "No se pudo compartir. Usa Copiar." : "Could not share. Use Copy link.", "error");
    }
  };
  return <View style={styles.linkActions}>
    <Button testID={prefix + "-copy-button"} compact label={es ? "Copiar" : "Copy link"} icon="copy" variant="secondary" style={{ flex: 1 }} onPress={copy} />
    <Button testID={prefix + "-share-button"} compact label={es ? "Compartir" : "Share"} icon="share-2" variant="secondary" style={{ flex: 1 }} onPress={share} />
  </View>;
}

export function InviteLinkDialog({ invite, onClose }: { invite: CreatedInvite; onClose: () => void }) {
  const es = useFxLanguage() === "es";
  return <MetalPanel tone="blue" compact testID="invite-created">
    <View style={styles.rowBetween}>
      <Heading size={22} style={{ flex: 1 }}>{es ? "Enlace listo" : "Link ready"}</Heading>
      <Pressable testID="invite-link-close" accessibilityRole="button" accessibilityLabel={es ? "Cerrar" : "Close"} onPress={onClose} style={styles.linkClose}>
        <Icon name="x" size={22} color="#B65B50" />
      </Pressable>
    </View>
    <Body>{es ? "Tu invitación está lista para compartir." : "Your invite is ready to share."}</Body>
    <View style={styles.created}>
      <Text selectable style={[s.body, { color: colors.onSurfaceSecondary }]} testID="invite-url-text">{invite.url}</Text>
    </View>
    <InviteLinkActions url={invite.url} prefix="invite" />
    <Body style={{ color: colors.muted, fontSize: 12 }}>{es ? "El enlace estará disponible en esta sesión. Compártelo solo con tu invitado." : "This link stays available during this session. Share it only with your guest."}</Body>
    <Button testID="invite-link-done" compact label={es ? "Listo" : "Done"} variant="ghost" onPress={onClose} />
  </MetalPanel>;
}

export function InvitePanel({ roomId, invites, onDone, onCreated, sessionLinks, onRevoked, roomKind = "private", initialExpiry = "1h", initialApproval = true }: { roomId: string; invites: Invite[]; onDone: () => void; onCreated: (invite: CreatedInvite) => void; sessionLinks: Record<string, string>; onRevoked: (id: string) => void; roomKind?: "private" | "public"; initialExpiry?: string; initialApproval?: boolean }) {
  useFxLanguage();
  const toast = useToast();
  const [name, setName] = useState("");
  const [approval, setApproval] = useState(initialApproval);
  const [uses, setUses] = useState<string>("1");
  const [expiry, setExpiry] = useState<string>(initialExpiry);
  const [hours, setHours] = useState("48");
  const [busy, setBusy] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [editMinutes, setEditMinutes] = useState("15");
  const [expiryBusy, setExpiryBusy] = useState(false);

  const saveExpiry = async (id: string) => {
    const minutes = Number(editMinutes);
    if (!Number.isInteger(minutes) || minutes < 1 || minutes > 525600) {
      toast(fxT("Introduce una duración válida en minutos."), "error");
      return;
    }
    setExpiryBusy(true);
    try {
      await api(`/rooms/${roomId}/invites/${id}/expiry`, { body: { expires_at: new Date(Date.now() + minutes * 60000).toISOString() } });
      setEditId(null);
      onDone();
      feedback("success");
      toast(fxT("Vigencia actualizada"), "success");
    } catch (e: any) {
      toast(e.message, "error");
    } finally {
      setExpiryBusy(false);
    }
  };

  const create = async () => {
    setBusy(true);
    try {
      const custom = expiry === "custom" ? new Date(Date.now() + Math.max(1, Number(hours) || 1) * 3600_000).toISOString() : undefined;
      const r = await api<CreatedInvite>(`/rooms/${roomId}/invites`, {
        body: { name: name.trim() || "Guest invitation", require_approval: approval, max_uses: uses === "0" ? null : Number(uses), expires: expiry, custom_expires_at: custom },
      });
      onCreated(r);
      setName("");
      onDone();
      feedback("success");
    } catch (e: any) {
      toast(e.message, "error");
    } finally {
      setBusy(false);
    }
  };

  const revoke = async (id: string) => {
    try {
      await api(`/rooms/${roomId}/invites/${id}/revoke`, { body: {} });
      onRevoked(id);
      feedback("warning");
      onDone();
    } catch (e: any) {
      toast(e.message, "error");
    }
  };

  return (
    <View style={{ gap: spacing.lg }}>
      <Card style={{ gap: spacing.md }} testID="invite-create-card">
        <Heading size={18}>{roomKind === "public" ? "Invitación a sala pública" : "Nueva invitación privada"}</Heading>
        <Field testID="invite-name-input" label="Invitation name" value={name} onChangeText={setName} placeholder="Legal team" maxLength={60} />
        <Label>Uses</Label>
        <ChipRow options={USES as any} value={uses} onChange={setUses} testPrefix="invite-uses" />
        <Label>Expires</Label>
        <ChipRow options={EXPIRY as any} value={expiry} onChange={setExpiry} testPrefix="invite-expiry" />
        {expiry === "custom" ? (
          <Field testID="invite-custom-hours-input" label="Expire after (hours)" value={hours} onChangeText={(t) => setHours(t.replace(/\D/g, "").slice(0, 4))} keyboardType="number-pad" />
        ) : null}
        <View style={styles.rowBetween}>
          <Body>Require host approval</Body>
          <Switch testID="invite-approval-switch" value={approval} onValueChange={setApproval} trackColor={{ true: colors.brandPrimary, false: colors.surfaceTertiary }} thumbColor={colors.onSurfaceSecondary} />
        </View>
        <Button testID="invite-create-button" label="Generate secure link" icon="link-2" loading={busy} onPress={create} />

      </Card>
      <Label>{fxT("Invitations")}</Label>
      {invites.length === 0 ? <Body style={{ color: colors.muted }}>No invitations yet.</Body> : null}
      {invites.map((i) => (
        <Card key={i.id} style={{ gap: spacing.sm, padding: spacing.md }} testID={`invite-row-${i.id}`}>
          <View style={styles.rowBetween}>
            <Body style={{ color: colors.onSurfaceSecondary, flex: 1 }} numberOfLines={1}>{i.name} · {i.token_hint}…</Body>
            <Badge label={i.state.replace("_", " ")} tone={i.state === "valid" ? "success" : "neutral"} testID={`invite-state-${i.id}`} />
          </View>
          <Label>
            {i.max_uses ? `${i.uses}/${i.max_uses} used` : `${i.uses} used · unlimited`} · {i.expires_at ? `expires ${new Date(i.expires_at).toLocaleString()}` : "never expires"} · {i.require_approval ? "approval required" : "auto-admit"}
          </Label>
          {i.state === "valid" && !i.revoked && (!i.expires_at || new Date(i.expires_at).getTime() > Date.now()) && sessionLinks[i.id] ? <View style={styles.created}>
            <Text selectable testID={`invite-link-${i.id}`} style={[s.body, { color: colors.onSurfaceSecondary }]}>{sessionLinks[i.id]}</Text>
            <InviteLinkActions url={sessionLinks[i.id]} prefix={`invite-row-${i.id}`} />
          </View> : null}
          {!i.revoked ? <Button testID={`invite-edit-${i.id}`} compact label={fxT("Editar vigencia")} variant="secondary" icon="clock" onPress={() => { setEditId(i.id); setEditMinutes("15"); }} /> : null}
          {!i.revoked && editId === i.id ? (
            <View style={{ gap: spacing.sm }}>
              <ChipRow options={[{ key: "5", label: "5 min" }, { key: "15", label: "15 min" }, { key: "60", label: fxT("1 hora") }]} value={editMinutes} onChange={setEditMinutes} testPrefix="invite-edit-expiry" tone="studio" />
              <Field testID={`invite-minutes-${i.id}`} label={fxT("Expira en (minutos)")} value={editMinutes} onChangeText={(t) => setEditMinutes(t.replace(/\D/g, "").slice(0, 6))} keyboardType="number-pad" />
              <Button testID={`invite-save-expiry-${i.id}`} label={fxT("Guardar vigencia")} loading={expiryBusy} onPress={() => saveExpiry(i.id)} />
              <Button testID={`invite-cancel-expiry-${i.id}`} compact label={fxT("Cancelar")} variant="ghost" onPress={() => setEditId(null)} />
            </View>
          ) : null}
          {!i.revoked ? <Button testID={`invite-revoke-${i.id}`} compact label="Revoke" variant="ghost" icon="ban" onPress={() => revoke(i.id)} /> : null}
        </Card>
      ))}
    </View>
  );
}

const SETTING_ROWS: { key: keyof Settings; title: string; desc: string }[] = [
  { key: "notify_host", title: "Immediate security notifications", desc: "Alert you the moment a device reports a capture event." },
  { key: "warn_participant", title: "Participant warnings", desc: "Show the participant a privacy warning after their device reports a capture." },
  { key: "restrict_video_on_capture", title: "Restrict video access", desc: "Stop the participant receiving others' audio/video after a verified capture." },
  { key: "auto_remove_on_capture", title: "Automatic removal", desc: "Remove a participant after a verified, device-reported screenshot or recording. Never applied when detection is unavailable." },
  { key: "block_rejoin_after_removal", title: "Rejoining restrictions", desc: "Removed participants cannot rejoin this meeting." },
  { key: "watermark", title: "Dynamic watermarks", desc: "Overlay each participant's name, ID and time on their video view." },
];

export function SettingsPanel({ roomId, settings, onDone, roomKind = "private" }: { roomId: string; settings: Settings; onDone: () => void; roomKind?: "private" | "public" }) {
  const toast = useToast();
  const [local, setLocal] = useState(settings);
  const toggle = async (key: keyof Settings, v: boolean) => {
    const next = { ...local, [key]: v, capture_protection: true };
    setLocal(next);
    try {
      await api(`/rooms/${roomId}/settings`, { method: "PATCH", body: next });
      feedback("tap");
      onDone();
    } catch (e: any) {
      setLocal(local);
      toast(e.message, "error");
    }
  };
  return (
    <Card style={{ gap: spacing.md }} testID="settings-panel">
      <Heading size={18}>Privacy protection</Heading>
      <Body>{roomKind === "private" ? "Sala privada · máximo 25 personas incluido el anfitrión. Cámara obligatoria para invitados; pausa de hasta 3 minutos por vez. El anfitrión queda exento." : "Reunión pública por enlace · máximo 25 personas. Cada participante controla a quién muestra su cámara. No se emite fuera de la sala."}</Body>
      <Label>Room rules are enforced by the FX CALL server. Capture blocking depends on the device OS.</Label>
      <View style={styles.settingRow} testID="capture-policy-fixed">
        <View style={{ flex: 1, gap: 2 }}>
          <Body>Screen sharing is disabled</Body>
          <Label style={{ textTransform: "none", letterSpacing: 0 }}>Screenshot and recording protection is always requested on native devices. Browsers cannot reliably block or detect system captures. External cameras cannot be prevented.</Label>
        </View>
        <Badge label="Required" icon="lock" tone="brand" />
      </View>
      {SETTING_ROWS.map((r) => (
        <View key={r.key} style={styles.settingRow}>
          <View style={{ flex: 1, gap: 2 }}>
            <Body style={{ color: colors.onSurfaceSecondary }}>{r.title}</Body>
            <Label style={{ textTransform: "none", letterSpacing: 0 }}>{r.desc}</Label>
          </View>
          <Switch testID={`setting-${r.key}`} value={local[r.key]} onValueChange={(v) => toggle(r.key, v)} trackColor={{ true: colors.brandPrimary, false: colors.surfaceTertiary }} thumbColor={colors.onSurfaceSecondary} />
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  chip: { height: 36, paddingHorizontal: spacing.lg, borderRadius: 6, alignItems: "center", justifyContent: "center", borderWidth: 1, flexShrink: 0 },
  chipText: { fontFamily: fonts.display, fontSize: 13, letterSpacing: 0.6 },
  rowTop: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  rowBetween: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.md },
  badges: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  event: { flexDirection: "row", gap: spacing.md, paddingVertical: spacing.md, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.divider },
  dot: { width: 10, height: 10, borderRadius: 5, marginTop: 6 },
  eventTitle: { fontFamily: fonts.display, fontSize: 18, letterSpacing: 1.5 },
  created: { gap: spacing.sm, padding: spacing.md, borderRadius: 6, borderWidth: 1, borderColor: "#365363", backgroundColor: "rgba(2,12,20,0.35)" },
  linkActions: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  linkClose: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  settingRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.sm, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.divider },
});
