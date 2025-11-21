
import React, { useState, useEffect, useCallback } from 'react';
import { GameMap } from './components/GameMap';
import { LoadingScreen } from './components/LoadingScreen';
import { ResultOverlay } from './components/ResultOverlay';
import { StreetView } from './components/StreetView';
import { ApiKeyModal } from './components/ApiKeyModal';
import { Lobby } from './components/Lobby';
import { Tutorial } from './components/Tutorial';
import { SettingsModal } from './components/SettingsModal';
import { Scoreboard } from './components/Scoreboard';
import { pickRandomSeedLocation } from './services/geminiService';
import { loadGoogleMaps } from './utils/mapsLoader';
import { playSound, toggleMute, getMuteState, startAmbientMusic, stopAmbientMusic } from './utils/soundUtils';
import { createRoom, joinRoom, listenToRoom, updateRoomState, submitPlayerGuess, startHostingDaemon, advancePlayerRound } from './services/multiplayerService';
import { Coordinates, GameState, MapMode, RoundData, Player, MusicTheme } from './types';
import { Globe, Timer, Home, Settings, Pause, Play, Zap, Target, MapPin, Users, Wifi, Compass, HelpCircle, Trophy, ArrowRight } from 'lucide-react';

declare var google: any;

const TOTAL_ROUNDS = 5;
const DEFAULT_DURATION = 180; // 3 minutes

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>({
    status: 'api-entry',
    currentRound: 1,
    totalScore: 0,
    rounds: [],
    userGuesses: [],
    timeLeft: DEFAULT_DURATION,
    roundDuration: DEFAULT_DURATION,
    isMultiplayer: false,
    players: [],
    musicTheme: 'EARTH'
  });
  
  const [currentRoundData, setCurrentRoundData] = useState<RoundData | null>(null);
  const [currentGuess, setCurrentGuess] = useState<Coordinates | null>(null);
  const [mapExpanded, setMapExpanded] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState("INITIALIZING SYSTEM...");
  const [mapError, setMapError] = useState<string | undefined>(undefined);
  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(getMuteState());
  const [inputRoomId, setInputRoomId] = useState('');
  const [showRoomInput, setShowRoomInput] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  // --- Effects ---

  const me = gameState.players.find(p => p.id === gameState.playerId);
  const isHost = me?.isHost ?? false;

  useEffect(() => {
      let cleanup: (() => void) | undefined;
      if (gameState.isMultiplayer && gameState.roomId && isHost) {
          console.log("Activating Host Signal for Room:", gameState.roomId);
          cleanup = startHostingDaemon(gameState.roomId);
      }
      return () => {
          if (cleanup) cleanup();
      };
  }, [gameState.isMultiplayer, gameState.roomId, isHost]);

  useEffect(() => {
    const hasSeen = localStorage.getItem('has_seen_tutorial');
    if (!hasSeen && gameState.status === 'start') {
        setShowTutorial(true);
    }

    const handleAuthFailure = () => {
        setGameState(prev => ({ ...prev, status: 'api-entry' }));
        setMapError("API Key Rejected. Check Console.");
        localStorage.removeItem('google_maps_key');
    };
    
    const originalAuthFailure = (window as any).gm_authFailure;
    (window as any).gm_authFailure = () => {
        if (originalAuthFailure) originalAuthFailure();
        handleAuthFailure();
    };

    return () => {
        (window as any).gm_authFailure = originalAuthFailure;
    };
  }, [gameState.status]);

  useEffect(() => {
    const savedKey = localStorage.getItem('google_maps_key');
    if (savedKey) {
        handleApiKeySubmit(savedKey);
    }
  }, []);

  useEffect(() => {
    if (gameState.isMultiplayer && gameState.roomId) {
        const cleanup = listenToRoom(gameState.roomId, (room) => {
            setGameState(prev => {
                // Identify MY player object to sync MY progress
                const myPlayer = room.players.find(p => p.id === prev.playerId);
                const myRoundIndex = myPlayer ? myPlayer.currentRound : 1;

                // Game start (Lobby -> Playing)
                if (prev.status === 'lobby' && room.status === 'playing') {
                    playSound('start');
                    const r1 = room.rounds[0];
                    setCurrentRoundData(r1);
                    return { 
                        ...prev, 
                        status: 'playing', 
                        rounds: room.rounds, 
                        currentRound: 1,
                        players: room.players,
                        timeLeft: prev.roundDuration
                    };
                }
                
                let nextState = { ...prev, players: room.players };

                // --- Independent Round Progression ---
                // Check if MY round index has advanced compared to local state
                if (room.status === 'playing' && myRoundIndex > prev.currentRound) {
                    
                    // Check if game over
                    if (myRoundIndex > TOTAL_ROUNDS) {
                        return { ...nextState, status: 'summary', currentRound: myRoundIndex };
                    }

                    // Advance to next round
                    const nextRoundData = room.rounds[myRoundIndex - 1]; // 1-based to 0-based
                    if (nextRoundData) {
                        setCurrentRoundData(nextRoundData);
                        setCurrentGuess(null);
                        setMapExpanded(false);
                        playSound('start');
                        nextState = {
                            ...nextState,
                            status: 'playing',
                            currentRound: myRoundIndex,
                            timeLeft: prev.roundDuration
                        };
                    }
                }

                return nextState;
            });
        });
        return cleanup;
    }
  }, [gameState.isMultiplayer, gameState.roomId]);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (gameState.status === 'playing' && !isPaused && gameState.roundDuration > 0 && gameState.timeLeft > 0) {
        interval = setInterval(() => {
            setGameState(prev => {
                const newValue = prev.timeLeft - 1;
                if (newValue === 10) playSound('tick'); 
                return { ...prev, timeLeft: newValue };
            });
        }, 1000);
    } else if (gameState.status === 'playing' && gameState.roundDuration > 0 && gameState.timeLeft === 0) {
        submitGuess(true);
    }
    return () => clearInterval(interval);
  }, [gameState.status, gameState.timeLeft, gameState.roundDuration, isPaused]);

  const handleTutorialComplete = () => {
      localStorage.setItem('has_seen_tutorial', 'true');
      setShowTutorial(false);
  };

  const handleSoundToggle = () => {
      const muted = toggleMute();
      setIsMuted(muted);
      if (!muted) {
        playSound('click');
        startAmbientMusic(gameState.musicTheme);
      }
  };

  const handleThemeChange = (theme: MusicTheme) => {
      setGameState(prev => ({ ...prev, musicTheme: theme }));
      if (!isMuted) {
          startAmbientMusic(theme);
      }
  };

  const handleApiKeySubmit = async (key: string) => {
    try {
        setLoadingMsg("ESTABLISHING UPLINK...");
        setGameState(prev => ({ ...prev, status: 'loading' }));
        setMapError(undefined);
        playSound('start');
        
        await loadGoogleMaps(key);
        
        setGameState(prev => ({ ...prev, status: 'start', googleMapsKey: key }));
        localStorage.setItem('google_maps_key', key);
        startAmbientMusic(gameState.musicTheme);
    } catch (e: any) {
        console.error("Maps Load Error", e);
        setGameState(prev => ({ ...prev, status: 'api-entry' }));
        setMapError(e.message || "Connection Failed");
        localStorage.removeItem('google_maps_key');
    }
  };

  const handleCreateRoom = async () => {
    playSound('click');
    setLoadingMsg("GENERATING COORDINATES...");
    setGameState(prev => ({ ...prev, status: 'loading' }));
    
    try {
        const rounds: RoundData[] = [];
        const svService = new google.maps.StreetViewService();
        
        for(let i=1; i<=TOTAL_ROUNDS; i++) {
            let found = false;
            let attempt = 0;
            while (!found && attempt < 3) {
                attempt++;
                try {
                    const seed = await pickRandomSeedLocation();
                    const result = await svService.getPanorama({
                        location: seed,
                        radius: 100000, 
                        source: google.maps.StreetViewSource.OUTDOOR
                    });
                    if (result.data.location) {
                        rounds.push({
                            coordinates: { lat: result.data.location.latLng.lat(), lng: result.data.location.latLng.lng() },
                            roundNumber: i,
                            city: result.data.location.shortDescription || seed.regionName,
                            country: result.data.location.description || "Unknown",
                        });
                        found = true;
                    }
                } catch(e) {}
            }
        }

        if (rounds.length < TOTAL_ROUNDS) {
             rounds.push({
                 coordinates: { lat: 35.6895, lng: 139.6917 },
                 roundNumber: rounds.length + 1,
                 city: "Tokyo",
                 country: "Japan"
             });
        }

        const me: Player = {
            id: 'host_' + Math.random().toString(36).substr(2, 9),
            name: 'Host ' + Math.floor(Math.random()*100),
            score: 0,
            avatarColor: '#06b6d4', // Cyan
            isHost: true,
            currentGuess: null,
            ready: true,
            currentRound: 1
        };

        const roomId = createRoom(me, rounds);
        
        setGameState(prev => ({
            ...prev,
            status: 'lobby',
            isMultiplayer: true,
            roomId: roomId,
            playerId: me.id,
            players: [me],
            rounds: rounds
        }));
        playSound('success');

    } catch (e) {
        alert("Failed to create room. Google Maps quota might be exceeded.");
        setGameState(prev => ({ ...prev, status: 'start' }));
    }
  };

  const handleJoinRoom = async () => {
      if(!inputRoomId) return;
      playSound('click');
      setIsJoining(true);
      
      const cleanId = inputRoomId.trim();

      const me: Player = {
        id: 'p_' + Math.random().toString(36).substr(2, 9),
        name: 'Guest ' + Math.floor(Math.random()*100),
        score: 0,
        avatarColor: '#' + Math.floor(Math.random()*16777215).toString(16), 
        isHost: false,
        currentGuess: null,
        ready: true,
        currentRound: 1
      };

      try {
          const room = await joinRoom(cleanId, me);
          if (room) {
              playSound('join');
              setGameState(prev => ({
                  ...prev,
                  status: 'lobby',
                  isMultiplayer: true,
                  roomId: room.roomId,
                  playerId: me.id,
                  players: room.players,
                  rounds: room.rounds
              }));
          } else {
              alert("Room not found! Host might be offline or ID is incorrect.");
          }
      } catch (e) {
          console.error(e);
          alert("Error connecting to room.");
      } finally {
          setIsJoining(false);
      }
  };

  const startMultiplayerGame = () => {
      if (gameState.roomId) {
          playSound('start');
          updateRoomState(gameState.roomId, { status: 'playing' });
      }
  };

  const startSinglePlayer = async (duration: number) => {
    playSound('start');
    setGameState(prev => ({
      ...prev,
      status: 'loading',
      currentRound: 1,
      totalScore: 0,
      rounds: [],
      userGuesses: [],
      roundDuration: duration,
      timeLeft: duration,
      isMultiplayer: false
    }));
    await loadRound(1);
  };

  const loadRound = async (roundNum: number) => {
    setGameState(prev => ({ 
        ...prev, 
        status: 'loading', 
        currentRound: roundNum,
        timeLeft: prev.roundDuration 
    }));
    setLoadingMsg(`ACQUIRING TARGET ${roundNum}...`);
    setCurrentGuess(null);
    setMapExpanded(false);

    try {
        const svService = new google.maps.StreetViewService();
        let found = false;
        let attempt = 0;

        while (!found && attempt < 5) {
            attempt++;
            const seed = await pickRandomSeedLocation();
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
                        country: result.data.location.description || "Unknown",
                    };

                    setCurrentRoundData(roundData);
                    setGameState(prev => ({ ...prev, status: 'playing', rounds: [...prev.rounds, roundData] }));
                    found = true;
                    playSound('success');
                }
            } catch (e) {
                console.warn("No Street View found", e);
            }
        }

        if (!found) {
            alert("Could not find a valid location.");
            setGameState(prev => ({ ...prev, status: 'start' }));
        }
    } catch (error: any) {
        setGameState(prev => ({ ...prev, status: 'start' }));
        alert("Error: " + error.message);
    }
  };

  const handleGuess = useCallback((coord: Coordinates) => {
    if (gameState.status !== 'playing' || isPaused) return;
    setCurrentGuess(coord);
    playSound('click');
  }, [gameState.status, isPaused]);

  const submitGuess = (timedOut: boolean = false) => {
    if (!currentRoundData) return;
    playSound(timedOut ? 'reveal' : 'success');

    const guessToUse = currentGuess;
    let score = 0;
    let distanceKm = 0;

    if (guessToUse) {
        const p1 = new google.maps.LatLng(guessToUse.lat, guessToUse.lng);
        const p2 = new google.maps.LatLng(currentRoundData.coordinates.lat, currentRoundData.coordinates.lng);
        const distanceMeters = google.maps.geometry.spherical.computeDistanceBetween(p1, p2);
        distanceKm = Math.round(distanceMeters / 1000);

        const maxScore = 5000;
        score = Math.round(maxScore * Math.exp(-distanceKm / 2000));
    }

    if (gameState.isMultiplayer && gameState.roomId && gameState.playerId) {
        submitPlayerGuess(gameState.roomId, gameState.playerId, distanceKm);
    }

    setGameState(prev => ({
      ...prev,
      status: 'result',
      totalScore: prev.totalScore + score,
      userGuesses: [
        ...prev.userGuesses,
        {
          round: prev.currentRound,
          guess: guessToUse,
          actual: currentRoundData.coordinates,
          distance: distanceKm,
          points: score,
          timedOut: timedOut && !guessToUse
        }
      ]
    }));
    
    setMapExpanded(true); 
  };

  const handleNext = () => {
    playSound('click');
    
    if (gameState.isMultiplayer && gameState.roomId && gameState.playerId) {
        // INDEPENDENT PROGRESSION
        // Everyone can click next, it only advances THEIR round.
        advancePlayerRound(gameState.roomId, gameState.playerId);
    } else {
        // Single Player
        if (gameState.currentRound >= TOTAL_ROUNDS) {
          setGameState(prev => ({ ...prev, status: 'summary' }));
        } else {
          loadRound(gameState.currentRound + 1);
        }
    }
  };

  const goHome = () => {
    playSound('click');
    setGameState(prev => ({
        ...prev,
        status: 'start',
        currentRound: 1,
        totalScore: 0,
        rounds: [],
        userGuesses: [],
        isMultiplayer: false,
        roomId: undefined
    }));
    setIsPaused(false);
    setShowRoomInput(false);
    setInputRoomId('');
    setIsJoining(false);
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  if (gameState.status === 'api-entry') {
      return <ApiKeyModal onSubmit={handleApiKeySubmit} error={mapError} />;
  }

  if (gameState.status === 'loading') {
    return <LoadingScreen message={loadingMsg} />;
  }

  if (gameState.status === 'lobby') {
      const me = gameState.players.find(p => p.id === gameState.playerId);
      return (
        <div className="h-screen w-screen relative overflow-hidden flex flex-col bg-grid-hex">
            <div className="relative z-10 flex-1 p-6 flex items-center justify-center">
                <button onClick={goHome} className="btn-game-secondary p-3 rounded absolute top-6 left-6 z-20"><Home size={20}/></button>
                <Lobby 
                    roomId={gameState.roomId || ''}
                    players={gameState.players}
                    isHost={me?.isHost || false}
                    onStart={startMultiplayerGame}
                    onCancel={goHome}
                />
            </div>
        </div>
      );
  }

  if (gameState.status === 'start') {
    return (
      <div className="h-screen w-screen flex items-center justify-center relative overflow-hidden bg-grid-hex">
        <SettingsModal 
            isOpen={showSettings} 
            onClose={() => { playSound('click'); setShowSettings(false); }}
            currentTheme={gameState.musicTheme}
            onThemeChange={handleThemeChange}
            isMuted={isMuted}
            onToggleMute={handleSoundToggle}
            onClearApiKey={() => {
                localStorage.removeItem('google_maps_key');
                setGameState(prev => ({...prev, status: 'api-entry', googleMapsKey: undefined }));
            }}
        />

        {showTutorial && <Tutorial onComplete={handleTutorialComplete} />}

        <div className="relative z-20 max-w-7xl w-full p-8 grid grid-cols-1 lg:grid-cols-12 gap-16 items-center">
            {/* Left Column - Hero */}
            <div className="lg:col-span-5 flex flex-col justify-center items-start space-y-6">
                 <div className="inline-flex items-center gap-2 px-4 py-1 bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-xs font-bold tracking-widest clip-path-angle">
                    <Zap size={14} className="fill-current" /> ONLINE SYSTEM V3.0
                 </div>
                 <div>
                    <h1 className="text-7xl md:text-9xl font-black text-transparent bg-clip-text bg-gradient-to-br from-white via-slate-200 to-slate-500 leading-[0.9] tracking-tighter mb-4">
                        WORLD<br/><span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-500 to-red-600">ACE</span>
                    </h1>
                    <div className="h-2 w-32 bg-orange-500"></div>
                 </div>
                 <p className="text-slate-400 text-lg max-w-md leading-relaxed font-medium">
                    Deploy to random coordinates. Analyze the environment. Pinpoint your location.
                 </p>
                 
                 <div className="flex gap-6 pt-4">
                    <button onClick={() => setShowSettings(true)} className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors font-bold uppercase tracking-widest text-sm">
                        <Settings size={18} /> Config
                    </button>
                    <button onClick={() => setShowTutorial(true)} className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors font-bold uppercase tracking-widest text-sm">
                        <HelpCircle size={18} /> Tutorial
                    </button>
                 </div>
            </div>

            {/* Right Column - Game Modes */}
            <div className="lg:col-span-7 grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Single Player Panel */}
                <div className="game-panel p-8 flex flex-col gap-4 group hover:border-orange-500/50 transition-colors">
                    <div className="flex items-center gap-3 mb-2">
                        <Target className="text-orange-500" size={24} />
                        <h2 className="text-xl font-bold text-white uppercase tracking-wider">Solo Mission</h2>
                    </div>
                    
                    <div className="space-y-3">
                        <button onClick={() => startSinglePlayer(180)} className="btn-game-secondary w-full py-4 flex justify-between items-center px-6">
                            <span>Standard Run</span>
                            <span className="text-cyan-400 font-mono">3:00</span>
                        </button>
                        <button onClick={() => startSinglePlayer(60)} className="btn-game-secondary w-full py-4 flex justify-between items-center px-6">
                            <span>Speed Blitz</span>
                            <span className="text-cyan-400 font-mono">1:00</span>
                        </button>
                        <button onClick={() => startSinglePlayer(0)} className="btn-game-secondary w-full py-4 flex justify-between items-center px-6">
                            <span>Free Roam</span>
                            <span className="text-cyan-400 font-mono">∞</span>
                        </button>
                    </div>
                </div>

                {/* Multiplayer Panel */}
                <div className="game-panel p-8 flex flex-col justify-between group hover:border-cyan-500/50 transition-colors relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-3 opacity-10 pointer-events-none">
                        <Users size={120} />
                    </div>
                    
                    <div className="relative z-10">
                        <div className="flex items-center gap-3 mb-6">
                            <Wifi className="text-cyan-400" size={24} />
                            <h2 className="text-xl font-bold text-white uppercase tracking-wider">Multiplayer</h2>
                        </div>

                        {!showRoomInput ? (
                            <div className="space-y-4">
                                <p className="text-sm text-slate-400 font-medium mb-4">
                                    Compete against friends in real-time. Syncs across tabs.
                                </p>
                                <button 
                                    onClick={handleCreateRoom}
                                    className="btn-game-primary w-full py-4 flex items-center justify-center gap-2"
                                >
                                    Create Lobby
                                </button>
                                <button 
                                    onClick={() => setShowRoomInput(true)}
                                    className="btn-game-secondary w-full py-4 flex items-center justify-center gap-2"
                                >
                                    Join Lobby
                                </button>
                            </div>
                        ) : (
                            <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4">
                                <input 
                                    type="number" 
                                    placeholder="ENTER CODE"
                                    value={inputRoomId}
                                    onChange={(e) => setInputRoomId(e.target.value)}
                                    className="w-full bg-slate-950/50 border border-cyan-500/30 p-4 text-center font-mono text-2xl text-cyan-400 focus:border-cyan-400 focus:outline-none tracking-widest clip-path-angle"
                                />
                                <div className="grid grid-cols-2 gap-3">
                                    <button onClick={() => setShowRoomInput(false)} className="btn-game-secondary py-3 text-xs">BACK</button>
                                    <button onClick={handleJoinRoom} disabled={isJoining} className="btn-game-primary py-3 text-xs">
                                        {isJoining ? 'SEARCHING...' : 'CONNECT'}
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
      </div>
    );
  }

  // --- SUMMARY SCREEN ---
  if (gameState.status === 'summary') {
      return (
      <div className="h-screen w-screen flex items-center justify-center p-6 bg-grid-hex">
        <div className="game-panel max-w-5xl w-full max-h-[90vh] flex flex-col">
          
          <div className="p-8 border-b border-white/10 flex justify-between items-center bg-black/20">
             <div className="flex items-center gap-4">
                <div className="p-3 bg-orange-500 rounded-full shadow-[0_0_15px_rgba(249,115,22,0.5)]">
                    <Trophy className="text-white" size={24} />
                </div>
                <div>
                    <div className="text-xs font-bold text-orange-500 uppercase tracking-widest mb-1">Mission Debrief</div>
                    <h2 className="text-4xl font-black text-white uppercase italic">Operation Complete</h2>
                </div>
             </div>
             <div className="text-right">
                 <div className="text-xs font-bold text-cyan-500 uppercase tracking-widest mb-1">Total Score</div>
                 <div className="text-5xl font-mono font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500 filter drop-shadow-lg">
                    {gameState.totalScore.toLocaleString()}
                 </div>
             </div>
          </div>

          <div className="flex-1 overflow-y-auto p-8 space-y-3">
            {gameState.isMultiplayer ? (
                gameState.players.sort((a,b)=>b.score-a.score).map((p, i) => (
                     <div key={p.id} className={`flex items-center justify-between p-6 border-l-4 ${i===0 ? 'bg-gradient-to-r from-orange-500/10 to-transparent border-orange-500' : 'bg-white/5 border-slate-700'} rounded-r-lg`}>
                        <div className="flex items-center gap-6">
                            <div className={`font-mono text-2xl font-bold ${i===0 ? 'text-orange-500' : 'text-slate-500'}`}>#{i+1}</div>
                            <div className="flex flex-col">
                                <div className="font-bold text-xl text-white">{p.name}</div>
                                <div className="text-xs text-slate-500 font-mono uppercase">
                                    {p.currentRound > TOTAL_ROUNDS ? 'Mission Complete' : `In Progress (R${p.currentRound})`}
                                </div>
                            </div>
                        </div>
                        <span className="font-mono font-bold text-2xl text-cyan-400">{p.score.toLocaleString()}</span>
                     </div>
                ))
            ) : (
                gameState.userGuesses.map((g, i) => (
                    <div key={i} className="grid grid-cols-12 gap-4 p-4 border-b border-white/5 items-center hover:bg-white/5 transition-colors">
                        <div className="col-span-1 font-mono text-slate-500">R{i+1}</div>
                        <div className="col-span-5 font-bold text-white truncate text-lg">{gameState.rounds[i]?.city}, <span className="text-slate-400">{gameState.rounds[i]?.country}</span></div>
                        <div className="col-span-3 text-right font-mono text-slate-400">{g.distance} KM</div>
                        <div className="col-span-3 text-right font-mono font-bold text-emerald-400 text-xl">+{g.points}</div>
                    </div>
                ))
            )}
          </div>

          <div className="p-6 border-t border-white/10 flex gap-4 justify-end bg-black/20">
            <button onClick={goHome} className="btn-game-secondary px-8 py-4 text-sm">Main Menu</button>
            <button onClick={() => gameState.isMultiplayer ? handleCreateRoom() : startSinglePlayer(gameState.roundDuration)} className="btn-game-primary px-8 py-4 text-sm flex items-center gap-2">
                Play Again <ArrowRight size={16}/>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // --- PLAYING STATE ---
  return (
    <div className="relative h-screen w-screen bg-slate-950 overflow-hidden select-none text-white">
      {/* Settings Modal */}
      <SettingsModal 
          isOpen={showSettings} 
          onClose={() => { playSound('click'); setShowSettings(false); }}
          currentTheme={gameState.musicTheme}
          onThemeChange={handleThemeChange}
          isMuted={isMuted}
          onToggleMute={handleSoundToggle}
          onClearApiKey={() => {
              localStorage.removeItem('google_maps_key');
              setGameState(prev => ({...prev, status: 'api-entry', googleMapsKey: undefined }));
          }}
      />

      {/* HUD Header */}
      <div className="absolute top-0 left-0 right-0 h-20 z-30 flex items-center justify-between px-6 pointer-events-none">
          
          {/* Left HUD */}
          <div className="pointer-events-auto hud-stat px-6 py-2 flex items-center gap-8">
              <button onClick={() => setIsPaused(true)} className="text-slate-400 hover:text-orange-500 transition-colors">
                  <Pause size={20} />
              </button>
              <div className="flex flex-col">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Round</span>
                  <span className="text-xl font-game font-bold text-white leading-none">{gameState.currentRound} <span className="text-slate-600 text-sm">/ {TOTAL_ROUNDS}</span></span>
              </div>
          </div>

          {/* Center Timer */}
          {gameState.roundDuration > 0 && (
              <div className={`game-panel px-8 py-2 flex items-center gap-4 ${gameState.timeLeft < 30 ? 'border-red-500 shadow-[0_0_15px_rgba(239,68,68,0.4)]' : ''}`}>
                  <Timer size={18} className={gameState.timeLeft < 30 ? "animate-pulse text-red-500" : "text-cyan-400"} />
                  <span className={`font-mono font-bold text-3xl tabular-nums ${gameState.timeLeft < 30 ? "text-red-500" : "text-white"}`}>
                      {formatTime(gameState.timeLeft)}
                  </span>
              </div>
          )}

          {/* Right HUD */}
          <div className="pointer-events-auto hud-stat px-6 py-2 flex items-center gap-8 border-l-0 border-r-[3px] border-r-orange-500" style={{ clipPath: 'polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 0)' }}>
               <div className="flex flex-col items-end">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Current Score</span>
                  <span className="text-xl font-mono font-bold text-cyan-400 leading-none">{gameState.totalScore.toLocaleString()}</span>
               </div>
               <button onClick={() => setShowSettings(true)} className="text-slate-400 hover:text-white transition-colors">
                  <Settings size={20} />
              </button>
          </div>
      </div>
      
      {/* Multiplayer Live Scoreboard (Playing State) */}
      {gameState.isMultiplayer && !isPaused && (
         <div className="absolute top-24 left-6 z-20 animate-in slide-in-from-left-4 duration-500">
            <Scoreboard players={gameState.players} currentPlayerId={gameState.playerId} compact />
         </div>
      )}

      {/* Pause Overlay */}
      {isPaused && (
          <div className="absolute inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center">
              <div className="game-panel p-10 max-w-md w-full space-y-6 border-orange-500/50">
                  <div className="text-center text-sm font-bold text-orange-500 uppercase tracking-widest mb-2">System Halted</div>
                  <h2 className="text-4xl font-black text-white text-center uppercase italic">Paused</h2>
                  <div className="space-y-3 pt-4">
                      <button onClick={() => setIsPaused(false)} className="btn-game-primary w-full py-4 text-lg tracking-widest">Resume</button>
                      <button onClick={goHome} className="btn-game-secondary w-full py-4 text-lg tracking-widest">Abort Mission</button>
                  </div>
              </div>
          </div>
      )}

      {/* Main Content: Street View */}
      <div className="absolute inset-0 z-0">
        {currentRoundData && (
            <StreetView position={currentRoundData.coordinates} />
        )}
      </div>

      {/* Map Overlay - Polished & Angular */}
      <div className={`absolute z-30 transition-all duration-500 ease-out ${mapExpanded ? 'inset-4 md:inset-16' : 'bottom-8 right-8 w-80 h-64'}`}>
        <GameMap 
            mode={gameState.status === 'result' ? MapMode.RESULT : MapMode.GUESSING}
            guess={currentGuess}
            correctLocation={currentRoundData ? currentRoundData.coordinates : null}
            onGuess={handleGuess}
            isExpanded={mapExpanded}
            onToggleExpand={() => { setMapExpanded(!mapExpanded); playSound('click'); }}
            onSubmit={() => submitGuess(false)}
            className="w-full h-full shadow-2xl"
        />
      </div>

      {/* Result Overlay */}
      {gameState.status === 'result' && currentRoundData && (
        <ResultOverlay 
          roundData={currentRoundData} 
          userGuess={currentGuess || {lat:0, lng:0}}
          onNext={handleNext}
          isLastRound={gameState.currentRound === TOTAL_ROUNDS}
        />
      )}
    </div>
  );
};

export default App;
