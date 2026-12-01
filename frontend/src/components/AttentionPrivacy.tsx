import React, { useEffect, useState } from "react";
import { AccessibilityInfo, Animated, Modal, ScrollView, StyleSheet, View } from "react-native";

import { Body, Button, Heading, Label, MetalTexture } from "./ui";
import { colors, radius, spacing } from "@/src/theme";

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
  return <Modal visible={visible} transparent animationType="fade" onRequestClose={() => { if (!saving) onClose(); }}>
    <View style={styles.scrim}>
      <ScrollView style={styles.dialog} contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }} accessibilityViewIsModal testID="attention-consent">
        <MetalTexture opacity={0.78} />
        <Heading size={20}>Tu privacidad</Heading>
        <Body>¿Aceptas que otros puedan compartir lo que aparece en esta videollamada?</Body>
        <Body>Esto puede incluir tu imagen y el contenido visible. FX CALL no puede impedir todas las capturas o grabaciones externas.</Body>
        <Label>El borde indica que saliste del área de la llamada o cambiaste de pestaña. No demuestra una captura. Tu cámara sigue encendida.</Label>
        <Label>Con el candado cerrado, cada salida posterior al aviso inicial cuenta. Al acumular 3 avisos pasarás a la sala de espera. El aviso inicial no cuenta.</Label>
        <Button testID="attention-consent-private" icon="lock" label="No acepto · Mantener modo privado" disabled={saving} onPress={() => onChoose("private")} />
        <Button testID="attention-consent-open" icon="lock-open" label="Sí, acepto · Desactivar modo privado" variant="secondary" disabled={saving} onPress={() => onChoose("open")} />
        <Label>El candado abierto desactiva estos avisos y el traslado por salir del área solo para ti. No autoriza a compartir contenido de otras personas. Compartir pantalla dentro de FX CALL sigue bloqueado.</Label>
        {error ? <Body style={{ color: colors.onError }}>{error}</Body> : null}
        <Button testID="attention-consent-close" compact variant="ghost" label="Decidir después" disabled={saving} onPress={onClose} />
      </ScrollView>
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
  scrim: { flex: 1, backgroundColor: colors.scrim, alignItems: "center", justifyContent: "center", padding: spacing.lg },
  dialog: { width: "100%", maxWidth: 560, maxHeight: "95%", backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.borderStrong, borderRadius: radius.lg },
});
