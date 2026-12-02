import { fxT, useFxLanguage } from '@/src/fxLanguage';
import { FxLanguageSettings } from '@/src/components/FxLanguageSettings';
import { useQuery } from "@tanstack/react-query";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import { Alert, Modal, Platform, Pressable, StyleSheet, View, useWindowDimensions } from "react-native";

import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { api } from "@/src/api";
import { useAuth, type User, type PrivateProfileInfo } from "@/src/auth";
import { FxProfileInfo, emptyPrivateInfo } from "@/src/components/FxProfileInfo";
import { CrownField, CrownSubmit, MetalPanel } from "@/src/components/CrownAuthShell";
import { useRoomNavigation } from "@/src/components/RoomNavigation";
import { loginDestination } from "@/src/authNavigation";
import { validUsername } from "@/src/authIdentity";
import { Screen, FxHeaderAction } from "@/src/components/Screen";
import { Badge, Body, Button, Divider, ErrorText, Field, Heading, Icon, Label, MetalTexture, Switch, useToast } from "@/src/components/ui";
import { feedback, useFeedbackPrefs } from "@/src/feedback";
import { deviceInfo } from "@/src/device";
import { platformLabel, timeAgo } from "@/src/privacy/labels";
import { getCaptureCapabilities } from "@/src/privacy/shield";
import { colors, spacing } from "@/src/theme";

type Session = { id: string; platform: string; os: string; device_name: string; created_at: string; last_used_at: string; current: boolean };

