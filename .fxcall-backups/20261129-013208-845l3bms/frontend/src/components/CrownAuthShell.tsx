import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import React, { useState } from "react";
import {
  ActivityIndicator, Pressable, StyleSheet, Text, TextInput, TextInputProps, View, useWindowDimensions,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon, LOGO } from "./ui";
import { colors, fonts, interaction, spacing } from "@/src/theme";

const PLAQUE = require("../../assets/images/auth-plaque.jpg");

/** Artwork is decorative only. Inputs, errors and actions remain real accessible controls. */
export function CrownAuthShell({ title, subtitle, children }: {
  title: string; subtitle?: string; children: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const { height, width } = useWindowDimensions();
  const compact = height < 720;
  return <View style={styles.root} testID="crown-auth-screen">
    <KeyboardAwareScrollView keyboardShouldPersistTaps="handled" bottomOffset={28}
      contentContainerStyle={[styles.scroll, { paddingTop: Math.max(insets.top, 16), paddingBottom: Math.max(insets.bottom, 20), minHeight: height }]}>
      <View style={styles.content}>
        <View style={[styles.brand, { marginBottom: compact ? 0 : 10 }]}>
          <Image source={LOGO} contentFit="contain" style={{ width: compact ? 78 : 100, height: compact ? 78 : 100 }} accessibilityLabel="FX CALL · corona" />
          <Text style={styles.wordmark}>FX CALL</Text>
          <Text style={styles.motto}>SEGURIDAD PRIMERO · PRIVACIDAD SIEMPRE</Text>
        </View>
        <View style={styles.plaque} testID="crown-login-panel">
          <Image source={PLAQUE} style={StyleSheet.absoluteFill} contentFit="fill" pointerEvents="none" accessible={false} />
          <View style={[styles.form, { paddingHorizontal: width < 380 ? 23 : 32 }]}>
            <View style={{ gap: 4, marginBottom: 2 }}>
              <Text accessibilityRole="header" style={styles.title}>{title}</Text>
              {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
            </View>
            {children}
          </View>
        </View>
      </View>
    </KeyboardAwareScrollView>
  </View>;
}

export function CrownField({ label, testID, onFocus, onBlur, secureTextEntry, inputRef, ...props }: TextInputProps & { label: string; testID: string; inputRef?: React.Ref<React.ElementRef<typeof TextInput>> }) {
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);
  return <View style={styles.field}>
    <Text style={styles.fieldLabel}>{label}</Text>
    <View style={[styles.fieldFrame, { borderColor: focused ? colors.authHighlight : colors.authMetal }]}>
      <TextInput {...props} ref={inputRef} testID={testID} accessibilityLabel={label}
        placeholderTextColor={colors.authMuted} selectionColor={colors.authHighlight}
        secureTextEntry={!!secureTextEntry && !revealed}
        onFocus={(event) => { setFocused(true); onFocus?.(event); }}
        onBlur={(event) => { setFocused(false); onBlur?.(event); }}
        style={[styles.input, secureTextEntry && { paddingRight: 48 }]} />
      {secureTextEntry ? <Pressable testID={`${testID}-visibility`} accessibilityRole="button" accessibilityLabel={revealed ? "Ocultar contraseña" : "Mostrar contraseña"}
        disabled={props.editable === false} accessibilityState={{ disabled: props.editable === false }} onPress={() => setRevealed((value) => !value)} style={styles.eye}>
        <Icon name={revealed ? "eye-off" : "eye"} size={17} color={colors.authMuted} />
      </Pressable> : null}
    </View>
  </View>;
}

export function CrownSubmit({ busy, onPress }: { busy: boolean; onPress: () => void }) {
  return <Pressable testID="login-submit-button" accessibilityRole="button" accessibilityLabel={busy ? "Iniciando sesión" : "Iniciar sesión"}
    accessibilityState={{ disabled: busy, busy }} disabled={busy} onPress={onPress}
    style={({ pressed }) => [styles.submitFrame, { opacity: busy ? interaction.inactive : interaction.enabled, transform: [{ scale: pressed ? 0.99 : 1 }] }]}>
    <LinearGradient colors={[colors.authButtonTop, colors.authInput, colors.authButtonBottom]} style={styles.submitInside}>
      {busy ? <ActivityIndicator color={colors.authHighlight} /> : <Icon name="log-in" size={22} color={colors.authHighlight} />}
      <Text style={styles.submitText}>{busy ? "ENTRANDO…" : "INICIAR SESIÓN"}</Text>
    </LinearGradient>
    <View pointerEvents="none" style={[styles.buttonCorner, styles.cornerTL]} />
    <View pointerEvents="none" style={[styles.buttonCorner, styles.cornerTR]} />
    <View pointerEvents="none" style={[styles.buttonCorner, styles.cornerBL]} />
    <View pointerEvents="none" style={[styles.buttonCorner, styles.cornerBR]} />
  </Pressable>;
}

export const crownAuthStyles = StyleSheet.create({
  links: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", columnGap: spacing.md, rowGap: 2, marginTop: -3 },
  link: { minHeight: 44, justifyContent: "center" },
  linkText: { fontFamily: fonts.text, color: colors.authLink, fontSize: 12 },
  error: { fontFamily: fonts.text, fontSize: 13, lineHeight: 19, color: colors.onError },
  helper: { fontFamily: fonts.text, fontSize: 12, lineHeight: 18, color: colors.authMuted },
});

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.authBackdrop },
  scroll: { flexGrow: 1, justifyContent: "center", paddingHorizontal: 12 },
  content: { width: "100%", maxWidth: 500, alignSelf: "center" },
  brand: { alignItems: "center", gap: 1, paddingHorizontal: 12 },
  wordmark: { fontFamily: fonts.display, fontSize: 35, lineHeight: 42, letterSpacing: 4, color: colors.authText },
  motto: { fontFamily: fonts.text, fontSize: 8, lineHeight: 15, letterSpacing: 1.65, textAlign: "center", color: colors.authSoftText },
  plaque: { width: "100%", minHeight: 350, position: "relative" },
  form: { paddingTop: 53, paddingBottom: 46, gap: 13 },
  title: { fontFamily: fonts.display, fontSize: 25, lineHeight: 31, letterSpacing: 1.4, color: colors.authText, textTransform: "uppercase" },
  subtitle: { fontFamily: fonts.text, fontSize: 12, lineHeight: 18, color: colors.authMuted },
  field: { gap: 5 },
  fieldLabel: { fontFamily: fonts.text, fontSize: 10, lineHeight: 15, letterSpacing: 1.7, color: colors.authSoftText, textTransform: "uppercase" },
  fieldFrame: { borderRadius: 7, borderWidth: 1, backgroundColor: colors.authInput, minHeight: 46, overflow: "hidden" },
  input: { minHeight: 46, paddingHorizontal: 13, paddingVertical: 11, color: colors.authText, fontFamily: fonts.text, fontSize: 14 },
  eye: { position: "absolute", right: 0, top: 0, bottom: 0, width: 44, alignItems: "center", justifyContent: "center" },
  submitFrame: { minHeight: 50, borderWidth: 1, borderColor: colors.authHighlight, padding: 3, marginTop: 4, marginHorizontal: -3, backgroundColor: colors.authBackdrop, borderRadius: 5 },
  submitInside: { minHeight: 42, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 12, borderWidth: 1, borderColor: colors.authMetal },
  submitText: { fontFamily: fonts.display, fontSize: 21, lineHeight: 28, letterSpacing: 2.3, color: colors.authText, flexShrink: 1, textAlign: "center" },
  buttonCorner: { position: "absolute", width: 7, height: 7, backgroundColor: colors.authBackdrop, borderColor: colors.authHighlight },
  cornerTL: { top: -1, left: -1, borderBottomWidth: 1, borderRightWidth: 1, borderBottomRightRadius: 7 },
  cornerTR: { top: -1, right: -1, borderBottomWidth: 1, borderLeftWidth: 1, borderBottomLeftRadius: 7 },
  cornerBL: { bottom: -1, left: -1, borderTopWidth: 1, borderRightWidth: 1, borderTopRightRadius: 7 },
  cornerBR: { bottom: -1, right: -1, borderTopWidth: 1, borderLeftWidth: 1, borderTopLeftRadius: 7 },
});
