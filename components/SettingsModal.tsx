
import React from 'react';
import { MusicTheme } from '../types';
import { X, Music, Speaker, Key, Trash2 } from 'lucide-react';

interface SettingsModalProps {
    isOpen: boolean;
    onClose: () => void;
    currentTheme: MusicTheme;
    onThemeChange: (theme: MusicTheme) => void;
    isMuted: boolean;
    onToggleMute: () => void;
    onClearApiKey: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ 
    isOpen, onClose, currentTheme, onThemeChange, isMuted, onToggleMute, onClearApiKey 
}) => {
    if (!isOpen) return null;

    return (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-[2px]">
            <div className="glass-panel w-full max-w-sm rounded-xl overflow-hidden animate-in zoom-in-95 duration-200">
                <div className="p-4 border-b border-white/5 flex justify-between items-center">
                    <span className="text-xs font-bold uppercase tracking-widest text-zinc-400">Settings</span>
                    <button onClick={onClose}><X size={16} className="text-zinc-500 hover:text-white transition-colors" /></button>
                </div>

                <div className="p-6 space-y-6">
                    
                    <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-white flex items-center gap-2"><Speaker size={16} className="text-zinc-500"/> Sound</span>
                        <button 
                            onClick={onToggleMute} 
                            className={`text-xs font-bold uppercase px-3 py-1 rounded border transition-all ${isMuted ? 'border-red-500/30 text-red-400 bg-red-500/5' : 'border-emerald-500/30 text-emerald-400 bg-emerald-500/5'}`}
                        >
                            {isMuted ? 'Off' : 'On'}
                        </button>
                    </div>

                    <div>
                        <div className="text-xs font-bold text-zinc-600 uppercase tracking-widest mb-3">Ambience</div>
                        <div className="grid grid-cols-3 gap-2">
                            {['EARTH', 'SPACE', 'OCEAN'].map((theme) => (
                                <button
                                    key={theme}
                                    onClick={() => onThemeChange(theme as MusicTheme)}
                                    className={`py-2 text-xs font-bold rounded border transition-all ${currentTheme === theme ? 'border-blue-500 bg-blue-500/10 text-blue-400 shadow-[0_0_10px_rgba(59,130,246,0.2)]' : 'border-white/5 bg-white/5 text-zinc-500 hover:text-white hover:bg-white/10'}`}
                                >
                                    {theme}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="pt-6 border-t border-white/5">
                        <button 
                            onClick={() => { if(confirm('Reset API Key?')) { onClearApiKey(); onClose(); } }}
                            className="w-full py-3 flex items-center justify-center gap-2 text-xs font-bold uppercase text-red-400 hover:bg-red-500/10 rounded transition-colors border border-transparent hover:border-red-500/20"
                        >
                            <Trash2 size={14} /> Clear Credentials
                        </button>
                    </div>

                </div>
            </div>
        </div>
    );
};