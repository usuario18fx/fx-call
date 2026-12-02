import { useRouter } from "expo-router";
import React from "react";
import { LinearGradient } from "expo-linear-gradient";
import { Image } from "expo-image";
import { useRoomNavigation } from "@/src/components/RoomNavigation";
import { fxT, useFxLanguage } from "@/src/fxLanguage";
import { Pressable, StyleProp, StyleSheet, View, ViewStyle, useWindowDimensions } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Body, Heading, Icon, Label, MetalTexture, type IconName } from "@/src/components/ui";
import { colors, spacing } from "@/src/theme";

// Transparent, ring-free FX CALL crown, bundled inline for web and native.
const FX_HOME_CROWN = "data:image/webp;base64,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";

type Props = {
  title?: string;
  subtitle?: string;
  headerBottom?: React.ReactNode;
  inlineHeaderNavigation?: boolean;
  back?: boolean;
  right?: React.ReactNode;
  children: React.ReactNode;
  scroll?: boolean;
  maxWidth?: number;
  bottomPad?: number;
  contentStyle?: StyleProp<ViewStyle>;
  refreshControl?: React.ReactElement<any>;
  testID?: string;
};

/** Full-bleed dark screen with a sticky, safe-area aware header and a centered max-width column for web. */
export function Screen({ title, subtitle, headerBottom, inlineHeaderNavigation = false, back, right, children, scroll = true, maxWidth = 760, bottomPad, contentStyle, refreshControl, testID }: Props) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const mainTab = testID === "room-screen" || testID === "meetings-screen" || testID === "account-screen";
  const inlineNav = inlineHeaderNavigation && !!headerBottom && width >= 680;
  const header = title || back || right || headerBottom ? (
    <View testID="fx-shared-top-bar" style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <LinearGradient colors={["#152B3A", "#0C1922", "#080E14"]} style={StyleSheet.absoluteFill} />
        <MetalTexture opacity={0.55} radius={0} />
      </View>
      <View style={[styles.headerInner, { maxWidth: Math.min(maxWidth, 760) }]}>
        {back ? (
          <Pressable testID="header-back-button" accessibilityLabel="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} style={styles.back} hitSlop={8}>
            <Icon name="chevron-left" size={24} color={colors.authSoftText} />
          </Pressable>
        ) : null}
        {mainTab ? <View style={inlineNav ? styles.inlineIdentity : styles.identity}><FxHomeCrown /></View> : <View style={styles.identity}>
          {title ? <>
            <Label color="#7697AA" style={styles.brand}>FX CALL</Label>
            <Heading size={width < 440 ? 25 : 32} style={styles.title}>{title}</Heading>
          </> : null}
          {subtitle ? <Body style={styles.subtitle} numberOfLines={2}>{subtitle}</Body> : null}
        </View>}
        {inlineNav ? <View style={styles.inlineNavigation}>{headerBottom}</View> : null}
        {right}
      </View>
      {headerBottom && !inlineNav ? <View style={[styles.headerExtra, { maxWidth: Math.min(maxWidth, 760) }]}>{headerBottom}</View> : null}
    </View>
  ) : null;
  const pad = bottomPad ?? insets.bottom + spacing.xl;
  const inner = <View style={[styles.content, { maxWidth: Math.min(maxWidth, 760) }, contentStyle]}>{children}</View>;
  return (
    <View style={styles.root} testID={testID}>
      {header}
      {scroll ? (
        <KeyboardAwareScrollView
          bottomOffset={24}
          keyboardShouldPersistTaps="handled"
          refreshControl={refreshControl}
          contentContainerStyle={{ paddingBottom: pad, paddingTop: header ? spacing.md : insets.top + spacing.lg }}
        >
          {inner}
        </KeyboardAwareScrollView>
      ) : (
        <View style={{ flex: 1, paddingBottom: pad }}>{inner}</View>
      )}
    </View>
  );
}

function FxHomeCrown() {
  useFxLanguage();
  const router = useRouter();
  const { setMode, setMenuOpen } = useRoomNavigation();
  return (
    <Pressable
      testID="fx-main-home-button"
      accessibilityRole="button"
      accessibilityLabel={fxT("Inicio") === "Inicio" ? "FX CALL · Inicio / Home" : "FX CALL · Home"}
      onPress={() => {
        setMode("direct");
        setMenuOpen(false);
        router.navigate("/(tabs)/room");
      }}
      style={({ pressed }) => [styles.homeButton, pressed && { opacity: 0.7, transform: [{ scale: 0.96 }] }]}
    >
      <Image source={{ uri: FX_HOME_CROWN }} style={styles.homeCrown} contentFit="contain" accessible={false} />
    </Pressable>
  );
}

export function FxHeaderAction({ testID, label, icon, onPress, danger = false, expanded }: {
  testID: string; label: string; icon: IconName; onPress: () => void; danger?: boolean; expanded?: boolean;
}) {
  const { width } = useWindowDimensions();
  const tint = danger ? "#C57C70" : "#C2DCE8";
  return (
    <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={label} accessibilityState={expanded === undefined ? undefined : { expanded }} onPress={onPress}
      style={({ pressed }) => [styles.action, danger && styles.actionDanger, pressed && { opacity: 0.65 }]}>
      <MetalTexture opacity={danger ? 0.14 : 0.5} />
      <Icon name={icon} size={18} color={tint} />
      {width >= 440 ? <Label color={tint} style={styles.actionText}>{label}</Label> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  header: { backgroundColor: "#0C1922", borderBottomWidth: 1, borderBottomColor: "#365363", paddingBottom: spacing.md, paddingHorizontal: spacing.lg, overflow: "hidden" },
  headerInner: { width: "100%", alignSelf: "center", flexDirection: "row", alignItems: "center", gap: spacing.sm, minHeight: 64 },
  identity: { flex: 1, minWidth: 0, gap: 2 },
  inlineIdentity: { flexGrow: 0, flexShrink: 0, flexBasis: 88, width: 88, minWidth: 88, alignItems: "center", justifyContent: "center" },
  inlineNavigation: { flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, marginLeft: 12, marginRight: 12, justifyContent: "center" },
  homeButton: { width: 88, height: 68, alignItems: "center", justifyContent: "center", alignSelf: "flex-start", backgroundColor: "transparent" },
  homeCrown: { width: 82, height: 65, backgroundColor: "transparent" },
  brand: { fontSize: 10, letterSpacing: 3 },
  title: { color: "#E7E6E0", letterSpacing: 3, textShadowColor: "#02080D", textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 2 },
  subtitle: { color: "#9DB5C1", fontSize: 12, lineHeight: 18 },
  action: { minHeight: 44, minWidth: 44, borderRadius: 6, borderWidth: 1, borderColor: "#365363", backgroundColor: "#132737", flexDirection: "row", gap: 7, paddingHorizontal: 10, alignItems: "center", justifyContent: "center" },
  actionDanger: { borderColor: "#583A38", backgroundColor: "#21191B" },
  actionText: { fontSize: 10, letterSpacing: 0.6 },
  headerExtra: { width: "100%", alignSelf: "center", marginTop: spacing.sm },
  back: { width: 44, height: 44, alignItems: "center", justifyContent: "center", marginLeft: -spacing.sm },
  content: { width: "100%", alignSelf: "center", paddingHorizontal: spacing.lg, gap: 16 },
});
