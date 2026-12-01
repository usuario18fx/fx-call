import { fxT, useFxLanguage } from '@/src/fxLanguage';
import { Link, useLocalSearchParams, useRouter } from "expo-router";
import React, { useRef, useState } from "react";
import { Pressable, Text } from "react-native";

import { useAuth } from "@/src/auth";
import { emailCharge, emailForRegistration, isEmail, validUsername } from "@/src/authIdentity";
import { CrownAuthShell, CrownField, CrownSubmit, crownAuthStyles as styles } from "@/src/components/CrownAuthShell";

export default function Register() {
  useFxLanguage();
  const { register } = useAuth();
  const router = useRouter();
  const params = useLocalSearchParams<{ email?: string; next?: string }>();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState(emailForRegistration(params.email || ""));
  // Password is never taken from login params or saved in navigation/storage.
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);
  const submit = async () => {
    if (locked.current) return;
    setError(null);
    if (!isEmail(email)) return setError("Escribe un email válido. Es obligatorio para verificar y recuperar tu cuenta.");
    if (!validUsername(username)) return setError("Username: 3–24 letras, números o guion bajo, sin espacios. También puedes dejarlo vacío.");
    if (password.length < 10 || password.length > 128) return setError("Utiliza entre 10 y 128 caracteres en tu contraseña.");
    locked.current = true;
    setBusy(true);
    try {
      await register(email.trim(), password, username.trim() || email.trim().split("@")[0], username.trim().toLowerCase());
      setPassword("");
      router.replace({ pathname: "/auth/verify", params: { email: email.trim(), next: params.next || "", onboarding: "1" } });
    } catch (e: any) {
      setError(e.message || "No se pudo crear tu cuenta.");
    } finally {
      locked.current = false;
      setBusy(false);
    }
  };
  return <CrownAuthShell charge={emailCharge(email)} title={fxT("Crear cuenta")} subtitle={fxT("Empieza con lo esencial. Después podrás completar tu perfil.")}>
    <CrownField testID="register-name-input" label={fxT("Username · opcional")} value={username} onChangeText={setUsername} autoCapitalize="none" autoCorrect={false} maxLength={24} autoComplete="username-new" placeholder={fxT("Como quieres que te encuentren")} editable={!busy} />
    <CrownField testID="register-email-input" label={fxT("Email · obligatorio")} value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email" textContentType="emailAddress" placeholder={fxT("tu@correo.com")} editable={!busy} />
    <CrownField testID="register-password-input" label={fxT("Contraseña · 10 caracteres o más")} value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" textContentType="newPassword" editable={!busy} returnKeyType="go" onSubmitEditing={() => { void submit(); }} />
    <Text style={styles.helper}>Solo una contraseña. Al guardar tu perfil la volverás a introducir para confirmar que la recuerdas. La luz de la corona solo indica el formato del email; todavía debes verificarlo.</Text>
    {error ? <Text testID="register-error" accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
    <CrownSubmit testID="register-submit-button" label={fxT("Crear cuenta")} busyLabel={fxT("Creando…")} icon="user-plus" busy={busy} onPress={submit} />
    <Link href={{ pathname: "/auth/login", params: { email: email.trim(), next: params.next || "" } }} asChild><Pressable testID="go-login-link" disabled={busy} style={styles.link} onPress={() => setPassword("")}><Text style={styles.linkText}>{fxT("Ya tengo cuenta · Iniciar sesión")}</Text></Pressable></Link>
  </CrownAuthShell>;
}
