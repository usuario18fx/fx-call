import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator, Animated, Pressable, StyleProp, StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle, useWindowDimensions,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useReducedMotion } from "react-native-reanimated";
import { Icon, LOGO, type IconName } from "./ui";
import { colors, fonts, interaction, spacing } from "@/src/theme";

const PLAQUES = {
  blue: require("../../assets/images/auth-plaque.jpg"),
  violet: require("../../assets/images/auth-plaque-violet.jpg"),
  amber: require("../../assets/images/auth-plaque-amber.jpg"),
  teal: require("../../assets/images/auth-plaque-teal.jpg"),
};
export type MetalTone = keyof typeof PLAQUES;

/** Shared original artwork: real content and accessible controls always stay above it. */
export function MetalPanel({ children, tone = "blue", compact = false, style, testID }: {
  children: React.ReactNode; tone?: MetalTone; compact?: boolean; style?: StyleProp<ViewStyle>; testID?: string;
}) {
  return <View testID={testID} style={[styles.metalPanel, style]}>
    <Image source={PLAQUES[tone]} style={StyleSheet.absoluteFill} contentFit="fill" pointerEvents="none" accessible={false} />
    <View style={compact ? styles.compactPanelContent : styles.panelContent}>{children}</View>
  </View>;
}

/** Artwork is decorative only. Inputs, errors and actions remain real accessible controls. */
export function CrownAuthShell({ title, subtitle, charge = 0, children }: {
  title: string; subtitle?: string; charge?: number; children: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const { height, width } = useWindowDimensions();
  const compact = height < 720;
  const energy = useRef(new Animated.Value(0)).current;
  const reducedMotion = useReducedMotion();
  useEffect(() => {
    const animation = Animated.timing(energy, { toValue: Math.max(0, Math.min(1, charge)), duration: reducedMotion ? 0 : 550, useNativeDriver: true });
    animation.start();
    return () => animation.stop();
  }, [charge, energy, reducedMotion]);
  return <View style={styles.root} testID="crown-auth-screen">
    <KeyboardAwareScrollView keyboardShouldPersistTaps="handled" bottomOffset={28}
      contentContainerStyle={[styles.scroll, { paddingTop: Math.max(insets.top, 16), paddingBottom: Math.max(insets.bottom, 20), minHeight: height }]}>
      <View style={styles.content}>
        <View style={[styles.brand, { marginBottom: compact ? 0 : 10 }]}>
          <View style={{ width: compact ? 78 : 100, height: compact ? 78 : 100 }}>
            <Animated.View pointerEvents="none" style={[styles.crownHalo, { opacity: energy }]} />
            <Image source={LOGO} contentFit="contain" style={StyleSheet.absoluteFill} accessibilityLabel="FX CALL · corona" />
            <View pointerEvents="none" accessible={false} style={styles.diamonds}>
              {[0, 1, 2, 3, 4].map((index) => <Animated.View key={index} style={[styles.diamond, { opacity: energy.interpolate({ inputRange: [0, index / 6 + 0.1, Math.min(1, index / 6 + 0.3)], outputRange: [0.05, 0.15, 1], extrapolate: "clamp" }) }]} />)}
            </View>
          </View>
          <Text style={styles.wordmark}>FX CALL</Text>
          <Text style={styles.motto}>SEGURIDAD PRIMERO · PRIVACIDAD SIEMPRE</Text>
        </View>
        <MetalPanel style={styles.plaque} testID="crown-login-panel">
          <View style={[styles.form, { paddingHorizontal: width < 380 ? 0 : 6 }]}>
            <View style={{ gap: 4, marginBottom: 2 }}>
              <Text accessibilityRole="header" style={styles.title}>{title}</Text>
              {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
            </View>
            {children}
          </View>
        </MetalPanel>
      </View>
    </KeyboardAwareScrollView>
  </View>;
}

export function CrownField({ label, testID, onFocus, onBlur, secureTextEntry, inputRef, ...props }: TextInputProps & { label: string; testID: string; inputRef?: React.Ref<TextInput> }) {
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

export function CrownSubmit({ busy, onPress, label = "Iniciar sesión", busyLabel = "Entrando…", testID = "login-submit-button", icon = "log-in" }: {
  busy: boolean; onPress: () => void; label?: string; busyLabel?: string; testID?: string; icon?: IconName;
}) {
  return <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={busy ? busyLabel : label}
    accessibilityState={{ disabled: busy, busy }} disabled={busy} onPress={onPress}
    style={({ pressed }) => [styles.submitFrame, { opacity: busy ? interaction.inactive : interaction.enabled, transform: [{ scale: pressed ? 0.99 : 1 }] }]}>
    <LinearGradient colors={[colors.authButtonTop, colors.authInput, colors.authButtonBottom]} style={styles.submitInside}>
      {busy ? <ActivityIndicator color={colors.authHighlight} /> : <Icon name={icon} size={22} color={colors.authHighlight} />}
      <Text style={styles.submitText}>{busy ? busyLabel : label.toUpperCase()}</Text>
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
  form: { gap: 13 },
  metalPanel: { position: "relative", width: "100%" },
  panelContent: { paddingTop: 53, paddingBottom: 46, paddingHorizontal: 26, gap: 13 },
  compactPanelContent: { paddingHorizontal: 30, paddingTop: 31, paddingBottom: 28, gap: 12 },
  crownHalo: { ...StyleSheet.absoluteFillObject, borderRadius: 50, backgroundColor: "#2a8dad66", borderWidth: 2, borderColor: colors.authHighlight },
  diamonds: { position: "absolute", top: 10, left: 15, right: 15, flexDirection: "row", justifyContent: "space-between" },
  diamond: { width: 6, height: 6, transform: [{ rotate: "45deg" }], backgroundColor: "#bef3ff", borderWidth: 1, borderColor: "#e1fbff" },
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
