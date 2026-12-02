import React from 'react';
import { 
  X, 
  CheckCircle2, 
  Sparkles, 
  Clock, 
  Users, 
  ShieldCheck, 
  Download, 
  Play, 
  Calendar,
  Share2
} from 'lucide-react';

interface PostCallDebriefModalProps {
  isOpen: boolean;
  onClose: () => void;
  onReturnToStudio: () => void;
  lang: 'es' | 'en';
}

export const PostCallDebriefModal: React.FC<PostCallDebriefModalProps> = ({
  isOpen,
  onClose,
  onReturnToStudio,
  lang,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg rounded-2xl border border-sky-500/30 bg-[#0E161C] p-6 sm:p-7 shadow-2xl ring-1 ring-white/10">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white">
                {lang === 'es' ? 'Resumen Ejecutivo de la Sesión' : 'Executive Call Summary'}
              </h2>
              <span className="text-xs text-slate-400">
                {lang === 'es' ? 'Videollamada finalizada con éxito' : 'Video meeting concluded successfully'}
              </span>
            </div>
          </div>
          
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-3 gap-3 my-5">
          <div className="rounded-xl border border-slate-800 bg-[#091219] p-3 text-center">
            <div className="flex items-center justify-center text-slate-400 mb-1">
              <Clock className="h-4 w-4 text-sky-400" />
            </div>
            <div className="text-sm font-bold text-white">18m 42s</div>
            <div className="text-[10px] text-slate-500">{lang === 'es' ? 'Duración' : 'Duration'}</div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#091219] p-3 text-center">
            <div className="flex items-center justify-center text-slate-400 mb-1">
              <Users className="h-4 w-4 text-emerald-400" />
            </div>
            <div className="text-sm font-bold text-white">2 Asistentes</div>
            <div className="text-[10px] text-slate-500">{lang === 'es' ? 'Participantes' : 'Participants'}</div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#091219] p-3 text-center">
            <div className="flex items-center justify-center text-slate-400 mb-1">
              <ShieldCheck className="h-4 w-4 text-purple-400" />
            </div>
            <div className="text-sm font-bold text-purple-300">100% E2EE</div>
            <div className="text-[10px] text-slate-500">{lang === 'es' ? 'Seguridad' : 'Security'}</div>
          </div>
        </div>

        {/* AI Key Highlights */}
        <div className="rounded-xl border border-purple-500/20 bg-purple-950/20 p-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-purple-300">
            <Sparkles className="h-4 w-4 text-purple-400" />
            <span>{lang === 'es' ? 'Compromisos Clave (AI Notes)' : 'AI Key Action Items'}</span>
          </div>
          <ul className="text-xs text-slate-300 space-y-1.5 list-disc list-inside">
            <li>{lang === 'es' ? 'Elena revisará los esquemas de arquitectura para el viernes.' : 'Elena will review the system architecture schematics by Friday.'}</li>
            <li>{lang === 'es' ? 'Se validó el canal cuántico con cero pérdida de paquetes.' : 'Quantum stream verified with zero packet loss.'}</li>
          </ul>
        </div>

        {/* Footer Actions */}
        <div className="mt-6 flex flex-col sm:flex-row items-center justify-end gap-3 pt-4 border-t border-slate-800">
          <button
            onClick={onReturnToStudio}
            className="w-full sm:w-auto flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 px-6 py-2.5 text-xs font-bold text-white shadow-lg shadow-sky-600/30 hover:from-sky-400 hover:to-blue-500 active:scale-95 transition-all"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>{lang === 'es' ? 'Volver al Estudio' : 'Return to Studio'}</span>
          </button>
        </div>

      </div>
    </div>
  );
};
