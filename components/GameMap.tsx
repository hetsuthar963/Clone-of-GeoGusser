
import React, { useEffect, useRef } from 'react';
import { Coordinates, MapMode } from '../types';
import { Maximize2, Minimize2, Crosshair, Send, Map as MapIcon } from 'lucide-react';

declare var google: any;

interface GameMapProps {
  mode: MapMode;
  guess: Coordinates | null;
  correctLocation: Coordinates | null;
  onGuess: (coord: Coordinates) => void;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onSubmit: () => void;
  className?: string;
}

export const GameMap: React.FC<GameMapProps> = ({ 
  mode, 
  guess, 
  correctLocation, 
  onGuess, 
  isExpanded, 
  onToggleExpand,
  onSubmit,
  className 
}) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<any>(null);
  const markerGuess = useRef<any>(null);
  const markerCorrect = useRef<any>(null);
  const polyline = useRef<any>(null);

  useEffect(() => {
    if (!mapRef.current || mapInstance.current) return;

    mapInstance.current = new google.maps.Map(mapRef.current, {
      center: { lat: 20, lng: 0 },
      zoom: 2,
      disableDefaultUI: true,
      zoomControl: true,
      backgroundColor: '#020617',
      mapId: "DEMO_MAP_ID",
      clickableIcons: false,
      gestureHandling: 'greedy',
      styles: [
        { elementType: "geometry", stylers: [{ color: "#1e293b" }] }, 
        { elementType: "labels.text.stroke", stylers: [{ color: "#1e293b" }] },
        { elementType: "labels.text.fill", stylers: [{ color: "#94a3b8" }] }, 
        { featureType: "administrative.locality", elementType: "labels.text.fill", stylers: [{ color: "#f8fafc" }] },
        { featureType: "poi", stylers: [{ visibility: "off" }] },
        { featureType: "road", elementType: "geometry", stylers: [{ color: "#475569" }] }, 
        { featureType: "water", elementType: "geometry", stylers: [{ color: "#0f172a" }] },
        { featureType: "transit", stylers: [{ visibility: "off" }] }
      ]
    });

    mapInstance.current.addListener('click', (e: any) => {
      if (mode === MapMode.GUESSING && e.latLng) {
        const lat = e.latLng.lat();
        const lng = e.latLng.lng();
        onGuess({ lat, lng });
      }
    });
  }, []);

  useEffect(() => {
    if (mapInstance.current) {
        const timeout = setTimeout(() => {
            google.maps.event.trigger(mapInstance.current, "resize");
            if (guess && !isExpanded) {
                mapInstance.current.setCenter(guess);
            }
        }, 300);
        return () => clearTimeout(timeout);
    }
  }, [isExpanded, className]);

  useEffect(() => {
    if (!mapInstance.current) return;

    if (markerGuess.current) markerGuess.current.setMap(null);
    if (markerCorrect.current) markerCorrect.current.setMap(null);
    if (polyline.current) polyline.current.setMap(null);

    if (guess) {
      markerGuess.current = new google.maps.Marker({
        position: guess,
        map: mapInstance.current,
        icon: {
            path: google.maps.SymbolPath.CIRCLE,
            scale: 7,
            fillColor: '#f97316', // Orange
            fillOpacity: 1,
            strokeColor: '#ffffff',
            strokeWeight: 2,
        }
      });
    }

    if (mode === MapMode.RESULT && correctLocation && guess) {
      markerCorrect.current = new google.maps.Marker({
        position: correctLocation,
        map: mapInstance.current,
        icon: {
            path: google.maps.SymbolPath.CIRCLE,
            scale: 7,
            fillColor: '#06b6d4', // Cyan
            fillOpacity: 1,
            strokeColor: '#ffffff',
            strokeWeight: 2,
        },
      });

      polyline.current = new google.maps.Polyline({
        path: [guess, correctLocation],
        geodesic: true,
        strokeColor: '#f97316',
        strokeOpacity: 0.8,
        strokeWeight: 3,
        map: mapInstance.current
      });

      const bounds = new google.maps.LatLngBounds();
      bounds.extend(guess);
      bounds.extend(correctLocation);
      mapInstance.current.fitBounds(bounds, 50);
    }
  }, [guess, correctLocation, mode]);

  return (
    <div className={`relative z-10 game-panel flex flex-col transition-all duration-300 ease-out ${className} group overflow-hidden`}>
      
      {/* Header Bar */}
      {isExpanded && (
        <div className="absolute top-0 left-0 right-0 h-12 bg-black/60 border-b border-white/5 flex items-center justify-between px-4 z-20 backdrop-blur-sm">
            <span className="text-sm font-bold uppercase tracking-widest text-cyan-400 flex items-center gap-2 font-game">
                <MapIcon size={16}/> SAT-LINK
            </span>
            <button 
                onClick={(e) => { e.stopPropagation(); onToggleExpand(); }}
                className="p-2 hover:bg-white/10 rounded text-slate-400 hover:text-white transition-colors"
            >
                <Minimize2 size={18} />
            </button>
        </div>
      )}

      {!isExpanded && (
          <button 
            onClick={(e) => { e.stopPropagation(); onToggleExpand(); }}
            className="absolute top-0 right-0 z-20 p-2 bg-orange-500 text-white transition-colors clip-path-angle hover:bg-orange-400 shadow-lg"
            style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%, 100% 100%, 20% 100%)' }}
          >
            <Maximize2 size={18} />
          </button>
      )}

      <div ref={mapRef} className="w-full h-full bg-[#020617] cursor-crosshair" />

      {!isExpanded && !guess && mode === MapMode.GUESSING && (
         <div className="absolute inset-0 pointer-events-none flex items-center justify-center bg-black/30 backdrop-blur-[1px]">
            <span className="text-xs font-bold text-white uppercase tracking-widest border border-white/20 px-3 py-1 bg-black/50 backdrop-blur-md rounded">Deploy Pin</span>
         </div>
      )}

      {mode === MapMode.GUESSING && (
        <div className={`absolute bottom-0 left-0 right-0 p-6 pointer-events-none flex justify-center transition-all duration-300 ${isExpanded ? 'translate-y-0' : 'translate-y-20'}`}>
            {guess ? (
                 <button 
                    onClick={(e) => { e.stopPropagation(); onSubmit(); }}
                    className="pointer-events-auto btn-game-primary px-12 py-4 text-lg shadow-xl flex items-center gap-3 animate-in slide-in-from-bottom-4"
                 >
                    <Send size={18} /> CONFIRM DROP
                 </button>
            ) : (
                <div className="pointer-events-auto px-6 py-3 bg-black/80 backdrop-blur border border-white/10 text-slate-400 text-xs font-bold uppercase tracking-widest clip-path-angle">
                    <span className="flex items-center gap-2"><Crosshair size={16} className="text-orange-500"/> Awaiting Coordinates</span>
                </div>
            )}
        </div>
      )}
    </div>
  );
};
