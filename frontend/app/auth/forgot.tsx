import { fxT, useFxLanguage } from '@/src/fxLanguage';
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useRef, useState } from "react";
import { Text } from "react-native";

import { publicApi } from "@/src/api";
import { emailCharge, emailForRegistration } from "@/src/authIdentity";
import { CrownAuthShell, CrownField, CrownSubmit, crownAuthStyles as styles } from "@/src/components/CrownAuthShell";
import { Button, useToast } from "@/src/components/ui";

export default function Forgot() {
  useFxLanguage();
  const router = useRouter();
  const params = useLocalSearchParams<{ identity?: string }>();
  const toast = useToast();
  const [step, setStep] = useState<"identity" | "code" | "password">("identity");
  const [identity, setIdentity] = useState(params.identity || "");
  const [code, setCode] = useState("");
  const [token, setToken] = useState("");
  const [masked, setMasked] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);
  const run = async (fn: () => Promise<void>) => {
    if (locked.current) return;
    locked.current = true;
    setError(null); setBusy(true);
    try { await fn(); } catch (e: any) { setError(e.message || "No se pudo completar. Intenta de nuevo."); }
    finally { locked.current = false; setBusy(false); }
  };
  const sendCode = () => run(async () => {
    if (!identity.trim()) throw new Error("Introduce tu username o email.");
    await publicApi("/auth/forgot", { body: { email: identity.trim() } });
    setCode(""); setToken(""); setPassword(""); setStep("code");
  });
  const verifyCode = () => run(async () => {
    if (!/^\d{6}$/.test(code)) throw new Error("Escribe los 6 dígitos del correo.");
    const result = await publicApi<{ reset_token: string; masked_email: string }>("/auth/recovery/verify", { body: { email: identity.trim(), code } });
    setToken(result.reset_token); setMasked(result.masked_email); setCode(""); setStep("password");
  });
  const reset = () => run(async () => {
    if (password.length < 10 || password.length > 128) throw new Error("Utiliza entre 10 y 128 caracteres.");
    await publicApi("/auth/reset", { body: { reset_token: token, password } });
    setPassword(""); setToken("");
    toast("Contraseña actualizada. Inicia sesión de nuevo.", "success");
    router.replace({ pathname: "/auth/login", params: { email: identity.trim() } });
  });
  const subtitle = step === "identity" ? "¿Olvidaste el email? Puedes usar tu username si configuraste uno." : step === "code"
    ? "Si existe la cuenta, enviamos un código al email registrado. Revisa también spam. El código dura 15 minutos."
    : `Código confirmado para ${masked}. Crea tu nueva contraseña en los próximos 5 minutos.`;
  return <CrownAuthShell charge={emailCharge(identity)} title="Recuperar acceso" subtitle={subtitle}>
    <Text style={styles.helper}>{step === "identity" ? "1 · Identifica tu cuenta" : step === "code" ? "2 · Comprueba tu correo" : "3 · Elige tu contraseña"}</Text>
    {step === "identity" ? <>
      <CrownField testID="forgot-email-input" label={fxT("Username o email")} value={identity} onChangeText={setIdentity} autoCapitalize="none" autoCorrect={false} autoComplete="username" editable={!busy} onSubmitEditing={sendCode} />
      <CrownSubmit testID="forgot-send-button" label="Enviar código" busyLabel="Enviando…" icon="mail" busy={busy} onPress={sendCode} />
    </> : step === "code" ? <>
      <CrownField testID="reset-code-input" label="Código del correo" value={code} onChangeText={(value) => setCode(value.replace(/\D/g, "").slice(0, 6))} keyboardType="number-pad" autoComplete="one-time-code" textContentType="oneTimeCode" maxLength={6} editable={!busy} onSubmitEditing={verifyCode} />
      <CrownSubmit testID="recovery-verify-button" label="Verificar código" busyLabel="Verificando…" icon="badge-check" busy={busy} onPress={verifyCode} />
      <Button testID="forgot-retry-button" compact label="Corregir username o email" variant="ghost" disabled={busy} onPress={() => { setStep("identity"); setCode(""); setToken(""); setPassword(""); setError(null); }} />
    </> : <>
      <CrownField testID="reset-password-input" label="Nueva contraseña · 10 caracteres o más" value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" textContentType="newPassword" editable={!busy} onSubmitEditing={reset} />
      <CrownSubmit testID="reset-submit-button" label="Guardar contraseña" busyLabel={fxT("Guardando…")} icon="key-round" busy={busy} onPress={reset} />
      <Text style={styles.helper}>Se cerrarán todas las sesiones abiertas. Tu email completo nunca se muestra aquí.</Text>
    </>}
    {error ? <Text testID="forgot-error" accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
    <Button testID="back-to-login-button" label="Volver al inicio de sesión" variant="ghost" disabled={busy} onPress={() => { setPassword(""); setToken(""); router.replace({ pathname: "/auth/login", params: { email: emailForRegistration(identity) || identity.trim() } }); }} />
  </CrownAuthShell>;
}
