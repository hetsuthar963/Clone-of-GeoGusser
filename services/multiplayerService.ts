
import { MultiplayerRoom, Player, RoundData } from '../types';

// BroadcastChannel for real-time updates
// LocalStorage for persistence
// Discovery Channel for finding rooms if LocalStorage fails

const STORAGE_KEY_PREFIX = 'geo_mp_room_';
const CHANNEL_NAME_PREFIX = 'geo_mp_channel_';
const DISCOVERY_CHANNEL = 'geo_mp_discovery';

interface DiscoveryMessage {
    type: 'PING' | 'PONG';
    roomId: string;
    payload?: MultiplayerRoom;
}

export const generateRoomId = (): string => {
    // Generate a 5-digit number
    return Math.floor(10000 + Math.random() * 90000).toString();
};

/**
 * HOST: Create a room and start listening for joiners looking for it.
 */
export const createRoom = (hostPlayer: Player, rounds: RoundData[]): string => {
    const roomId = generateRoomId();
    // Ensure host starts at round 1
    hostPlayer.currentRound = 1;
    
    const room: MultiplayerRoom = {
        roomId,
        status: 'waiting',
        players: [hostPlayer],
        currentRoundIndex: 1,
        rounds: rounds,
        startTime: 0
    };
    
    saveRoom(room);
    broadcastUpdate(roomId, room);
    
    return roomId;
};

/**
 * JOINER: Try to find room in Storage, if not, ping the Discovery Channel.
 */
export const joinRoom = async (roomId: string, player: Player): Promise<MultiplayerRoom | null> => {
    const cleanId = roomId.trim();
    
    // Step 1: Try Local Storage (Same Browser)
    let room = getRoomFromStorage(cleanId);

    // Step 2: If not in storage, try Direct Discovery (Different Tabs)
    if (!room) {
        console.log(`Room ${cleanId} not in storage, attempting discovery...`);
        room = await discoverRoom(cleanId);
    }
    
    if (!room) {
        return null;
    }
    
    // Ensure joiner starts at round 1
    player.currentRound = 1;

    // Step 3: Add Player (if not already in)
    const existingPlayerIndex = room.players.findIndex(p => p.id === player.id);
    if (existingPlayerIndex === -1) {
        room.players.push(player);
    } else {
        room.players[existingPlayerIndex] = { ...room.players[existingPlayerIndex], ...player };
    }
    
    // Step 4: Save & Broadcast
    // CRITICAL: Joiner must save to their own storage so they remain in sync
    saveRoom(room);
    broadcastUpdate(cleanId, room);
    
    return room;
};

export const updateRoomState = (roomId: string, updates: Partial<MultiplayerRoom>) => {
    const room = getRoomFromStorage(roomId);
    if (!room) return;
    
    const updatedRoom = { ...room, ...updates };
    saveRoom(updatedRoom);
    broadcastUpdate(roomId, updatedRoom);
};

export const advancePlayerRound = (roomId: string, playerId: string) => {
    const room = getRoomFromStorage(roomId);
    if (!room) return;

    const playerIndex = room.players.findIndex(p => p.id === playerId);
    if (playerIndex !== -1) {
        const p = room.players[playerIndex];
        // Increment that specific player's round
        const nextRound = p.currentRound + 1;
        
        room.players[playerIndex] = {
            ...p,
            currentRound: nextRound,
            currentGuess: null, // Reset guess for next round
            roundDistance: undefined
        };

        // Check if everyone is finished (optional, for room status)
        // But mostly we just care about the individual player moving on
        saveRoom(room);
        broadcastUpdate(roomId, room);
    }
};

export const submitPlayerGuess = (roomId: string, playerId: string, distance: number) => {
    const room = getRoomFromStorage(roomId);
    if (!room) return;
    
    const playerIndex = room.players.findIndex(p => p.id === playerId);
    if (playerIndex !== -1) {
        const p = room.players[playerIndex];
        const maxScore = 5000;
        const score = Math.round(maxScore * Math.exp(-distance / 2000));
        
        room.players[playerIndex] = {
            ...p,
            currentGuess: { lat: 0, lng: 0 }, // Marker that they guessed
            roundDistance: distance,
            score: p.score + score
        };
        
        saveRoom(room);
        broadcastUpdate(roomId, room);
    }
};

