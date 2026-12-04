import React, { useCallback, useEffect, useRef, useState } from "react";
import { AppState, Modal, Pressable, StyleSheet, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { CameraView, useCameraPermissions } from "expo-camera";
import { Image } from "expo-image";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/src/api";
import { useAuth } from "@/src/auth";
import { MetalPanel } from "./CrownAuthShell";
import { Body, Button, Heading, Icon, Label, MetalTexture } from "./ui";

type LiveProfile = { id: string; display_name: string; username?: string; profile_photo?: string | null };

export function OnLiveProfiles() {
  const { user } = useAuth();
  const [permission, requestPermission] = useCameraPermissions();
  const [camera, setCamera] = useState(false);
  const [ready, setReady] = useState(false);
  const [published, setPublished] = useState(false);
  const [focused, setFocused] = useState(false);
  const focusRef = useRef(false);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<LiveProfile | null>(null);
  const active = camera && ready && focused && !!user;
  const profiles = useQuery({ queryKey: ["onlive", user?.id], queryFn: () => api<LiveProfile[]>("/auth/onlive"), enabled: focused && !!user, refetchInterval: 15000 });
  useFocusEffect(useCallback(() => {
    focusRef.current = true; setFocused(true);
    return () => { focusRef.current = false; setFocused(false); setCamera(false); setReady(false); };
  }, []));
  useEffect(() => {
    const sub = AppState.addEventListener("change", state => {
      if (state !== "active") { setCamera(false); setReady(false); }
    });
    return () => sub.remove();
  }, []);
  useEffect(() => {
    if (!active) { setPublished(false); return; }
    let disposed = false;
    let inFlight: Promise<unknown> = Promise.resolve();
    const beat = () => {
      inFlight = inFlight.catch(() => {}).then(async () => {
        if (disposed) return;
        try { await api("/auth/onlive", { body: { active: true } }); if (!disposed) { setPublished(true); setError(""); } }
        catch { if (!disposed) { setPublished(false); setError("No se pudo publicar tu disponibilidad."); } }
      });
    };
    beat();
    const interval = setInterval(beat, 15000);
    return () => {
      disposed = true; clearInterval(interval);
      void inFlight.finally(() => api("/auth/onlive", { body: { active: false } })).catch(() => {});
    };
  }, [active]);
  const toggle = async () => {
    if (camera) { setCamera(false); setReady(false); return; }
    try {
      const grant = permission?.granted ? permission : await requestPermission();
      if (!grant.granted) throw new Error("Permite el acceso a la cámara.");
      if (focusRef.current && AppState.currentState === "active") { setError(""); setCamera(true); }
    } catch (e) { setError(e instanceof Error ? e.message : "Cámara no disponible."); }
  };
  return <View testID="onlive-profiles" style={{ gap: 14 }}>
    <MetalPanel tone="teal">
      <Heading size={23}>ONLIVE</Heading>
      <Body>Personas disponibles para conectar. Al activarte, compartes tu foto de perfil y nombre, no tu video ni tu audio.</Body>
      {camera && focused ? <View style={{ width: 112, height: 148, alignSelf: "center", overflow: "hidden", borderRadius: 6 }}>
        <CameraView facing="front" style={StyleSheet.absoluteFill} onCameraReady={() => setReady(true)} onMountError={() => { setCamera(false); setReady(false); setError("Cámara no disponible."); }} />
      </View> : null}
      <Label color={published ? "#83DCCD" : "#8FAFC3"}>{published ? "DISPONIBLE · CÁMARA PREPARADA" : "NO VISIBLE EN ONLIVE"}</Label>
      <Button testID="onlive-toggle" label={camera ? "Salir de OnLive" : "Activar OnLive"} icon={camera ? "video-off" : "video"} onPress={() => void toggle()} variant="secondary" />
      {error ? <Body style={{ color: "#F2A39C" }}>{error}</Body> : null}
    </MetalPanel>
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
      <Heading size={17}>PERFILES</Heading>
      <Button testID="onlive-refresh" label="Actualizar" icon="refresh-cw" compact variant="ghost" onPress={() => void profiles.refetch()} />
    </View>
    {profiles.isLoading ? <Body>Cargando perfiles…</Body> : profiles.isError ? <Body>No se pudo conectar con OnLive. Actualiza el servidor o vuelve a intentar.</Body> : !profiles.data?.length ? <Body>No hay otros perfiles disponibles ahora.</Body> : <View style={styles.grid}>
      {profiles.data.map(profile => <View key={profile.id} style={styles.card}>
        <MetalTexture opacity={0.55} />
        <Pressable accessibilityRole="button" accessibilityLabel={"Ver perfil de " + profile.display_name} onPress={() => setSelected(profile)} style={styles.portrait}>
          {profile.profile_photo ? <Image source={{ uri: profile.profile_photo }} contentFit="cover" style={StyleSheet.absoluteFill} /> : <Icon name="user" size={46} color="#7099A9" />}
          <View style={styles.live}><View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: "#6FE0C0" }} /><Label color="#D0F9EF">ONLIVE</Label></View>
        </Pressable>
        <Body numberOfLines={1}>{profile.display_name}</Body>
        <View style={styles.actions}>
          <Pressable accessibilityRole="button" accessibilityLabel="Videollamada directa aún no disponible" disabled style={{ opacity: 0.35 }}><Icon name="video" size={19} color="#8FAFC3" /></Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Compartir álbum aún no disponible" disabled style={{ opacity: 0.35 }}><Icon name="images" size={19} color="#8FAFC3" /></Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Ver perfil" onPress={() => setSelected(profile)}><Icon name="user" size={19} color="#B9E3F1" /></Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Más información" onPress={() => setSelected(profile)}><Icon name="more-horizontal" size={19} color="#B9E3F1" /></Pressable>
        </View>
      </View>)}
    </View>}
    <Modal visible={!!selected} transparent onRequestClose={() => setSelected(null)}>
      <View style={{ flex: 1, backgroundColor: "#000D", alignItems: "center", justifyContent: "center", padding: 16 }}>
        <View style={{ width: "100%", maxWidth: 340 }}><MetalPanel>
          <Heading size={20}>{selected?.display_name}</Heading>
          {selected?.username ? <Body>@{selected.username}</Body> : null}
          {selected?.profile_photo ? <Image source={{ uri: selected.profile_photo }} contentFit="cover" style={{ width: "100%", aspectRatio: 1, borderRadius: 6 }} /> : null}
          <Body>La disponibilidad no da acceso a su cámara. Las solicitudes directas y los álbumes compartidos aún no están conectados.</Body>
          <Button testID="onlive-close-profile" label="Cerrar" variant="ghost" onPress={() => setSelected(null)} />
        </MetalPanel></View>
      </View>
    </Modal>
  </View>;
}
const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  card: { width: 148, padding: 7, borderWidth: 1, borderColor: "#4D8093", borderRadius: 6, gap: 8, overflow: "hidden", backgroundColor: "#081820" },
  portrait: { width: "100%", aspectRatio: 3 / 4, borderWidth: 1, borderColor: "#7BA8B8", borderRadius: 5, overflow: "hidden", alignItems: "center", justifyContent: "center", backgroundColor: "#061119" },
  live: { position: "absolute", top: 6, left: 5, flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: "#0A2B2A", borderRadius: 4, padding: 4 },
  actions: { flexDirection: "row", justifyContent: "space-around", paddingVertical: 5 },
});
