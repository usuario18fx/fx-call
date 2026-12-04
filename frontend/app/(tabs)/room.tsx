import { fxT, useFxLanguage } from '@/src/fxLanguage';
import { useQueryClient } from "@tanstack/react-query";
import { useRouter, useFocusEffect } from "expo-router";
import React, { useCallback, useRef, useState } from "react";
import { Modal, View } from "react-native";

import { api } from "@/src/api";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useAuth } from "@/src/auth";
import { CrownField, CrownSubmit, MetalPanel } from "@/src/components/CrownAuthShell";
import { OnLiveProfiles } from "@/src/components/OnLiveProfiles";
import { MultimediaSection } from "@/src/components/MultimediaSection";
import { PublicStudio, type StudioStart } from "@/src/components/PublicStudio";
import { PublicWaitingList } from "@/src/components/PublicWaitingList";
import { useRoomNavigation } from "@/src/components/RoomNavigation";
import { Screen, FxHeaderAction } from "@/src/components/Screen";
import { Body, Button, ErrorText, Heading, Label, useToast } from "@/src/components/ui";
import { colors, spacing } from "@/src/theme";

export default function Room() {
  useFxLanguage();
  const { selected, mode, setMenuOpen } = useRoomNavigation();
  useFocusEffect(useCallback(() => { if (!selected) setMenuOpen(true); }, [selected, setMenuOpen]));
  const { user } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const creating = useRef(false);
  const [nameOpen, setNameOpen] = useState(false);
  const [roomTitle, setRoomTitle] = useState("FX CALL · Videollamada 1 a 1");
  const [nameError, setNameError] = useState<string | null>(null);
  const startPreference = useRef<StudioStart>({ camera: false, microphone: false });
  const createDirect = async (start: StudioStart) => {
    if (creating.current || !user) return;
    if (!roomTitle.trim()) { setNameError("Escribe el nombre de tu sala."); return; }
    creating.current = true;
    setBusy(true);
    try {
      const room = await api<{ id: string; max_participants?: number }>("/rooms", { body: {
        title: roomTitle.trim(), kind: "private", capacity: 2,
        invite_defaults: { expires: "1h", require_approval: true },
      } });
      void queryClient.invalidateQueries({ queryKey: ["rooms"] });
      // Do not advertise a 1:1 room against an older backend that silently ignored capacity.
      if (room.max_participants !== 2) {
        toast("El backend necesita actualizarse para limitar la sala a 2 personas. No se abrió la llamada; revisa la sala creada desde MEETING.", "error");
        return;
      }
      setNameOpen(false);
      router.push({ pathname: "/host/[id]", params: { id: room.id, panel: "invites", startCam: start.camera ? "on" : "off", startMic: start.microphone ? "on" : "off" } });
    } catch (error) {
      toast(error instanceof Error ? error.message : "No se pudo crear la sala.", "error");
    } finally {
      creating.current = false;
      setBusy(false);
    }
  };
  return <Screen testID="room-screen" title="ROOM"
    subtitle={mode === "onlive" ? "ONLIVE" : mode === "direct" ? "1x1" : mode === "public" ? "GENERAL" : "GALLERY"}
    right={<FxHeaderAction testID="room-options-button" label={fxT("Opciones")} icon="chevron-down" onPress={() => setMenuOpen(true)} />}
  >
    {!selected ? <MetalPanel><Heading size={22}>ROOM</Heading><Body>Selecciona un espacio para continuar.</Body><Button testID="choose-room-mode" label="Elegir espacio" onPress={() => setMenuOpen(true)} /></MetalPanel> : mode === "onlive" ? <OnLiveProfiles /> : mode === "direct" ? <>
      <PublicStudio mode="direct" description={<Body style={{ color: colors.muted }}>{fxT("Prepara tu cámara antes de invitar a una persona. Pulsa ROOM para cambiar de espacio; también puedes usar Opciones.")}</Body>} title={fxT("FX CALL · Videollamada 1 a 1")} creating configured={false} canEnter={!!user && !busy} busy={busy} onEnter={(start) => { if (!busy) { startPreference.current = start; setNameError(null); setNameOpen(true); } }} />
    </> : mode === "public" ? <PublicWaitingList /> : <MultimediaSection />}
    <Modal visible={nameOpen} transparent animationType="fade" onRequestClose={() => { if (!busy) setNameOpen(false); }}>
      <View style={{ flex: 1, backgroundColor: colors.scrim }}>
        <KeyboardAwareScrollView bottomOffset={28} keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: "center", padding: spacing.lg }}>
          <View style={{ width: "100%", maxWidth: 500, alignSelf: "center" }}>
            <MetalPanel testID="room-name-modal">
              <Heading size={22}>{fxT("Dale nombre a tu sala")}</Heading>
              <Body>{fxT("Una videollamada privada para ti y una persona. Después podrás crear la invitación.")}</Body>
              <CrownField testID="direct-room-title" label={fxT("Nombre de la sala")} value={roomTitle} onChangeText={setRoomTitle} maxLength={80} editable={!busy} onSubmitEditing={() => { void createDirect(startPreference.current); }} />
              {nameError ? <ErrorText>{nameError}</ErrorText> : null}
              <CrownSubmit testID="direct-room-confirm" busy={busy} label={fxT("Crear e invitar")} busyLabel={fxT("Creando…")} icon="video" onPress={() => { void createDirect(startPreference.current); }} />
              <Button testID="direct-room-cancel" label={fxT("Cancelar")} variant="ghost" disabled={busy} onPress={() => setNameOpen(false)} />
            </MetalPanel>
          </View>
        </KeyboardAwareScrollView>
      </View>
    </Modal>
  </Screen>;
}
