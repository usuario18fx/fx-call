import React, { useState } from 'react';
import { 
  X, 
  UserPlus, 
  Clock, 
  Trash2, 
  MicOff, 
  VideoOff, 
  Check, 
  ChevronDown, 
  ShieldCheck, 
  Key 
} from 'lucide-react';
import { MeetingConfig } from '../types';

interface JoinMeetingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onJoin: (meetingId: string, name: string, audioMuted: boolean, videoDisabled: boolean) => void;
  config: MeetingConfig;
  lang: 'es' | 'en';
}

export const JoinMeetingModal: React.FC<JoinMeetingModalProps> = ({
  isOpen,
  onClose,
  onJoin,
  config,
  lang,
}) => {
  const [meetingIdInput, setMeetingIdInput] = useState('305 252 5000');
  const [displayName, setDisplayName] = useState(config.hostName || 'Fx User');
  const [connectWithoutAudio, setConnectWithoutAudio] = useState(config.isAudioMuted);
  const [turnOffVideo, setTurnOffVideo] = useState(config.isVideoDisabled);
  const [rememberSettings, setRememberSettings] = useState(true);
  const [showHistoryDropdown, setShowHistoryDropdown] = useState(false);

  const [history, setHistory] = useState([
    { id: '305 252 5000', name: "AS&F _TLRXXL's Personal Room", date: 'Hoy, 10:30 AM' },
    { id: '849 190 4421', name: "Sala Cuántica · Junta Directiva", date: 'Ayer' },
    { id: '712 990 0014', name: "Elena Vance · Design Review", date: '30 Nov' },
  ]);

  if (!isOpen) return null;

  const handleClearHistory = (e: React.MouseEvent) => {
    e.stopPropagation();
    setHistory([]);
  };

  const handleSelectHistoryItem = (id: string) => {
    setMeetingIdInput(id);
    setShowHistoryDropdown(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!meetingIdInput.trim()) return;
    onJoin(meetingIdInput.trim(), displayName, connectWithoutAudio, turnOffVideo);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div 
        className="relative w-full max-w-md rounded-2xl border border-slate-700/80 bg-[#0E161C] p-6 shadow-2xl ring-1 ring-white/10"
        onClick={() => setShowHistoryDropdown(false)}
      >
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/20 text-sky-400 border border-sky-500/30">
              <UserPlus className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">
                {lang === 'es' ? 'Unirse a la reunión' : 'Join Meeting'}
              </h2>
              <span className="text-[11px] text-slate-400">
                {lang === 'es' ? 'Ingresa el ID o enlace de la sala FX' : 'Enter meeting ID or personal room link'}
              </span>
            </div>
          </div>
          
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          
          {/* Meeting ID Input with Dropdown History */}
          <div className="relative">
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              {lang === 'es' ? 'ID de reunión o nombre de enlace personal' : 'Meeting ID or Personal Link Name'}
            </label>

            <div className="relative">
              <input
                type="text"
                value={meetingIdInput}
                onChange={e => setMeetingIdInput(e.target.value)}
                placeholder={lang === 'es' ? 'Ej. 305 252 5000' : 'e.g. 305 252 5000'}
                className="w-full rounded-xl border border-slate-700 bg-[#080E13] px-3.5 py-2.5 pr-10 text-xs font-mono font-medium text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
                required
              />
              
              {history.length > 0 && (
                <button
                  type="button"
                  onClick={e => {
                    e.stopPropagation();
                    setShowHistoryDropdown(!showHistoryDropdown);
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-white"
                >
                  <ChevronDown className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* History Dropdown Menu (Directly matching Zoom screenshot image-3.png) */}
            {showHistoryDropdown && history.length > 0 && (
              <div 
                className="absolute z-20 mt-1.5 w-full rounded-xl border border-slate-700 bg-[#0B141B] p-2 shadow-2xl backdrop-blur-xl"
                onClick={e => e.stopPropagation()}
              >
                <div className="flex items-center justify-between px-2 py-1 text-[10px] font-semibold text-slate-400 uppercase">
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {lang === 'es' ? 'Recientes' : 'Recent Rooms'}
                  </span>
                  <button
                    type="button"
                    onClick={handleClearHistory}
                    className="text-sky-400 hover:text-sky-300 font-bold hover:underline"
                  >
                    {lang === 'es' ? 'Borrar historial' : 'Clear history'}
                  </button>
                </div>

                <div className="mt-1 space-y-1">
                  {history.map(item => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectHistoryItem(item.id)}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs text-slate-300 hover:bg-slate-800/80 hover:text-white transition-colors"
                    >
                      <div className="truncate pr-2">
                        <div className="font-semibold truncate">{item.name}</div>
                        <div className="text-[10px] font-mono text-slate-400">{item.id}</div>
                      </div>
                      <span className="text-[10px] text-slate-500 shrink-0">{item.date}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Display Name Input */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              {lang === 'es' ? 'Tu nombre de usuario' : 'Your Display Name'}
            </label>
            <input
              type="text"
              value={displayName}
              onChange={e => setDisplayName(e.target.value)}
              placeholder="Fx User"
              className="w-full rounded-xl border border-slate-700 bg-[#080E13] px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
              required
            />
          </div>

          {/* Zoom Checkboxes (Conectar sin audio / Desactivar mi video) */}
          <div className="pt-2 space-y-2.5 border-t border-slate-800">
            <label className="flex items-center gap-2.5 cursor-pointer text-xs text-slate-300 hover:text-white select-none">
              <input
                type="checkbox"
                checked={connectWithoutAudio}
                onChange={e => setConnectWithoutAudio(e.target.checked)}
                className="h-4 w-4 rounded border-slate-700 bg-[#080E13] text-sky-500 focus:ring-sky-500/40"
              />
              <span className="flex items-center gap-1.5">
                <MicOff className="h-3.5 w-3.5 text-slate-400" />
                {lang === 'es' ? 'Conectar sin audio' : 'Do not connect to audio'}
              </span>
            </label>

            <label className="flex items-center gap-2.5 cursor-pointer text-xs text-slate-300 hover:text-white select-none">
              <input
                type="checkbox"
                checked={turnOffVideo}
                onChange={e => setTurnOffVideo(e.target.checked)}
                className="h-4 w-4 rounded border-slate-700 bg-[#080E13] text-sky-500 focus:ring-sky-500/40"
              />
              <span className="flex items-center gap-1.5">
                <VideoOff className="h-3.5 w-3.5 text-slate-400" />
                {lang === 'es' ? 'Desactivar mi vídeo' : 'Turn off my video'}
              </span>
            </label>

            <label className="flex items-center gap-2.5 cursor-pointer text-xs text-slate-400 hover:text-slate-300 select-none">
              <input
                type="checkbox"
                checked={rememberSettings}
                onChange={e => setRememberSettings(e.target.checked)}
                className="h-4 w-4 rounded border-slate-700 bg-[#080E13] text-sky-500 focus:ring-sky-500/40"
              />
              <span>{lang === 'es' ? 'Recordar mis opciones para futuras reuniones' : 'Remember my name for future meetings'}</span>
            </label>
          </div>

          {/* Footer Actions (Cancelar / Unirse) */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-700 bg-[#121B22] px-4 py-2.5 text-xs font-semibold text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
            >
              {lang === 'es' ? 'Cancelar' : 'Cancel'}
            </button>

            <button
              type="submit"
              className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 px-6 py-2.5 text-xs font-bold text-white shadow-lg shadow-sky-600/30 hover:from-sky-400 hover:to-blue-500 active:scale-95 transition-all"
            >
              <Check className="h-4 w-4" />
              <span>{lang === 'es' ? 'Unirse' : 'Join'}</span>
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
