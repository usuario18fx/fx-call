// FX CALL design tokens — dark only (Matte Luxe). Keys match design_guidelines.json "color".
import { useMemo } from "react";
import { Appearance, StyleSheet, type ViewStyle, type TextStyle, type ImageStyle } from "react-native";

export type ColorScheme = "light" | "dark";

const dark = {
  surface: "#0D0D0E",
  onSurface: "#C6C9D1",
  surfaceSecondary: "#343B43",
  onSurfaceSecondary: "#EAECEF",
  surfaceTertiary: "#262A30",
  onSurfaceTertiary: "#C6C9D1",
  surfaceInverse: "#EAECEF",
  onSurfaceInverse: "#0D0D0E",
  muted: "#7E8490",
  brand: "#145B89",
  onBrand: "#FFFFFF",
  brandPrimary: "#145B89",
  onBrandPrimary: "#FFFFFF",
  brandSecondary: "#104060",
  onBrandSecondary: "#EAECEF",
  brandTertiary: "#0B263B",
  onBrandTertiary: "#7DAAC7",
  success: "#2D6A4F",
  onSuccess: "#D8F3DC",
  warning: "#B5651D",
  onWarning: "#FDF0D5",
  error: "#9E2A2B",
  onError: "#FFCAD4",
  info: "#145B89",
  onInfo: "#FFFFFF",
  border: "#262A30",
  borderStrong: "#4A545F",
  divider: "#1A1D21",
  authBackdrop: "#02070B",
  authInput: "#04131C",
  authMetal: "#31586A",
  authHighlight: "#74BED9",
  authText: "#E7E6E0",
  authSoftText: "#B8CDD4",
  authMuted: "#8EA6B2",
  authLink: "#76CAE5",
  authButtonTop: "#122A36",
  authButtonBottom: "#02080D",
  studioBg: "#070F16",
  studioSurface: "#101D27",
  studioGlow: "#122F3E",
  studioStroke: "#2B4656",
  studioAccent: "#30CBB2",
  studioMuted: "#91A7B5",
  privacyAttention: "#E2D94B",
  privacyWaiting: "#AC77F5",
  // video stage (always black regardless of theme)
  stage: "#000000",
  scrim: "rgba(13,13,14,0.72)",
};

export type ThemeColors = typeof dark;

export const defaultScheme = "dark" satisfies ColorScheme;
export const themes: { light: ThemeColors; dark?: ThemeColors } = { light: dark, dark };
export const colors = dark;

export const fonts = {
  display: "Cormorant",
  text: "DMSans",
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 };
export const radius = { sm: 6, md: 12, lg: 20, pill: 999 };

// Interaction opacity states — inactive controls visually recede so active ones pop.
export const interaction = { enabled: 1, inactive: 0.6, disabled: 0.4 };

export function setColorScheme(scheme: ColorScheme | null) {
  Appearance.setColorScheme?.(scheme ?? "unspecified");
}
setColorScheme?.("dark");

export function useTheme(): { scheme: ColorScheme; colors: ThemeColors } {
  return { scheme: "dark", colors: dark };
}

export function makeStyles<T extends Record<string, ViewStyle | TextStyle | ImageStyle>>(
  factory: (colors: ThemeColors) => T,
): () => T {
  return function useStyles(): T {
    const { colors: c } = useTheme();
    return useMemo(() => StyleSheet.create(factory(c)), [c]);
  };
}
