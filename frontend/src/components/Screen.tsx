import { useRouter } from "expo-router";
import React from "react";
import { LinearGradient } from "expo-linear-gradient";
import { Pressable, StyleProp, StyleSheet, View, ViewStyle, useWindowDimensions } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Body, Heading, Icon, Label, type IconName } from "@/src/components/ui";
import { colors, spacing } from "@/src/theme";

type Props = {
  title?: string;
  subtitle?: string;
  headerBottom?: React.ReactNode;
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
export function Screen({ title, subtitle, headerBottom, back, right, children, scroll = true, maxWidth = 760, bottomPad, contentStyle, refreshControl, testID }: Props) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const header = title || back || right || headerBottom ? (
    <View testID="fx-shared-top-bar" style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <LinearGradient colors={["#152B3A", "#0C1922", "#080E14"]} style={StyleSheet.absoluteFill} />
      </View>
      <View style={[styles.headerInner, { maxWidth: Math.min(maxWidth, 760) }]}>
        {back ? (
          <Pressable testID="header-back-button" accessibilityLabel="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} style={styles.back} hitSlop={8}>
            <Icon name="chevron-left" size={24} color={colors.authSoftText} />
          </Pressable>
        ) : null}
        <View style={styles.identity}>
          {title ? <>
            <Label color="#7697AA" style={styles.brand}>FX CALL</Label>
            <Heading size={width < 440 ? 25 : 32} style={styles.title}>{title}</Heading>
          </> : null}
          {subtitle ? <Body style={styles.subtitle} numberOfLines={2}>{subtitle}</Body> : null}
        </View>
        {right}
      </View>
      {headerBottom ? <View style={[styles.headerExtra, { maxWidth: Math.min(maxWidth, 760) }]}>{headerBottom}</View> : null}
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

export function FxHeaderAction({ testID, label, icon, onPress, danger = false, expanded }: {
  testID: string; label: string; icon: IconName; onPress: () => void; danger?: boolean; expanded?: boolean;
}) {
  const { width } = useWindowDimensions();
  const tint = danger ? "#C57C70" : "#C2DCE8";
  return (
    <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={label} accessibilityState={expanded === undefined ? undefined : { expanded }} onPress={onPress}
      style={({ pressed }) => [styles.action, danger && styles.actionDanger, pressed && { opacity: 0.65 }]}>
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
