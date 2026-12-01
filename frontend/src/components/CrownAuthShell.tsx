import { fxT, useFxLanguage } from '@/src/fxLanguage';
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator, Animated, Platform, Pressable, StyleProp, StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle, useWindowDimensions,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useReducedMotion } from "react-native-reanimated";
import { Icon, LOGO, MetalTexture, type IconName } from "./ui";
import { colors, fonts, interaction, spacing } from "@/src/theme";

const PLAQUES = {
  blue: require("../../assets/images/auth-plaque.jpg"),
  gray: require("../../assets/images/auth-plaque.jpg"),
  violet: require("../../assets/images/auth-plaque-violet.jpg"),
  amber: require("../../assets/images/auth-plaque-amber.jpg"),
  teal: require("../../assets/images/auth-plaque-teal.jpg"),
};
export type MetalTone = keyof typeof PLAQUES;

/** Shared original artwork: real content and accessible controls always stay above it. */
const FX_PANEL_ART = {
  blue: {
    top: require("../../assets/images/fx-panels/blue-top.png"),
    middle: require("../../assets/images/fx-panels/blue-middle.png"),
    bottom: require("../../assets/images/fx-panels/blue-bottom.png"),
    crown: require("../../assets/images/fx-panels/blue-crown.png"),
  },
  violet: {
    top: require("../../assets/images/fx-panels/violet-top.png"),
    middle: require("../../assets/images/fx-panels/violet-middle.png"),
    bottom: require("../../assets/images/fx-panels/violet-bottom.png"),
    crown: require("../../assets/images/fx-panels/violet-crown.png"),
  },
  teal: {
    top: require("../../assets/images/fx-panels/teal-top.png"),
    middle: require("../../assets/images/fx-panels/teal-middle.png"),
    bottom: require("../../assets/images/fx-panels/teal-bottom.png"),
    crown: require("../../assets/images/fx-panels/teal-crown.png"),
  },
  amber: {
    top: require("../../assets/images/fx-panels/amber-top.png"),
    middle: require("../../assets/images/fx-panels/amber-middle.png"),
    bottom: require("../../assets/images/fx-panels/amber-bottom.png"),
    crown: require("../../assets/images/fx-panels/amber-crown.png"),
  },
  gray: {
    top: require("../../assets/images/fx-panels/gray-top.png"),
    middle: require("../../assets/images/fx-panels/gray-middle.png"),
    bottom: require("../../assets/images/fx-panels/gray-bottom.png"),
    crown: require("../../assets/images/fx-panels/gray-crown.png"),
  },
};


export function MetalPanel({
  children,
  tone = "blue",
  compact = false,
  showCrown = true,
  style,
  testID
}: {
  children: React.ReactNode;
  tone?: MetalTone;
  compact?: boolean;
  showCrown?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  const [panelWidth, setPanelWidth] = useState(400);
  const motion = useRef(new Animated.Value(0)).current;
  const reducedMotion = useReducedMotion();

  const art = FX_PANEL_ART[tone];

  const topHeight = compact
    ? 24
    : Math.max(56, Math.min(110, panelWidth * 0.135));

  const bottomHeight = compact
    ? 18
    : Math.max(30, Math.min(62, panelWidth * 0.075));

  const horizontal = Math.max(
    26,
    Math.min(72, panelWidth * 0.085)
  );

  useEffect(() => {
    motion.setValue(0);

    if (reducedMotion || !showCrown) return;

    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(motion, {
          toValue: 1,
          duration: 3200,
          useNativeDriver: false,
          isInteraction: false,
        }),
        Animated.timing(motion, {
          toValue: 0,
          duration: 3200,
          useNativeDriver: false,
          isInteraction: false,
        }),
      ])
    );

    animation.start();

    return () => animation.stop();
  }, [motion, reducedMotion, showCrown]);

  return (
    <View
      testID={testID}
      onLayout={(event) => {
        const width = Math.round(event.nativeEvent.layout.width);
        setPanelWidth(old => old === width ? old : width);
      }}
      style={[
        styles.metalPanel,
        style,
        {
          backgroundColor: "transparent",
          borderWidth: 0,
          overflow: "visible",
        }
      ]}
    >
      {/* Original transparent metallic frame */}
      <View
        pointerEvents="none"
        accessible={false}
        style={StyleSheet.absoluteFill}
      >
        <Image
          source={art.top}
          contentFit="fill"
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: topHeight,
          }}
        />

        <Image
          source={art.middle}
          contentFit="fill"
          style={{
            position: "absolute",
            top: topHeight,
            bottom: bottomHeight,
            left: 0,
            right: 0,
          }}
        />

        <Image
          source={art.bottom}
          contentFit="fill"
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            right: 0,
            height: bottomHeight,
          }}
        />

        {/* Independent crown motion */}
        {showCrown && <Animated.View
          style={{
            position: "absolute",
            left: "41.83%",
            width: "16.43%",
            top: topHeight * (15 / 145),
            height: topHeight * (117 / 145),
            transform: [
              {
                translateY: motion.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, compact ? -0.7 : -2.5],
                }),
              },
              {
                rotate: motion.interpolate({
                  inputRange: [0, 1],
                  outputRange: ["-0.6deg", "0.6deg"],
                }),
              },
            ],
          }}
        >
          <Image
            source={art.crown}
            contentFit="fill"
            style={{ width: "100%", height: "100%" }}
          />
        </Animated.View>}
      </View>

      {/* Content never moves with the crown */}
      <View style={[
        compact
          ? styles.compactPanelContent
          : styles.panelContent,
        {
          paddingHorizontal: horizontal,
          ...(compact ? {} : {
            paddingTop: topHeight + 18,
            paddingBottom: bottomHeight + 14,
            gap: 16,
          }),
          minWidth: 0,
          width: "100%",
        },
      ]}>
        {children}
      </View>
    </View>
  );
}

