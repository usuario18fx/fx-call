import React from 'react';
import {
  Lock,
  Users,
  Layers,
  ChevronRight
} from 'lucide-react';
import { RoomMode } from '../types';

interface MeetingCalendarViewProps {
  meetings?: any[];
  onStartMeeting: (meetingId: string) => void;
  onOpenScheduleModal: () => void;
  onOpenZoomPreviewModal?: (type: RoomMode) => void;
  lang: 'es' | 'en';
}

export const MeetingCalendarView: React.FC<MeetingCalendarViewProps> = ({
  onOpenZoomPreviewModal,
  lang,
}) => {
  return (
    <div className="w-full max-w-4xl mx-auto space-y-5 pt-2">

      <p className="px-1 text-[11px] font-bold uppercase tracking-widest text-slate-500">
        {lang === 'es' ? 'Opciones de Room · Selecciona para previsualizar' : 'Room Options · Select to preview'}
      </p>

      {/* 1. PRIVADO · 1 A 1 (Red Plaque) */}
      <div
        onClick={() => onOpenZoomPreviewModal?.('direct')}
        className="group relative cursor-pointer overflow-hidden rounded-2xl border-2 border-red-500/40 bg-gradient-to-r from-[#2E0A0A] via-[#1A0606] to-[#0D0303] p-6 shadow-2xl transition-all duration-300 hover:border-red-400 hover:shadow-red-950/60 hover:-translate-y-0.5"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-500/20 text-red-300 border border-red-500/40">
              <Lock className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black tracking-widest text-red-100 uppercase">
                PRIVADO · 1 A 1
              </h3>
              <p className="text-xs text-red-300/70">
                {lang === 'es' ? 'Videollamada 1 a 1 · Cifrado cuántico de extremo a extremo' : '1-on-1 Direct Quantum Encrypted Vault'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline font-mono text-[11px] font-bold text-red-400/80 tracking-widest">
              SINCRONIZANDO...
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-500/20 text-red-300 group-hover:bg-red-500 group-hover:text-white transition-colors">
              <ChevronRight className="h-5 w-5" />
            </div>
          </div>
        </div>
      </div>

      {/* 2. EN VIVO · PÚBLICO (Teal / Emerald Plaque) */}
      <div
        onClick={() => onOpenZoomPreviewModal?.('public')}
        className="group relative cursor-pointer overflow-hidden rounded-2xl border-2 border-teal-500/40 bg-gradient-to-r from-[#083531] via-[#041D1B] to-[#02100F] p-6 shadow-2xl transition-all duration-300 hover:border-teal-400 hover:shadow-teal-950/60 hover:-translate-y-0.5"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-500/20 text-teal-300 border border-teal-500/40">
              <Users className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black tracking-widest text-teal-100 uppercase">
                EN VIVO · PÚBLICO
              </h3>
              <p className="text-xs text-teal-300/70">
                {lang === 'es' ? 'Acceso abierto y streaming de sala con control de anfitrión' : 'Public Broadcast & Host Admission Control'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline font-mono text-[11px] font-bold text-teal-400/80 tracking-widest">
              SINCRONIZANDO...
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-500/20 text-teal-300 group-hover:bg-teal-500 group-hover:text-white transition-colors">
              <ChevronRight className="h-5 w-5" />
            </div>
          </div>
        </div>
      </div>

      {/* 3. GENERAL · STUDIO (Purple Plaque) */}
      <div
        onClick={() => onOpenZoomPreviewModal?.('multimedia')}
        className="group relative cursor-pointer overflow-hidden rounded-2xl border-2 border-purple-500/40 bg-gradient-to-r from-[#211233] via-[#13081F] to-[#0A0414] p-6 shadow-2xl transition-all duration-300 hover:border-purple-400 hover:shadow-purple-950/60 hover:-translate-y-0.5"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-purple-500/20 text-purple-300 border border-purple-500/40">
              <Layers className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black tracking-widest text-purple-100 uppercase">
                GENERAL · STUDIO
              </h3>
              <p className="text-xs text-purple-300/70">
                {lang === 'es' ? 'Pizarra, streaming 4K y decks compartidos' : 'Whiteboard, 4K streaming & shared decks'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline font-mono text-[11px] font-bold text-purple-400/80 tracking-widest">
              SINCRONIZANDO...
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-500/20 text-purple-300 group-hover:bg-purple-500 group-hover:text-white transition-colors">
              <ChevronRight className="h-5 w-5" />
            </div>
          </div>
        </div>
      </div>

    </div>
  );
};
