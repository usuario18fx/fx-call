import React, { useState } from 'react';
import { 
  ShieldCheck, 
  ChevronDown, 
  Settings, 
  Video, 
  Users, 
  Layers, 
  Calendar, 
  UserCircle2, 
  Globe
} from 'lucide-react';
import { RoomMode } from '../types';

interface CrownHeaderProps {
  currentTab: 'room' | 'meetings' | 'account';
  onTabChange: (tab: 'room' | 'meetings' | 'account') => void;
  roomMode: RoomMode;
  onRoomModeChange: (mode: RoomMode) => void;
  onOpenSettings: () => void;
  onOpenSecurity: () => void;
  lang: 'es' | 'en';
  onToggleLang: () => void;
}

export const CrownHeader: React.FC<CrownHeaderProps> = ({
  currentTab,
  onTabChange,
  roomMode,
  onRoomModeChange,
  onOpenSettings,
  onOpenSecurity,
  lang,
  onToggleLang,
}) => {
  const [roomDropdownOpen, setRoomDropdownOpen] = useState(false);

  const getModeLabel = (mode: RoomMode) => {
    switch (mode) {
      case 'direct':
        return lang === 'es' ? 'Videollamada 1 a 1' : '1-on-1 Executive Call';
      case 'public':
        return lang === 'es' ? 'Pública · Sala de Espera' : 'Public · Waiting Room';
      case 'multimedia':
        return lang === 'es' ? 'Multimedia Studio' : 'Multimedia Studio';
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[#1E3342]/80 bg-[#070D12]/90 backdrop-blur-xl transition-all duration-300">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        
        {/* Brand & Crown Crest */}
        <div className="flex items-center gap-3">
          <button 
            onClick={() => onTabChange('room')}
            className="group flex items-center gap-2.5 transition-transform hover:scale-[1.02] focus:outline-none"
          >
            <div className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-sky-500/30 bg-gradient-to-br from-sky-950/80 to-[#0A1620] p-1.5 shadow-lg shadow-sky-950/40">
              <svg 
                viewBox="0 0 24 24" 
                className="h-6 w-6 text-sky-400 drop-shadow-[0_0_8px_rgba(56,189,248,0.7)] transition-all group-hover:text-sky-300" 
                fill="currentColor"
              >
                <path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5zm14 3c0 .6-.4 1-1 1H6c-.6 0-1-.4-1-1v-1h14v1z"/>
              </svg>
              <div className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-emerald-400 ring-2 ring-[#070D12] animate-pulse" />
            </div>

            <div className="flex flex-col text-left">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-black tracking-[0.25em] text-sky-400">FX CALL</span>
                <span className="rounded bg-sky-950/70 border border-sky-500/30 px-1 py-0.2 text-[9px] font-bold tracking-wider text-sky-300">
                  APEX
                </span>
              </div>
              <span className="text-[10px] font-medium tracking-wider text-slate-400/90 uppercase">
                Private Quantum Suite
              </span>
            </div>
          </button>

          {/* Room Mode Dropdown Selector */}
          <div className="relative hidden md:block">
            <button
              onClick={() => setRoomDropdownOpen(!roomDropdownOpen)}
              className="flex items-center gap-2 rounded-lg border border-slate-700/60 bg-[#0E1A24]/80 px-3 py-1.5 text-xs font-semibold text-slate-200 transition-all hover:border-sky-500/50 hover:bg-[#132433]"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-sky-400 animate-ping" />
              <span>{getModeLabel(roomMode)}</span>
              <ChevronDown className={`h-3.5 w-3.5 text-slate-400 transition-transform ${roomDropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {roomDropdownOpen && (
              <div className="absolute left-0 mt-2 w-64 rounded-xl border border-slate-700/80 bg-[#0A141D] p-1.5 shadow-2xl backdrop-blur-2xl ring-1 ring-white/5 z-50">
                <div className="px-2.5 py-1.5 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                  {lang === 'es' ? 'Seleccionar Espacio' : 'Select Chamber'}
                </div>
                
                <button
                  onClick={() => { onRoomModeChange('direct'); setRoomDropdownOpen(false); }}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                    roomMode === 'direct' 
                      ? 'bg-sky-500/20 text-sky-300 font-bold border border-sky-500/40' 
                      : 'text-slate-300 hover:bg-slate-800/60'
                  }`}
                >
                  <Video className="h-4 w-4 text-sky-400" />
                  <div>
                    <div className="font-semibold">{lang === 'es' ? 'Videollamada 1 a 1' : '1-on-1 Direct Call'}</div>
                    <div className="text-[10px] text-slate-400">{lang === 'es' ? 'Cifrado cuántico punto a punto' : 'Peer-to-peer quantum encrypted'}</div>
                  </div>
                </button>

                <button
                  onClick={() => { onRoomModeChange('public'); setRoomDropdownOpen(false); }}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs transition-colors mt-1 ${
                    roomMode === 'public' 
                      ? 'bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/40' 
                      : 'text-slate-300 hover:bg-slate-800/60'
                  }`}
                >
                  <Users className="h-4 w-4 text-emerald-400" />
                  <div>
                    <div className="font-semibold">{lang === 'es' ? 'Pública · Sala de Espera' : 'Public · Waiting Room'}</div>
                    <div className="text-[10px] text-slate-400">{lang === 'es' ? 'Control de acceso y cola de invitados' : 'Lobby gate & guest queue control'}</div>
                  </div>
                </button>

                <button
                  onClick={() => { onRoomModeChange('multimedia'); setRoomDropdownOpen(false); }}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs transition-colors mt-1 ${
                    roomMode === 'multimedia' 
                      ? 'bg-purple-500/20 text-purple-300 font-bold border border-purple-500/40' 
                      : 'text-slate-300 hover:bg-slate-800/60'
                  }`}
                >
                  <Layers className="h-4 w-4 text-purple-400" />
                  <div>
                    <div className="font-semibold">{lang === 'es' ? 'Multimedia Studio' : 'Multimedia Studio'}</div>
                    <div className="text-[10px] text-slate-400">{lang === 'es' ? 'Pizarra, streaming 4K y decks' : 'Whiteboard, 4K decks & media'}</div>
                  </div>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Center Navigation Tabs (ROOM, MEETING, ACCOUNT) */}
        <nav className="flex items-center rounded-xl border border-slate-800/90 bg-[#091219]/90 p-1 shadow-inner">
          <button
            onClick={() => onTabChange('room')}
            className={`flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-bold tracking-wider transition-all ${
              currentTab === 'room'
                ? 'bg-gradient-to-r from-sky-600 to-sky-700 text-white shadow-md shadow-sky-950/60 border border-sky-400/40'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
            }`}
          >
            <Video className="h-3.5 w-3.5" />
            <span>ROOM</span>
          </button>

          <button
            onClick={() => onTabChange('meetings')}
            className={`flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-bold tracking-wider transition-all ${
              currentTab === 'meetings'
                ? 'bg-gradient-to-r from-sky-600 to-sky-700 text-white shadow-md shadow-sky-950/60 border border-sky-400/40'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
            }`}
          >
            <Calendar className="h-3.5 w-3.5" />
            <span>MEETING</span>
            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-sky-500/30 text-[9px] font-bold text-sky-300">
              2
            </span>
          </button>

          <button
            onClick={() => onTabChange('account')}
            className={`flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-bold tracking-wider transition-all ${
              currentTab === 'account'
                ? 'bg-gradient-to-r from-sky-600 to-sky-700 text-white shadow-md shadow-sky-950/60 border border-sky-400/40'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
            }`}
          >
            <UserCircle2 className="h-3.5 w-3.5" />
            <span>ACCOUNT</span>
          </button>
        </nav>

        {/* Right Action Tools */}
        <div className="flex items-center gap-2">
          {/* Security E2EE Badge */}
          <button
            onClick={onOpenSecurity}
            title={lang === 'es' ? 'Cifrado cuántico activo' : 'Quantum E2EE verified'}
            className="hidden sm:flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-950/30 px-2.5 py-1.5 text-xs font-medium text-emerald-400 transition-colors hover:bg-emerald-950/50"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            <span className="text-[11px] font-mono font-semibold">E2EE 256</span>
          </button>

          {/* Language Switcher */}
          <button
            onClick={onToggleLang}
            className="flex items-center gap-1 rounded-lg border border-slate-700/60 bg-[#0E1A24]/80 px-2 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-sky-500/40 hover:text-white"
            title="Cambiar idioma / Switch language"
          >
            <Globe className="h-3.5 w-3.5 text-sky-400" />
            <span className="text-[11px] font-bold">{lang.toUpperCase()}</span>
          </button>

          {/* Options / Settings Button */}
          <button
            onClick={onOpenSettings}
            className="flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-gradient-to-b from-[#152533] to-[#0D1822] px-3 py-1.5 text-xs font-semibold text-slate-200 shadow-sm transition-all hover:border-sky-500/50 hover:from-sky-950/60 hover:to-[#122330] hover:text-sky-300 active:scale-95"
          >
            <Settings className="h-3.5 w-3.5 text-slate-300" />
            <span className="hidden sm:inline">{lang === 'es' ? 'OPCIONES' : 'OPTIONS'}</span>
          </button>
        </div>

      </div>
    </header>
  );
};
