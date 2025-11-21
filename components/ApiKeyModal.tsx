
import React, { useState } from 'react';
import { Map, Key, AlertTriangle, ExternalLink } from 'lucide-react';

interface ApiKeyModalProps {
  onSubmit: (key: string) => void;
  error?: string;
}

export const ApiKeyModal: React.FC<ApiKeyModalProps> = ({ onSubmit, error }) => {
  const [inputKey, setInputKey] = useState('');

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/95 p-4">
      <div className="bg-gray-900 border border-gray-700 p-8 rounded-2xl max-w-md w-full shadow-2xl">
        <div className="flex flex-col items-center mb-6">
           <div className="p-4 bg-blue-500/10 rounded-full mb-4">
             <Map className="text-blue-400" size={40} />
           </div>
           <h2 className="text-2xl font-bold text-white">Setup Google Maps</h2>
           <p className="text-gray-400 text-center mt-2 text-sm">
             A valid Google Maps API Key is required for the official Street View experience.
           </p>
        </div>

        {error && (
            <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-xl">
                <div className="flex items-start gap-3 text-red-200 text-sm">
                    <AlertTriangle className="shrink-0 mt-0.5" size={18} />
                    <div className="flex flex-col gap-2">
                        <span className="font-bold">API Error Detected</span>
                        <span className="opacity-80">{error}</span>
                    </div>
                </div>
                {error.includes("not enabled") && (
                    <a 
                        href="https://console.cloud.google.com/apis/library/maps-backend.googleapis.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-3 flex items-center justify-center gap-2 text-xs bg-red-500/20 hover:bg-red-500/30 text-red-100 py-2 rounded-lg transition-colors"
                    >
                        Enable Maps JavaScript API <ExternalLink size={12} />
                    </a>
                )}
            </div>
        )}

        <div className="space-y-4">
           <div>
             <label className="block text-xs uppercase text-gray-500 font-bold mb-2">Paste API Key</label>
             <div className="relative">
                <Key className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={16} />
                <input 
                    type="text"
                    value={inputKey}
                    onChange={(e) => setInputKey(e.target.value)}
                    placeholder="AIzaSy..."
                    className="w-full bg-black border border-gray-700 rounded-lg py-3 pl-10 pr-4 text-white focus:outline-none focus:border-blue-500 transition-colors"
                />
             </div>
           </div>

           <button 
             onClick={() => onSubmit(inputKey)}
             disabled={!inputKey}
             className="w-full py-3 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold rounded-lg transition-all"
           >
             Start Game
           </button>

           <div className="pt-4 border-t border-gray-800 flex flex-col gap-2 text-center">
               <a 
                  href="https://developers.google.com/maps/documentation/javascript/get-api-key" 
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-gray-500 hover:text-blue-400 transition-colors flex items-center justify-center gap-1"
               >
                  How to get an API Key <ExternalLink size={10} />
               </a>
           </div>
        </div>
      </div>
    </div>
  );
};
