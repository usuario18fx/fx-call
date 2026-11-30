import { useQuery } from "@tanstack/react-query";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useRef, useState } from "react";
import { Modal, Platform, StyleSheet, View } from "react-native";

import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { api } from "@/src/api";
import { useAuth, type User } from "@/src/auth";
import { CrownField, CrownSubmit, MetalPanel } from "@/src/components/CrownAuthShell";
import { ChipRow } from "@/src/components/host-panels";
import { useRoomNavigation } from "@/src/components/RoomNavigation";
import { loginDestination } from "@/src/authNavigation";
import { validUsername } from "@/src/authIdentity";
import { Screen } from "@/src/components/Screen";
import { Badge, Body, Button, Divider, ErrorText, Field, Heading, Icon, Label, Switch, useToast } from "@/src/components/ui";
import { feedback, useFeedbackPrefs } from "@/src/feedback";
import { deviceInfo } from "@/src/device";
import { platformLabel, timeAgo } from "@/src/privacy/labels";
import { getCaptureCapabilities } from "@/src/privacy/shield";
import { colors, spacing } from "@/src/theme";

type Session = { id: string; platform: string; os: string; device_name: string; created_at: string; last_used_at: string; current: boolean };

export default function Account() {
  const { user, setUser, refreshUser, logout } = useAuth();
  const router = useRouter();
  const params = useLocalSearchParams<{ welcome?: string; next?: string }>();
  const { setMode } = useRoomNavigation();
  const [section, setSection] = useState<"profile" | "preferences" | "security" | "sessions" | "privacy">("profile");
  const [welcome, setWelcome] = useState(params.welcome === "1" || user?.profile_completed === false);
  const [username, setUsername] = useState(user?.username || "");
  const [bio, setBio] = useState(user?.bio || "");
  const [confirmProfile, setConfirmProfile] = useState(false);
  const [profilePassword, setProfilePassword] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const profileLock = useRef(false);
  const toast = useToast();
  const [name, setName] = useState(user?.display_name ?? "");
  const [setup, setSetup] = useState<{ secret: string; qr_png_base64: string } | null>(null);
  const [code, setCode] = useState("");
  const [disablePw, setDisablePw] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const sessions = useQuery({ queryKey: ["sessions", user?.id], queryFn: () => api<Session[]>("/auth/sessions"), enabled: !!user });
  const { prefs, ready: feedbackReady, save: saveFeedbackPrefs } = useFeedbackPrefs();
  const [savingFeedback, setSavingFeedback] = useState(false);
  const updateFeedback = async (key: "sound" | "haptic", value: boolean) => {
    setSavingFeedback(true);
    try {
      await saveFeedbackPrefs({ ...prefs, [key]: value });
      feedback(value ? "toggleOn" : "toggleOff");
    } catch (error) {
      toast(error instanceof Error ? error.message : "Could not save settings", "error");
    } finally {
      setSavingFeedback(false);
    }
  };
  const caps = getCaptureCapabilities();
  const dev = deviceInfo();

  const run = async (fn: () => Promise<void>) => {
    setErr(null);
    try {
      await fn();
    } catch (e: any) {
      setErr(e.message);
    }
  };

  const saveProfile = async () => {
    if (profileLock.current) return;
    setProfileError(null);
    if (!name.trim()) return setProfileError("Escribe tu nombre para mostrar.");
    if (!validUsername(username)) return setProfileError("Username: 3–24 letras, números o guion bajo. También puedes dejarlo vacío.");
    if (!profilePassword) return setProfileError("Introduce tu contraseña para guardar los cambios.");
    profileLock.current = true; setSavingProfile(true);
    try {
      const updated = await api<User>("/auth/me", { method: "PATCH", body: { display_name: name.trim(), username: username.trim() || null, bio, current_password: profilePassword } });
      setUser(updated); setUsername(updated.username || ""); setBio(updated.bio || ""); setProfilePassword(""); setConfirmProfile(false); setWelcome(false);
      toast("Perfil guardado. Contraseña confirmada.", "success");
    } catch (e: any) {
      setProfileError(e.message || "No se pudo guardar el perfil.");
      setProfilePassword("");
    } finally { profileLock.current = false; setSavingProfile(false); }
  };

  const signOut = async (all: boolean) => {
    await logout(all);
    router.replace("/auth/login");
  };

  return (
    <Screen title="ACCOUNT" testID="account-screen" maxWidth={760}>
      <Body style={{ color: colors.muted }}>Tu perfil, tus preferencias y tu seguridad, en un solo lugar.</Body>
      <ChipRow options={[{ key: "profile", label: "Perfil" }, { key: "preferences", label: "Preferencias" }, { key: "security", label: "Seguridad" }, { key: "sessions", label: "Dispositivos" }, { key: "privacy", label: "Privacidad" }]} value={section} onChange={setSection} testPrefix="account-section" tone="studio" />
      {section === "profile" ? <>
        <MetalPanel testID="profile-panel">
          <Heading size={22}>Mi perfil</Heading>
          <Badge label={user?.profile_completed ? "Perfil confirmado" : "Completa tu información"} tone="neutral" />
          <CrownField testID="profile-name-input" label="Nombre para mostrar" value={name} onChangeText={setName} maxLength={60} />
          <CrownField testID="profile-username-input" label="Username · opcional" value={username} onChangeText={setUsername} autoCapitalize="none" autoCorrect={false} maxLength={24} />
          <CrownField testID="profile-email-input" label="Email verificado" value={user?.email || ""} editable={false} />
          <Body style={{ color: colors.muted, fontSize: 12 }}>El email es tu vía de recuperación. No se cambia desde este formulario.</Body>
          <CrownField testID="profile-bio-input" label="Sobre ti · opcional" value={bio} onChangeText={setBio} multiline maxLength={240} />
          <Button testID="profile-save-button" label="Guardar cambios" variant="secondary" icon="shield-check" onPress={() => { setProfileError(null); setProfilePassword(""); setConfirmProfile(true); }} />
          <Body style={{ color: colors.muted, fontSize: 12 }}>Te pediremos tu contraseña antes de guardar. Nunca se guarda dentro de tu perfil.</Body>
        </MetalPanel>
        <MetalPanel compact tone="teal" testID="profile-albums-status">
          <Heading size={18}>Mis álbumes</Heading>
          <Body>El espacio Multimedia está en preparación. Aún no puedes subir ni compartir álbumes desde aquí.</Body>
          <Button testID="profile-open-multimedia" label="Ver espacio Multimedia" variant="secondary" icon="images" onPress={() => { setMode("multimedia"); router.navigate("/(tabs)/room"); }} />
        </MetalPanel>
        {params.next ? <Button testID="profile-continue-invitation" label="Continuar a mi invitación" variant="secondary" icon="link" onPress={() => router.push(loginDestination(params.next) as any)} /> : null}
      </> : null}

      {section === "preferences" ? <>
      <MetalPanel testID="feedback-settings-card">
        <Heading size={18}>Preferencias · sonido y vibración</Heading>
        <Label>Guardado en este dispositivo · llamadas, chat y administración</Label>
        <View style={styles.rowBetween}>
          <Body>Efectos de sonido</Body>
          <Switch testID="settings-sound-switch" accessibilityLabel="Efectos de sonido" value={prefs.sound}
            disabled={!feedbackReady || savingFeedback} onValueChange={(v) => { void updateFeedback("sound", v); }}
            trackColor={{ true: colors.brandPrimary, false: colors.surfaceTertiary }} thumbColor={colors.onSurfaceSecondary} />
        </View>
        <View style={styles.rowBetween}>
          <Body>Vibración</Body>
          <Switch testID="settings-haptic-switch" accessibilityLabel="Vibración" value={prefs.haptic}
            disabled={!feedbackReady || savingFeedback} onValueChange={(v) => { void updateFeedback("haptic", v); }}
            trackColor={{ true: colors.brandPrimary, false: colors.surfaceTertiary }} thumbColor={colors.onSurfaceSecondary} />
        </View>
        <Label>La vibración depende del dispositivo y del navegador.</Label>
      </MetalPanel>

      </> : null}

      {section === "security" ? <>
      <MetalPanel testID="twofa-card">
        <View style={styles.rowBetween}>
          <Heading size={18}>Acceso en dos pasos</Heading>
          <Badge testID="twofa-status" label={user?.totp_enabled ? "Activado" : "Desactivado"} tone={user?.totp_enabled ? "success" : "neutral"} />
        </View>
        <Body style={{ color: colors.muted }}>Protege tu acceso con un código de tu aplicación de autenticación.</Body>
        {!user?.totp_enabled && !setup ? (
          <Button testID="twofa-setup-button" compact label="Configurar" icon="key-round" onPress={() => run(async () => setSetup(await api("/auth/2fa/setup", { body: {} })))} />
        ) : null}
        {setup ? (
          <View style={{ gap: spacing.md }}>
            <Image testID="twofa-qr" source={{ uri: `data:image/png;base64,${setup.qr_png_base64}` }} style={styles.qr} contentFit="contain" />
            <Label>O introduce esta clave</Label>
            <Body testID="twofa-secret" style={{ letterSpacing: 2, color: colors.onSurfaceSecondary }} selectable>{setup.secret}</Body>
            <Field testID="twofa-code-input" label="Código de 6 dígitos" value={code} onChangeText={(t) => setCode(t.replace(/\D/g, "").slice(0, 6))} keyboardType="number-pad" />
            <Button testID="twofa-confirm-button" compact label="Activar" onPress={() => run(async () => {
              await api("/auth/2fa/confirm", { body: { code } });
              setSetup(null);
              setCode("");
              await refreshUser();
              toast("Verificación en dos pasos activada", "success");
            })} />
          </View>
        ) : null}
        {user?.totp_enabled ? (
          <View style={{ gap: spacing.md }}>
            <Field testID="twofa-disable-password-input" label="Contraseña" value={disablePw} onChangeText={setDisablePw} secureTextEntry />
            <Field testID="twofa-disable-code-input" label="Código de autenticación" value={code} onChangeText={(t) => setCode(t.replace(/\D/g, "").slice(0, 6))} keyboardType="number-pad" />
            <Button testID="twofa-disable-button" compact variant="ghost" label="Desactivar" onPress={() => run(async () => {
              await api("/auth/2fa/disable", { body: { password: disablePw, code } });
              setDisablePw("");
              setCode("");
              await refreshUser();
              toast("Verificación en dos pasos desactivada", "info");
            })} />
          </View>
        ) : null}
        <ErrorText testID="account-error">{err}</ErrorText>
      </MetalPanel>

      </> : null}

      {section === "sessions" ? <>
      <MetalPanel testID="sessions-card">
        <Heading size={18}>Dispositivos y sesiones</Heading>
        {sessions.isLoading ? <Body>Cargando dispositivos…</Body> : sessions.isError ? <>
          <Body>No se pudieron cargar tus sesiones.</Body>
          <Button testID="sessions-retry" label="Reintentar" variant="secondary" onPress={() => { void sessions.refetch(); }} />
        </> : (sessions.data ?? []).map((s) => (
          <View key={s.id} style={styles.session} testID={`session-row-${s.id}`}>
            <Icon name={s.platform === "web" ? "monitor" : "smartphone"} size={20} color={colors.onSurface} />
            <View style={{ flex: 1 }}>
              <Body style={{ color: colors.onSurfaceSecondary }}>{s.device_name || platformLabel(s.platform)} · {s.os}</Body>
              <Label>Acceso {timeAgo(s.created_at)}</Label>
            </View>
            {s.current ? <Badge label="Este dispositivo" tone="brand" /> : (
              <Button testID={`revoke-session-${s.id}`} compact variant="ghost" label="Cerrar sesión" onPress={() => run(async () => {
                await api(`/auth/sessions/${s.id}`, { method: "DELETE" });
                sessions.refetch();
              })} />
            )}
          </View>
        ))}
        <Divider />
        <Button testID="logout-button" label="Cerrar sesión" variant="secondary" icon="log-out" onPress={() => signOut(false)} />
        <Button testID="logout-all-button" label="Cerrar todas las sesiones" variant="danger" icon="shield-off" onPress={() => signOut(true)} />
      </MetalPanel>

      </> : null}

      {section === "privacy" ? <>
      <MetalPanel testID="capability-report-card">
        <Heading size={18}>Escudo de privacidad · este dispositivo</Heading>
        <Label>{dev.os} · {dev.model}</Label>
        <CapRow label="Detección de capturas" on={caps.screenshot} />
        <CapRow label="Detección de grabación o duplicación" on={caps.recording} />
        <CapRow label="Compartir pantalla" on={false} offText="Desactivado en toda la app" />
        <Body style={{ color: colors.muted }}>La app nativa solicita protección contra capturas y grabaciones. El bloqueo depende del sistema operativo; detectar no significa impedir.</Body>
        <Body style={{ color: colors.muted }}>{caps.note || `Engine: ${caps.engine}`}</Body>
        <Body style={{ color: colors.muted }}>
          Ninguna app puede detectar una cámara externa que esté filmando la pantalla.
          {Platform.OS === "web" ? " En web no existe una señal fiable para detectar capturas o grabaciones." : ""}
        </Body>
      </MetalPanel>
      </> : null}
      <Modal visible={welcome} transparent animationType="fade" onRequestClose={() => setWelcome(false)}>
        <View style={styles.overlay}><KeyboardAwareScrollView bottomOffset={28} contentContainerStyle={styles.modalScroll} keyboardShouldPersistTaps="handled"><View style={styles.modalPanel}>
          <MetalPanel testID="welcome-panel">
            <Heading size={24}>Bienvenido a FX CALL</Heading>
            <Body>Tu espacio para conectar con calma y mantener el control.</Body>
            <Heading size={16}>ROOM · Conecta</Heading><Body>Prepara tu videollamada 1 a 1. Mantén ROOM pulsado para abrir Pública o Multimedia.</Body>
            <Heading size={16}>MEETING · Organiza</Heading><Body>Consulta tus salas y solicitudes. Usa ☰ para crear, unirte y administrar.</Body>
            <Heading size={16}>ACCOUNT · Personaliza</Heading><Body>Completa tu perfil y ajusta seguridad, preferencias y dispositivos. Los álbumes llegarán cuando la biblioteca esté disponible.</Body>
            <CrownSubmit testID="welcome-complete-profile" busy={false} label="Completar mi perfil" icon="circle-user-round" onPress={() => { setWelcome(false); setSection("profile"); }} />
          </MetalPanel>
        </View></KeyboardAwareScrollView></View>
      </Modal>
      <Modal visible={confirmProfile} transparent animationType="fade" onRequestClose={() => { if (!savingProfile) { setConfirmProfile(false); setProfilePassword(""); } }}>
        <View style={styles.overlay}><KeyboardAwareScrollView bottomOffset={28} contentContainerStyle={styles.modalScroll} keyboardShouldPersistTaps="handled"><View style={styles.modalPanel}>
          <MetalPanel testID="profile-confirm-modal">
            <Heading size={22}>Confirma tu contraseña</Heading>
            <Body>Es la misma que elegiste para tu cuenta. Solo se usa para autorizar estos cambios.</Body>
            <CrownField testID="profile-confirm-password" label="Contraseña actual" value={profilePassword} onChangeText={setProfilePassword} secureTextEntry autoComplete="current-password" textContentType="password" editable={!savingProfile} onSubmitEditing={() => { void saveProfile(); }} />
            {profileError ? <ErrorText testID="profile-save-error">{profileError}</ErrorText> : null}
            <CrownSubmit testID="profile-confirm-save" label="Confirmar y guardar" busyLabel="Guardando…" busy={savingProfile} icon="shield-check" onPress={saveProfile} />
            <Button testID="profile-cancel-save" label="Cancelar" variant="ghost" disabled={savingProfile} onPress={() => { setConfirmProfile(false); setProfilePassword(""); }} />
          </MetalPanel>
        </View></KeyboardAwareScrollView></View>
      </Modal>
    </Screen>
  );
}

function CapRow({ label, on, offText = "No disponible" }: { label: string; on: boolean; offText?: string }) {
  return (
    <View style={styles.rowBetween}>
      <Body>{label}</Body>
      <Badge label={on ? "Disponible" : offText} tone={on ? "success" : "neutral"} />
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: colors.scrim },
  modalScroll: { flexGrow: 1, justifyContent: "center", padding: spacing.lg },
  modalPanel: { width: "100%", maxWidth: 500, alignSelf: "center" },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing.md },
  qr: { width: 200, height: 200, alignSelf: "center", backgroundColor: "#FFFFFF", borderRadius: 8 },
  session: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.sm },
});
