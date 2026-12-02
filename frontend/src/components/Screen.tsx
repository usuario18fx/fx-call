import { useRouter } from "expo-router";
import React from "react";
import { LinearGradient } from "expo-linear-gradient";
import { Image } from "expo-image";
import { useRoomNavigation } from "@/src/components/RoomNavigation";
import { fxT, useFxLanguage } from "@/src/fxLanguage";
import { 
  Pressable, 
  StyleProp, 
  StyleSheet, 
  Text, 
  View, 
  ViewStyle, 
  useWindowDimensions 
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Body, Heading, Icon, type IconName } from "@/src/components/ui";
import { spacing } from "@/src/theme";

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

export function Screen({
  title,
  subtitle,
  headerBottom,
  inlineHeaderNavigation = false,
  back,
  right,
  children,
  scroll = true,
  maxWidth = 760,
  bottomPad,
  contentStyle,
  refreshControl,
  testID,
}: Props) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const mainTab = testID === "room-screen" || testID === "meetings-screen" || testID === "account-screen";
  const inlineNav = inlineHeaderNavigation && !!headerBottom && width >= 680;

  const header = title || back || right || headerBottom ? (
    <View testID="fx-shared-top-bar" style={[styles.header, { paddingTop: insets.top + 8 }]}>
      <LinearGradient colors={["#0C1822", "#081017", "#050A0E"]} style={StyleSheet.absoluteFill} />
      <View style={[styles.headerInner, { maxWidth: Math.min(maxWidth, 760) }]}>
        {back ? (
          <Pressable testID="header-back-button" accessibilityLabel="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} style={styles.back} hitSlop={8} >
            <Icon name="chevron-left" size={24} color="#38BDF8" />
          </Pressable>
        ) : null}

        {mainTab ? (
          <View style={inlineNav ? styles.inlineIdentity : styles.identity}>
            <FxHomeCrown />
          </View>
        ) : (
          <View style={styles.identity}>
            {title ? (
              <>
                <Text style={styles.brand}>
FX CALL · QUANTUM
</Text>
                <Heading size={width < 440 ? 22 : 28} style={styles.title}>
                  {title}
                </Heading>
              </>
            ) : null}
            {subtitle ? (
              <Body style={styles.subtitle} numberOfLines={2}>
                {subtitle}
              </Body>
            ) : null}
          </View>
        )}

        {inlineNav ? <View style={styles.inlineNavigation}>
{headerBottom}
</View> : null}
        {right}
      </View>
      {headerBottom && !inlineNav ? (
        <View style={[styles.headerExtra, { maxWidth: Math.min(maxWidth, 760) }]}>
          {headerBottom}
        </View>
      ) : null}
    </View>
  ) : null;

  const pad = bottomPad ?? insets.bottom + spacing.xl;
  const inner = (
    <View style={[styles.content, { maxWidth: Math.min(maxWidth, 760) }, contentStyle]}>
      {children}
    </View>
  );

  return (
    <View style={styles.root} testID={testID}>
      {header}
      {scroll ? (
        <KeyboardAwareScrollView bottomOffset={24} keyboardShouldPersistTaps="handled" refreshControl={refreshControl} contentContainerStyle={{ paddingBottom: pad, paddingTop: header ? spacing.md : insets.top + spacing.lg, }} >
          {inner}
        </KeyboardAwareScrollView>
      ) : (
        <View style={{ flex: 1, paddingBottom: pad }}>
{inner}
</View>
      )}
    </View>
  );
}

function FxHomeCrown() {
  useFxLanguage();
  const router = useRouter();
  const { setMode, setMenuOpen } = useRoomNavigation();
  return (
    <Pressable testID="fx-main-home-button" accessibilityRole="button" accessibilityLabel="FX CALL · Inicio / Home" onPress={() => { setMode("direct"); setMenuOpen(false); router.navigate("/(tabs)/room"); }} style={({ pressed }) => [styles.homeButton, pressed && { opacity: 0.7, transform: [{ scale: 0.96 }] }]} >
      <View style={styles.homeCrownWrap}>
        <Image source={{ uri: FX_HOME_CROWN }} style={styles.homeCrown} contentFit="contain" accessible={false} />
        <View style={styles.statusPulse} />
      </View>
      <View style={styles.homeTextCol}>
        <Text style={styles.homeBrand}>
FX CALL
</Text>
        <Text style={styles.homeBadge}>
APEX SUITE
</Text>
      </View>
    </Pressable>
  );
}

