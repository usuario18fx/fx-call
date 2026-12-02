import React, { useState } from 'react';
import { X, Calendar, Clock, Lock, ShieldCheck, Check, Copy, Users } from 'lucide-react';
import { ScheduledMeeting } from '../types';
interface ScheduleMeetingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveMeeting: (meeting: ScheduledMeeting) => void;
  lang: 'es' | 'en';
  }
export const ScheduleMeetingModal: React.FC<ScheduleMeetingModalProps> = ({
  isOpen,
  onClose,
  onSaveMeeting,
  lang,
}) => {
  const [title, setTitle] = useState(lang === 'es' ? 'Sesión Estratégica FX · Q1' : 'FX Strategic Review · Q1');
  const [date, setDate] = useState('2026-12-05');
  const [time, setTime] = useState('14:30');
  const [duration, setDuration] = useState('45 min');
  const [passcode, setPasscode] = useState('FX-8890');
  const [enableWaitingRoom, setEnableWaitingRoom] = useState(true);
  const [enableE2EE, setEnableE2EE] = useState(true);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newMeeting: ScheduledMeeting = {
      id: Date.now().toString(),
      title,
      date,
      time,
      duration,
      meetingId: `${Math.floor(100 + Math.random() * 900)} ${Math.floor(100 + Math.random() * 900)} ${Math.floor(1000 + Math.random() * 9000)}`,
      passcode,
      hostName: 'Fx User',
      participantsCount: 4,
      isLocked: enableWaitingRoom,
      status: 'upcoming',
    };

    onSaveMeeting(newMeeting);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg rounded-2xl border border-slate-700 bg-[#0E161C] p-6 shadow-2xl ring-1 ring-white/10">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-500/20 text-purple-400 border border-purple-500/30">
              <Calendar className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">
                {lang === 'es' ? 'Programar Nueva Videollamada' : 'Schedule New Meeting'}
              </h2>
              <span className="text-[11px] text-slate-400">
                {lang === 'es' ? 'Configura fecha, hora y seguridad cuántica' : 'Set date, time, and quantum encryption security'}
              </span>
            </div>
          </div>
          
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors" >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              {lang === 'es' ? 'Título de la Reunión' : 'Meeting Topic'}
            </label>
            <input type="text" value={title} onChange={e => setTitle(e.target.value)} className="w-full rounded-xl border border-slate-700 bg-[#080E13] px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none" required />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                {lang === 'es' ? 'Fecha' : 'Date'}
              </label>
              <input type="date" value={date} onChange={e => setDate(e.target.value)} className="w-full rounded-xl border border-slate-700 bg-[#080E13] px-3.5 py-2.5 text-xs text-white focus:border-sky-500 focus:outline-none" required />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                {lang === 'es' ? 'Hora de Inicio' : 'Start Time'}
              </label>
              <input type="time" value={time} onChange={e => setTime(e.target.value)} className="w-full rounded-xl border border-slate-700 bg-[#080E13] px-3.5 py-2.5 text-xs text-white focus:border-sky-500 focus:outline-none" required />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                {lang === 'es' ? 'Duración Estimada' : 'Estimated Duration'}
              </label>
              <select value={duration} onChange={e => setDuration(e.target.value)} className="w-full rounded-xl border border-slate-700 bg-[#080E13] px-3.5 py-2.5 text-xs text-white focus:border-sky-500 focus:outline-none" >
                <option value="15 min">
15 minutos
</option>
                <option value="30 min">
30 minutos
</option>
                <option value="45 min">
45 minutos
</option>
                <option value="60 min">
1 hora
</option>
                <option value="90 min">
1.5 horas
</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                {lang === 'es' ? 'Código de Acceso' : 'Passcode'}
              </label>
              <input type="text" value={passcode} onChange={e => setPasscode(e.target.value)} className="w-full rounded-xl border border-slate-700 bg-[#080E13] px-3.5 py-2.5 text-xs font-mono text-white focus:border-sky-500 focus:outline-none" />
            </div>
          </div>

          {/* Security Toggles */}
          <div className="pt-2 space-y-2.5 border-t border-slate-800">
            <label className="flex items-center justify-between p-3 rounded-xl bg-slate-900/60 border border-slate-800 cursor-pointer">
              <div className="flex items-center gap-2 text-xs text-slate-300">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                <span>
{lang === 'es' ? 'Activar Sala de Espera' : 'Enable Waiting Room'}
</span>
              </div>
              <input type="checkbox" checked={enableWaitingRoom} onChange={e => setEnableWaitingRoom(e.target.checked)} className="h-4 w-4 rounded bg-slate-800 accent-emerald-500" />
            </label>

            <label className="flex items-center justify-between p-3 rounded-xl bg-slate-900/60 border border-slate-800 cursor-pointer">
              <div className="flex items-center gap-2 text-xs text-slate-300">
                <Lock className="h-4 w-4 text-sky-400" />
                <span>
{lang === 'es' ? 'Cifrado Extremo a Extremo Cuántico' : 'Quantum End-to-End Encryption'}
</span>
              </div>
              <input type="checkbox" checked={enableE2EE} onChange={e => setEnableE2EE(e.target.checked)} className="h-4 w-4 rounded bg-slate-800 accent-sky-500" />
            </label>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
            <button type="button" onClick={onClose} className="rounded-xl border border-slate-700 bg-[#121B22] px-4 py-2.5 text-xs font-semibold text-slate-300 hover:bg-slate-800 hover:text-white" >
              {lang === 'es' ? 'Cancelar' : 'Cancel'}
            </button>

            <button type="submit" className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 px-6 py-2.5 text-xs font-bold text-white shadow-lg shadow-purple-900/40 hover:from-purple-500 hover:to-indigo-500 active:scale-95" >
              <Check className="h-4 w-4" />
              <span>
{lang === 'es' ? 'Guardar y Programar' : 'Save & Schedule'}
</span>
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
