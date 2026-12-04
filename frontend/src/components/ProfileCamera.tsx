import React, { useRef, useState, useCallback } from "react";
import { Modal, Pressable, View, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { CameraView, useCameraPermissions } from "expo-camera";
import { useFocusEffect } from "expo-router";
import { Body, Button, Heading, Icon } from "./ui";
import { MetalPanel } from "./CrownAuthShell";

export function ProfileCamera({ photo, saved, onChange }: { photo: string | null; saved: boolean; onChange: (photo: string | null) => void }) {
  const [permission, requestPermission] = useCameraPermissions();
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const camera = useRef<CameraView>(null);
  const focused = useRef(true);
  const close = () => { setOpen(false); setReady(false); };
  useFocusEffect(useCallback(() => {
    focused.current = true;
    return () => { focused.current = false; setOpen(false); setReady(false); };
  }, []));
  const start = async () => {
    if (busy) return;
    setError(""); setBusy(true);
    try {
      const grant = permission?.granted ? permission : await requestPermission();
      if (!grant.granted) throw new Error("Permite el acceso a la cámara.");
      if (focused.current) setOpen(true);
    } catch (e) { setError(e instanceof Error ? e.message : "No se pudo abrir la cámara."); }
    finally { setBusy(false); }
  };
  const capture = async () => {
    if (!camera.current || !ready || busy) return;
    setBusy(true); setError("");
    try {
      const shot = await camera.current.takePictureAsync({ base64: true, quality: 0.4 });
      if (!shot?.base64) throw new Error("No se obtuvo la foto.");
      if (shot.base64.length > 3900000) throw new Error("Foto demasiado grande. Intenta nuevamente.");
      if (!focused.current) return;
      onChange("data:image/jpeg;base64," + shot.base64);
      close();
    } catch (e) { setError(e instanceof Error ? e.message : "No se pudo tomar la foto."); }
    finally { setBusy(false); }
  };
  return <View style={{ width: 110, gap: 8, alignItems: "center" }}>
    <Pressable testID="profile-photo-camera" accessibilityRole="button" accessibilityLabel="Tomar foto de perfil" onPress={() => void start()} style={styles.frame}>
      {photo ? <Image source={{ uri: photo }} contentFit="cover" style={StyleSheet.absoluteFill} /> : <Icon name="user" size={38} color="#8FAFC3" />}
      <View style={styles.cameraIcon}><Icon name="camera" size={19} color="#DAEFF8" /></View>
      {photo && saved ? <View accessibilityLabel="Foto guardada, no verifica identidad" style={styles.check}><Icon name="check" size={16} color="#07141C" /></View> : null}
    </Pressable>
    <Body style={{ fontSize: 11, textAlign: "center", color: "#B0C9D5" }}>{photo ? saved ? "Foto guardada" : "Pendiente de guardar" : "Tomar foto"}</Body>
    {photo ? <Button testID="profile-photo-remove" label="Quitar" compact variant="ghost" onPress={() => onChange(null)} /> : null}
    {error && !open ? <Body style={{ fontSize: 11, color: "#F2A39C" }}>{error}</Body> : null}
    <Modal visible={open} transparent animationType="fade" onRequestClose={close}>
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#000D", padding: 16 }}>
        <View style={{ width: "100%", maxWidth: 380 }}>
          <MetalPanel>
            <Heading size={18}>FOTO DE PERFIL</Heading>
            <View style={{ aspectRatio: 1, overflow: "hidden", borderRadius: 6, backgroundColor: "#07141C" }}>
              {open ? <CameraView ref={camera} facing="front" style={StyleSheet.absoluteFill} onCameraReady={() => setReady(true)} onMountError={() => setError("Cámara no disponible.")} /> : null}
            </View>
            <Body>La foto se guarda con tu perfil al confirmar tus cambios. No constituye una verificación de identidad.</Body>
            {error ? <Body style={{ color: "#F2A39C" }}>{error}</Body> : null}
            <Button testID="profile-camera-capture" label="Tomar foto" icon="camera" disabled={!ready || busy} onPress={() => void capture()} />
            <Button testID="profile-camera-cancel" label="Cancelar" variant="ghost" disabled={busy} onPress={close} />
          </MetalPanel>
        </View>
      </View>
    </Modal>
  </View>;
}
const styles = StyleSheet.create({
  frame: { width: 106, height: 138, borderWidth: 1, borderColor: "#6492A5", borderRadius: 6, backgroundColor: "#091820", alignItems: "center", justifyContent: "center", overflow: "hidden" },
  cameraIcon: { position: "absolute", bottom: 7, right: 7, backgroundColor: "#123341", borderRadius: 5, padding: 6 },
  check: { position: "absolute", top: 6, right: 6, backgroundColor: "#80D9F3", borderRadius: 12, padding: 4 },
});
