import React, { useState, useEffect, useRef } from 'react';
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  Share2,
  Users,
  MessageSquare,
  Sparkles,
  ShieldCheck,
  PhoneOff,
  LayoutGrid,
  Maximize2,
  Minimize2,
  Smile,
  MoreVertical,
  Hand,
  Settings,
  Lock,
  Wifi,
  Volume2,
  HelpCircle,
  Pin,
  Flame,
  Heart,
  ThumbsUp,
  Crown,
  Lightbulb,
  Radio,
  FileText
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { MeetingConfig, Participant, ChatMessage, VideoLayout } from '../types';

interface ActiveMeetingRoomProps {
  config: MeetingConfig;
  onEndMeeting: () => void;
  lang: 'es' | 'en';
}

export const ActiveMeetingRoom: React.FC<ActiveMeetingRoomProps> = ({
  config,
  onEndMeeting,
  lang,
}) => {
  const [isMuted, setIsMuted] = useState(config.isAudioMuted);
  const [isVideoOff, setIsVideoOff] = useState(config.isVideoDisabled);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [activeSidePanel, setActiveSidePanel] = useState<'none' | 'participants' | 'chat' | 'ai' | 'security'>('none');
  const [layout, setLayout] = useState<VideoLayout>('split');
  const [callDurationSeconds, setCallDurationSeconds] = useState(142);
  const [isHandRaised, setIsHandRaised] = useState(false);
  const [floatingEmojis, setFloatingEmojis] = useState<{ id: number; emoji: string; left: number }[]>([]);
  
  // Real camera video element
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Simulated peer participant
  const [peer, setPeer] = useState<Participant>({
    id: 'peer-1',
    name: 'Elena Vance · Lead Architect',
    role: 'co-host',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
    initials: 'EV',
    isAudioOn: true,
    isVideoOn: true,
    isSpeaking: true,
    isHandRaised: false,
    isScreenSharing: false,
    connectionQuality: 'excellent',
    networkPing: 18,
  });

  // Simulated live chat messages
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'm1',
      senderId: 'peer-1',
      senderName: 'Elena Vance',
      avatar: 'EV',
      text: lang === 'es' ? '¡Hola! He preparado el documento del proyecto para revisarlo.' : 'Hello! I prepared the project roadmap for our review.',
      timestamp: '10:32 AM',
    },
    {
      id: 'm2',
      senderId: 'user',
      senderName: config.hostName || 'Fx User',
      avatar: 'FX',
      text: lang === 'es' ? 'Excelente, el audio se escucha con total claridad cuántica.' : 'Great, the audio comes through with crystal clarity.',
      timestamp: '10:33 AM',
      isHost: true,
    },
  ]);
  const [chatInput, setChatInput] = useState('');

  // Simulated AI Copilot live notes
  const [aiNotes, setAiNotes] = useState<string[]>([
    lang === 'es' ? 'Arquitectura del sistema validada con cifrado 256-bit.' : 'System architecture validated with 256-bit encryption.',
    lang === 'es' ? 'Elena propuso desplegar la fase 2 antes del viernes.' : 'Elena suggested deploying phase 2 before Friday.',
    lang === 'es' ? 'Acción pendiente: Sincronizar llaves de acceso.' : 'Action item: Synchronize quantum access keys.',
  ]);

  // Timer loop
  useEffect(() => {
    const timer = setInterval(() => {
      setCallDurationSeconds(s => s + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Simulated speaking toggle for peer
  useEffect(() => {
    const peerSpeakTimer = setInterval(() => {
      setPeer(prev => ({
        ...prev,
        isSpeaking: Math.random() > 0.35,
      }));
    }, 2800);
    return () => clearInterval(peerSpeakTimer);
  }, []);

  // Web camera activation
  useEffect(() => {
    let active = true;
    async function setupCamera() {
      if (isVideoOff) {
        if (streamRef.current) {
          streamRef.current.getTracks().forEach(t => t.stop());
          streamRef.current = null;
        }
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        if (active && videoRef.current) {
          streamRef.current = stream;
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      } catch {
        // Fallback to simulated feed
      }
    }
    setupCamera();
    return () => {
      active = false;
      if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
    };
  }, [isVideoOff]);

  const formatTimer = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleSendReaction = (emoji: string) => {
    const id = Date.now();
    const left = Math.floor(Math.random() * 60) + 20; // 20% to 80%
    setFloatingEmojis(prev => [...prev, { id, emoji, left }]);

    if (emoji === '👑' || emoji === '🔥' || emoji === '🎉') {
      confetti({
        particleCount: 30,
        spread: 60,
        origin: { y: 0.85 },
      });
    }

    setTimeout(() => {
      setFloatingEmojis(prev => prev.filter(e => e.id !== id));
    }, 2500);
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    const newMsg: ChatMessage = {
      id: Date.now().toString(),
      senderId: 'user',
      senderName: config.hostName || 'Fx User',
      avatar: 'FX',
      text: chatInput.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isHost: true,
    };

    setMessages(prev => [...prev, newMsg]);
    setChatInput('');

    // Simulated peer auto-reply after 3s
    setTimeout(() => {
      setMessages(prev => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          senderId: 'peer-1',
          senderName: 'Elena Vance',
          avatar: 'EV',
          text: lang === 'es' ? 'Recibido. Estoy de acuerdo con ese punto.' : 'Got it. I agree with that point.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    }, 2800);
  };

  return (
    <div className="relative flex h-[calc(100vh-4rem)] w-full flex-col overflow-hidden bg-[#05080C] select-none">
      
      {/* Top HUD Floating Control Bar */}
      <div className="z-20 flex h-14 items-center justify-between border-b border-slate-800/80 bg-[#080E14]/90 px-4 sm:px-6 backdrop-blur-xl">
        
        {/* Left: Security and Meeting Info */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 rounded-lg bg-emerald-950/40 border border-emerald-500/30 px-2.5 py-1 text-xs text-emerald-300">
            <Lock className="h-3.5 w-3.5 text-emerald-400" />
            <span className="font-semibold">{lang === 'es' ? 'Sala Encriptada E2EE' : 'Encrypted Chamber'}</span>
          </div>

          <div className="hidden sm:flex items-center gap-2 text-xs font-mono text-slate-300 bg-slate-900/80 border border-slate-700/60 px-2.5 py-1 rounded-lg">
            <Radio className="h-3 w-3 text-sky-400 animate-pulse" />
            <span>ID: {config.meetingId}</span>
          </div>

          <div className="flex items-center gap-1.5 rounded-lg bg-slate-900/60 px-2.5 py-1 text-xs font-mono text-slate-300">
            <span className="h-2 w-2 rounded-full bg-rose-500 animate-pulse" />
            <span className="font-bold">{formatTimer(callDurationSeconds)}</span>
          </div>
        </div>

        {/* Center: Network Quality & Quality Tag */}
        <div className="hidden md:flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs text-slate-400 bg-slate-900/40 px-3 py-1 rounded-full border border-slate-800">
            <Wifi className="h-3.5 w-3.5 text-emerald-400" />
            <span>18ms Ping</span>
            <span className="text-slate-600">|</span>
            <span className="text-sky-400 font-semibold">1080p60 HDR</span>
          </div>
        </div>

        {/* Right: Layout Switcher & Fullscreen */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setLayout(layout === 'split' ? 'gallery' : layout === 'gallery' ? 'spotlight' : 'split')}
            className="flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-[#0E1A24] px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:border-sky-500/50 hover:bg-[#142636] transition-all"
            title="Cambiar distribución de video"
          >
            <LayoutGrid className="h-3.5 w-3.5 text-sky-400" />
            <span className="hidden sm:inline">
              {layout === 'split' ? '1 a 1' : layout === 'gallery' ? (lang === 'es' ? 'Galería' : 'Gallery') : (lang === 'es' ? 'Foco' : 'Spotlight')}
            </span>
          </button>
        </div>

      </div>

      {/* Main Video Arena Area + Floating Side Panels */}
      <div className="relative flex flex-1 overflow-hidden p-3 sm:p-4 gap-3">
        
        {/* Video Stage */}
        <div className="relative flex flex-1 items-center justify-center overflow-hidden rounded-2xl border border-slate-800/90 bg-[#070B0F] shadow-inner">
          
          {/* Floating Emoji Reactions Overlay */}
          <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden">
            {floatingEmojis.map(item => (
              <div
                key={item.id}
                className="absolute bottom-20 text-3xl animate-bounce"
                style={{
                  left: `${item.left}%`,
                  animation: 'floatUp 2.4s ease-out forwards',
                }}
              >
                {item.emoji}
              </div>
            ))}
          </div>

          {/* Screen Share Mode */}
          {isScreenSharing ? (
            <div className="relative flex h-full w-full flex-col items-center justify-center bg-[#091118] p-4">
              <div className="relative aspect-video w-full max-w-4xl overflow-hidden rounded-xl border border-sky-500/40 bg-gradient-to-br from-[#0F1D2A] via-[#0A141E] to-[#04080D] p-6 shadow-2xl flex flex-col justify-between">
                
                {/* Share Mock Header */}
                <div className="flex items-center justify-between border-b border-sky-500/20 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="flex h-3 w-3 rounded-full bg-sky-400 animate-ping" />
                    <span className="text-xs font-bold text-sky-300">
                      {lang === 'es' ? 'Compartiendo: Presentación Cuántica FX 2026' : 'Sharing: Quantum Presentation Deck'}
                    </span>
                  </div>
                  <span className="rounded bg-sky-500/20 px-2 py-0.5 text-[10px] font-mono font-bold text-sky-300">
                    4K LIVE STREAM
                  </span>
                </div>

                {/* Share Mock Visual Graphics */}
                <div className="grid grid-cols-3 gap-4 my-auto">
                  <div className="rounded-xl border border-slate-700/80 bg-[#0A1520]/80 p-4 text-center">
                    <div className="text-2xl font-black text-sky-400">99.99%</div>
                    <div className="text-[11px] text-slate-400 mt-1">{lang === 'es' ? 'Uptime Cuántico' : 'Quantum Uptime'}</div>
                  </div>
                  <div className="rounded-xl border border-slate-700/80 bg-[#0A1520]/80 p-4 text-center">
                    <div className="text-2xl font-black text-emerald-400">&lt; 20ms</div>
                    <div className="text-[11px] text-slate-400 mt-1">{lang === 'es' ? 'Latencia Ultra-Baja' : 'Ultra-Low Latency'}</div>
                  </div>
                  <div className="rounded-xl border border-slate-700/80 bg-[#0A1520]/80 p-4 text-center">
                    <div className="text-2xl font-black text-purple-400">256-Bit</div>
                    <div className="text-[11px] text-slate-400 mt-1">{lang === 'es' ? 'Cifrado Grado Militar' : 'Military Encryption'}</div>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-400 border-t border-slate-800 pt-3">
                  <span>{lang === 'es' ? 'Diapositiva 4 de 12 · FX High-Security Architecture' : 'Slide 4 of 12 · Architecture'}</span>
                  <button
                    onClick={() => setIsScreenSharing(false)}
                    className="rounded-lg bg-rose-500/20 border border-rose-500/40 px-3 py-1 text-xs font-bold text-rose-300 hover:bg-rose-500/30 transition-colors"
                  >
                    {lang === 'es' ? 'Dejar de Compartir' : 'Stop Sharing'}
                  </button>
                </div>
              </div>

              {/* PiP of Remote Peer */}
              <div className="absolute bottom-6 right-6 h-36 w-52 overflow-hidden rounded-xl border border-slate-700 bg-black shadow-2xl">
                <img
                  src={peer.avatar}
                  alt={peer.name}
                  className="h-full w-full object-cover"
                />
                <div className="absolute bottom-1.5 left-1.5 flex items-center gap-1 rounded bg-black/70 px-1.5 py-0.5 text-[10px] text-white backdrop-blur-md">
                  <span>Elena Vance</span>
                </div>
              </div>
            </div>
          ) : (
            /* Split 1-on-1 or Gallery View */
            <div className={`grid h-full w-full gap-3 p-2 sm:p-3 ${
              layout === 'split' ? 'grid-cols-1 md:grid-cols-2' : layout === 'gallery' ? 'grid-cols-2' : 'grid-cols-1'
            }`}>
              
              {/* User Tile */}
              <div className="group relative flex h-full w-full items-center justify-center overflow-hidden rounded-xl border border-slate-800 bg-[#0B131A] shadow-xl">
                {!isVideoOff ? (
                  <div className="relative h-full w-full flex items-center justify-center">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="h-full w-full object-cover -scale-x-100"
                    />
                    {!streamRef.current && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-tr from-[#0F1E2B] to-[#050C10]">
                        <div className="flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-tr from-sky-500 to-indigo-600 shadow-xl">
                          <span className="text-2xl font-black text-white">Fx</span>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center">
                    <div className="flex h-28 w-28 items-center justify-center rounded-full bg-gradient-to-tr from-amber-600 to-orange-500 shadow-xl">
                      <span className="text-3xl font-extrabold text-white">Fx</span>
                    </div>
                  </div>
                )}

                {/* User Badges */}
                <div className="absolute bottom-3 left-3 flex items-center gap-2">
                  <div className="flex items-center gap-1.5 rounded-lg bg-black/70 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-md border border-white/10">
                    {isMuted ? <MicOff className="h-3 w-3 text-rose-400" /> : <Mic className="h-3 w-3 text-emerald-400" />}
                    <span>{config.hostName} (Tú)</span>
                  </div>
                  {isHandRaised && (
                    <div className="flex items-center gap-1 rounded-lg bg-amber-500/80 px-2 py-1 text-xs font-bold text-white shadow-lg animate-bounce">
                      <Hand className="h-3.5 w-3.5" />
                      <span>{lang === 'es' ? 'Mano Levantada' : 'Hand Raised'}</span>
                    </div>
                  )}
                </div>

                <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button className="rounded-lg bg-black/60 p-1.5 text-slate-300 hover:text-white backdrop-blur-md">
                    <Pin className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Remote Peer Tile (Elena Vance) */}
              <div className={`group relative flex h-full w-full items-center justify-center overflow-hidden rounded-xl border transition-all ${
                peer.isSpeaking 
                  ? 'border-emerald-500/80 shadow-lg shadow-emerald-950/50 ring-2 ring-emerald-500/30' 
                  : 'border-slate-800 bg-[#0B131A]'
              }`}>
                <img
                  src={peer.avatar}
                  alt={peer.name}
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                />

                {/* Remote Speaking Audio Wave Overlay */}
                {peer.isSpeaking && (
                  <div className="absolute top-3 left-3 flex items-center gap-1.5 rounded-lg bg-emerald-950/80 border border-emerald-500/40 px-2.5 py-1 text-[11px] font-bold text-emerald-300 backdrop-blur-md">
                    <div className="flex items-end gap-0.5 h-3">
                      <span className="w-0.5 bg-emerald-400 rounded-full animate-wave-bar" style={{ animationDelay: '0ms' }} />
                      <span className="w-0.5 bg-emerald-400 rounded-full animate-wave-bar" style={{ animationDelay: '200ms' }} />
                      <span className="w-0.5 bg-emerald-400 rounded-full animate-wave-bar" style={{ animationDelay: '400ms' }} />
                    </div>
                    <span>{lang === 'es' ? 'Hablando...' : 'Speaking...'}</span>
                  </div>
                )}

                {/* Peer Badge */}
                <div className="absolute bottom-3 left-3 flex items-center gap-1.5 rounded-lg bg-black/70 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-md border border-white/10">
                  <Mic className="h-3 w-3 text-emerald-400" />
                  <span>{peer.name}</span>
                </div>

                <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
                  <button className="rounded-lg bg-black/60 p-1.5 text-slate-300 hover:text-white backdrop-blur-md">
                    <Pin className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

            </div>
          )}

        </div>

        {/* Dynamic Side Drawer (Participants, Chat, AI Copilot, Security) */}
        {activeSidePanel !== 'none' && (
          <div className="relative w-80 sm:w-88 flex flex-col rounded-2xl border border-slate-800 bg-[#0B141C] shadow-2xl backdrop-blur-2xl ring-1 ring-white/5 animate-in slide-in-from-right duration-200">
            
            {/* Drawer Header */}
            <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
              <div className="flex items-center gap-2">
                {activeSidePanel === 'participants' && <Users className="h-4 w-4 text-sky-400" />}
                {activeSidePanel === 'chat' && <MessageSquare className="h-4 w-4 text-sky-400" />}
                {activeSidePanel === 'ai' && <Sparkles className="h-4 w-4 text-purple-400" />}
                {activeSidePanel === 'security' && <ShieldCheck className="h-4 w-4 text-emerald-400" />}
                
                <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                  {activeSidePanel === 'participants' && (lang === 'es' ? 'Participantes (2)' : 'Participants (2)')}
                  {activeSidePanel === 'chat' && (lang === 'es' ? 'Chat de la Reunión' : 'Meeting Chat')}
                  {activeSidePanel === 'ai' && (lang === 'es' ? 'AI Copilot & Notas' : 'AI Copilot & Notes')}
                  {activeSidePanel === 'security' && (lang === 'es' ? 'Seguridad y Permisos' : 'Security Vault')}
                </h3>
              </div>

              <button
                onClick={() => setActiveSidePanel('none')}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                ✕
              </button>
            </div>

            {/* Participants View */}
            {activeSidePanel === 'participants' && (
              <div className="flex flex-1 flex-col p-4 space-y-3 overflow-y-auto">
                <div className="flex items-center justify-between rounded-xl bg-slate-900/60 p-2.5 border border-slate-800">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-tr from-sky-500 to-indigo-600 text-xs font-bold text-white">
                      FX
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white">{config.hostName} (Host, Tú)</div>
                      <div className="text-[10px] text-sky-400">{lang === 'es' ? 'Anfitrión principal' : 'Main Host'}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-400">
                    {isMuted ? <MicOff className="h-3.5 w-3.5 text-rose-400" /> : <Mic className="h-3.5 w-3.5 text-emerald-400" />}
                    {isVideoOff ? <VideoOff className="h-3.5 w-3.5 text-amber-400" /> : <Video className="h-3.5 w-3.5 text-sky-400" />}
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-xl bg-slate-900/60 p-2.5 border border-slate-800">
                  <div className="flex items-center gap-2.5">
                    <img src={peer.avatar} alt={peer.name} className="h-8 w-8 rounded-full object-cover" />
                    <div>
                      <div className="text-xs font-bold text-white">{peer.name}</div>
                      <div className="text-[10px] text-slate-400">Co-Host</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-400">
                    <Mic className="h-3.5 w-3.5 text-emerald-400" />
                    <Video className="h-3.5 w-3.5 text-sky-400" />
                  </div>
                </div>

                <div className="mt-auto pt-4 border-t border-slate-800 space-y-2">
                  <button className="w-full rounded-xl border border-slate-700 bg-slate-800/80 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700">
                    {lang === 'es' ? 'Silenciar a todos' : 'Mute All'}
                  </button>
                  <button className="w-full rounded-xl bg-sky-600/30 border border-sky-500/40 py-2 text-xs font-bold text-sky-300 hover:bg-sky-600/50">
                    {lang === 'es' ? 'Invitar más participantes' : 'Invite Attendees'}
                  </button>
                </div>
              </div>
            )}

            {/* Chat View */}
            {activeSidePanel === 'chat' && (
              <div className="flex flex-1 flex-col overflow-hidden">
                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  {messages.map(msg => (
                    <div key={msg.id} className={`flex flex-col ${msg.isHost ? 'items-end' : 'items-start'}`}>
                      <div className="flex items-center gap-1.5 mb-1 text-[10px] text-slate-400">
                        <span className="font-semibold text-slate-300">{msg.senderName}</span>
                        <span>{msg.timestamp}</span>
                      </div>
                      <div className={`rounded-2xl px-3.5 py-2 text-xs max-w-[85%] ${
                        msg.isHost
                          ? 'bg-gradient-to-r from-sky-600 to-blue-600 text-white rounded-tr-none'
                          : 'bg-slate-800 text-slate-200 rounded-tl-none border border-slate-700'
                      }`}>
                        {msg.text}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Chat Input */}
                <form onSubmit={handleSendMessage} className="p-3 border-t border-slate-800 flex items-center gap-2 bg-[#080E14]">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={e => setChatInput(e.target.value)}
                    placeholder={lang === 'es' ? 'Escribe un mensaje...' : 'Type a message...'}
                    className="flex-1 rounded-xl border border-slate-700 bg-[#0E1720] px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-sky-500 px-3 py-2 text-xs font-bold text-white hover:bg-sky-400"
                  >
                    {lang === 'es' ? 'Enviar' : 'Send'}
                  </button>
                </form>
              </div>
            )}

            {/* AI Copilot View */}
            {activeSidePanel === 'ai' && (
              <div className="flex flex-1 flex-col p-4 space-y-3 overflow-y-auto">
                <div className="rounded-xl border border-purple-500/30 bg-purple-950/20 p-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-purple-300 mb-1">
                    <Sparkles className="h-4 w-4 text-purple-400 animate-spin" />
                    <span>{lang === 'es' ? 'Transcripción y Resumen en Vivo' : 'Live Transcript & Summary'}</span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    {lang === 'es' ? 'FX AI analiza la conversación para resumir decisiones clave.' : 'FX AI summarizes key decisions and takeaways in real-time.'}
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">
                    {lang === 'es' ? 'Puntos Clave Detectados' : 'Detected Action Items'}
                  </div>
                  {aiNotes.map((note, idx) => (
                    <div key={idx} className="flex items-start gap-2 rounded-lg bg-slate-900/60 p-2.5 text-xs text-slate-300 border border-slate-800">
                      <span className="h-1.5 w-1.5 rounded-full bg-purple-400 mt-1.5 shrink-0" />
                      <span>{note}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Security View */}
            {activeSidePanel === 'security' && (
              <div className="flex flex-1 flex-col p-4 space-y-3 overflow-y-auto text-xs">
                <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900/60 border border-slate-800">
                  <span className="text-slate-300">{lang === 'es' ? 'Bloquear Sala' : 'Lock Meeting'}</span>
                  <input type="checkbox" defaultChecked className="h-4 w-4 rounded bg-slate-800 accent-emerald-500" />
                </div>
                <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900/60 border border-slate-800">
                  <span className="text-slate-300">{lang === 'es' ? 'Habilitar Sala de Espera' : 'Enable Waiting Room'}</span>
                  <input type="checkbox" defaultChecked className="h-4 w-4 rounded bg-slate-800 accent-emerald-500" />
                </div>
                <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900/60 border border-slate-800">
                  <span className="text-slate-300">{lang === 'es' ? 'Permitir Compartir Pantalla' : 'Allow Screen Share'}</span>
                  <input type="checkbox" defaultChecked className="h-4 w-4 rounded bg-slate-800 accent-emerald-500" />
                </div>
              </div>
            )}

          </div>
        )}

      </div>

      {/* Visionary Floating Control Dock (Zoom + Next-Gen Cockpit) */}
      <div className="z-30 flex items-center justify-center pb-4 pt-2 px-4">
        <div className="flex items-center gap-2 sm:gap-3 rounded-2xl border border-slate-700/80 bg-[#0B151F]/90 px-4 py-2.5 shadow-2xl backdrop-blur-2xl ring-1 ring-white/10">
          
          {/* Audio Mic Toggle */}
          <button
            onClick={() => setIsMuted(!isMuted)}
            className={`flex flex-col items-center justify-center h-12 w-12 rounded-xl transition-all ${
              isMuted
                ? 'bg-rose-950/80 border border-rose-500/50 text-rose-300 hover:bg-rose-900'
                : 'bg-slate-800/80 border border-slate-700 text-slate-200 hover:bg-slate-700/80 hover:text-white'
            }`}
            title={isMuted ? 'Activar micrófono' : 'Silenciar micrófono'}
          >
            {isMuted ? <MicOff className="h-5 w-5 text-rose-400" /> : <Mic className="h-5 w-5 text-emerald-400" />}
            <span className="text-[9px] font-bold mt-0.5">{isMuted ? 'Muted' : 'Mic'}</span>
          </button>

          {/* Video Camera Toggle */}
          <button
            onClick={() => setIsVideoOff(!isVideoOff)}
            className={`flex flex-col items-center justify-center h-12 w-12 rounded-xl transition-all ${
              isVideoOff
                ? 'bg-amber-950/80 border border-amber-500/50 text-amber-300 hover:bg-amber-900'
                : 'bg-slate-800/80 border border-slate-700 text-slate-200 hover:bg-slate-700/80 hover:text-white'
            }`}
            title={isVideoOff ? 'Activar cámara' : 'Apagar cámara'}
          >
            {isVideoOff ? <VideoOff className="h-5 w-5 text-amber-400" /> : <Video className="h-5 w-5 text-sky-400" />}
            <span className="text-[9px] font-bold mt-0.5">{isVideoOff ? 'No Cam' : 'Video'}</span>
          </button>

          {/* Screen Share */}
          <button
            onClick={() => setIsScreenSharing(!isScreenSharing)}
            className={`flex flex-col items-center justify-center h-12 w-12 rounded-xl transition-all ${
              isScreenSharing
                ? 'bg-sky-500 text-white shadow-lg shadow-sky-500/40'
                : 'bg-slate-800/80 border border-slate-700 text-slate-200 hover:bg-slate-700/80 hover:text-white'
            }`}
            title="Compartir pantalla"
          >
            <Share2 className="h-5 w-5" />
            <span className="text-[9px] font-bold mt-0.5">{lang === 'es' ? 'Share' : 'Share'}</span>
          </button>

          {/* Participants */}
          <button
            onClick={() => setActiveSidePanel(activeSidePanel === 'participants' ? 'none' : 'participants')}
            className={`relative flex flex-col items-center justify-center h-12 w-12 rounded-xl transition-all ${
              activeSidePanel === 'participants'
                ? 'bg-sky-600/30 border border-sky-400 text-sky-300'
                : 'bg-slate-800/80 border border-slate-700 text-slate-200 hover:bg-slate-700/80 hover:text-white'
            }`}
            title="Participantes"
          >
            <Users className="h-5 w-5" />
            <span className="text-[9px] font-bold mt-0.5">2</span>
          </button>

          {/* Chat */}
          <button
            onClick={() => setActiveSidePanel(activeSidePanel === 'chat' ? 'none' : 'chat')}
            className={`relative flex flex-col items-center justify-center h-12 w-12 rounded-xl transition-all ${
              activeSidePanel === 'chat'
                ? 'bg-sky-600/30 border border-sky-400 text-sky-300'
                : 'bg-slate-800/80 border border-slate-700 text-slate-200 hover:bg-slate-700/80 hover:text-white'
            }`}
            title="Chat"
          >
            <MessageSquare className="h-5 w-5" />
            <span className="text-[9px] font-bold mt-0.5">Chat</span>
            <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-sky-400" />
          </button>

          {/* AI Copilot */}
          <button
            onClick={() => setActiveSidePanel(activeSidePanel === 'ai' ? 'none' : 'ai')}
            className={`flex flex-col items-center justify-center h-12 w-12 rounded-xl transition-all ${
              activeSidePanel === 'ai'
                ? 'bg-purple-600/30 border border-purple-400 text-purple-300 shadow-lg shadow-purple-950/50'
                : 'bg-slate-800/80 border border-slate-700 text-slate-200 hover:bg-slate-700/80 hover:text-white'
            }`}
            title="AI Copilot & Notas"
          >
            <Sparkles className="h-5 w-5 text-purple-400" />
            <span className="text-[9px] font-bold mt-0.5">AI</span>
          </button>

          {/* Reactions bar popover or buttons */}
          <div className="hidden sm:flex items-center gap-1 border-l border-r border-slate-700/80 px-2">
            {['👏', '❤️', '🔥', '👑', '💡'].map(emoji => (
              <button
                key={emoji}
                onClick={() => handleSendReaction(emoji)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-sm hover:bg-slate-700/80 hover:scale-125 transition-transform"
              >
                {emoji}
              </button>
            ))}
          </div>

          {/* Hand Raise */}
          <button
            onClick={() => setIsHandRaised(!isHandRaised)}
            className={`flex flex-col items-center justify-center h-12 w-12 rounded-xl transition-all ${
              isHandRaised
                ? 'bg-amber-500 text-white shadow-lg shadow-amber-500/40'
                : 'bg-slate-800/80 border border-slate-700 text-slate-200 hover:bg-slate-700/80 hover:text-white'
            }`}
            title="Levantar la mano"
          >
            <Hand className="h-5 w-5" />
            <span className="text-[9px] font-bold mt-0.5">{lang === 'es' ? 'Mano' : 'Hand'}</span>
          </button>

          {/* Red Leave / End Meeting Button */}
          <button
            onClick={onEndMeeting}
            className="flex items-center gap-2 rounded-xl bg-rose-600 hover:bg-rose-500 px-4 py-3 text-xs font-bold text-white shadow-lg shadow-rose-950/50 transition-all active:scale-95 ml-2"
          >
            <PhoneOff className="h-4 w-4" />
            <span className="hidden sm:inline uppercase tracking-wider">{lang === 'es' ? 'Finalizar' : 'End Call'}</span>
          </button>

        </div>
      </div>

    </div>
  );
};
