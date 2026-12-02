import React, { useState } from 'react';
import { 
  UserCircle2, 
  Crown, 
  ShieldCheck, 
  Copy, 
  Check, 
  HardDrive, 
  Key, 
  Cpu, 
  Sliders, 
  Sparkles 
} from 'lucide-react';

interface AccountProfileViewProps {
  lang: 'es' | 'en';
}

export const AccountProfileView: React.FC<AccountProfileViewProps> = ({ lang }) => {
  const [copiedPmi, setCopiedPmi] = useState(false);

  const handleCopyPmi = () => {
    navigator.clipboard?.writeText('https://fxcall.private/pmi/fx-user-chamber');
    setCopiedPmi(true);
    setTimeout(() => setCopiedPmi(false), 2000);
  };

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6">
      
      {/* Profile Card Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-sky-500/20 bg-gradient-to-r from-[#0C1A24] via-[#09141D] to-[#060D12] p-6 shadow-2xl backdrop-blur-xl">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
          
          <div className="flex items-center gap-4">
            <div className="relative flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-tr from-sky-500 via-sky-400 to-indigo-600 p-1 shadow-2xl shadow-sky-500/20">
              <div className="flex h-full w-full items-center justify-center rounded-xl bg-[#091218]">
                <span className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-sky-300 to-cyan-100">
                  Fx
                </span>
              </div>
              <div className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-amber-500 text-black shadow-md">
                <Crown className="h-3.5 w-3.5 fill-current" />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-black text-white">Fx User</h2>
                <span className="rounded-full bg-amber-500/20 border border-amber-500/40 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-300 tracking-wider">
                  APEX EXECUTIVE
                </span>
              </div>
              <p className="text-xs text-slate-400 font-mono">fx.user@quantum.private</p>
              <div className="flex items-center gap-2 text-[11px] text-emerald-400">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>{lang === 'es' ? 'Dispositivo Verificado con Cifrado Cuántico' : 'Hardware Verified & Encrypted'}</span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-700/80 bg-slate-900/60 p-3.5 space-y-1.5 min-w-[240px]">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              {lang === 'es' ? 'Sala Personal (PMI)' : 'Personal Meeting ID (PMI)'}
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-bold text-sky-300">305 252 5000</span>
              <button
                onClick={handleCopyPmi}
                className="flex items-center gap-1 rounded-lg bg-sky-500/20 px-2 py-1 text-[11px] font-bold text-sky-400 hover:bg-sky-500/30"
              >
                {copiedPmi ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                <span>{copiedPmi ? 'Copiado' : 'Copiar'}</span>
              </button>
            </div>
          </div>

        </div>
      </div>

      {/* Stats & System Features */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        
        <div className="rounded-2xl border border-slate-800 bg-[#0A1218] p-5 space-y-3">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase">{lang === 'es' ? 'Almacenamiento Cloud FX' : 'Cloud Storage'}</span>
            <HardDrive className="h-4 w-4 text-sky-400" />
          </div>
          <div className="text-2xl font-black text-white">42.8 GB <span className="text-xs text-slate-500 font-normal">/ 500 GB</span></div>
          <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
            <div className="bg-gradient-to-r from-sky-500 to-blue-500 h-full w-[15%]" />
          </div>
          <p className="text-[11px] text-slate-400">{lang === 'es' ? 'Grabaciones 4K encriptadas en reposo.' : '4K recordings encrypted at rest.'}</p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#0A1218] p-5 space-y-3">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase">{lang === 'es' ? 'Seguridad Cuántica' : 'Security Level'}</span>
            <Key className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-black text-emerald-400">AES-256 GCM</div>
          <p className="text-[11px] text-slate-400">
            {lang === 'es' ? 'Rotación automática de claves por sesión y autenticación biométrica.' : 'Automated per-session key rotation with biometric auth.'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#0A1218] p-5 space-y-3">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase">{lang === 'es' ? 'Motor de IA' : 'AI Studio Core'}</span>
            <Cpu className="h-4 w-4 text-purple-400" />
          </div>
          <div className="text-2xl font-black text-purple-400">FX Neural V4</div>
          <p className="text-[11px] text-slate-400">
            {lang === 'es' ? 'Supresión de eco acústico, transcripción en tiempo real y lighting.' : 'Real-time noise isolation and neural lighting.'}
          </p>
        </div>

      </div>

    </div>
  );
};
