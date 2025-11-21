
import React from 'react';
import { RoundData, Coordinates } from '../types';
import { calculateDistance, calculateScore } from '../utils/geoUtils';
import { ArrowRight, MapPin, Target } from 'lucide-react';

interface ResultOverlayProps {
  roundData: RoundData;
  userGuess: Coordinates;
  onNext: () => void;
  isLastRound: boolean;
}

export const ResultOverlay: React.FC<ResultOverlayProps> = ({ roundData, userGuess, onNext, isLastRound }) => {
  const distance = calculateDistance(userGuess, roundData.coordinates);
  const score = calculateScore(distance);
  const hasGuessed = !(userGuess.lat === 0 && userGuess.lng === 0);

  return (
    <div className="absolute inset-x-0 bottom-0 z-40 flex justify-center p-4 md:p-8 pointer-events-none">
      <div className="game-panel w-full max-w-6xl pointer-events-auto overflow-hidden animate-in slide-in-from-bottom-4 duration-500 flex flex-col md:flex-row">
        
        {/* Left: Location Intel */}
        <div className="flex-1 p-8 bg-gradient-to-br from-slate-900 to-slate-950 flex flex-col justify-center">
            <div className="flex items-center gap-2 mb-2">
                <div className="h-2 w-2 bg-cyan-400 rotate-45"></div>
                <span className="text-xs font-bold uppercase text-cyan-400 tracking-widest">Target Identified</span>
            </div>
            <div className="mb-6">
                <h1 className="text-4xl md:text-5xl font-black text-white uppercase leading-none mb-1">{roundData.city}</h1>
                <h2 className="text-2xl text-slate-400 font-medium uppercase">{roundData.country}</h2>
            </div>
            
            {!hasGuessed && (
                 <div className="inline-block bg-red-500/10 border border-red-500/20 text-red-400 px-4 py-2 text-xs font-bold uppercase tracking-widest self-start">
                    Signal Lost (Timed Out)
                 </div>
            )}
        </div>

        {/* Center: Stats */}
        <div className="flex-1 p-8 border-t md:border-t-0 md:border-l border-white/5 bg-black/20 flex flex-col justify-center gap-8">
            
            {/* Distance Bar */}
            <div>
                <div className="flex justify-between items-end mb-2">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">Deviation</span>
                    <span className="text-2xl font-mono font-bold text-white">{distance.toLocaleString()} <span className="text-sm text-slate-500">KM</span></span>
                </div>
                <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
                    <div 
                        className="h-full bg-gradient-to-r from-orange-500 to-pink-500 shadow-[0_0_10px_rgba(249,115,22,0.5)]" 
                        style={{ width: `${Math.max(5, 100 - (distance / 100))}%` }}
                    />
                </div>
            </div>

            {/* Score */}
            <div className="flex flex-col">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">Round Score</span>
                <span className="text-5xl font-mono font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500 filter drop-shadow-lg">
                    {score.toLocaleString()}
                </span>
            </div>
        </div>

        {/* Right: Action */}
        <div className="p-8 bg-black/40 border-t md:border-t-0 md:border-l border-white/5 flex items-center justify-center">
             <button 
              onClick={onNext}
              className="btn-game-primary w-full md:w-auto px-10 py-5 text-lg flex items-center gap-3 group"
            >
              {isLastRound ? "MISSION DEBRIEF" : "NEXT TARGET"}
              <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
            </button>
        </div>

      </div>
    </div>
  );
};
