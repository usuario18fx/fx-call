import { fxT, useFxLanguage } from '@/src/fxLanguage';
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useRef, useState } from "react";
import { Text } from "react-native";

import { publicApi } from "@/src/api";
import { useAuth } from "@/src/auth";
import { emailCharge } from "@/src/authIdentity";
import { CrownAuthShell, CrownField, CrownSubmit, crownAuthStyles as styles } from "@/src/components/CrownAuthShell";
import { Button, useToast } from "@/src/components/ui";

export default function Verify() {
  useFxLanguage();
  const params = useLocalSearchParams<{ email?: string; next?: string }>();
  const { verifyEmail } = useAuth();
  const router = useRouter();
  const toast = useToast();
  const [email, setEmail] = useState(params.email || "");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);
  const submit = async () => {
    if (locked.current) return;
    setError(null);
    if (!/^\d{6}$/.test(code)) return setError("Introduce los 6 dígitos del correo.");
    locked.current = true; setBusy(true);
    try {
      await verifyEmail(email.trim(), code);
      router.replace({ pathname: "/(tabs)/account", params: { welcome: "1", next: params.next || "" } });
    } catch (e: any) { setError(e.message); }
    finally { locked.current = false; setBusy(false); }
  };
  const resend = async () => {
    if (locked.current) return;
    locked.current = true; setBusy(true); setError(null);
    try {
      await publicApi("/auth/resend-verification", { body: { email: email.trim() } });
      toast("Si la cuenta necesita verificación, enviamos un nuevo código.", "success");
    } catch (e: any) { setError(e.message); }
    finally { locked.current = false; setBusy(false); }
  };
  return <CrownAuthShell charge={emailCharge(email)} title="Verifica tu email" subtitle="El código confirma que el correo es tuyo. Caduca en 15 minutos.">
    <CrownField testID="verify-email-input" label={fxT("Username o email")} value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} editable={!busy} />
    <CrownField testID="verify-code-input" label="Código de verificación" value={code} onChangeText={(value) => setCode(value.replace(/\D/g, "").slice(0, 6))} maxLength={6} keyboardType="number-pad" autoComplete="one-time-code" textContentType="oneTimeCode" placeholder="123456" editable={!busy} onSubmitEditing={() => { void submit(); }} />
    {error ? <Text testID="verify-error" accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
    <CrownSubmit testID="verify-submit-button" label="Verificar y continuar" busyLabel="Verificando…" icon="badge-check" busy={busy} onPress={submit} />
    <Button testID="verify-resend-button" label="Reenviar código" disabled={busy} variant="ghost" onPress={resend} />
  </CrownAuthShell>;
}
