import React, { useEffect, useState } from "react";
import { AccessibilityInfo, Animated, Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";

import { Body, Button, Heading, Icon } from "./ui";
import { MetalPanel } from "./CrownAuthShell";
import { colors, radius, spacing } from "@/src/theme";
import { useFxLanguage } from "@/src/fxLanguage";

/** Thin chevron corner accents, not an opaque mask: video stays visible. */
export function AttentionBorder({ waiting = false }: { waiting?: boolean }) {
  const [opacity] = useState(() => new Animated.Value(1));
  useEffect(() => {
    let cancelled = false;
    let animation: Animated.CompositeAnimation | undefined;
    const configure = (reduced: boolean) => {
      animation?.stop();
      opacity.setValue(1);
      if (reduced || cancelled) return;
      animation = Animated.loop(Animated.sequence([
        Animated.timing(opacity, { toValue: 0.45, duration: 850, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 1, duration: 850, useNativeDriver: true }),
      ]));
      animation.start();
    };
    void AccessibilityInfo.isReduceMotionEnabled().then(configure).catch(() => configure(true));
    const subscription = AccessibilityInfo.addEventListener("reduceMotionChanged", configure);
    return () => { cancelled = true; animation?.stop(); subscription.remove(); };
  }, [opacity]);
  const color = waiting ? colors.privacyWaiting : colors.privacyAttention;
  return <Animated.View pointerEvents="none" testID={waiting ? "attention-border-purple" : "attention-border-yellow"}
    style={[StyleSheet.absoluteFill, styles.border, { borderColor: color, opacity }]}>
    {(["topLeft", "topRight", "bottomLeft", "bottomRight"] as const).map((corner) => (
      <View key={corner} style={[styles.corner, styles[corner], { borderColor: color }]} />
    ))}
  </Animated.View>;
}

export function AttentionConsent({ visible, saving, error, onChoose, onClose }: {
  visible: boolean; saving: boolean; error: string | null;
  onChoose: (choice: "private" | "open") => void; onClose: () => void;
}) {
  const [infoOpen, setInfoOpen] = useState(false);
  const es = useFxLanguage() === "es";
  useEffect(() => { if (!visible) setInfoOpen(false); }, [visible]);
  const close = () => {
    if (infoOpen) setInfoOpen(false);
    else if (!saving) onClose();
  };
  return <Modal visible={visible} transparent animationType="fade" onRequestClose={close}>
    <View style={styles.scrim}>
      <View style={styles.dialog} accessibilityViewIsModal>
        <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={{ paddingVertical: 4 }} showsVerticalScrollIndicator={false} testID="attention-consent">
          <MetalPanel tone="blue" compact testID="attention-metal-panel">
          <View style={styles.titleRow}>
            <Heading size={20} style={{ flex: 1 }}>{infoOpen ? (es ? "Información" : "Privacy info") : (es ? "Tu privacidad" : "Your privacy")}</Heading>
            <Pressable testID="attention-info-button" accessibilityRole="button" accessibilityLabel={infoOpen ? (es ? "Volver" : "Back") : (es ? "Más información" : "More information")}
              accessibilityState={{ expanded: infoOpen }} onPress={() => setInfoOpen(v => !v)} style={styles.infoButton}>
              <Icon name={infoOpen ? "x" : "circle-help"} size={22} color={infoOpen ? "#B65B50" : "#B6D0DF"} />
            </Pressable>
          </View>
          {infoOpen ? <>
            <Body>{es ? "Esto puede incluir tu imagen y el contenido visible. FX CALL no puede impedir todas las capturas o grabaciones externas." : "This may include your image and visible content. FX CALL cannot prevent all external screenshots or recordings."}</Body>
            <Body>{es ? "El borde indica que saliste del área de la llamada o cambiaste de pestaña. No demuestra una captura. Tu cámara sigue encendida." : "The border means you left the call area or switched tabs. It does not prove a screenshot. Your camera stays on."}</Body>
            <Body>{es ? "Con el candado cerrado, cada salida posterior al aviso inicial cuenta. Al acumular 3 avisos pasarás a la sala de espera. El aviso inicial no cuenta." : "With the lock closed, each exit after the initial notice counts. After 3 warnings, you return to the waiting room. The initial notice does not count."}</Body>
            <Body>{es ? "El candado abierto desactiva estos avisos y el traslado por salir del área solo para ti. No autoriza a compartir contenido de otras personas. Compartir pantalla dentro de FX CALL sigue bloqueado." : "Opening the lock disables these exit warnings and waiting-room transfers only for you. It does not authorize sharing other people's content. Screen sharing in FX CALL remains blocked."}</Body>
            <Button testID="attention-info-back" compact variant="secondary" label={es ? "Volver" : "Back"} onPress={() => setInfoOpen(false)} />
          </> : <>
            <Body>{es ? "¿Aceptas que otros puedan compartir tu imagen o el contenido visible de esta llamada?" : "Do you agree to others sharing your image or visible content from this call?"}</Body>
            <Body style={{ fontSize: 12 }}>{es ? "Modo privado: 3 avisos después del inicial por salir del área → sala de espera. Desactivarlo elimina esos avisos solo para ti. No impide todas las capturas externas." : "Private mode: 3 exit warnings after the initial notice → waiting room. Turning it off removes those warnings only for you. External captures cannot always be prevented."}</Body>
            <Button testID="attention-consent-private" icon="lock" label={es ? "No acepto · Modo privado" : "No · Stay private"} disabled={saving} onPress={() => onChoose("private")} />
            <Button testID="attention-consent-open" icon="lock-open" label={es ? "Sí, acepto · Desactivar" : "Yes · Turn off private mode"} variant="secondary" disabled={saving} onPress={() => onChoose("open")} />
            {error ? <Body style={{ color: colors.onError }}>{error}</Body> : null}
            <Button testID="attention-consent-close" compact variant="ghost" label={es ? "Decidir después" : "Decide later"} disabled={saving} onPress={onClose} />
          </>}
          </MetalPanel>
        </ScrollView>
      </View>
    </View>
  </Modal>;
}

const styles = StyleSheet.create({
  border: { borderWidth: 1, borderRadius: radius.md, zIndex: 5, margin: 3 },
  corner: { position: "absolute", width: 22, height: 22, borderWidth: 3, borderStyle: "dashed" },
  topLeft: { top: -1, left: -1, borderRightWidth: 0, borderBottomWidth: 0 },
  topRight: { top: -1, right: -1, borderLeftWidth: 0, borderBottomWidth: 0 },
  bottomLeft: { bottom: -1, left: -1, borderRightWidth: 0, borderTopWidth: 0 },
  bottomRight: { bottom: -1, right: -1, borderLeftWidth: 0, borderTopWidth: 0 },
  scrim: { flex: 1, backgroundColor: colors.scrim, alignItems: "center", justifyContent: "center", padding: spacing.sm },
  dialog: { width: "100%", maxWidth: 480, maxHeight: "90%", flexShrink: 1, backgroundColor: "transparent" },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  infoButton: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
});
