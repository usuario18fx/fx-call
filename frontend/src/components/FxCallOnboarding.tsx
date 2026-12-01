
import React, { useEffect, useRef, useState } from "react";
import {
  Pressable, ScrollView, StyleSheet, View,
  useWindowDimensions,
} from "react-native";

import { useAuth } from "@/src/auth";
import { useFxLanguage } from "@/src/fxLanguage";
import { isEmail, validUsername } from "@/src/authIdentity";
import {
  MetalPanel, CrownField, CrownSubmit,
} from "@/src/components/CrownAuthShell";
import {
  Body, Heading, Label, Icon, ErrorText, useToast,
} from "@/src/components/ui";

export function FxCallOnboarding({
  connected,
}: {
  connected: boolean;
}) {
  const language = useFxLanguage();
  const es = language === "es";
  const { user, ready, register, verifyEmail } = useAuth();
  const { height } = useWindowDimensions();
  const toast = useToast();

  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const introduced = useRef(false);
  const lock = useRef(false);

  useEffect(() => {
    if (!connected || !ready || user || introduced.current) return;

    const timer = setTimeout(() => {
      introduced.current = true;
      setOpen(true);
    }, 20000);

    return () => clearTimeout(timer);
  }, [connected, ready, user]);

  const steps = [
    {
      title: es ? "HAZLO TUYO" : "MAKE IT YOURS",
      description: es
        ? "Elige tu username."
        : "Pick your username. Make yourself known.",
    },
    {
      title: es ? "TÚ TIENES EL CONTROL" : "YOUR CALL. YOUR RULES.",
      description: es
        ? "Controla tu cámara y micrófono desde los botones inferiores."
        : "Your camera, your mic. You're in control.",
    },
    {
      title: es ? "TU PRIVACIDAD" : "KEEP IT PRIVATE",
      description: es
        ? "Consulta las opciones de privacidad disponibles en tu dispositivo."
        : "Explore your privacy controls. Stay in charge.",
    },
    {
      title: es ? "HAZTE MIEMBRO" : "MAKE IT OFFICIAL",
      description: es
        ? "Crea tu cuenta sin salir de la llamada."
        : "Create your account without leaving the call.",
    },
  ];

  const dismiss = () => {
    if (busy) return;
    introduced.current = true;
    setOpen(false);
    setPassword("");
    setError(null);
  };

  const submit = async () => {
    if (lock.current || user) return;
    setError(null);

    if (step === 0) {
      const name = username.trim().replace(/^@/, "");
      if (!name || !validUsername(name)) {
        setError(es ? "Username no válido." : "Choose a valid username.");
        return;
      }
      setUsername(name);
      setStep(1);
      return;
    }

    if (step < 3) {
      setStep(step + 1);
      return;
    }

    lock.current = true;
    setBusy(true);

    try {
      if (verifying) {
        await verifyEmail(email.trim(), code, true);
        toast(
          es ? "Cuenta verificada." : "You're officially in.",
          "success"
        );
        setOpen(false);
      } else {
        if (!isEmail(email)) throw new Error(
          es ? "Introduce un email válido." : "Enter a valid email."
        );

        if (password.length < 10 || password.length > 128) {
          throw new Error(es
            ? "Usa entre 10 y 128 caracteres."
            : "Use 10–128 characters for your password.");
        }

        await register(
          email.trim(),
          password,
          username || email.split("@")[0],
          username || undefined
        );

        setPassword("");
        setVerifying(true);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Try again.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };

  if (!ready || user) return null;

  if (!open) {
    if (!connected) return null;

    return (
      <Pressable
        testID="fx-onboarding-open"
        accessibilityRole="button"
        onPress={() => {
          introduced.current = true;
          setOpen(true);
        }}
        style={styles.openButton}
      >
        <Heading size={14}>
          {es ? "DESCUBRE FX CALL" : "DISCOVER FX CALL"}
        </Heading>
        <Icon name="chevron-up" size={17} color="#91BCD0" />
      </Pressable>
    );
  }

  return (
    <ScrollView
      style={{
        flexGrow: 0,
        maxHeight: Math.min(350, height * 0.44),
      }}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.wrapper}
    >
      <MetalPanel
        compact
        showCrown={false}
        tone="blue"
        testID="fx-call-onboarding"
        style={styles.panel}
      >
        <View style={styles.header}>
          <Heading size={23} style={{ flex: 1 }}>
            {verifying
              ? es ? "VERIFICA TU EMAIL" : "VERIFY YOUR EMAIL"
              : steps[step].title}
          </Heading>
          <Pressable
            onPress={dismiss}
            disabled={busy}
            accessibilityRole="button"
            accessibilityLabel="Minimize onboarding"
            style={styles.close}
          >
            <Icon name="x" size={20} color="#B65B50" />
          </Pressable>
        </View>

        <Body style={styles.description}>
          {verifying
            ? es ? "Introduce el código de tu correo."
                 : "Check your inbox for your verification code."
            : steps[step].description}
        </Body>

        {step === 0 && (
          <CrownField
            testID="onboarding-username"
            label="USERNAME"
            placeholder="@username"
            value={username}
            onChangeText={setUsername}
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={25}
          />
        )}

        {step === 3 && !verifying && (
          <>
            <CrownField
              testID="onboarding-email"
              label="EMAIL"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              editable={!busy}
            />
            <CrownField
              testID="onboarding-password"
              label={es ? "CONTRASEÑA" : "PASSWORD"}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              editable={!busy}
              autoComplete="new-password"
            />
          </>
        )}

        {verifying && (
          <CrownField
            testID="onboarding-code"
            label={es ? "CÓDIGO" : "VERIFICATION CODE"}
            value={code}
            onChangeText={v => setCode(v.replace(/\D/g, "").slice(0, 6))}
            keyboardType="number-pad"
            maxLength={6}
            editable={!busy}
          />
        )}

        {error && <ErrorText>{error}</ErrorText>}

        <CrownSubmit
          testID="onboarding-continue"
          busy={busy}
          icon="log-in"
          label={
            verifying
              ? es ? "Verificar" : "Verify"
              : step === 3
                ? es ? "Crear cuenta" : "Become a member"
                : es ? "Continuar" : "Continue"
          }
          onPress={() => { void submit(); }}
        />

        <View style={styles.footer}>
          <Pressable onPress={dismiss} disabled={busy}>
            <Body style={styles.skip}>
              {es ? "Ahora no" : "Skip for now"}
            </Body>
          </Pressable>

          <Label color="#91A7B5">
            {String(step + 1).padStart(2, "0")} / 04
          </Label>
        </View>
      </MetalPanel>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  panel: {
    width: "100%",
    maxWidth: 480,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  description: {
    color: "#9DB5C1",
    fontSize: 13,
  },
  close: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  skip: {
    color: "#76CAE5",
    textDecorationLine: "underline",
    fontSize: 12,
  },
  openButton: {
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
  },
});
