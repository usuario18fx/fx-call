import { fxT, useFxLanguage } from '@/src/fxLanguage';
import { Link, useLocalSearchParams, useRouter } from "expo-router";
import React, { useRef, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";

import { useAuth } from "@/src/auth";
import { emailCharge, emailForRegistration } from "@/src/authIdentity";
import { loginDestination } from "@/src/authNavigation";
import { CrownAuthShell, CrownField, CrownSubmit, crownAuthStyles as styles } from "@/src/components/CrownAuthShell";

export default function Login() {
  useFxLanguage();
  const { login } = useAuth();
  const router = useRouter();
  const params = useLocalSearchParams<{ email?: string; next?: string }>();
  const [email, setEmail] = useState(params.email ?? "");
  const [password, setPassword] = useState("");
  const [totp, setTotp] = useState("");
  const [needTotp, setNeedTotp] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const passwordInput = useRef<React.ComponentRef<typeof TextInput>>(null);
  const totpInput = useRef<React.ComponentRef<typeof TextInput>>(null);

  const submit = async () => {
    if (submitting.current) return;
    setError(null);
    if (!email.trim() || !password) return setError(fxT("Introduce tu username o email y tu contraseña."));
    if (needTotp && !/^\d{6}$/.test(totp)) return setError(fxT("Introduce los 6 dígitos de tu aplicación de autenticación."));
    submitting.current = true;
    setBusy(true);
    try {
      const result = await login(email.trim(), password, needTotp ? totp : undefined);
      if (result.ok) return router.replace(result.needsOnboarding ? { pathname: "/(tabs)/account", params: { welcome: "1", next: params.next || "" } } : loginDestination(params.next) as any);
      if (result.reason === "totp_required" || result.reason === "invalid_totp") {
        setNeedTotp(true);
        setError(result.reason === "invalid_totp" ? fxT("El código no es válido. Intenta con un código nuevo.") : "Introduce el código de tu aplicación de autenticación para continuar.");
        return;
      }
      if (result.reason === "email_not_verified") return router.push({ pathname: "/auth/verify", params: { email: email.trim() } });
      setError(result.message);
    } catch {
      setError(fxT("No se pudo iniciar sesión. Comprueba tu conexión e inténtalo de nuevo."));
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  };

  return <CrownAuthShell charge={emailCharge(email)} title={fxT("Iniciar sesión")} subtitle={fxT("Una cuenta para iPhone, Android y la web.")}>
    <CrownField testID="login-email-input" label={fxT("Username o email")} value={email}
      onChangeText={(value) => { setEmail(value); setNeedTotp(false); setTotp(""); }}
      autoCapitalize="none" autoCorrect={false} keyboardType="default" autoComplete="username" textContentType="username"
      placeholder="Tu username o tu@correo.com" editable={!busy} returnKeyType="next" onSubmitEditing={() => passwordInput.current?.focus()} />
    <CrownField testID="login-password-input" inputRef={passwordInput} label={fxT("Contraseña")} value={password} onChangeText={setPassword}
      secureTextEntry autoComplete="current-password" textContentType="password" placeholder="••••••••" editable={!busy}
      onSubmitEditing={() => { if (needTotp) totpInput.current?.focus(); else void submit(); }} returnKeyType={needTotp ? "next" : "go"} />
    {needTotp ? <View style={{ gap: 6 }}>
      <CrownField testID="login-totp-input" inputRef={totpInput} label={fxT("Código de autenticación")} value={totp}
        onChangeText={(value) => setTotp(value.replace(/\D/g, "").slice(0, 6))} keyboardType="number-pad" maxLength={6}
        autoComplete="one-time-code" textContentType="oneTimeCode" placeholder="123456" editable={!busy} autoFocus
        onSubmitEditing={() => { void submit(); }} returnKeyType="go" />
      <Text style={styles.helper}>{fxT("Abre tu aplicación de autenticación e introduce el código actual.")}</Text>
    </View> : null}
    {error ? <Text testID="login-error" accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.error}>{error}</Text> : null}
    <CrownSubmit busy={busy} onPress={submit} />
    <View style={styles.links}>
      <Link href={{ pathname: "/auth/forgot", params: { identity: email.trim() } }} asChild>
        <Pressable testID="forgot-password-link" accessibilityRole="link" style={styles.link} disabled={busy}>
          <Text style={styles.linkText}>{fxT("¿Olvidaste tu contraseña?")}</Text>
        </Pressable>
      </Link>
      <Link href={{ pathname: "/auth/register", params: { email: emailForRegistration(email), next: params.next || "" } }} asChild>
        <Pressable testID="go-register-link" onPress={() => { setPassword(""); setTotp(""); setNeedTotp(false); }} accessibilityRole="link" style={styles.link} disabled={busy}>
          <Text style={styles.linkText}>{fxT("Crear cuenta")}</Text>
        </Pressable>
      </Link>
    </View>
  </CrownAuthShell>;
}
