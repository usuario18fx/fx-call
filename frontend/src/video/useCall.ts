import { useCallback, useEffect, useRef, useState } from "react";
import { Platform } from "react-native";

import { cameraAudiencePermissions } from "./audience";
import { participantApi } from "@/src/api";
import { attachAudio, getLK, liveKitAvailable, startAudio, stopAudio, unavailableReason } from "./lk";

export type Tile = {
  id: string;
  name: string;
  isLocal: boolean;
  role: string;
  videoTrack: any | null;
  camOn: boolean;
  micOn: boolean;
  quality: "excellent" | "good" | "poor" | "lost" | "unknown";
  speaking: boolean;
};

export type CallStatus = "idle" | "connecting" | "connected" | "reconnecting" | "ended" | "error" | "unavailable";

const EMPTY_AUDIENCE: string[] = [];

const roleOf = (p: any) => {
  try {
    return JSON.parse(p.metadata || "{}").role || "participant";
  } catch {
    return "participant";
  }
};

/** Shared LiveKit call engine for iOS, Android and web (livekit-client on all three). */
export function useCall(roomId: string, enabled: boolean, cameraRequired = false, publicRoom = false, hiddenFrom: string[] = EMPTY_AUDIENCE, startCamera = true, startMicrophone = true) {
  const [status, setStatus] = useState<CallStatus>(liveKitAvailable() ? "idle" : "unavailable");
  const [error, setError] = useState<string | null>(liveKitAvailable() ? null : unavailableReason);
  const [tiles, setTiles] = useState<Tile[]>([]);
  const [micOn, setMicOn] = useState(startMicrophone);
  const [camOn, setCamOn] = useState(cameraRequired || startCamera);
  const [facing, setFacing] = useState<"user" | "environment">("user");
  const roomRef = useRef<any>(null);
  const preflightCamera = useRef<any>(null);
  const hiddenRef = useRef<string[]>(hiddenFrom);
  const [hiddenAudience, setHiddenAudience] = useState<string[]>(hiddenFrom);
  const [cameraBusy, setCameraBusy] = useState(false);
  const cameraBusyRef = useRef(false);
  const applyAudience = useCallback(() => {
    const room = roomRef.current;
    if (!room || !publicRoom) return;
    const LK = getLK();
    const microphone = room.localParticipant.getTrackPublication(LK.Track.Source.Microphone);
    room.localParticipant.setTrackSubscriptionPermissions(false, cameraAudiencePermissions(
      Array.from<string>(room.remoteParticipants.keys()), hiddenRef.current, microphone ? [microphone.trackSid] : [],
    ));
  }, [publicRoom]);
  useEffect(() => {
    hiddenRef.current = hiddenFrom;
    setHiddenAudience(hiddenFrom);
    applyAudience();
  }, [hiddenFrom, applyAudience]);
  const audioCleanup = useRef(new Map<string, () => void>());
  const leaving = useRef(false);
  const retries = useRef(0);
  const generation = useRef(0);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const rebuild = useCallback(() => {
    const room = roomRef.current;
    if (!room) return;
    const LK = getLK();
    applyAudience();
    setCamOn(room.localParticipant.isCameraEnabled);
    const all = [room.localParticipant, ...Array.from(room.remoteParticipants.values())];
    setTiles(
      all.map((p: any) => {
        const pub = p.getTrackPublication(LK.Track.Source.Camera);
        return {
          id: p.identity,
          name: p.name || "Guest",
          isLocal: p === room.localParticipant,
          role: roleOf(p),
          videoTrack: pub && !pub.isMuted && pub.track ? pub.track : null,
          camOn: !!pub && !pub.isMuted,
          micOn: p.isMicrophoneEnabled,
          quality: (p.connectionQuality as Tile["quality"]) || "unknown",
          speaking: p.isSpeaking,
        };
      }),
    );
  }, [applyAudience]);

  const connect = useCallback(async () => {
    if (!liveKitAvailable()) return;
    const session = generation.current;
    leaving.current = false;
    let camera: any | null = null;
    const LK = getLK();
    setStatus("connecting");
    setError(null);
    try {
      await startAudio();
      if (session !== generation.current) return;
      if (cameraRequired) {
        try {
          camera = await LK.createLocalVideoTrack({ facingMode: "user", resolution: LK.VideoPresets.h720.resolution });
        } catch {
          await participantApi(roomId, "/camera-unavailable", { body: {} });
          throw new Error("Activa el permiso de cámara para entrar. Ahora estás en la sala de espera.");
        }
        if (session !== generation.current) { camera?.stop(); return; }
        preflightCamera.current = camera;
      }
      const { server_url, token } = await participantApi<{ server_url: string; token: string }>(roomId, "/media-token", { body: {} });
      if (session !== generation.current) { camera?.stop(); return; }
      const room = new LK.Room({
        adaptiveStream: true,
        dynacast: true,
        videoCaptureDefaults: { resolution: LK.VideoPresets.h720.resolution, facingMode: "user" },
        publishDefaults: { simulcast: true, videoCodec: "vp8" },
      });
      roomRef.current = room;
      if (publicRoom) room.localParticipant.setTrackSubscriptionPermissions(false, []);
      const E = LK.RoomEvent;
      [E.ParticipantConnected, E.ParticipantDisconnected, E.TrackMuted, E.TrackUnmuted, E.LocalTrackPublished,
        E.LocalTrackUnpublished, E.ConnectionQualityChanged, E.ActiveSpeakersChanged, E.TrackUnsubscribed].forEach((ev) => room.on(ev, rebuild));
      room.on(E.TrackPublished, (pub: any) => {
        // Defence in depth: never subscribe to any screen-share source (server never grants it).
        if (pub.source === LK.Track.Source.ScreenShare || pub.source === LK.Track.Source.ScreenShareAudio) pub.setSubscribed(false);
      });
      room.on(E.TrackSubscribed, (track: any, pub: any) => {
        if (pub.source === LK.Track.Source.ScreenShare || pub.source === LK.Track.Source.ScreenShareAudio) {
          pub.setSubscribed(false);
          return;
        }
        if (track.kind === "audio") audioCleanup.current.set(track.sid, attachAudio(track));
        rebuild();
      });
      room.on(E.TrackUnsubscribed, (track: any) => {
        audioCleanup.current.get(track.sid)?.();
        audioCleanup.current.delete(track.sid);
      });
      room.on(E.Reconnecting, () => setStatus("reconnecting"));
      room.on(E.Reconnected, () => setStatus("connected"));
      room.on(E.Disconnected, (reason?: number) => {
        if (session !== generation.current) return;
        audioCleanup.current.forEach((fn) => fn());
        audioCleanup.current.clear();
        roomRef.current = null;
        setTiles([]);
        const R = LK.DisconnectReason;
        if (leaving.current || reason === R.CLIENT_INITIATED) return setStatus("ended");
        if (reason === R.PARTICIPANT_REMOVED || reason === R.ROOM_DELETED) {
          setError(reason === R.ROOM_DELETED ? "The host ended this meeting." : "You were removed from this meeting.");
          return setStatus("ended");
        }
        if (retries.current < 3) {
          retries.current += 1;
          setStatus("reconnecting");
          reconnectTimer.current = setTimeout(() => { if (session === generation.current) void connect(); }, 1500 * retries.current);
        } else {
          setError("Connection lost. Please rejoin.");
          setStatus("error");
        }
      });
      await room.connect(server_url, token);
      if (session !== generation.current) { await room.disconnect(); return; }
      retries.current = 0;
      try {
        if (camera) {
          await room.localParticipant.publishTrack(camera, { source: LK.Track.Source.Camera });
          if (preflightCamera.current === camera) preflightCamera.current = null;
          camera = null;
        } else await room.localParticipant.setCameraEnabled(cameraRequired || startCamera);
        setCamOn(cameraRequired || startCamera);
        if (cameraRequired) await participantApi(roomId, "/camera-ready", { body: {} });
      } catch (e) {
        setCamOn(false);
        if (cameraRequired) {
          await room.disconnect();
          await participantApi(roomId, "/camera-unavailable", { body: {} }).catch(() => {});
          throw e;
        }
      }
      if (session !== generation.current) { await room.disconnect(); return; }
      try {
        await room.localParticipant.setMicrophoneEnabled(startMicrophone);
        setMicOn(startMicrophone);
      } catch {
        setMicOn(false);
      }
      if (session !== generation.current) { await room.disconnect(); return; }
      setStatus("connected");
      rebuild();
    } catch (e) {
      camera?.stop();
      if (session !== generation.current) return;
      preflightCamera.current?.stop();
      preflightCamera.current = null;
      await roomRef.current?.disconnect();
      setStatus("error");
      setError(e instanceof Error ? e.message : "Could not connect to the secure video server.");
    }
  }, [roomId, rebuild, cameraRequired, publicRoom, startCamera, startMicrophone]);

  useEffect(() => {
    if (!enabled || status !== "idle") return;
    connect();
  }, [enabled, status, connect]);

  useEffect(
    () => () => {
      leaving.current = true;
      generation.current += 1;
      preflightCamera.current?.stop();
      preflightCamera.current = null;
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
      audioCleanup.current.forEach((cleanup) => cleanup());
      audioCleanup.current.clear();
      roomRef.current?.disconnect();
      if (Platform.OS !== "web" && liveKitAvailable()) stopAudio().catch(() => {});
    },
    [],
  );

  const report = (state: { camera_on?: boolean; mic_on?: boolean }) => participantApi(roomId, "/state", { body: state }).catch(() => {});

  const toggleMic = async () => {
    const next = !micOn;
    setMicOn(next);
    await roomRef.current?.localParticipant.setMicrophoneEnabled(next).catch(() => setMicOn(!next));
    report({ mic_on: next });
    rebuild();
  };

  const toggleCam = async () => {
    if (cameraBusyRef.current || !roomRef.current || status !== "connected") return;
    cameraBusyRef.current = true;
    setCameraBusy(true);
    const next = !camOn;
    try {
      if (cameraRequired && !next) await participantApi(roomId, "/camera-pause", { body: {} });
      await roomRef.current.localParticipant.setCameraEnabled(next);
      if (cameraRequired && next) await participantApi(roomId, "/camera-ready", { body: {} });
      setCamOn(next);
      setError(null);
      report({ camera_on: next });
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo cambiar la cámara");
    } finally {
      setCameraBusy(false);
      cameraBusyRef.current = false;
      rebuild();
    }
  };

  const setCameraAudience = async (targetId: string, hidden: boolean) => {
    await participantApi(roomId, `/camera-audience/${targetId}`, { body: { hidden } });
    hiddenRef.current = hidden ? Array.from(new Set([...hiddenRef.current, targetId])) : hiddenRef.current.filter((id) => id !== targetId);
    applyAudience();
    setHiddenAudience([...hiddenRef.current]);
  };

  const flipCamera = async () => {
    const LK = getLK();
    const pub = roomRef.current?.localParticipant.getTrackPublication(LK.Track.Source.Camera);
    const next = facing === "user" ? "environment" : "user";
    try {
      await pub?.track?.restartTrack({ facingMode: next });
      setFacing(next);
    } catch {
      // device has a single camera
    }
    rebuild();
  };

  const leave = async () => {
    leaving.current = true;
    await roomRef.current?.disconnect();
    await participantApi(roomId, "/leave", { body: {} }).catch(() => {});
    setStatus("ended");
  };

  /** Server revoked our subscribe permission (privacy restriction) or similar — fetch a fresh token. */
  const reconnectFresh = async () => {
    leaving.current = true;
    await roomRef.current?.disconnect();
    leaving.current = false;
    retries.current = 0;
    await connect();
  };

  return { status, error, tiles, micOn, camOn, facing, cameraBusy, hiddenAudience, setCameraAudience, toggleMic, toggleCam, flipCamera, leave, reconnectFresh, retry: connect };
}
