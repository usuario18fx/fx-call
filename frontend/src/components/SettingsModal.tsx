import React, { useState } from 'react';
import { 
  X, 
  Settings, 
  Mic, 
  Video, 
  ShieldCheck, 
  Sliders, 
  Volume2, 
  Wand2, 
  Globe, 
  Check 
} from 'lucide-react';
import { MeetingConfig } from '../types';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: MeetingConfig;
  onConfigChange: (updater: (prev: MeetingConfig) => MeetingConfig) => void;
  lang: 'es' | 'en';
  onToggleLang: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  config,
  onConfigChange,
  lang,
  onToggleLang,
}) => {
  const [activeTab, setActiveTab] = useState<'audio' | 'video' | 'general' | 'security'>('audio');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl rounded-2xl border border-slate-700 bg-[#0E161C] p-6 shadow-2xl ring-1 ring-white/10">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/20 text-sky-400 border border-sky-500/30">
              <Settings className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">
                {lang === 'es' ? 'Preferencias y Configuración FX' : 'FX Settings & Studio Preferences'}
              </h2>
              <span className="text-[11px] text-slate-400">
                {lang === 'es' ? 'Ajustes globales de hardware, audio y seguridad' : 'Global hardware, audio and security settings'}
              </span>
            </div>
          </div>
          
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white" >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tab Selector */}
        <div className="flex items-center gap-2 mt-4 border-b border-slate-800 pb-2">
          <button
            onClick={() => setActiveTab('audio')}
            className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === 'audio'
                ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Mic className="h-3.5 w-3.5" />
            <span>
Audio
</span>
          </button>

          <button
            onClick={() => setActiveTab('video')}
            className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === 'video'
                ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Video className="h-3.5 w-3.5" />
            <span>
Video
</span>
          </button>

          <button
            onClick={() => setActiveTab('security')}
            className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === 'security'
                ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>
{lang === 'es' ? 'Seguridad' : 'Security'}
</span>
          </button>

          <button
            onClick={() => setActiveTab('general')}
            className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === 'general'
                ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Globe className="h-3.5 w-3.5" />
            <span>
{lang === 'es' ? 'General & Idioma' : 'General & Language'}
</span>
          </button>
        </div>

        {/* Tab Panels */}
        <div className="mt-5 min-h-[220px] space-y-4">
          {activeTab === 'audio' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between p-4 rounded-xl border border-slate-800 bg-[#091219]">
                <div>
                  <div className="text-xs font-bold text-white flex items-center gap-2">
                    <Wand2 className="h-4 w-4 text-sky-400" />
                    <span>
{lang === 'es' ? 'Cancelación de Ruido Cuántica (AI Noise Shield)' : 'Quantum AI Noise Shield'}
</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {lang === 'es' ? 'Elimina ruidos de fondo, tecleo y ecos de habitación.' : 'Suppresses keyboard clicks, fans, and room reverb.'}
                  </p>
                </div>
                <input type="checkbox" checked={config.isNoiseCancellationOn} onChange={e => onConfigChange(prev => ({ ...prev, isNoiseCancellationOn: e.target.checked }))} className="h-5 w-5 rounded bg-slate-800 accent-sky-500" />
              </div>

              <div className="flex items-center justify-between p-4 rounded-xl border border-slate-800 bg-[#091219]">
                <div>
                  <div className="text-xs font-bold text-white flex items-center gap-2">
                    <Volume2 className="h-4 w-4 text-emerald-400" />
                    <span>
{lang === 'es' ? 'Ajuste Automático de Ganancia (AGC)' : 'Automatic Gain Control (AGC)'}
</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {lang === 'es' ? 'Nivela el volumen de tu voz para que suene consistente.' : 'Levels your voice volume so you always sound balanced.'}
                  </p>
                </div>
                <input type="checkbox" defaultChecked className="h-5 w-5 rounded bg-slate-800 accent-emerald-500" />
              </div>
            </div>
          )}

          {activeTab === 'video' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between p-4 rounded-xl border border-slate-800 bg-[#091219]">
                <div>
                  <div className="text-xs font-bold text-white">
{lang === 'es' ? 'Habilitar Video en Alta Definición (HD)' : 'Enable High Definition Video (HD)'}
</div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
{lang === 'es' ? 'Transmite a 1080p 60 FPS si el ancho de banda lo permite.' : 'Streams at 1080p 60 FPS.'}
</p>
                </div>
                <input type="checkbox" checked={config.isHdEnabled} onChange={e => onConfigChange(prev => ({ ...prev, isHdEnabled: e.target.checked }))} className="h-5 w-5 rounded bg-slate-800 accent-sky-500" />
              </div>

              <div className="flex items-center justify-between p-4 rounded-xl border border-slate-800 bg-[#091219]">
                <div>
                  <div className="text-xs font-bold text-white">
{lang === 'es' ? 'Modo Espejo (Reflejar mi video)' : 'Mirror My Video'}
</div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
{lang === 'es' ? 'Invierte la vista horizontalmente para una experiencia más natural.' : 'Flips your video horizontally.'}
</p>
                </div>
                <input type="checkbox" checked={config.isMirrorMode} onChange={e => onConfigChange(prev => ({ ...prev, isMirrorMode: e.target.checked }))} className="h-5 w-5 rounded bg-slate-800 accent-sky-500" />
              </div>
            </div>
          )}

          {activeTab === 'security' && (
            <div className="space-y-3">
              <div className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-950/20">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
                  <ShieldCheck className="h-4 w-4" />
                  <span>
{lang === 'es' ? 'Cifrado de Extremo a Extremo Cuántico Activo' : 'Active Quantum End-to-End Encryption'}
</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  {lang === 'es' 
                    ? 'Tus videollamadas utilizan claves efímeras AES-GCM de 256 bits generadas en tu dispositivo.' 
                    : 'Calls use ephemeral 256-bit AES-GCM keys generated directly on client devices.'}
                </p>
              </div>
            </div>
          )}

          {activeTab === 'general' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between p-4 rounded-xl border border-slate-800 bg-[#091219]">
                <div>
                  <div className="text-xs font-bold text-white">
{lang === 'es' ? 'Idioma de la Interfaz' : 'Interface Language'}
</div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
{lang === 'es' ? 'Español o English' : 'Spanish or English'}
</p>
                </div>
                <button onClick={onToggleLang} className="rounded-xl border border-sky-500/40 bg-sky-950/40 px-4 py-1.5 text-xs font-bold text-sky-300 hover:bg-sky-900/40" >
                  {lang === 'es' ? 'Cambiar a English' : 'Switch to Spanish'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="mt-6 flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
          <button onClick={onClose} className="rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 px-6 py-2.5 text-xs font-bold text-white shadow-lg shadow-sky-600/30 hover:from-sky-400 hover:to-blue-500 active:scale-95" >
            {lang === 'es' ? 'Guardar Cambios' : 'Save & Close'}
          </button>
        </div>

      </div>
    </div>
  );
};
