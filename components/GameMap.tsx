import React, { useEffect, useRef } from 'react';
import { Coordinates, MapMode } from '../types';
import { Maximize2, Minimize2, Send, MapPin } from 'lucide-react';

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

  // Initialize Map
  useEffect(() => {
    if (!mapRef.current || mapInstance.current) return;

    mapInstance.current = new google.maps.Map(mapRef.current, {
      center: { lat: 20, lng: 0 },
      zoom: 2,
      disableDefaultUI: true, // Clean look
      zoomControl: true,      // Allow zooming
      mapTypeControl: false,
      streetViewControl: false,
      fullscreenControl: false,
      clickableIcons: false,  // Disable POI clicking
      gestureHandling: 'greedy', // Improves usability
      styles: [
        {
          featureType: "poi",
          stylers: [{ visibility: "off" }]
        },
        {
          featureType: "transit",
          stylers: [{ visibility: "off" }]
        }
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

  // Handle Resize Trigger
  useEffect(() => {
    if (mapInstance.current) {
        // Allow transition to finish before triggering resize
        const timeout = setTimeout(() => {
            google.maps.event.trigger(mapInstance.current, "resize");
            if (guess && !isExpanded) {
                mapInstance.current.setCenter(guess);
            }
        }, 300);
        return () => clearTimeout(timeout);
    }
  }, [isExpanded, className]);

  // Update Markers & Lines
  useEffect(() => {
    if (!mapInstance.current) return;

    // Cleanup
    if (markerGuess.current) markerGuess.current.setMap(null);
    if (markerCorrect.current) markerCorrect.current.setMap(null);
    if (polyline.current) polyline.current.setMap(null);

    // 1. User Guess Marker
    if (guess) {
      markerGuess.current = new google.maps.Marker({
        position: guess,
        map: mapInstance.current,
        icon: {
            path: google.maps.SymbolPath.CIRCLE,
            scale: 6,
            fillColor: '#ef4444', // Red-500
            fillOpacity: 1,
            strokeColor: '#ffffff',
            strokeWeight: 2,
        }
      });
    }

    // 2. Result Visualization
    if (mode === MapMode.RESULT && correctLocation && guess) {
      // Correct Location Marker
      markerCorrect.current = new google.maps.Marker({
        position: correctLocation,
        map: mapInstance.current,
        icon: {
            url: "https://maps.google.com/mapfiles/ms/icons/green-dot.png",
            scaledSize: new google.maps.Size(40, 40)
        },
        animation: google.maps.Animation.DROP
      });

      // Dashed Line
      polyline.current = new google.maps.Polyline({
        path: [guess, correctLocation],
        geodesic: true,
        strokeColor: '#eab308', // Yellow-500
        strokeOpacity: 0,
        strokeWeight: 3,
        icons: [{
            icon: { path: 'M 0,-1 0,1', strokeOpacity: 1, scale: 3 },
            offset: '0',
            repeat: '20px'
        }],
        map: mapInstance.current
      });

      // Fit bounds to show both points
      const bounds = new google.maps.LatLngBounds();
      bounds.extend(guess);
      bounds.extend(correctLocation);
      mapInstance.current.fitBounds(bounds, 50); // 50px padding
    }
  }, [guess, correctLocation, mode]);

  return (
    <div className={`relative z-10 bg-gray-800 shadow-2xl overflow-hidden flex flex-col ${className}`}>
      
      {/* Header / Toolbar */}
      <div className="absolute top-0 left-0 right-0 z-10 p-2 flex justify-end pointer-events-none">
        <button 
            onClick={(e) => { e.stopPropagation(); onToggleExpand(); }}
            className="pointer-events-auto p-2 bg-black/50 hover:bg-black/80 text-white rounded-lg backdrop-blur-sm transition-all"
            title={isExpanded ? "Minimize Map" : "Maximize Map"}
        >
            {isExpanded ? <Minimize2 size={20} /> : <Maximize2 size={20} />}
        </button>
      </div>

      {/* Map Container */}
      <div ref={mapRef} className="w-full h-full bg-[#1a1a1a] cursor-crosshair" />

      {/* Footer / Action Bar (Only visible when playing/guessing) */}
      {mode === MapMode.GUESSING && (
        <div className="absolute bottom-0 left-0 right-0 p-4 pointer-events-none flex justify-center">
            {guess ? (
                 <button 
                    onClick={(e) => { e.stopPropagation(); onSubmit(); }}
                    className="pointer-events-auto px-8 py-3 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-full shadow-lg hover:scale-105 transition-all flex items-center gap-2 animate-in slide-in-from-bottom-4"
                 >
                    <Send size={18} />
                    GUESS
                 </button>
            ) : isExpanded ? (
                <div className="pointer-events-auto px-4 py-2 bg-black/60 backdrop-blur text-gray-300 text-sm rounded-full border border-white/10">
                    Click map to place pin
                </div>
            ) : null}
        </div>
      )}
    </div>
  );
};
