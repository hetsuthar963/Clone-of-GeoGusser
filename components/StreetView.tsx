
import React, { useEffect, useRef } from 'react';
import { Coordinates } from '../types';

declare var google: any;

interface StreetViewProps {
  position: Coordinates;
}

export const StreetView: React.FC<StreetViewProps> = ({ position }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const panoramaRef = useRef<any>(null);

  useEffect(() => {
    if (!containerRef.current || !(window as any).google || !(window as any).google.maps) return;

    try {
        // Initialize Street View
        panoramaRef.current = new google.maps.StreetViewPanorama(containerRef.current, {
          position: position,
          pov: { heading: 0, pitch: 0 },
          zoom: 0,
          addressControl: false,      // Hide address
          showRoadLabels: false,      // Hide road names (Crucial for GeoGuessr!)
          linksControl: true,         // Allow navigation (arrows)
          panControl: true,
          enableCloseButton: false,
          fullscreenControl: false,
          motionTracking: false,
          motionTrackingControl: false,
        });
    } catch (e) {
        console.error("Failed to init Street View", e);
    }

  }, []);

  // Update position when round changes
  useEffect(() => {
    if (panoramaRef.current && position) {
      panoramaRef.current.setPosition(position);
      panoramaRef.current.setPov({ heading: 0, pitch: 0 }); // Reset view
    }
  }, [position]);

  return (
    <div className="w-full h-full relative">
        <div ref={containerRef} className="w-full h-full bg-gray-900" />
        {/* Block access to Google logo links to prevent cheating via opening Maps */}
        <div className="absolute bottom-0 left-0 h-8 w-32 z-10 bg-transparent cursor-default" />
    </div>
  );
};
