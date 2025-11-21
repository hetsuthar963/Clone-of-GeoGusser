import React from 'react';
import { Loader2, Globe2 } from 'lucide-react';

interface LoadingScreenProps {
  message: string;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({ message }) => {
  return (
    <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-black text-white">
      <div className="relative">
        <div className="absolute inset-0 animate-pulse bg-purple-500/20 blur-3xl rounded-full"></div>
        <Globe2 size={64} className="text-purple-400 animate-bounce mb-8 relative z-10" />
      </div>
      <h2 className="text-2xl font-light mb-4 tracking-widest uppercase">AI is Traveling</h2>
      <div className="flex items-center gap-2 text-gray-400">
        <Loader2 className="animate-spin" size={20} />
        <span>{message}</span>
      </div>
    </div>
  );
};
