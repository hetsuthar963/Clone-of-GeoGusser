
import React, { useState } from 'react';
import { Key, AlertTriangle, ExternalLink, HelpCircle, ShieldCheck } from 'lucide-react';

interface ApiKeyModalProps {
  onSubmit: (key: string) => void;
  error?: string;
}

export const ApiKeyModal: React.FC<ApiKeyModalProps> = ({ onSubmit, error }) => {
  const [inputKey, setInputKey] = useState('');

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
      <div className="glass-panel w-full max-w-md p-8 rounded-2xl animate-in fade-in zoom-in-95 duration-300">
        
        <div className="text-center mb-10">
           <div className="w-12 h-12 bg-white/5 rounded-xl flex items-center justify-center mx-auto mb-6 border border-white/10 shadow-[0_0_20px_rgba(0,0,0,0.2)]">
             <ShieldCheck className="text-zinc-400" size={24} />
           </div>
           <h1 className="text-xl font-bold text-white mb-2 font-game uppercase tracking-wide">Authentication Required</h1>
           <p className="text-sm text-zinc-500">Connect to Google Maps Platform to begin.</p>
        </div>

        {error && (
            <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-lg flex gap-3">
                <AlertTriangle className="text-red-500 shrink-0" size={18} />
                <div className="text-xs text-red-200">
                    <strong className="block mb-1 text-red-400">Connection Error</strong>
                    {error}
                </div>
            </div>
        )}

        <div className="space-y-4">
            <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-zinc-500 mb-2">API Key</label>
                <input 
                    type="text"
                    value={inputKey}
                    onChange={(e) => setInputKey(e.target.value)}
                    placeholder="AIzaSy..."
                    className="w-full bg-black/40 border border-white/10 rounded-lg p-4 text-white font-mono text-sm focus:border-blue-500 focus:outline-none transition-colors placeholder:text-zinc-700 focus:bg-black/60"
                    spellCheck="false"
                />
            </div>

            <button 
                onClick={() => onSubmit(inputKey)}
                disabled={!inputKey}
                className="btn-game-primary w-full py-4 rounded-lg font-bold text-sm uppercase tracking-widest disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none"
                style={{ clipPath: 'none', borderRadius: '0.5rem' }} // Override clip-path for modal button
            >
                Authenticate
            </button>

            <p className="text-center text-xs text-zinc-600 mt-6">
                Key is stored locally on your device.
            </p>
        </div>
      </div>
    </div>
  );
};