// --- INTERNAL HELPERS ---

const saveRoom = (room: MultiplayerRoom) => {
    try {
        localStorage.setItem(STORAGE_KEY_PREFIX + room.roomId, JSON.stringify(room));
    } catch (e) {
        console.error("LocalStorage Save Failed", e);
    }
};

const getRoomFromStorage = (roomId: string): MultiplayerRoom | null => {
    try {
        const data = localStorage.getItem(STORAGE_KEY_PREFIX + roomId);
        return data ? JSON.parse(data) : null;
    } catch (e) {
        return null;
    }
};

const broadcastUpdate = (roomId: string, room: MultiplayerRoom) => {
    const channel = new BroadcastChannel(CHANNEL_NAME_PREFIX + roomId);
    channel.postMessage(room);
    channel.close();
};

// --- DISCOVERY SYSTEM ---

/**
 * Host keeps this running to answer "Are you there?" requests
 */
export const startHostingDaemon = (roomId: string): () => void => {
    const discovery = new BroadcastChannel(DISCOVERY_CHANNEL);
    
    const handler = (ev: MessageEvent) => {
        const msg = ev.data as DiscoveryMessage;
        
        // Only Host responds to PINGs
        if (msg.type === 'PING' && msg.roomId === roomId) {
            // ALWAY read fresh from storage to ensure we send the latest state
            const currentRoom = getRoomFromStorage(roomId);
            if (currentRoom) {
                console.log(`[HostDaemon] Received PING for ${roomId}, sending PONG.`);
                discovery.postMessage({
                    type: 'PONG',
                    roomId: roomId,
                    payload: currentRoom
                } as DiscoveryMessage);
            } else {
                console.warn(`[HostDaemon] Received PING for ${roomId} but room not found in storage!`);
            }
        }
    };

    discovery.addEventListener('message', handler);
    
    return () => {
        discovery.removeEventListener('message', handler);
        discovery.close();
    };
};

/**
 * Joiner asks "Who has this room?"
 */
const discoverRoom = (roomId: string): Promise<MultiplayerRoom | null> => {
    return new Promise((resolve) => {
        const discovery = new BroadcastChannel(DISCOVERY_CHANNEL);
        let resolved = false;
        let retries = 10; // Increased retries for robustness

        // Listener for PONG
        discovery.onmessage = (ev) => {
            const msg = ev.data as DiscoveryMessage;
            if (msg.type === 'PONG' && msg.roomId === roomId && msg.payload) {
                if (!resolved) {
                    console.log(`[Discovery] Found room ${roomId} via PONG.`);
                    resolved = true;
                    discovery.close();
                    resolve(msg.payload);
                }
            }
        };

        const attemptDiscovery = () => {
            if (resolved) return;
            
            if (retries <= 0) {
                console.warn(`[Discovery] Timed out finding room ${roomId}`);
                resolved = true;
                discovery.close();
                resolve(null);
                return;
            }

            // Send Ping
            discovery.postMessage({ type: 'PING', roomId: roomId } as DiscoveryMessage);
            retries--;
            
            // Retry every 500ms (Total 5 seconds wait)
            setTimeout(attemptDiscovery, 500);
        };

        attemptDiscovery();
    });
};

export const listenToRoom = (roomId: string, callback: (room: MultiplayerRoom) => void) => {
    const channel = new BroadcastChannel(CHANNEL_NAME_PREFIX + roomId);
    
    channel.onmessage = (event) => {
        if (event.data && event.data.roomId === roomId) {
            saveRoom(event.data);
            callback(event.data);
        }
    };

    const storageHandler = (e: StorageEvent) => {
        if (e.key === STORAGE_KEY_PREFIX + roomId && e.newValue) {
            callback(JSON.parse(e.newValue));
        }
    };
    
    window.addEventListener('storage', storageHandler);

    return () => {
        channel.close();
        window.removeEventListener('storage', storageHandler);
    };
};
