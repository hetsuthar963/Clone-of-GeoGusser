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

  return (
    <div className="absolute inset-x-0 bottom-0 z-40 bg-gradient-to-t from-black via-black/90 to-transparent p-6 pt-24 flex flex-col items-center animate-in slide-in-from-bottom-10 fade-in duration-500">
      <div className="max-w-4xl w-full bg-gray-900/80 backdrop-blur-md border border-gray-700 rounded-2xl p-6 shadow-2xl">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-center">
          
          <div className="text-center md:text-left">
            <h3 className="text-gray-400 text-sm uppercase tracking-wider mb-1">Location Revealed</h3>
            <div className="flex items-center justify-center md:justify-start gap-2 text-2xl font-bold text-white mb-2">
              <MapPin className="text-green-400" />
              <span>{roundData.city}, {roundData.country}</span>
            </div>
             <p className="text-xs text-gray-500 line-clamp-2">{roundData.description}</p>
          </div>

          <div className="flex flex-col items-center justify-center border-x-0 md:border-x border-gray-700 py-4 md:py-0">
            <div className="flex items-center gap-2 mb-1">
               <Target className="text-yellow-400" size={20} />
               <span className="text-gray-300 text-sm">Distance</span>
            </div>
            <span className="text-3xl font-mono font-bold text-white">{distance} km</span>
          </div>

          <div className="flex flex-col items-center">
            <div className="text-gray-400 text-sm uppercase tracking-wider mb-1">Round Score</div>
            <div className="text-4xl font-bold text-purple-400 mb-4">{score}</div>
            <button 
              onClick={onNext}
              className="group flex items-center gap-2 px-6 py-3 bg-white text-black font-bold rounded-full hover:bg-gray-200 transition-all"
            >
              {isLastRound ? "Finish Game" : "Next Round"}
              <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
            </button>
          </div>

        </div>
      </div>
    </div>
  );
};
