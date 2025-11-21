
import React, { useState, useEffect, useCallback } from 'react';
import { GameMap } from './components/GameMap';
import { LoadingScreen } from './components/LoadingScreen';
import { ResultOverlay } from './components/ResultOverlay';
import { StreetView } from './components/StreetView';
import { ApiKeyModal } from './components/ApiKeyModal';
import { pickRandomSeedLocation } from './services/geminiService';
import { loadGoogleMaps } from './utils/mapsLoader';
import { Coordinates, GameState, MapMode, RoundData } from './types';
import { Globe, Sparkles, RefreshCw, Trophy } from 'lucide-react';

declare var google: any;

const TOTAL_ROUNDS = 5;

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>({
    status: 'api-entry',
    currentRound: 1,
    totalScore: 0,
    rounds: [],
    userGuesses: [],
  });
  
  const [currentRoundData, setCurrentRoundData] = useState<RoundData | null>(null);
  const [currentGuess, setCurrentGuess] = useState<Coordinates | null>(null);
  const [mapExpanded, setMapExpanded] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState("Initializing...");
  const [mapError, setMapError] = useState<string | undefined>(undefined);

  // Handle global auth failure from Google Maps
  useEffect(() => {
    const handleAuthFailure = () => {
        setGameState(prev => ({ ...prev, status: 'api-entry' }));
        setMapError("API Key Rejected by Google. 'Maps JavaScript API' is likely not enabled.");
        localStorage.removeItem('google_maps_key');
    };
    
    // Hook into the global function we defined in loader
    const originalAuthFailure = (window as any).gm_authFailure;
    (window as any).gm_authFailure = () => {
        if (originalAuthFailure) originalAuthFailure();
        handleAuthFailure();
    };

    return () => {
        (window as any).gm_authFailure = originalAuthFailure;
    };
  }, []);

  // Check local storage
  useEffect(() => {
    const savedKey = localStorage.getItem('google_maps_key');
    if (savedKey) {
        handleApiKeySubmit(savedKey);
    }
  }, []);

  const handleApiKeySubmit = async (key: string) => {
    try {
        setLoadingMsg("Verifying Maps API...");
        setGameState(prev => ({ ...prev, status: 'loading' }));
        setMapError(undefined);
        
        await loadGoogleMaps(key);
        
        setGameState(prev => ({ ...prev, status: 'start', googleMapsKey: key }));
        localStorage.setItem('google_maps_key', key);
    } catch (e: any) {
        console.error("Maps Load Error", e);
        setGameState(prev => ({ ...prev, status: 'api-entry' }));
        setMapError(e.message || "Invalid API Key or Network Error");
        localStorage.removeItem('google_maps_key');
    }
  };

  const startNewGame = async () => {
    setGameState(prev => ({
      ...prev,
      status: 'loading',
      currentRound: 1,
      totalScore: 0,
      rounds: [],
      userGuesses: [],
    }));
    await loadRound(1);
  };

  const loadRound = async (roundNum: number) => {
    setGameState(prev => ({ ...prev, status: 'loading', currentRound: roundNum }));
    setLoadingMsg(`Scouting Location #${roundNum}...`);
    setCurrentGuess(null);
    setMapExpanded(false);

    try {
        const svService = new google.maps.StreetViewService();
        
        let found = false;
        let attempt = 0;

        // Retry loop to find valid Street View
        while (!found && attempt < 5) {
            attempt++;
            setLoadingMsg(attempt > 1 ? `Rerouting... (${attempt}/5)` : `Scouting Location #${roundNum}...`);
            
            // 1. Ask Gemini for a seed region
            const seed = await pickRandomSeedLocation();
            
            // 2. Find nearest Street View to that seed
            try {
                const result = await svService.getPanorama({
                    location: seed,
                    radius: 100000, 
                    source: google.maps.StreetViewSource.OUTDOOR
                });

                if (result.data.location && result.data.location.latLng) {
                    const lat = result.data.location.latLng.lat();
                    const lng = result.data.location.latLng.lng();
                    
                    const roundData: RoundData = {
                        coordinates: { lat, lng },
                        roundNumber: roundNum,
                        city: result.data.location.shortDescription || seed.regionName,
                        country: result.data.location.description || "Unknown Location",
                    };

                    setCurrentRoundData(roundData);
                    setGameState(prev => ({ ...prev, status: 'playing' }));
                    found = true;
                }
            } catch (e) {
                console.warn("No Street View found near seed", seed, e);
            }
        }

        if (!found) {
            alert("Could not find a valid Street View location. Please check your API quota.");
            setGameState(prev => ({ ...prev, status: 'start' }));
        }
    } catch (error: any) {
        console.error("Round Load Error", error);
        setGameState(prev => ({ ...prev, status: 'start' }));
        alert("Error starting round: " + error.message);
    }
  };

  const handleGuess = useCallback((coord: Coordinates) => {
    if (gameState.status !== 'playing') return;
    setCurrentGuess(coord);
  }, [gameState.status]);

  const submitGuess = () => {
    if (!currentGuess || !currentRoundData) return;

    const p1 = new google.maps.LatLng(currentGuess.lat, currentGuess.lng);
    const p2 = new google.maps.LatLng(currentRoundData.coordinates.lat, currentRoundData.coordinates.lng);
    const distanceMeters = google.maps.geometry.spherical.computeDistanceBetween(p1, p2);
    const distanceKm = Math.round(distanceMeters / 1000);

    // GeoGuessr Scoring: 5000 pts for < 25m, dropping exponentially
    const maxScore = 5000;
    const score = Math.round(maxScore * Math.exp(-distanceKm / 2000));

    setGameState(prev => ({
      ...prev,
      status: 'result',
      totalScore: prev.totalScore + score,
      userGuesses: [
        ...prev.userGuesses,
        {
          round: prev.currentRound,
          guess: currentGuess,
          actual: currentRoundData.coordinates,
          distance: distanceKm,
          points: score
        }
      ]
    }));
    
    // Ensure map is big enough to see result but not full screen if user prefers
    setMapExpanded(true); 
  };

  const handleNext = () => {
    if (gameState.currentRound >= TOTAL_ROUNDS) {
      setGameState(prev => ({ ...prev, status: 'summary' }));
    } else {
      loadRound(gameState.currentRound + 1);
    }
  };

  // --- RENDER STATES ---

  if (gameState.status === 'api-entry') {
      return <ApiKeyModal onSubmit={handleApiKeySubmit} error={mapError} />;
  }

  if (gameState.status === 'loading') {
    return <LoadingScreen message={loadingMsg} />;
  }

  if (gameState.status === 'start') {
    return (
      <div className="h-screen w-screen bg-black flex flex-col items-center justify-center relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=2072&auto=format&fit=crop')] bg-cover bg-center opacity-40"></div>
        <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/40 to-black"></div>

        <div className="relative z-10 text-center p-8">
          <div className="inline-flex items-center justify-center p-4 bg-green-500/10 rounded-full mb-6 ring-1 ring-green-500/50 animate-pulse">
             <Globe className="text-green-400 mr-2" size={32} />
             <span className="text-green-200 font-mono text-sm tracking-widest">WORLD EXPLORER</span>
          </div>
          <h1 className="text-6xl md:text-8xl font-black text-white mb-6 tracking-tighter drop-shadow-2xl">
            GEO <span className="text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-blue-500">GUESSER</span>
          </h1>
          <p className="text-xl text-gray-300 max-w-2xl mx-auto mb-12 font-light">
            Explore the world through Street View. Guess where you are.
          </p>
          
          <button 
              onClick={startNewGame}
              className="px-10 py-5 bg-white text-black text-xl font-bold rounded-full hover:scale-105 hover:bg-gray-100 transition-all shadow-[0_0_50px_rgba(255,255,255,0.2)] flex items-center mx-auto gap-3"
          >
              Start Game <Sparkles size={24} className="text-yellow-500" />
          </button>

          <button 
            onClick={() => { 
                localStorage.removeItem('google_maps_key'); 
                setGameState(prev => ({...prev, status: 'api-entry', googleMapsKey: undefined }));
                setMapError(undefined);
            }}
            className="mt-8 text-xs text-gray-500 hover:text-white underline transition-colors"
          >
            Switch API Key
          </button>
        </div>
      </div>
    );
  }

  if (gameState.status === 'summary') {
    return (
      <div className="h-screen w-screen bg-gray-900 text-white flex items-center justify-center p-4">
        <div className="max-w-2xl w-full bg-gray-800 rounded-3xl p-8 shadow-2xl border border-gray-700">
          <div className="text-center mb-8">
            <Trophy className="mx-auto text-yellow-400 mb-4" size={48} />
            <h2 className="text-4xl font-bold mb-2">Game Complete</h2>
            <div className="text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-orange-500 mt-2">
              {gameState.totalScore.toLocaleString()} <span className="text-2xl text-gray-500 font-normal">pts</span>
            </div>
          </div>

          <div className="space-y-4 mb-8 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
            {gameState.userGuesses.map((g, i) => (
               <div key={i} className="flex items-center justify-between p-4 bg-gray-700/50 rounded-xl border border-gray-600">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-gray-600 flex items-center justify-center font-mono text-sm text-gray-300">
                      {i + 1}
                    </div>
                    <div>
                       <div className="font-bold text-white">{gameState.rounds[i]?.city || 'Unknown Location'}</div>
                       <div className="text-xs text-gray-400">{g.distance} km away</div>
                    </div>
                  </div>
                  <div className="font-mono font-bold text-yellow-400">+{g.points}</div>
               </div>
            ))}
          </div>

          <button 
            onClick={startNewGame}
            className="w-full py-4 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl transition-colors flex items-center justify-center gap-2 shadow-lg"
          >
            <RefreshCw size={20} />
            Play Again
          </button>
        </div>
      </div>
    );
  }

  // --- PLAYING STATE ---

  // Calculate Map Layout Classes
  // Default: Bottom Right, Small.
  // Hover (Not expanded): Slightly larger peek.
  // Expanded: Large centered overlay.
  const mapContainerClass = mapExpanded 
    ? "bottom-1/2 translate-y-1/2 right-1/2 translate-x-1/2 w-[90vw] h-[60vh] md:w-[800px] md:h-[600px] rounded-xl border-4 border-white/20" 
    : "bottom-4 right-4 w-72 h-48 opacity-90 hover:opacity-100 hover:w-96 hover:h-64 rounded-lg border-2 border-white/20 hover:border-white/40";

  return (
    <div className="relative h-screen w-screen bg-black overflow-hidden select-none">
      {/* Header / HUD */}
      <div className="absolute top-0 inset-x-0 z-30 p-4 flex justify-between items-start pointer-events-none">
        <div className="bg-black/60 backdrop-blur-md border border-white/10 rounded-lg px-4 py-2 text-white font-mono shadow-lg pointer-events-auto">
           <span className="text-gray-400 text-xs uppercase block">Round</span>
           <span className="text-xl font-bold">{gameState.currentRound} / {TOTAL_ROUNDS}</span>
        </div>
        <div className="bg-black/60 backdrop-blur-md border border-white/10 rounded-lg px-4 py-2 text-white font-mono text-right shadow-lg pointer-events-auto">
           <span className="text-gray-400 text-xs uppercase block">Score</span>
           <span className="text-xl font-bold text-yellow-400">{gameState.totalScore}</span>
        </div>
      </div>

      {/* Main Content: Official Street View */}
      <div className="absolute inset-0 z-0">
        {currentRoundData && (
            <StreetView position={currentRoundData.coordinates} />
        )}
      </div>

      {/* Map Overlay */}
      <div 
        className={`absolute z-30 transition-all duration-300 ease-out shadow-2xl overflow-hidden ${mapContainerClass}`}
      >
        <GameMap 
            mode={gameState.status === 'result' ? MapMode.RESULT : MapMode.GUESSING}
            guess={currentGuess}
            correctLocation={currentRoundData ? currentRoundData.coordinates : null}
            onGuess={handleGuess}
            isExpanded={mapExpanded}
            onToggleExpand={() => setMapExpanded(!mapExpanded)}
            onSubmit={submitGuess}
            className="w-full h-full bg-gray-900"
        />
      </div>

      {/* Result Overlay */}
      {gameState.status === 'result' && currentRoundData && currentGuess && (
        <ResultOverlay 
          roundData={currentRoundData} 
          userGuess={currentGuess} 
          onNext={handleNext}
          isLastRound={gameState.currentRound === TOTAL_ROUNDS}
        />
      )}

    </div>
  );
};

export default App;
