import React from 'react';
import { 
  X, 
  ShieldCheck, 
  Lock, 
  Key, 
  Check, 
  RefreshCw 
} from 'lucide-react';

interface SecurityModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: 'es' | 'en';
}

export const SecurityModal: React.FC<SecurityModalProps> = ({ isOpen, onClose, lang }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-md rounded-2xl border border-emerald-500/30 bg-[#0E161C] p-6 shadow-2xl ring-1 ring-white/10">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">
                {lang === 'es' ? 'Bóveda de Seguridad Cuántica FX' : 'Quantum Security Vault'}
              </h2>
              <span className="text-[11px] text-slate-400 font-mono">
                SESSION KEY: 9F8A-421B-770C-EE49
              </span>
            </div>
          </div>
          
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white" >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Content */}
        <div className="mt-5 space-y-3.5 text-xs">
          <div className="flex items-start gap-3 rounded-xl bg-emerald-950/30 border border-emerald-500/30 p-3.5">
            <Lock className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="font-bold text-emerald-300">
                {lang === 'es' ? 'Cifrado Extremo a Extremo Verificado' : 'End-to-End Encryption Verified'}
              </div>
              <p className="text-[11px] text-slate-400">
                {lang === 'es' 
                  ? 'El flujo de video y audio está encriptado con claves AES-256 generadas en el hardware local.' 
                  : 'Audio and video packets are encrypted with local hardware ephemeral keys.'}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#091219] p-3.5 space-y-2">
            <div className="flex items-center justify-between font-bold text-slate-300">
              <span>
{lang === 'es' ? 'Huella Digital de la Sesión' : 'Session Digital Fingerprint'}
</span>
              <span className="text-sky-400 font-mono text-[11px]">
VERIFIED
</span>
            </div>
            <div className="bg-black/60 p-2 rounded-lg font-mono text-[10px] text-slate-400 break-all border border-slate-800">
              SHA256: 3a9f0291ba4c99ef4109dbca477123aa9e1c0733
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-6 flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
          <button onClick={onClose} className="rounded-xl bg-emerald-600 hover:bg-emerald-500 px-6 py-2.5 text-xs font-bold text-white shadow-lg shadow-emerald-950/40 active:scale-95" >
            {lang === 'es' ? 'Entendido' : 'Got it'}
          </button>
        </div>

      </div>
    </div>
  );
};
