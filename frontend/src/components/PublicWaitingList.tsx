import { fxT, useFxLanguage } from '@/src/fxLanguage';
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import React from "react";
import { View } from "react-native";

import { api } from "@/src/api";
import { useAuth } from "@/src/auth";
import { ParticipantRow, type Participant } from "./host-panels";
import { Body, Button, Card, Heading, Icon } from "./ui";
import { colors, spacing } from "@/src/theme";

type PublicRoom = { id: string; title: string; kind?: string; status: string };

/** Requests are fetched and moderated using the existing host-authorized endpoints. */
export function PublicWaitingRoom({ room }: { room: PublicRoom }) {
  useFxLanguage();
  const router = useRouter();
  const { user } = useAuth();
  const q = useQuery({ queryKey: ["dashboard", room.id], queryFn: () => api<{ participants: Participant[]; room: { status: string; locked: boolean } }>(`/rooms/${room.id}/dashboard`), enabled: !!user, refetchInterval: 5000 });
  const waiting = q.data?.participants.filter((person) => person.status === "pending") ?? [];
  return <Card style={{ gap: spacing.md }} testID={`public-waiting-${room.id}`}>
    <Heading size={18}>{room.title}</Heading>
    {q.isLoading ? <Body>Actualizando lista de espera…</Body> : q.isError || !q.data ? <>
      <Body>No se pudo cargar esta lista.</Body>
      <Button testID={`public-waiting-retry-${room.id}`} label={fxT("Reintentar")} compact variant="secondary" onPress={() => { void q.refetch(); }} />
    </> : q.data.room.status !== "active" ? <Body>{fxT("Esta sala ha finalizado.")}</Body> : <>
      {q.data.room.locked ? <Body style={{ color: colors.onWarning }}>Sala bloqueada. Desbloquéala desde administración antes de admitir.</Body> : null}
      {!waiting.length ? <Body style={{ color: colors.muted }}>Sin solicitudes pendientes.</Body> : waiting.map((person) => <ParticipantRow key={person.id} p={person} roomId={room.id} waiting onDone={() => { void q.refetch(); }} />)}
    </>}
    <Button testID={`public-waiting-manage-${room.id}`} label="Abrir administración de espera" icon="users" variant="secondary" onPress={() => router.push({ pathname: "/host/[id]", params: { id: room.id, panel: "waiting" } })} />
  </Card>;
}

export function PublicWaitingList() {
  useFxLanguage();
  const { user } = useAuth();
  const router = useRouter();
  const rooms = useQuery({ queryKey: ["rooms"], queryFn: () => api<PublicRoom[]>("/rooms"), enabled: !!user, refetchInterval: 15000 });
  const publicRooms = rooms.data?.filter((room) => room.kind === "public" && room.status === "active") ?? [];
  return <View style={{ gap: spacing.lg }} testID="public-waiting-list">
    <Heading size={22}>Lista de espera · Pública</Heading>
    <Body style={{ color: colors.muted }}>Acceso directo a las solicitudes de tus salas públicas. No entra a la llamada ni activa tu cámara.</Body>
    {rooms.isLoading ? <Body>Cargando tus salas públicas…</Body> : rooms.isError ? <Card style={{ gap: spacing.md }}>
      <Body>No se pudieron sincronizar las salas.</Body>
      <Button testID="public-rooms-retry" label={fxT("Reintentar")} variant="secondary" onPress={() => { void rooms.refetch(); }} />
    </Card> : !publicRooms.length ? <Card style={{ gap: spacing.md }} testID="public-waiting-empty">
      <Icon name="users" size={32} color={colors.muted} />
      <Heading size={18}>Sin salas públicas abiertas</Heading>
      <Body>Crea una sala pública desde MEETING → ☰ → Crear sala. Sus solicitudes aparecerán aquí.</Body>
      <Button testID="public-go-meeting" label="Ir a MEETING" variant="secondary" onPress={() => router.navigate("/(tabs)/meetings")} />
    </Card> : publicRooms.map((room) => <PublicWaitingRoom key={room.id} room={room} />)}
  </View>;
}
