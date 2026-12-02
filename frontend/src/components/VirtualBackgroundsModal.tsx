import React, { useState } from 'react';
import { 
  X, 
  Sparkles, 
  Image as ImageIcon, 
  Sliders, 
  Check, 
  Sun, 
  Wand2, 
  Layers,
  Upload
} from 'lucide-react';
import { MeetingConfig } from '../types';

interface VirtualBackgroundsModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: MeetingConfig;
  onConfigChange: (updater: (prev: MeetingConfig) => MeetingConfig) => void;
  lang: 'es' | 'en';
}

export const VirtualBackgroundsModal: React.FC<VirtualBackgroundsModalProps> = ({
  isOpen,
  onClose,
  config,
  onConfigChange,
  lang,
}) => {
  const [activeTab, setActiveTab] = useState<'backgrounds' | 'filters' | 'studio'>('backgrounds');

  if (!isOpen) return null;

  const backgroundOptions = [
    { id: 'none', label: lang === 'es' ? 'Ninguno' : 'None', preview: 'bg-slate-900 border-slate-700' },
    { id: 'blur-light', label: lang === 'es' ? 'Desenfoque Ligero' : 'Light Blur', preview: 'bg-gradient-to-tr from-slate-800 to-slate-700 backdrop-blur-md' },
    { id: 'blur-heavy', label: lang === 'es' ? 'Desenfoque Estudio' : 'Studio Blur', preview: 'bg-gradient-to-tr from-slate-900 via-sky-950 to-slate-800 backdrop-blur-xl' },
    { id: 'executive', label: 'Obsidian Executive', preview: 'bg-gradient-to-br from-blue-950 via-[#0B1520] to-black' },
    { id: 'cyber', label: 'Quantum Cyber Neon', preview: 'bg-gradient-to-br from-purple-950 via-[#0E131E] to-sky-950' },
    { id: 'gold', label: 'Royal Amber Lounge', preview: 'bg-gradient-to-br from-amber-950 via-[#18120B] to-black' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-xl rounded-2xl border border-slate-700 bg-[#0E161C] p-6 shadow-2xl ring-1 ring-white/10">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/20 text-sky-400 border border-sky-500/30">
              <ImageIcon className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">
                {lang === 'es' ? 'Fondos y Efectos de Estudio FX' : 'Virtual Backgrounds & Studio FX'}
              </h2>
              <span className="text-[11px] text-slate-400">
                {lang === 'es' ? 'Personaliza tu entorno visual con IA y filtros de iluminación' : 'Customize your environment with AI visual filters'}
              </span>
            </div>
          </div>
          
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors" >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 mt-4 border-b border-slate-800/80 pb-2">
          <button
            onClick={() => setActiveTab('backgrounds')}
            className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === 'backgrounds'
                ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            <span>
{lang === 'es' ? 'Fondos Virtuales' : 'Virtual Backgrounds'}
</span>
          </button>

          <button
            onClick={() => setActiveTab('studio')}
            className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === 'studio'
                ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sun className="h-3.5 w-3.5" />
            <span>
{lang === 'es' ? 'Iluminación de Estudio' : 'Studio Lighting'}
</span>
          </button>

          <button
            onClick={() => setActiveTab('filters')}
            className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === 'filters'
                ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Wand2 className="h-3.5 w-3.5" />
            <span>
{lang === 'es' ? 'Retoque y Apariencia' : 'Touch Up & Filters'}
</span>
          </button>
        </div>

        {/* Tab Content */}
        <div className="mt-5 min-h-[220px]">
          {activeTab === 'backgrounds' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {backgroundOptions.map(bg => (
                  <button
                    key={bg.id}
                    onClick={() => onConfigChange(prev => ({ ...prev, activeBackground: bg.id }))}
                    className={`group relative flex flex-col items-center justify-center rounded-xl border p-3 text-center transition-all ${
                      config.activeBackground === bg.id
                        ? 'border-sky-400 bg-sky-950/40 shadow-lg shadow-sky-950/60 ring-1 ring-sky-400/40'
                        : 'border-slate-800 bg-[#091118] hover:border-slate-600'
                    }`}
                  >
                    <div className={`h-16 w-full rounded-lg mb-2 flex items-center justify-center border border-white/10 ${bg.preview}`}>
                      {config.activeBackground === bg.id && (
                        <div className="flex h-6 w-6 items-center justify-center rounded-full bg-sky-500 text-white shadow-md">
                          <Check className="h-3.5 w-3.5" />
                        </div>
                      )}
                    </div>
                    <span className="text-[11px] font-semibold text-slate-200 truncate w-full">
                      {bg.label}
                    </span>
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl border border-slate-800 bg-[#091219]">
                <div className="flex items-center gap-2 text-xs text-slate-300">
                  <Upload className="h-4 w-4 text-sky-400" />
                  <span>
{lang === 'es' ? 'Cargar imagen de fondo personalizada (.png, .jpg)' : 'Upload custom background image'}
</span>
                </div>
                <button className="text-xs font-semibold text-sky-400 hover:text-sky-300 border border-sky-500/30 rounded-lg px-2.5 py-1 bg-sky-950/30">
                  {lang === 'es' ? 'Examinar' : 'Browse'}
                </button>
              </div>
            </div>
          )}

          {activeTab === 'studio' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 rounded-xl border border-slate-800 bg-[#091219]">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Sun className="h-4 w-4 text-amber-400" />
                    <span className="text-xs font-bold text-white">
                      {lang === 'es' ? 'Iluminación de Estudio AI' : 'AI Studio Lighting'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 max-w-sm">
                    {lang === 'es' ? 'Aumenta el contraste y balancea sombras faciales automáticamente.' : 'Balances shadows and enhances facial lighting in real-time.'}
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input type="checkbox" checked={config.isStudioLightingOn} onChange={e => onConfigChange(prev => ({ ...prev, isStudioLightingOn: e.target.checked }))} className="sr-only peer" />
                  <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-sky-500"></div>
                </label>
              </div>

              <div className="flex items-center justify-between p-4 rounded-xl border border-slate-800 bg-[#091219]">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-sky-400" />
                    <span className="text-xs font-bold text-white">
                      {lang === 'es' ? 'Compensación de Poca Luz' : 'Low Light Compensation'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 max-w-sm">
                    {lang === 'es' ? 'Aclara tu video en habitaciones con luz tenue sin añadir ruido visual.' : 'Brightens video in dark rooms without adding digital noise.'}
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input type="checkbox" defaultChecked className="sr-only peer" />
                  <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-sky-500"></div>
                </label>
              </div>
            </div>
          )}

          {activeTab === 'filters' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 rounded-xl border border-slate-800 bg-[#091219]">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Wand2 className="h-4 w-4 text-purple-400" />
                    <span className="text-xs font-bold text-white">
                      {lang === 'es' ? 'Retocar mi apariencia' : 'Touch Up My Appearance'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 max-w-sm">
                    {lang === 'es' ? 'Suavizado sutil de piel y enfoque nítido de ojos.' : 'Subtle skin smoothing and sharp eye clarity.'}
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input type="checkbox" checked={config.isTouchUpOn} onChange={e => onConfigChange(prev => ({ ...prev, isTouchUpOn: e.target.checked }))} className="sr-only peer" />
                  <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-500"></div>
                </label>
              </div>

              <div className="p-4 rounded-xl border border-slate-800 bg-[#091219] space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-300">
                  <span>
{lang === 'es' ? 'Nivel de Suavizado' : 'Smoothing Intensity'}
</span>
                  <span className="text-sky-400 font-mono">
60%
</span>
                </div>
                <input type="range" min="0" max="100" defaultValue="60" className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-sky-500" />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="mt-6 flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
          <button onClick={onClose} className="rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 px-6 py-2.5 text-xs font-bold text-white shadow-lg shadow-sky-600/30 hover:from-sky-400 hover:to-blue-500 active:scale-95 transition-all" >
            {lang === 'es' ? 'Listo' : 'Apply & Done'}
          </button>
        </div>

      </div>
    </div>
  );
};
 