// fx-account-organized-v3
export default function Account() {
  const language = useFxLanguage();
  const { user, setUser, refreshUser, logout } = useAuth();
  const router = useRouter();
  const params = useLocalSearchParams<{ welcome?: string; next?: string }>();
  const { setMode } = useRoomNavigation();
  const { width } = useWindowDimensions();
  const narrowHeader = width < 440;
  const inlineAccountNav = width >= 680;
  const [photo, setPhoto] = useState<string | null>(user?.profile_photo ?? null);
  const [photoChanged, setPhotoChanged] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  useEffect(() => {
    setPhoto(user?.profile_photo ?? null);
    setPhotoChanged(false);
  }, [user?.id, user?.profile_photo]);
  const selectProfilePhoto = () => {
    if (Platform.OS !== "web" || typeof document === "undefined") return;
    const picker = document.createElement("input");
    picker.type = "file";
    picker.accept = "image/jpeg,image/png,image/webp";
    picker.onchange = async () => {
      const file = picker.files?.[0];
      if (!file) return;
      if (file.size > 10 * 1024 * 1024 || !["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        toast(fxT("Elige una imagen JPG, PNG o WEBP de hasta 10 MB."), "error");
        return;
      }
      setPhotoBusy(true);
      let bitmap: ImageBitmap | undefined;
      try {
        bitmap = await createImageBitmap(file);
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = 320;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Canvas unavailable");
        const side = Math.min(bitmap.width, bitmap.height);
        ctx.fillStyle = "#081722";
        ctx.fillRect(0, 0, 320, 320);
        ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, 320, 320);
        setPhoto(canvas.toDataURL("image/jpeg", 0.85));
        setPhotoChanged(true);
      } catch {
        toast(fxT("No se pudo abrir la imagen."), "error");
      } finally { bitmap?.close(); setPhotoBusy(false); }
    };
    picker.click();
  };
  const [section, setSection] = useState<"profile" | "preferences" | "security" | "sessions" | "privacy">("profile");
  const [welcome, setWelcome] = useState(params.welcome === "1" || user?.profile_completed === false);
  const [username, setUsername] = useState(user?.username || "");
  const [bio, setBio] = useState(user?.bio || "");
  const [privateInfo, setPrivateInfo] = useState<PrivateProfileInfo>(() => user?.private_info ?? emptyPrivateInfo());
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
    if (!profilePassword) return setProfileError(fxT("Introduce tu contraseña para guardar los cambios."));
    profileLock.current = true; setSavingProfile(true);
    try {
      const updated = await api<User>("/auth/me", { method: "PATCH", body: { display_name: name.trim(), username: username.trim() || null, bio, private_info: privateInfo, ...(photoChanged ? { profile_photo: photo } : {}), current_password: profilePassword } });
      setUser(updated); setUsername(updated.username || ""); setBio(updated.bio || ""); setPrivateInfo(updated.private_info ?? emptyPrivateInfo()); setProfilePassword(""); setConfirmProfile(false); setWelcome(false);
      if (photoChanged && !Object.prototype.hasOwnProperty.call(updated, "profile_photo")) {
        toast(fxT("Datos guardados. Falta actualizar el servidor para guardar la foto."), "error");
        return;
      }
      setPhoto(updated.profile_photo ?? null); setPhotoChanged(false);
      toast(fxT("Perfil guardado. Contraseña confirmada."), "success");
    } catch (e: any) {
      setProfileError(e.message || "No se pudo guardar el perfil.");
      setProfilePassword("");
    } finally { profileLock.current = false; setSavingProfile(false); }
  };

  const confirmSessionExit = (all: boolean, action: () => void) => {
    const message = all ? "Sign out of all devices?" : "Sign out of this device?";
    if (Platform.OS === "web" && typeof window !== "undefined") {
      if (window.confirm(message)) action();
      return;
    }
    Alert.alert("Sign out", message, [
      { text: "Cancel", style: "cancel" },
      { text: "Sign out", style: "destructive", onPress: action },
    ]);
  };

  const signOut = async (all: boolean) => {
    await logout(all);
    router.replace("/auth/login");
  };

  return (
    <Screen testID="account-screen" maxWidth={760} bottomPad={96} inlineHeaderNavigation
      title="ACCOUNT"
      subtitle={language === "es" ? "Tu perfil, preferencias y seguridad." : "Your profile, preferences & security."}
      right={<FxHeaderAction testID="account-sign-out" label={fxT("Cerrar sesión")} icon="log-out" danger onPress={() => confirmSessionExit(false, () => { void run(() => signOut(false)); })} />}
      headerBottom={
        <View style={[styles.accountNavigation, inlineAccountNav && styles.accountNavigationInline]}>
          {([
            { key: "profile", label: "Perfil", icon: "user" },
            { key: "preferences", label: "Preferencias", icon: "settings" },
            { key: "security", label: "Seguridad", icon: "key" },
            { key: "sessions", label: "Dispositivos", icon: "monitor" },
            { key: "privacy", label: "Privacidad", icon: "shield" },
          ] as const).map(tab => {
            const active = section === tab.key;
            return (
              <Pressable
                key={tab.key}
                testID={`account-section-${tab.key}`}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                accessibilityLabel={fxT(tab.label)}
                onPress={() => setSection(tab.key)}
                style={({ pressed }) => [styles.accountNavItem, active && styles.accountNavActive, pressed && { opacity: 0.7 }]}
              >
                <MetalTexture opacity={active ? 0.48 : 0.24} />
                <Icon name={tab.icon} size={narrowHeader ? 17 : 19} color={active ? "#B8DAEA" : "#7995A5"} />
                <Heading size={narrowHeader ? 11 : 14} style={[styles.accountNavLabel, active && styles.accountNavLabelActive]}>{fxT(tab.label)}</Heading>
                <View style={[styles.accountNavIndicator, active && styles.accountNavIndicatorActive]} />
              </Pressable>
            );
          })}
        </View>
      }
    >
      {section === "profile" ? <>
        <MetalPanel testID="profile-panel">
          <Heading size={25} style={{
      alignSelf: "center",
      textAlign: "center",
      color: "#8FAFC3",
      letterSpacing: 3,
      textShadowColor: "#02080D",
      textShadowOffset: { width: 0, height: 2 },
      textShadowRadius: 1,
      marginBottom: 8,
    }}>{fxT("Mi perfil")}</Heading>
          <View style={styles.profileLayout}>
            <View style={styles.profileTopRow}>
              <View style={styles.profilePhotoBlock}>
                <View style={styles.profileAvatar}>
                  {photo ? <Image source={{ uri: photo }} style={{ width: "100%", height: "100%" }} contentFit="cover" /> : <Icon name="user" size={30} color={colors.authHighlight} />}
                </View>
                {Platform.OS === "web" ? (
                  <Pressable testID="profile-photo-select" accessibilityRole="button" accessibilityLabel={fxT(photo ? "Cambiar foto" : "Agregar foto")} disabled={photoBusy} onPress={selectProfilePhoto} style={styles.profilePhotoAction}>
                    <Icon name="camera" size={16} color={colors.authHighlight} />
                  </Pressable>
                ) : null}
              </View>
              <View style={styles.profileFields}>
                <Badge label={user?.profile_completed ? fxT("Perfil confirmado") : fxT("Completa tu información")} tone="neutral" />
          <CrownField testID="profile-name-input" label={fxT("Nombre para mostrar")} value={name} onChangeText={setName} maxLength={60} />
          <CrownField testID="profile-username-input" label={fxT("Username · opcional")} value={username} onChangeText={setUsername} autoCapitalize="none" autoCorrect={false} maxLength={24} />
              </View>
            </View>
            <View style={styles.profilePhotoMeta}>
              <Label color={colors.authMuted}>{fxT("Foto privada")}</Label>
              {Platform.OS !== "web" ? <Label>{fxT("Edita la foto desde la versión web")}</Label> : null}
              {photo && Platform.OS === "web" ? <Pressable testID="profile-photo-remove" accessibilityRole="button" onPress={() => { setPhoto(null); setPhotoChanged(true); }} style={{ padding: 6 }}><Label>{fxT("Quitar foto")}</Label></Pressable> : null}
            </View>
            <View style={styles.profileDetails}>
          <CrownField testID="profile-email-input" label={fxT("Email verificado")} value={user?.email || ""} editable={false} />
          <Body style={{ color: colors.muted, fontSize: 12 }}>{fxT("El email es tu vía de recuperación. No se cambia desde este formulario.")}</Body>
          <CrownField testID="profile-bio-input" label={fxT("Sobre ti · opcional")} value={bio} onChangeText={setBio} multiline maxLength={240} />
            </View>
            <FxProfileInfo value={privateInfo} onChange={setPrivateInfo} />
          </View>
          <Button testID="profile-save-button" label={fxT("Guardar cambios")} variant="secondary" icon="shield-check" onPress={() => { setProfileError(null); setProfilePassword(""); setConfirmProfile(true); }} />
          <Body style={{ color: colors.muted, fontSize: 12 }}>{fxT("Te pediremos tu contraseña antes de guardar. Nunca se guarda dentro de tu perfil.")}</Body>
        </MetalPanel>
        <MetalPanel compact tone="teal" testID="profile-albums-status">
          <Heading size={18}>{fxT("Mis álbumes")}</Heading>
          <Body>{fxT("El espacio Multimedia está en preparación. Aún no puedes subir ni compartir álbumes desde aquí.")}</Body>
          <Button testID="profile-open-multimedia" label={fxT("Ver espacio Multimedia")} variant="secondary" icon="images" onPress={() => { setMode("multimedia"); router.navigate("/(tabs)/room"); }} />
        </MetalPanel>
        {params.next ? <Button testID="profile-continue-invitation" label={fxT("Continuar a mi invitación")} variant="secondary" icon="link" onPress={() => router.push(loginDestination(params.next) as any)} /> : null}
      </> : null}

      {section === "preferences" ? <>
      
      <MetalPanel testID="feedback-settings-card">
        <FxLanguageSettings />
        <View style={{
          height: 1,
          backgroundColor: colors.authMetal,
          marginVertical: 12
        }} />

        <Heading size={18}>{fxT("Preferencias · sonido y vibración")}</Heading>
        <Label>{fxT("Guardado en este dispositivo · llamadas, chat y administración")}</Label>
        <View style={styles.compactPreferenceRow}>
          <Body>{fxT("Efectos de sonido")}</Body>
          <Switch testID="settings-sound-switch" accessibilityLabel={fxT("Efectos de sonido")} value={prefs.sound}
            disabled={!feedbackReady || savingFeedback} onValueChange={(v) => { void updateFeedback("sound", v); }}
            trackColor={{ true: colors.brandPrimary, false: colors.surfaceTertiary }} thumbColor={colors.onSurfaceSecondary} />
        </View>
        <View style={styles.compactPreferenceRow}>
          <Body>{fxT("Vibración")}</Body>
          <Switch testID="settings-haptic-switch" accessibilityLabel={fxT("Vibración")} value={prefs.haptic}
            disabled={!feedbackReady || savingFeedback} onValueChange={(v) => { void updateFeedback("haptic", v); }}
            trackColor={{ true: colors.brandPrimary, false: colors.surfaceTertiary }} thumbColor={colors.onSurfaceSecondary} />
        </View>
        <Label>{fxT("La vibración depende del dispositivo y del navegador.")}</Label>
      </MetalPanel>

      </> : null}

      {section === "security" ? <>
      <MetalPanel testID="twofa-card">
        <View style={styles.rowBetween}>
          <Heading size={18}>{fxT("Acceso en dos pasos")}</Heading>
          <Badge testID="twofa-status" label={user?.totp_enabled ? fxT("Activado") : fxT("Desactivado")} tone={user?.totp_enabled ? "success" : "neutral"} />
        </View>
        <Body style={{ color: colors.muted }}>{fxT("Protege tu acceso con un código de tu aplicación de autenticación.")}</Body>
        {!user?.totp_enabled && !setup ? (
          <Button testID="twofa-setup-button" compact label={fxT("Configurar")} icon="key-round" onPress={() => run(async () => setSetup(await api("/auth/2fa/setup", { body: {} })))} />
        ) : null}
        {setup ? (
          <View style={{ gap: spacing.md }}>
            <Image testID="twofa-qr" source={{ uri: `data:image/png;base64,${setup.qr_png_base64}` }} style={styles.qr} contentFit="contain" />
            <Label>{fxT("O introduce esta clave")}</Label>
            <Body testID="twofa-secret" style={{ letterSpacing: 2, color: colors.onSurfaceSecondary }} selectable>{setup.secret}</Body>
            <Field testID="twofa-code-input" label={fxT("Código de 6 dígitos")} value={code} onChangeText={(t) => setCode(t.replace(/\D/g, "").slice(0, 6))} keyboardType="number-pad" />
            <Button testID="twofa-confirm-button" compact label={fxT("Activar")} onPress={() => run(async () => {
              await api("/auth/2fa/confirm", { body: { code } });
              setSetup(null);
              setCode("");
              await refreshUser();
              toast(fxT("Verificación en dos pasos activada"), "success");
            })} />
          </View>
        ) : null}
        {user?.totp_enabled ? (
          <View style={{ gap: spacing.md }}>
            <Field testID="twofa-disable-password-input" label={fxT("Contraseña")} value={disablePw} onChangeText={setDisablePw} secureTextEntry />
            <Field testID="twofa-disable-code-input" label={fxT("Código de autenticación")} value={code} onChangeText={(t) => setCode(t.replace(/\D/g, "").slice(0, 6))} keyboardType="number-pad" />
            <Button testID="twofa-disable-button" compact variant="ghost" label={fxT("Desactivar")} onPress={() => run(async () => {
              await api("/auth/2fa/disable", { body: { password: disablePw, code } });
              setDisablePw("");
              setCode("");
              await refreshUser();
              toast(fxT("Verificación en dos pasos desactivada"), "info");
            })} />
          </View>
        ) : null}
        <ErrorText testID="account-error">{err}</ErrorText>
      </MetalPanel>

      </> : null}

      {section === "sessions" ? <>
      <MetalPanel testID="sessions-card">
        <View style={styles.fxSectionHeading}>
          <Icon name="monitor" size={24} color={colors.authHighlight} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Heading size={19}>Devices &amp; sessions</Heading>
            <Label color={colors.authMuted}>{sessions.data ? `${sessions.data.length} sessions` : "Session activity"}</Label>
          </View>
          <Pressable testID="sessions-refresh" accessibilityRole="button" accessibilityLabel="Refresh sessions" disabled={sessions.isFetching} onPress={() => { void sessions.refetch(); }} style={styles.fxSessionDoor}>
            <Icon name="refresh-cw" size={18} color={colors.authSoftText} />
          </Pressable>
        </View>
        {sessions.isLoading ? <Body>{fxT("Cargando dispositivos…")}</Body> : sessions.isError ? <>
          <Body>{fxT("No se pudieron cargar tus sesiones.")}</Body>
          <Button testID="sessions-retry" label={fxT("Reintentar")} variant="secondary" onPress={() => { void sessions.refetch(); }} />
        </> : (sessions.data ?? []).map((s) => (
          <View key={s.id} style={[styles.session, styles.fxDeviceRow]} testID={`session-row-${s.id}`}>
            <MetalTexture opacity={0.38} />
            <Icon name={s.platform === "web" ? "monitor" : "smartphone"} size={20} color={colors.onSurface} />
            <View style={{ flex: 1 }}>
              <Body style={{ color: colors.onSurfaceSecondary }}>{s.device_name || platformLabel(s.platform)} · {s.os}</Body>
              <Label color={colors.authMuted}>{fxT("Last active")} {timeAgo(s.last_used_at || s.created_at)}</Label>
              {s.current ? <Label color={colors.authHighlight}>{fxT("Current device")}</Label> : null}
            </View>
            
            <Pressable testID={`revoke-session-${s.id}`} accessibilityRole="button" accessibilityLabel="Sign out this device" style={styles.fxSessionDoor} onPress={() => confirmSessionExit(false, () => { void run(async () => {
              if (s.current) await signOut(false);
              else {
                await api(`/auth/sessions/${s.id}`, { method: "DELETE" });
                await sessions.refetch();
              }
            }); })}>
              <Icon name="log-out" size={19} color={colors.authSoftText} />
            </Pressable>
          </View>
        ))}
        <Divider />
        
        <Button testID="logout-all-button" label={fxT("Sign out everywhere")} variant="danger" icon="log-out" compact style={{ alignSelf: "center", maxWidth: 280, marginTop: 6 }} onPress={() => confirmSessionExit(true, () => { void run(() => signOut(true)); })} />
      </MetalPanel>

      </> : null}

      {section === "privacy" ? <>
      <MetalPanel testID="capability-report-card">
        <View style={styles.fxSectionHeading}>
          <Icon name="shield" size={24} color={colors.authHighlight} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Heading size={19}>{fxT("Privacy shield")}</Heading>
            <Label color={colors.authMuted}>{dev.os} · {dev.model}</Label>
          </View>
        </View>
        <View style={styles.fxGroup}>
          <MetalTexture opacity={0.38} />
          <CapRow label="Screenshot detection" on={caps.screenshot} />
          <CapRow label="Screen recording / mirroring" on={caps.recording} />
          <CapRow label="Screen sharing" on={false} offText="Disabled" />
        </View>
        <View style={styles.fxNote}>
          <MetalTexture opacity={0.38} />
          <Label color={colors.authHighlight}>Protection limits</Label>
          <Body style={{ color: colors.authSoftText, fontSize: 13 }}>
            {Platform.OS === "web" ? "Browsers cannot reliably detect screenshots or screen recording." : "Native protection depends on your operating system. Detection does not guarantee prevention."}
          </Body>
          <Body style={{ color: colors.authSoftText, fontSize: 13 }}>No app can detect an external camera filming the screen.</Body>
          <Label color={colors.authMuted}>{caps.engine}</Label>
        </View>
      </MetalPanel>
      </> : null}
      <Modal visible={welcome} transparent animationType="fade" onRequestClose={() => setWelcome(false)}>
        <View style={styles.overlay}><KeyboardAwareScrollView bottomOffset={28} contentContainerStyle={styles.modalScroll} keyboardShouldPersistTaps="handled"><View style={styles.modalPanel}>
          <MetalPanel testID="welcome-panel">
            <Heading size={24}>{fxT("Bienvenido a FX CALL")}</Heading>
            <Body>{fxT("Tu espacio para conectar con calma y mantener el control.")}</Body>
            <Heading size={16}>{fxT("ROOM · Conecta")}</Heading><Body>{fxT("Prepara tu videollamada 1 a 1. Mantén ROOM pulsado para abrir Pública o Multimedia.")}</Body>
            <Heading size={16}>{fxT("MEETING · Organiza")}</Heading><Body>{fxT("Consulta tus salas y solicitudes. Usa ☰ para crear, unirte y administrar.")}</Body>
            <Heading size={16}>{fxT("ACCOUNT · Personaliza")}</Heading><Body>{fxT("Completa tu perfil y ajusta seguridad, preferencias y dispositivos. Los álbumes llegarán cuando la biblioteca esté disponible.")}</Body>
            <CrownSubmit testID="welcome-complete-profile" busy={false} label={fxT("Completar mi perfil")} icon="circle-user-round" onPress={() => { setWelcome(false); setSection("profile"); }} />
          </MetalPanel>
        </View></KeyboardAwareScrollView></View>
      </Modal>
      <Modal visible={confirmProfile} transparent animationType="fade" onRequestClose={() => { if (!savingProfile) { setConfirmProfile(false); setProfilePassword(""); } }}>
        <View style={styles.overlay}><KeyboardAwareScrollView bottomOffset={28} contentContainerStyle={styles.modalScroll} keyboardShouldPersistTaps="handled"><View style={styles.modalPanel}>
          <MetalPanel testID="profile-confirm-modal">
            <Heading size={22}>{fxT("Confirma tu contraseña")}</Heading>
            <Body>{fxT("Es la misma que elegiste para tu cuenta. Solo se usa para autorizar estos cambios.")}</Body>
            <CrownField testID="profile-confirm-password" label={fxT("Contraseña actual")} value={profilePassword} onChangeText={setProfilePassword} secureTextEntry autoComplete="current-password" textContentType="password" editable={!savingProfile} onSubmitEditing={() => { void saveProfile(); }} />
            {profileError ? <ErrorText testID="profile-save-error">{profileError}</ErrorText> : null}
            
<View style={{
  flexDirection: "row",
  flexWrap: "wrap",
  justifyContent: "center",
  alignItems: "center",
  gap: 12,
  marginTop: 8,
}}>
  <View style={{
    flexGrow: 1,
    flexBasis: 160,
    maxWidth: 220,
  }}>
    <CrownSubmit testID="profile-confirm-save" label={fxT("Confirmar y guardar")} busyLabel={fxT("Guardando…")} busy={savingProfile} icon="shield-check" onPress={saveProfile} />
  </View>

  <View style={{
    flexGrow: 1,
    flexBasis: 90,
    maxWidth: 120,
  }}>
    <Button compact testID="profile-cancel-save" label={fxT("Cancelar")} variant="ghost" disabled={savingProfile} onPress={() => { setConfirmProfile(false); setProfilePassword(""); }} />
  </View>
</View>

          </MetalPanel>
        </View></KeyboardAwareScrollView></View>
      </Modal>
    </Screen>
  );
}

