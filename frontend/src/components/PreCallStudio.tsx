import React, { useState, useEffect, useRef } from 'react';
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  Image as ImageIcon,
  Sparkles,
  Volume2,
  ChevronDown,
  Play,
  UserPlus,
  Calendar,
  Lock,
  Radio,
  Sliders,
  Check,
  Copy,
  Info,
  Maximize2,
  Wand2,
  Share2,
  ArrowUpRight,
  RefreshCw,
  UserRound,
  Wifi
} from 'lucide-react';
import { MeetingConfig, AudioDevice, VideoDevice, RoomMode } from '../types';

interface PreCallStudioProps {
  config: MeetingConfig;
  onConfigChange: (updater: (prev: MeetingConfig) => MeetingConfig) => void;
  onStartMeeting: () => void;
  onOpenJoinModal: () => void;
  onOpenScheduleModal: () => void;
  onOpenBackgroundsModal: () => void;
  onOpenSettings?: () => void;
  onRoomModeChange?: (mode: RoomMode) => void;
  roomMode: RoomMode;
  lang: 'es' | 'en';
}

export const PreCallStudio: React.FC<PreCallStudioProps> = ({
  config,
  onConfigChange,
  onStartMeeting,
  onOpenJoinModal,
  onOpenScheduleModal,
  onOpenBackgroundsModal,
  onOpenSettings,
  onRoomModeChange,
  roomMode,
  lang,
}) => {
  const [copiedLink, setCopiedLink] = useState(false);
  const [micLevel, setMicLevel] = useState(25);
  const [isPlayingAudioTest, setIsPlayingAudioTest] = useState(false);
  const [availableMics, setAvailableMics] = useState<AudioDevice[]>([
    { id: 'default-mic', label: 'Micrófono Integrado (MacBook Pro Studio Mic)', isDefault: true },
    { id: 'usb-mic', label: 'Shure MV7X / USB Audio Interface' },
    { id: 'airpods-mic', label: 'AirPods Pro 2 (Audio Bluetooth HD)' },
  ]);
  const [availableCams, setAvailableCams] = useState<VideoDevice[]>([
    { id: 'facetime-cam', label: 'Cámara FaceTime HD (1080p)', isDefault: true },
    { id: 'fx-sensor-cam', label: 'FX 4K Ultra Wide Studio Sensor' },
    { id: 'virtual-cam', label: 'OBS / Camo Virtual Video Driver' },
  ]);

  const [micDropdownOpen, setMicDropdownOpen] = useState(false);
  const [camDropdownOpen, setCamDropdownOpen] = useState(false);
  const [isCameraLoading, setIsCameraLoading] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Attempt real camera access if video is active
  useEffect(() => {
    let active = true;

    async function initCamera() {
      if (config.isVideoDisabled) {
        if (streamRef.current) {
          streamRef.current.getTracks().forEach(t => t.stop());
          streamRef.current = null;
        }
        if (videoRef.current) {
          videoRef.current.srcObject = null;
        }
        return;
      }

      try {
        setIsCameraLoading(true);
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });

        if (active && videoRef.current) {
          streamRef.current = stream;
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      } catch (err) {
        // Fallback to simulated luxury feed if camera permission is denied or in headless sandbox
        console.log('Using simulated camera preview:', err);
      } finally {
        if (active) setIsCameraLoading(false);
      }
    }

    initCamera();

    return () => {
      active = false;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
      }
    };
  }, [config.isVideoDisabled]);

  // Audio VU meter simulation or real audio context
  useEffect(() => {
    if (config.isAudioMuted) {
      setMicLevel(0);
      return;
    }

    const interval = setInterval(() => {
      // Natural voice fluctuations between 30% and 85%
      const base = Math.floor(Math.random() * 55) + 25;
      setMicLevel(base);
    }, 140);

    return () => clearInterval(interval);
  }, [config.isAudioMuted]);

  // Play audio speaker chime test
  const handlePlaySpeakerTest = () => {
    if (isPlayingAudioTest) return;
    setIsPlayingAudioTest(true);

    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, audioCtx.currentTime); // D5
      osc.frequency.exponentialRampToValueAtTime(880, audioCtx.currentTime + 0.3); // A5

      gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.6);

      osc.connect(gain);
      gain.connect(audioCtx.destination);

      osc.start();
      osc.stop(audioCtx.currentTime + 0.6);
    } catch {
      // Audio not supported fallback
    }

    setTimeout(() => {
      setIsPlayingAudioTest(false);
    }, 800);
  };

  const handleCopyLink = () => {
    navigator.clipboard?.writeText(`https://fxcall.private/chamber/${config.meetingId}`);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2200);
  };

  // Background visual styling
  const getBackgroundStyle = () => {
    switch (config.activeBackground) {
      case 'blur-light':
        return { backdropFilter: 'blur(8px)' };
      case 'blur-heavy':
        return { backdropFilter: 'blur(24px)' };
      case 'executive':
        return {
          backgroundImage: 'radial-gradient(circle at 75% 30%, rgba(30, 58, 138, 0.4) 0%, transparent 60%), linear-gradient(135deg, #0b1520 0%, #03070a 100%)',
        };
      case 'cyber':
        return {
          backgroundImage: 'radial-gradient(circle at 20% 80%, rgba(139, 92, 246, 0.35) 0%, transparent 50%), linear-gradient(135deg, #0d1117 0%, #050508 100%)',
        };
      case 'gold':
        return {
          backgroundImage: 'radial-gradient(circle at 50% 50%, rgba(217, 119, 6, 0.25) 0%, transparent 65%), linear-gradient(135deg, #14100c 0%, #060504 100%)',
        };
      default:
        return {};
    }
  };

  // Cinematic mode selector segments for the studio core control
  const roomModeSegments: { mode: RoomMode; id: string; title: string; subtitle: string }[] = [
    {
      mode: 'public',
      id: '01',
      title: lang === 'es' ? 'EN VIVO' : 'LIVE',
      subtitle: lang === 'es' ? 'Público' : 'Public',
    },
    {
      mode: 'direct',
      id: '02',
      title: lang === 'es' ? 'PRIVADO' : 'PRIVATE',
      subtitle: '1:1',
    },
    {
      mode: 'multimedia',
      id: '03',
      title: lang === 'es' ? 'GENERAL' : 'GENERAL',
      subtitle: lang === 'es' ? 'Sala abierta' : 'Open room',
    },
  ];

  const activeModeLabel =
    roomModeSegments.find(segment => segment.mode === roomMode)?.title ?? roomModeSegments[0].title;

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6">
      
      {/* Top Banner Notice: Private Access & Room Type */}
      <div className="relative overflow-hidden rounded-2xl border border-red-500/20 bg-gradient-to-r from-[#0C1A24]/90 via-[#0A1620]/90 to-[#070D12]/90 p-4 sm:p-5 shadow-2xl backdrop-blur-xl">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 h-48 w-48 rounded-full bg-red-500/10 blur-3xl pointer-events-none" />
        
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-red-500/30 bg-red-950/60 shadow-inner">
              <Lock className="h-5 w-5 text-red-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold tracking-widest text-red-400 uppercase">
                  {lang === 'es' ? 'FX CALL · ACCESO PRIVADO' : 'FX CALL · PRIVATE ACCESS'}
                </span>
                <span className="rounded-full bg-emerald-500/20 border border-emerald-500/40 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                  {roomMode === 'direct' ? '1 A 1 DIRECT' : roomMode === 'public' ? 'LOBBY ACTIVO' : 'STUDIO 4K'}
                </span>
              </div>
              <h2 className="text-base sm:text-lg font-bold text-slate-100">
                {roomMode === 'direct' 
                  ? (lang === 'es' ? 'Videollamada Ejecutiva 1 a 1' : '1-on-1 Executive Video Call')
                  : roomMode === 'public'
                  ? (lang === 'es' ? 'Sala Pública con Control de Espera' : 'Public Room with Waiting Lobby')
                  : (lang === 'es' ? 'Multimedia Deck & Presentation' : 'Multimedia Deck & Presentation')}
              </h2>
              <p className="text-xs text-slate-400">
                {lang === 'es' 
                  ? 'Verifica y calibra tu cámara y micrófono antes de invitar a una persona o iniciar la sesión.' 
                  : 'Check and calibrate your camera and microphone before inviting attendees or joining.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-stretch sm:self-auto justify-end">
            <button
              onClick={handleCopyLink}
              className="flex items-center gap-2 rounded-xl border border-slate-700/80 bg-[#101F2C] px-3.5 py-2 text-xs font-semibold text-slate-200 transition-all hover:border-red-500/50 hover:bg-[#162B3D] active:scale-95 shadow-sm"
              title="Copiar enlace de sala"
            >
              {copiedLink ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4 text-red-400" />}
              <span>{copiedLink ? (lang === 'es' ? '¡Enlace Copiado!' : 'Copied!') : (lang === 'es' ? 'Copiar Enlace' : 'Copy Room Link')}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Studio Stage — Cinematic Core */}
      <div className="relative rounded-[28px] border border-white/10 bg-gradient-to-b from-[#0B0B0C] to-[#040404] p-4 sm:p-6 shadow-2xl shadow-black/60">

        {/* Command Bar */}
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-red-500 to-red-700 shadow-lg shadow-red-900/40">
              <span className="text-lg font-black text-white">Fx</span>
              <span className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-emerald-400 border-2 border-[#0B0B0C]" />
            </div>
            <div>
              <p className="text-sm font-black uppercase leading-tight tracking-wide text-white">FX CALL · STUDIO</p>
              <p className="text-xs text-slate-500">{config.hostName}</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 rounded-full border border-red-500/30 bg-red-950/30 px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-red-300">
            <span className="h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse" />
            <span>{lang === 'es' ? 'Vista Previa' : 'Preview'} / 1080P 30</span>
          </div>

          <div className="flex flex-col items-end gap-2">
            <div className="flex items-center gap-2">
              <button
                onClick={onStartMeeting}
                className="flex items-center gap-1.5 rounded-full bg-red-600 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-red-900/40 transition-all hover:bg-red-500 active:scale-95"
              >
                <span>{lang === 'es' ? 'ENTRAR' : 'ENTER'}</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={onOpenSettings ?? onOpenBackgroundsModal}
                className="flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-bold text-slate-200 transition-all hover:border-white/30 hover:bg-white/10 active:scale-95"
              >
                <span>{lang === 'es' ? 'AJUSTES' : 'SETTINGS'}</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-widest text-slate-500">
              <Wifi className="h-3 w-3 text-emerald-400" />
              <span>WIFI 5G</span>
              <span className="h-1 w-1 rounded-full bg-emerald-400" />
              <span>42MS</span>
            </div>
          </div>
        </div>

        {/* Video Stage */}
        <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-white/10 bg-[#050505]">

          {/* Corner brackets */}
          <span className="pointer-events-none absolute left-4 top-4 h-6 w-6 rounded-tl-md border-l-2 border-t-2 border-white/25" />
          <span className="pointer-events-none absolute right-4 top-4 h-6 w-6 rounded-tr-md border-r-2 border-t-2 border-white/25" />
          <span className="pointer-events-none absolute left-4 bottom-4 h-6 w-6 rounded-bl-md border-b-2 border-l-2 border-white/25" />
          <span className="pointer-events-none absolute right-4 bottom-4 h-6 w-6 rounded-br-md border-b-2 border-r-2 border-white/25" />

          {/* Vertical camera label */}
          <div className="pointer-events-none absolute left-6 top-1/2 hidden -translate-y-1/2 -rotate-90 text-[10px] font-bold uppercase tracking-[0.3em] text-slate-600 sm:block">
            CAM / {config.isMirrorMode ? 'FRONT' : 'BACK'}
          </div>

          {/* Real video or simulated background */}
          {!config.isVideoDisabled ? (
            <div className="relative h-full w-full flex items-center justify-center overflow-hidden" style={getBackgroundStyle()}>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`h-full w-full object-cover transition-transform ${config.isMirrorMode ? '-scale-x-100' : ''}`}
              />

              {/* Video Fallback Simulation if stream is null */}
              {(!streamRef.current || isCameraLoading) && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-b from-[#111113] via-[#0a0a0b] to-[#030303]">
                  <div className="relative mb-3 flex h-28 w-28 items-center justify-center rounded-full bg-gradient-to-b from-[#3a3a3e] to-[#1c1c1f] shadow-inner">
                    <UserRound className="h-14 w-14 text-slate-400" strokeWidth={1.25} />
                  </div>
                  <span className="text-sm font-semibold text-slate-300">
                    {lang === 'es' ? 'Sensor de Cámara FX Activo' : 'FX Camera Sensor Active'}
                  </span>
                  <span className="text-xs text-red-400/80">
                    {lang === 'es' ? 'Transmisión simulada en Ultra HD' : 'Ultra HD live simulated stream'}
                  </span>
                </div>
              )}

              {/* Touch-up / Studio Lighting Overlay Glow */}
              {config.isStudioLightingOn && (
                <div className="pointer-events-none absolute inset-0 bg-radial from-red-200/10 via-transparent to-transparent mix-blend-overlay" />
              )}
            </div>
          ) : (
            /* Camera Off State (silhouette avatar) */
            <div className="flex h-full flex-col items-center justify-center bg-gradient-to-b from-[#111113] via-[#0a0a0b] to-[#030303] p-6 text-center">
              <div className="relative mb-4 flex h-32 w-32 items-center justify-center rounded-full bg-gradient-to-b from-[#3a3a3e] to-[#1c1c1f] shadow-inner">
                <UserRound className="h-16 w-16 text-slate-400" strokeWidth={1.25} />
              </div>

              <div className="flex items-center gap-2 text-slate-300 font-semibold text-sm">
                <VideoOff className="h-4 w-4 text-red-400" />
                <span>{lang === 'es' ? 'Tu cámara está desactivada' : 'Your camera is turned off'}</span>
              </div>
              <p className="text-xs text-slate-500 mt-1 max-w-sm">
                {lang === 'es'
                  ? 'Los demás participantes verán tu avatar FX hasta que actives el sensor de video.'
                  : 'Participants will see your FX avatar until you enable video.'}
              </p>
            </div>
          )}

          {/* Floating Live Badges inside Video Preview */}
          <div className="absolute top-4 left-4 flex items-center gap-2 sm:left-14">
            <div className="flex items-center gap-1.5 rounded-lg bg-black/60 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-md border border-white/10">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>{config.hostName} (Host)</span>
            </div>

            {config.isNoiseCancellationOn && (
              <div className="flex items-center gap-1 rounded-lg bg-red-950/60 border border-red-400/30 px-2 py-1 text-[11px] font-medium text-red-300 backdrop-blur-md">
                <Wand2 className="h-3 w-3 text-red-400" />
                <span>AI Voice EQ</span>
              </div>
            )}
          </div>

          {/* Side icon rail */}
          <div className="absolute right-4 top-1/2 flex -translate-y-1/2 flex-col gap-3">
            <button
              onClick={() => onConfigChange(prev => ({ ...prev, isAudioMuted: !prev.isAudioMuted }))}
              className={`flex h-10 w-10 items-center justify-center rounded-full border backdrop-blur-md transition-all active:scale-90 ${
                config.isAudioMuted
                  ? 'border-red-500/50 bg-red-950/80 text-red-300'
                  : 'border-white/15 bg-black/60 text-slate-200 hover:border-white/30'
              }`}
              title={lang === 'es' ? 'Micrófono' : 'Microphone'}
            >
              {config.isAudioMuted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </button>

            <button
              onClick={() => onConfigChange(prev => ({ ...prev, isVideoDisabled: !prev.isVideoDisabled }))}
              className={`flex h-10 w-10 items-center justify-center rounded-full border backdrop-blur-md transition-all active:scale-90 ${
                config.isVideoDisabled
                  ? 'border-red-500/50 bg-red-950/80 text-red-300'
                  : 'border-white/15 bg-black/60 text-slate-200 hover:border-white/30'
              }`}
              title={lang === 'es' ? 'Cámara' : 'Camera'}
            >
              {config.isVideoDisabled ? <VideoOff className="h-4 w-4" /> : <Video className="h-4 w-4" />}
            </button>

            <button
              onClick={() => onConfigChange(prev => ({ ...prev, isMirrorMode: !prev.isMirrorMode }))}
              className={`flex h-10 w-10 items-center justify-center rounded-full border backdrop-blur-md transition-all active:scale-90 ${
                config.isMirrorMode
                  ? 'border-red-500/50 bg-red-950/40 text-red-300'
                  : 'border-white/15 bg-black/60 text-slate-200 hover:border-white/30'
              }`}
              title={lang === 'es' ? 'Reflejar video' : 'Mirror video'}
            >
              <RefreshCw className="h-4 w-4" />
            </button>

            <button
              onClick={onOpenBackgroundsModal}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/60 text-slate-200 backdrop-blur-md transition-all hover:border-red-400/40 hover:text-red-300 active:scale-90"
              title={lang === 'es' ? 'Fondos y Filtros' : 'Backgrounds'}
            >
              <Sparkles className="h-4 w-4" />
            </button>

            <button
              onClick={onOpenSettings}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/60 text-slate-200 backdrop-blur-md transition-all hover:border-white/30 active:scale-90"
              title={lang === 'es' ? 'Ajustes' : 'Settings'}
            >
              <Sliders className="h-4 w-4" />
            </button>
          </div>

          {/* Status caption */}
          <div className="absolute bottom-24 left-4 flex items-center gap-1.5 text-[11px] text-slate-400 sm:left-14">
            <span className={`h-1.5 w-1.5 rounded-full ${config.isVideoDisabled ? 'bg-slate-500' : 'bg-red-500'}`} />
            <span>
              {config.isVideoDisabled
                ? (lang === 'es' ? 'Cámara apagada' : 'Camera off')
                : (lang === 'es' ? 'Cámara lista · sin grabación' : 'Camera ready · not recording')}
            </span>
          </div>

          {/* Guidance text */}
          <div className="absolute bottom-24 left-1/2 hidden w-full -translate-x-1/2 px-4 text-center text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500 sm:block">
            {lang === 'es'
              ? 'Selecciona un modo y pulsa el núcleo para abrir la secuencia'
              : 'Select a mode and press the core to open the session'}
          </div>

          {/* Bottom mode selector pill */}
          <div className="absolute inset-x-3 bottom-3 sm:inset-x-6 sm:bottom-5">
            <div className="relative flex items-center justify-between gap-1 rounded-full border border-white/10 bg-black/80 px-3 py-2.5 backdrop-blur-xl sm:px-5 sm:py-3">
              {roomModeSegments.map(segment => {
                const active = roomMode === segment.mode;
                return (
                  <button
                    key={segment.mode}
                    onClick={() => onRoomModeChange?.(segment.mode)}
                    className={`flex flex-1 flex-col items-center gap-0.5 rounded-full px-2 py-1 text-center transition-colors sm:items-start sm:text-left ${
                      active ? 'text-white' : 'text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    <span className={`text-[10px] font-mono ${active ? 'text-red-400' : 'text-slate-600'}`}>{segment.id}</span>
                    <span className="text-[11px] font-black uppercase tracking-wide sm:text-xs">{segment.title}</span>
                    <span className="hidden text-[10px] text-slate-500 sm:block">{segment.subtitle}</span>
                  </button>
                );
              })}

              <button
                onClick={onStartMeeting}
                className="absolute left-1/3 top-1/2 z-10 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full bg-gradient-to-b from-red-500 to-red-700 text-center text-white shadow-xl shadow-red-900/50 ring-4 ring-black transition-transform hover:scale-105 active:scale-95 sm:h-20 sm:w-20"
              >
                <ArrowUpRight className="h-4 w-4" />
                <span className="text-[9px] font-black uppercase leading-tight">{lang === 'es' ? 'Abrir' : 'Open'}</span>
                <span className="text-[8px] font-bold uppercase leading-tight">{activeModeLabel}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Hardware Devices Selector Row (Zoom-style Selectors) */}
        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-3.5">
          
          {/* Microphone Selector Dropdown */}
          <div className="relative">
            <label className="block text-[11px] font-semibold text-slate-400 mb-1 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Mic className="h-3 w-3 text-red-400" />
                {lang === 'es' ? 'Micrófono de Entrada' : 'Microphone Input'}
              </span>
              <button
                onClick={handlePlaySpeakerTest}
                className="text-[10px] font-bold text-red-400 hover:text-red-300 flex items-center gap-1 transition-colors"
              >
                <Volume2 className="h-3 w-3" />
                <span>{isPlayingAudioTest ? (lang === 'es' ? 'Probando...' : 'Testing...') : (lang === 'es' ? 'Probar Sonido' : 'Test Speaker')}</span>
              </button>
            </label>

            <button
              onClick={() => { setMicDropdownOpen(!micDropdownOpen); setCamDropdownOpen(false); }}
              className="flex w-full items-center justify-between rounded-xl border border-slate-700/80 bg-[#0E1A24] px-3.5 py-2.5 text-xs text-slate-200 transition-all hover:border-red-500/50"
            >
              <div className="flex items-center gap-2 truncate">
                <span className="h-2 w-2 rounded-full bg-emerald-400 shrink-0" />
                <span className="truncate">
                  {availableMics.find(m => m.id === config.selectedMicId)?.label || availableMics[0].label}
                </span>
              </div>
              <ChevronDown className={`h-4 w-4 text-slate-400 transition-transform ${micDropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {micDropdownOpen && (
              <div className="absolute z-30 mt-1.5 w-full rounded-xl border border-slate-700 bg-[#0B151E] p-1.5 shadow-2xl backdrop-blur-xl">
                {availableMics.map(mic => (
                  <button
                    key={mic.id}
                    onClick={() => {
                      onConfigChange(prev => ({ ...prev, selectedMicId: mic.id }));
                      setMicDropdownOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition-colors ${
                      config.selectedMicId === mic.id
                        ? 'bg-red-500/20 text-red-300 font-semibold'
                        : 'text-slate-300 hover:bg-slate-800/60'
                    }`}
                  >
                    <span>{mic.label}</span>
                    {config.selectedMicId === mic.id && <Check className="h-3.5 w-3.5 text-red-400" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Camera Selector Dropdown */}
          <div className="relative">
            <label className="block text-[11px] font-semibold text-slate-400 mb-1 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Video className="h-3 w-3 text-red-400" />
                {lang === 'es' ? 'Cámara de Video' : 'Video Camera Sensor'}
              </span>
              <span className="text-[10px] text-slate-500 font-mono">1080p 60 FPS</span>
            </label>

            <button
              onClick={() => { setCamDropdownOpen(!camDropdownOpen); setMicDropdownOpen(false); }}
              className="flex w-full items-center justify-between rounded-xl border border-slate-700/80 bg-[#0E1A24] px-3.5 py-2.5 text-xs text-slate-200 transition-all hover:border-red-500/50"
            >
              <div className="flex items-center gap-2 truncate">
                <span className="h-2 w-2 rounded-full bg-red-400 shrink-0" />
                <span className="truncate">
                  {availableCams.find(c => c.id === config.selectedCamId)?.label || availableCams[0].label}
                </span>
              </div>
              <ChevronDown className={`h-4 w-4 text-slate-400 transition-transform ${camDropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {camDropdownOpen && (
              <div className="absolute z-30 mt-1.5 w-full rounded-xl border border-slate-700 bg-[#0B151E] p-1.5 shadow-2xl backdrop-blur-xl">
                {availableCams.map(cam => (
                  <button
                    key={cam.id}
                    onClick={() => {
                      onConfigChange(prev => ({ ...prev, selectedCamId: cam.id }));
                      setCamDropdownOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition-colors ${
                      config.selectedCamId === cam.id
                        ? 'bg-red-500/20 text-red-300 font-semibold'
                        : 'text-slate-300 hover:bg-slate-800/60'
                    }`}
                  >
                    <span>{cam.label}</span>
                    {config.selectedCamId === cam.id && <Check className="h-3.5 w-3.5 text-red-400" />}
                  </button>
                ))}
              </div>
            )}
          </div>

        </div>

        {/* Zoom-Style Checkboxes & Quick Settings */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-800/80">
          
          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-300 hover:text-white">
              <input
                type="checkbox"
                checked={config.alwaysShowPreview}
                onChange={e => onConfigChange(prev => ({ ...prev, alwaysShowPreview: e.target.checked }))}
                className="h-4 w-4 rounded border-slate-700 bg-[#0E1A24] text-red-500 focus:ring-red-500/40"
              />
              <span>{lang === 'es' ? 'Mostrar siempre esta vista previa al unirse' : 'Always show this preview when joining'}</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-300 hover:text-white">
              <input
                type="checkbox"
                checked={config.isMirrorMode}
                onChange={e => onConfigChange(prev => ({ ...prev, isMirrorMode: e.target.checked }))}
                className="h-4 w-4 rounded border-slate-700 bg-[#0E1A24] text-red-500 focus:ring-red-500/40"
              />
              <span>{lang === 'es' ? 'Reflejar mi video (Modo Espejo)' : 'Mirror my video'}</span>
            </label>
          </div>

          {/* Primary Action Button (Zoom-Style Blue "Iniciar" Elevated) */}
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <button
              onClick={onOpenJoinModal}
              className="flex-1 sm:flex-initial flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-[#12222E] px-5 py-3 text-xs font-bold text-slate-200 transition-all hover:border-red-500/40 hover:bg-[#182F40] active:scale-95"
            >
              <UserPlus className="h-4 w-4 text-red-400" />
              <span>{lang === 'es' ? 'Unirse a Reunión' : 'Join Meeting'}</span>
            </button>

            <button
              onClick={onStartMeeting}
              className="flex-1 sm:flex-initial flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-500 via-red-600 to-red-700 px-7 py-3 text-xs font-bold text-white shadow-xl shadow-red-600/30 transition-all hover:from-red-400 hover:to-red-600 hover:shadow-red-500/40 active:scale-95 border border-red-400/40"
            >
              <Play className="h-4 w-4 fill-current" />
              <span className="tracking-wide uppercase">{lang === 'es' ? 'Iniciar Reunión' : 'Start Meeting'}</span>
            </button>
          </div>

        </div>

      </div>

      {/* Quick Launch Cards (Schedule, Fast Direct, Studio) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        
        {/* Instant 1-on-1 */}
        <div 
          onClick={onStartMeeting}
          className="group relative cursor-pointer overflow-hidden rounded-2xl border border-red-500/20 bg-gradient-to-br from-[#0F1E2A] to-[#081219] p-5 shadow-lg transition-all duration-300 hover:border-red-400/50 hover:shadow-red-950/50 hover:-translate-y-0.5"
        >
          <div className="flex items-center justify-between">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-500/20 text-red-400 border border-red-500/30">
              <Video className="h-5 w-5" />
            </div>
            <span className="text-[10px] font-bold text-red-400 tracking-wider uppercase">INSTANT</span>
          </div>
          <h3 className="mt-3 text-sm font-bold text-white group-hover:text-red-300 transition-colors">
            {lang === 'es' ? 'Nueva Reunión Rápida' : 'New Instant Meeting'}
          </h3>
          <p className="mt-1 text-xs text-slate-400">
            {lang === 'es' ? 'Inicia un espacio seguro con enlace listo para compartir.' : 'Start a private vault with shareable link.'}
          </p>
        </div>

        {/* Join by ID */}
        <div 
          onClick={onOpenJoinModal}
          className="group relative cursor-pointer overflow-hidden rounded-2xl border border-emerald-500/20 bg-gradient-to-br from-[#0C1F1D] to-[#061413] p-5 shadow-lg transition-all duration-300 hover:border-emerald-400/50 hover:shadow-emerald-950/50 hover:-translate-y-0.5"
        >
          <div className="flex items-center justify-between">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              <UserPlus className="h-5 w-5" />
            </div>
            <span className="text-[10px] font-bold text-emerald-400 tracking-wider uppercase">CONNECT</span>
          </div>
          <h3 className="mt-3 text-sm font-bold text-white group-hover:text-emerald-300 transition-colors">
            {lang === 'es' ? 'Entrar con ID o Enlace' : 'Join with ID or Link'}
          </h3>
          <p className="mt-1 text-xs text-slate-400">
            {lang === 'es' ? 'Conéctate a una llamada existente con opciones de audio/video.' : 'Connect to an existing meeting with custom settings.'}
          </p>
        </div>

        {/* Schedule */}
        <div 
          onClick={onOpenScheduleModal}
          className="group relative cursor-pointer overflow-hidden rounded-2xl border border-purple-500/20 bg-gradient-to-br from-[#181226] to-[#0A0713] p-5 shadow-lg transition-all duration-300 hover:border-purple-400/50 hover:shadow-purple-950/50 hover:-translate-y-0.5"
        >
          <div className="flex items-center justify-between">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-500/20 text-purple-400 border border-purple-500/30">
              <Calendar className="h-5 w-5" />
            </div>
            <span className="text-[10px] font-bold text-purple-400 tracking-wider uppercase">CALENDAR</span>
          </div>
          <h3 className="mt-3 text-sm font-bold text-white group-hover:text-purple-300 transition-colors">
            {lang === 'es' ? 'Programar Reunión' : 'Schedule Meeting'}
          </h3>
          <p className="mt-1 text-xs text-slate-400">
            {lang === 'es' ? 'Crea invitaciones con contraseña y recordatorios.' : 'Plan sessions with passcodes and automated invites.'}
          </p>
        </div>

      </div>

    </div>
  );
};
