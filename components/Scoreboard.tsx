
import React from 'react';
import { Player } from '../types';
import { Trophy, CheckCircle2, CircleDashed } from 'lucide-react';

interface ScoreboardProps {
  players: Player[];
  currentPlayerId?: string;
  compact?: boolean;
}

export const Scoreboard: React.FC<ScoreboardProps> = ({ players, currentPlayerId, compact = false }) => {
  // Sort players by score descending
  const sortedPlayers = [...players].sort((a, b) => b.score - a.score);

  return (
    <div className={`game-panel flex flex-col overflow-hidden ${compact ? 'w-64' : 'w-full max-w-md'}`}>
      <div className="p-4 bg-black/40 border-b border-white/5 flex items-center justify-between">
        <span className="text-xs font-bold text-cyan-400 uppercase tracking-widest flex items-center gap-2">
            <Trophy size={14} /> Live Rankings
        </span>
        <span className="text-[10px] text-slate-500 font-mono">{players.length} OPERATIVES</span>
      </div>
      
      <div className="flex-1 overflow-y-auto custom-scrollbar p-2 space-y-1">
        {sortedPlayers.map((player, index) => {
          const isMe = player.id === currentPlayerId;
          const isLeader = index === 0 && player.score > 0;
          const hasGuessed = !!player.currentGuess;

          return (
            <div 
                key={player.id} 
                className={`
                    relative flex items-center justify-between p-2 rounded border transition-all duration-300
                    ${isMe ? 'bg-cyan-500/10 border-cyan-500/30' : 'bg-white/5 border-transparent'}
                    ${isLeader ? 'border-orange-500/50 bg-gradient-to-r from-orange-500/10 to-transparent' : ''}
                `}
            >
                <div className="flex items-center gap-3">
                    <div className={`
                        w-6 h-6 flex items-center justify-center text-xs font-black font-mono rounded
                        ${isLeader ? 'bg-orange-500 text-white shadow-[0_0_10px_rgba(249,115,22,0.5)]' : 'bg-slate-800 text-slate-400'}
                    `}>
                        {index + 1}
                    </div>
                    
                    <div className="flex flex-col">
                        <span className={`text-sm font-bold uppercase leading-none ${isMe ? 'text-white' : 'text-slate-300'}`}>
                            {player.name} {isMe && <span className="text-[10px] text-cyan-500">(YOU)</span>}
                        </span>
                        <span className="text-[10px] text-slate-500 font-mono">
                            {player.score.toLocaleString()} PTS
                        </span>
                    </div>
                </div>

                <div className="flex flex-col items-end">
                    <div className="text-[9px] text-slate-500 font-bold uppercase tracking-widest mb-0.5">
                        Round {player.currentRound}
                    </div>
                    {hasGuessed ? (
                        <div className="flex items-center gap-1 text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                            <CheckCircle2 size={10} /> LOCKED
                        </div>
                    ) : (
                        <div className="text-slate-600 animate-pulse">
                            <CircleDashed size={14} />
                        </div>
                    )}
                </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