function CapRow({ label, on, offText = "Unavailable" }: { label: string; on: boolean; offText?: string }) {
  return (
    <View style={styles.fxCapabilityRow}>
      <Body style={{ flexShrink: 1, flexGrow: 1, flexBasis: 140, color: colors.authText }}>{label}</Body>
      
      <View style={{
        alignItems: "center",
        justifyContent: "center",
        minWidth: 86,
        gap: 2,
      }}>
        <Switch
          value={on}
          disabled
          accessibilityLabel={label + ": " + (on ? "Available" : offText)}
        />
        <Label
          color={on ? "#65AC87" : colors.authMuted}
          style={{
            fontSize: 9,
            textAlign: "center",
            letterSpacing: 0.5,
          }}
        >
          {on ? "Available" : offText}
        </Label>
      </View>

    </View>
  );
}

const styles = StyleSheet.create({
  profileLayout: { gap: 12, alignSelf: "stretch" },
  profileTopRow: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  profilePhotoBlock: { width: 82, flexShrink: 0, alignItems: "center", paddingTop: 10 },
  profileAvatar: { width: 76, height: 76, borderRadius: 8, overflow: "hidden", borderWidth: 1, borderColor: colors.authMetal, backgroundColor: "#081722", alignItems: "center", justifyContent: "center" },
  profilePhotoAction: { position: "absolute", right: 0, bottom: -8, width: 36, height: 36, borderRadius: 6, borderWidth: 1, borderColor: colors.authMetal, backgroundColor: "#102432", alignItems: "center", justifyContent: "center" },
  profileFields: { flex: 1, minWidth: 0, gap: 7 },
  profilePhotoMeta: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 },
  profileDetails: { gap: 8 },
  accountNavigation: { flexDirection: "row", borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: "#365363", backgroundColor: "rgba(2,8,13,0.45)", paddingHorizontal: 3, paddingTop: 3 },
  accountNavigationInline: { borderTopWidth: 0, paddingTop: 0, paddingHorizontal: 0 },
  accountNavItem: { flex: 1, minWidth: 0, alignItems: "center", justifyContent: "center", minHeight: 64, paddingTop: 10, paddingHorizontal: 1, gap: 5, borderTopLeftRadius: 6, borderTopRightRadius: 6 },
  accountNavActive: { backgroundColor: "rgba(40,81,106,0.38)" },
  accountNavLabel: { color: "#91A7B5", letterSpacing: 0, textTransform: "none", textAlign: "center" },
  accountNavLabelActive: { color: "#E0EDF2" },
  accountNavIndicator: { height: 2, width: "52%", marginTop: "auto", backgroundColor: "transparent", borderTopLeftRadius: 2, borderTopRightRadius: 2 },
  accountNavIndicatorActive: { backgroundColor: "#75B9D7" },

  compactPreferenceRow: {
    width: "100%",
    maxWidth: 340,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 24,
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  fxSectionHeading: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 6 },
  fxGroup: { borderWidth: 1, borderColor: "#31586A", borderRadius: 6, backgroundColor: "rgba(4,19,28,0.72)", paddingHorizontal: 12 },
  fxCapabilityRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 8, minHeight: 56, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: "#31586A" },
  fxNote: { borderWidth: 1, borderColor: "#31586A", borderRadius: 6, backgroundColor: "rgba(4,19,28,0.62)", padding: 12, gap: 8 },
  fxDeviceRow: { borderWidth: 1, borderColor: "#31586A", borderRadius: 6, paddingHorizontal: 10, paddingVertical: 12, backgroundColor: "rgba(4,19,28,0.72)" },
  fxSessionDoor: { width: 40, height: 40, borderRadius: 6, backgroundColor: "#102432", borderWidth: 1, borderColor: "#527184", alignItems: "center", justifyContent: "center" },
  overlay: { flex: 1, backgroundColor: colors.scrim },
  modalScroll: { flexGrow: 1, justifyContent: "center", padding: spacing.lg },
  modalPanel: { width: "100%", maxWidth: 500, alignSelf: "center" },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing.md },
  qr: { width: 200, height: 200, alignSelf: "center", backgroundColor: "#FFFFFF", borderRadius: 8 },
  session: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.sm },
});
