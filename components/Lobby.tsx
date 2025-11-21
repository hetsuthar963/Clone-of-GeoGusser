
import React, { useState } from 'react';
import { Player } from '../types';
import { Crown, UserPlus, Check } from 'lucide-react';
import { playSound } from '../utils/soundUtils';
import { Scoreboard } from './Scoreboard';

interface LobbyProps {
  roomId: string;
  players: Player[];
  isHost: boolean;
  onStart: () => void;
  onCancel: () => void;
}

export const Lobby: React.FC<LobbyProps> = ({ roomId, players, isHost, onStart, onCancel }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(roomId);
    setCopied(true);
    playSound('click');
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="h-full flex flex-col items-center justify-center max-w-7xl mx-auto w-full gap-8 p-6 lg:flex-row">
        
        {/* Left Side: Room Controls */}
        <div className="game-panel p-12 w-full max-w-3xl flex flex-col items-center animate-in slide-in-from-left-4 duration-500">
            <div className="text-center mb-12 relative group">
                <div className="text-xs font-bold text-orange-500 uppercase tracking-widest mb-4 border border-orange-500/30 inline-block px-3 py-1 bg-orange-500/5 rounded">Mission ID</div>
                <button 
                    onClick={handleCopy}
                    className="text-8xl font-mono font-black text-white hover:text-cyan-400 transition-colors tracking-widest drop-shadow-[0_0_15px_rgba(255,255,255,0.2)]"
                >
                    {roomId}
                </button>
                {copied && (
                    <div className="absolute -right-12 top-1/2 -translate-y-1/2 text-emerald-500 animate-in fade-in slide-in-from-left-2">
                        <Check size={32} />
                    </div>
                )}
                <p className="text-slate-500 mt-4 text-sm font-medium">Share this code with your squad</p>
            </div>

            <div className="w-full grid grid-cols-2 md:grid-cols-4 gap-6 mb-12">
                {players.map((player) => (
                    <div key={player.id} className="relative group">
                        <div className={`absolute inset-0 bg-gradient-to-b ${player.isHost ? 'from-cyan-500/20' : 'from-white/5'} to-transparent rounded-xl transform transition-transform group-hover:-translate-y-2`}></div>
                        <div className="game-panel p-6 flex flex-col items-center relative overflow-hidden border-slate-700 group-hover:border-cyan-500/50 transition-colors">
                            {player.isHost && <Crown size={20} className="absolute top-3 right-3 text-yellow-400 drop-shadow-lg" />}
                            <div 
                                className="w-20 h-20 rounded-full mb-4 flex items-center justify-center text-2xl font-bold text-white shadow-[0_0_20px_rgba(0,0,0,0.5)] border-4 border-black/20"
                                style={{ backgroundColor: player.avatarColor }}
                            >
                                {player.name.charAt(0)}
                            </div>
                            <div className="font-bold text-white text-lg uppercase tracking-wide truncate w-full text-center">{player.name}</div>
                            <div className={`text-[10px] font-bold uppercase tracking-widest mt-1 ${player.isHost ? 'text-cyan-400' : 'text-slate-500'}`}>
                                {player.isHost ? 'Squad Leader' : 'Operative'}
                            </div>
                        </div>
                    </div>
                ))}
                {[...Array(Math.max(0, 4 - players.length))].map((_, i) => (
                    <div key={`empty-${i}`} className="border-2 border-dashed border-slate-800 rounded-xl flex flex-col items-center justify-center p-6 opacity-50">
                        <div className="w-16 h-16 rounded-full bg-slate-900 mb-4 flex items-center justify-center">
                            <UserPlus size={24} className="text-slate-700" />
                        </div>
                        <div className="text-xs font-bold text-slate-700 uppercase tracking-widest">Empty Slot</div>
                    </div>
                ))}
            </div>

            <div className="flex gap-6 w-full justify-center border-t border-white/5 pt-8">
                <button onClick={onCancel} className="btn-game-secondary px-10 py-4 text-sm">Abort</button>
                {isHost ? (
                    <button onClick={onStart} disabled={players.length < 1} className="btn-game-primary px-16 py-4 text-sm shadow-xl shadow-orange-900/20">
                        INITIATE LAUNCH
                    </button>
                ) : (
                    <div className="px-10 py-4 text-slate-500 text-xs font-bold uppercase tracking-widest animate-pulse border border-slate-800 bg-black/20 rounded clip-path-angle">
                        Awaiting Command...
                    </div>
                )}
            </div>
        </div>

        {/* Right Side: Scoreboard Preview */}
        <div className="hidden lg:block h-full max-h-[600px] animate-in slide-in-from-right-4 duration-700 delay-100">
            <Scoreboard players={players} />
        </div>
    </div>
  );
};