export function CrownAuthShell({ title, subtitle, charge = 0, children }: {
  title: string; subtitle?: string; charge?: number; children: React.ReactNode;
}) {
  useFxLanguage();
  const insets = useSafeAreaInsets();
  const { height, width } = useWindowDimensions();
  const compact = height < 720;
  const energy = useRef(new Animated.Value(0)).current;
  const reducedMotion = useReducedMotion();
  useEffect(() => {
    const animation = Animated.timing(energy, { toValue: Math.max(0, Math.min(1, charge)), duration: reducedMotion ? 0 : 550, useNativeDriver: Platform.OS !== "web" });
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
          <Text style={styles.motto}>{fxT("SEGURIDAD PRIMERO · PRIVACIDAD SIEMPRE")}</Text>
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

// Web autofill must not paint a solid rectangle over the original metallic art.
function ensureCrownFieldWebStyles() {
  if (Platform.OS !== "web" || typeof document === "undefined") return;
  const id = "fx-crown-transparent-fields-v2";
  if (document.getElementById(id)) return;
  const sheet = document.createElement("style");
  sheet.id = id;
  sheet.textContent = `
    [data-testid="fx-crown-field-frame"] input[data-testid],
    [data-testid="fx-crown-field-frame"] textarea[data-testid] {
      background-color: transparent !important;
      color: #E7E6E0 !important;
      caret-color: #74BED9 !important;
      color-scheme: dark;
    }
    [data-testid="fx-crown-field-frame"] input[data-testid]:-webkit-autofill,
    [data-testid="fx-crown-field-frame"] input[data-testid]:-webkit-autofill:hover,
    [data-testid="fx-crown-field-frame"] input[data-testid]:-webkit-autofill:focus,
    [data-testid="fx-crown-field-frame"] input[data-testid]:-webkit-autofill:active {
      -webkit-text-fill-color: #E7E6E0 !important;
      -webkit-background-clip: text !important;
      background-clip: text !important;
      -webkit-box-shadow: none !important;
      box-shadow: none !important;
      transition: background-color 99999s ease-out 0s !important;
      caret-color: #74BED9 !important;
    }
  `;
  document.head.appendChild(sheet);
}

export function CrownField({ label, testID, onFocus, onBlur, secureTextEntry, inputRef, ...props }: TextInputProps & { label: string; testID: string; inputRef?: React.Ref<React.ComponentRef<typeof TextInput>> }) {
  useFxLanguage();
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);
  useEffect(() => { ensureCrownFieldWebStyles(); }, []);
  return <View style={styles.field}>
    <Text style={styles.fieldLabel}>{label}</Text>
    <View testID="fx-crown-field-frame" style={[styles.fieldFrame,
      testID === "profile-confirm-password" && {
        backgroundColor: "rgba(2, 12, 20, 0.28)",
        borderRadius: 6,
      }, { borderColor: focused ? colors.authHighlight : colors.authMetal }]}>
      <TextInput {...props} ref={inputRef} testID={testID} accessibilityLabel={label}
        placeholderTextColor={colors.authMuted} selectionColor={colors.authHighlight}
        secureTextEntry={!!secureTextEntry && !revealed}
        onFocus={(event) => { setFocused(true); onFocus?.(event); }}
        onBlur={(event) => { setFocused(false); onBlur?.(event); }}
        style={[styles.input, secureTextEntry && { paddingRight: 48 }]} />
      {secureTextEntry ? <Pressable testID={`${testID}-visibility`} accessibilityRole="button" accessibilityLabel={revealed ? fxT("Ocultar contraseña") : fxT("Mostrar contraseña")}
        disabled={props.editable === false} accessibilityState={{ disabled: props.editable === false }} onPress={() => setRevealed((value) => !value)} style={styles.eye}>
        <Icon name={revealed ? "eye-off" : "eye"} size={17} color={colors.authMuted} />
      </Pressable> : null}
    </View>
  </View>;
}

export function CrownSubmit({ busy, onPress, label = "Iniciar sesión", busyLabel = "Entrando…", testID = "login-submit-button", icon = "log-in" }: {
  busy: boolean; onPress: () => void; label?: string; busyLabel?: string; testID?: string; icon?: IconName;
}) {
  useFxLanguage();
  return <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={busy ? fxT(busyLabel) : fxT(label)}
    accessibilityState={{ disabled: busy, busy }} disabled={busy} onPress={onPress}
    style={({ pressed }) => [styles.submitFrame,
      testID === "profile-confirm-save" && {
        minHeight: 40,
        marginHorizontal: 0,
        marginTop: 0,
        borderRadius: 6,
      }, { opacity: busy ? interaction.inactive : interaction.enabled, transform: [{ scale: pressed ? 0.99 : 1 }] }]}>
    <LinearGradient colors={[colors.authButtonTop, colors.authInput, colors.authButtonBottom]} style={[
      styles.submitInside,
      testID === "profile-confirm-save" && {
        minHeight: 36,
        paddingHorizontal: 10,
        gap: 6,
      }
    ]}>
      <MetalTexture opacity={0.48} radius={3} />
      {busy ? <ActivityIndicator color={colors.authHighlight} /> : <Icon name={icon} size={22} color={colors.authHighlight} />}
      <Text style={[
      styles.submitText,
      testID === "profile-confirm-save" && {
        fontSize: 14,
        lineHeight: 18,
        letterSpacing: 0.8,
      }
    ]}>{busy ? fxT(busyLabel) : fxT(label).toUpperCase()}</Text>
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
  crownHalo: { ...StyleSheet.absoluteFill, borderRadius: 50, backgroundColor: "#2a8dad66", borderWidth: 2, borderColor: colors.authHighlight },
  diamonds: { position: "absolute", top: 10, left: 15, right: 15, flexDirection: "row", justifyContent: "space-between" },
  diamond: { width: 6, height: 6, transform: [{ rotate: "45deg" }], backgroundColor: "#bef3ff", borderWidth: 1, borderColor: "#e1fbff" },
  title: { fontFamily: fonts.display, fontSize: 25, lineHeight: 31, letterSpacing: 1.4, color: colors.authText, textTransform: "uppercase" },
  subtitle: { fontFamily: fonts.text, fontSize: 12, lineHeight: 18, color: colors.authMuted },
  field: { gap: 5 },
  fieldLabel: { fontFamily: fonts.text, fontSize: 10, lineHeight: 15, letterSpacing: 1.7, color: colors.authSoftText, textTransform: "uppercase" },
  fieldFrame: { borderRadius: 6, borderWidth: 1, backgroundColor: "rgba(2,12,20,0.22)", minHeight: 46, overflow: "hidden" },
  input: { backgroundColor: "transparent", minHeight: 46, paddingHorizontal: 13, paddingVertical: 11, color: colors.authText, fontFamily: fonts.text, fontSize: 14 },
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