export function FxHeaderAction({
  testID,
  label,
  icon,
  onPress,
  danger = false,
  expanded,
}: {
  testID: string;
  label: string;
  icon: IconName;
  onPress: () => void;
  danger?: boolean;
  expanded?: boolean;
}) {
  const { width } = useWindowDimensions();
  const tint = danger ? "#F87171" : "#38BDF8";
  return (
    <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={label} accessibilityState={expanded === undefined ? undefined : { expanded }} onPress={onPress} style={({ pressed }) => [ styles.action, danger && styles.actionDanger, pressed && { opacity: 0.7, transform: [{ scale: 0.97 }] }, ]} >
      <Icon name={icon} size={16} color={tint} />
      {width >= 440 ? <Text style={[styles.actionText, { color: tint }]}>
{label}
</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#070B0E" },
  header: { backgroundColor: "#081017", borderBottomWidth: 1, borderBottomColor: "rgba(56, 189, 248, 0.2)", paddingBottom: 12, paddingHorizontal: 16, overflow: "hidden" },
  headerInner: { width: "100%", alignSelf: "center", flexDirection: "row", alignItems: "center", gap: 12, minHeight: 56 },
  identity: { flex: 1, minWidth: 0, gap: 2 },
  inlineIdentity: { flexGrow: 0, flexShrink: 0, alignItems: "center", justifyContent: "center" },
  inlineNavigation: { flexGrow: 1, flexShrink: 1, minWidth: 0, marginHorizontal: 12, justifyContent: "center" },
  homeButton: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "transparent" },
  homeCrownWrap: { position: "relative", width: 44, height: 44, borderRadius: 12, backgroundColor: "rgba(56, 189, 248, 0.1)", borderWidth: 1, borderColor: "rgba(56, 189, 248, 0.3)", alignItems: "center", justifyContent: "center" },
  homeCrown: { width: 32, height: 32 },
  statusPulse: { position: "absolute", top: -2, right: -2, width: 8, height: 8, borderRadius: 4, backgroundColor: "#34D399", borderWidth: 1.5, borderColor: "#070B0E" },
  homeTextCol: { justifyContent: "center" },
  homeBrand: { fontSize: 12, fontWeight: "900", color: "#38BDF8", letterSpacing: 2 },
  homeBadge: { fontSize: 9, fontWeight: "700", color: "#94A3B8", letterSpacing: 1 },
  brand: { fontSize: 10, letterSpacing: 2, color: "#38BDF8", fontWeight: "800" },
  title: { color: "#F8FAFC", letterSpacing: 1.5, fontWeight: "800" },
  subtitle: { color: "#94A3B8", fontSize: 12, lineHeight: 18 },
  action: { minHeight: 38, borderRadius: 10, borderWidth: 1, borderColor: "rgba(56, 189, 248, 0.3)", backgroundColor: "rgba(14, 26, 36, 0.9)", flexDirection: "row", gap: 6, paddingHorizontal: 12, alignItems: "center", justifyContent: "center" },
  actionDanger: { borderColor: "rgba(248, 113, 113, 0.4)", backgroundColor: "rgba(36, 14, 18, 0.9)" },
  actionText: { fontSize: 11, fontWeight: "700", letterSpacing: 0.8 },
  headerExtra: { width: "100%", alignSelf: "center", marginTop: 8 },
  back: { width: 40, height: 40, alignItems: "center", justifyContent: "center", marginLeft: -8 },
  content: { width: "100%", alignSelf: "center", paddingHorizontal: 16, gap: 16 },
});