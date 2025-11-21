
import React from 'react';
import { Loader2 } from 'lucide-react';

interface LoadingScreenProps {
  message: string;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({ message }) => {
  return (
    <div className="absolute inset-0 z-50 bg-slate-950 flex flex-col items-center justify-center bg-grid-hex">
      <div className="game-panel p-12 flex flex-col items-center">
          <Loader2 className="text-orange-500 animate-spin mb-8 drop-shadow-[0_0_15px_rgba(249,115,22,0.6)]" size={48} />
          <div className="text-2xl font-black text-white uppercase tracking-widest mb-2 italic">System Processing</div>
          <div className="text-sm font-mono text-cyan-500 animate-pulse uppercase tracking-widest">{message}</div>
      </div>
    </div>
  );
};
