
import { MusicTheme } from '../types';

// Procedural Organic Ambience Engine
// Generates "Lost/Nature" soundscapes using Subtractive Synthesis (Noise Filtering)
// instead of Tonal Oscillators to avoid the "Sci-Fi/Future" sound.

let audioCtx: AudioContext | null = null;
let isMuted = false;
let currentTheme: MusicTheme = 'EARTH';
let ambientNodes: any[] = [];

const initAudio = () => {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
};

export const toggleMute = () => {
  isMuted = !isMuted;
  if (isMuted) {
    stopAmbientMusic();
  } else {
    startAmbientMusic(currentTheme);
  }
  return isMuted;
};

export const getMuteState = () => isMuted;

// --- Organic Noise Generator ---

const createNoiseBuffer = () => {
    if (!audioCtx) return null;
    const bufferSize = audioCtx.sampleRate * 4; // 4 seconds loop
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    
    // Pink/Brown Noise approximation for natural sound
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        // Brown noise filter (integrate white noise)
        data[i] = (lastOut + (0.02 * white)) / 1.02;
        lastOut = data[i];
        data[i] *= 3.5; // Compensate gain
    }
    return buffer;
};

const createWindLayer = (baseFreq: number, modulationSpeed: number, vol: number) => {
    if (!audioCtx) return;
    const buffer = createNoiseBuffer();
    if (!buffer) return;

    const src = audioCtx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    // Filter to shape wind tone
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 1; 
    filter.frequency.value = baseFreq;

    // LFO to modulate filter (Wind gusts)
    const lfo = audioCtx.createOscillator();
    lfo.frequency.value = modulationSpeed; // Slow breathing
    const lfoGain = audioCtx.createGain();
    lfoGain.gain.value = baseFreq * 0.4; // Modulate frequency by 40%

    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    // Stereo Panning
    const panner = audioCtx.createStereoPanner();
    panner.pan.value = Math.random() * 1 - 0.5;
    // Slowly move wind
    const panLfo = audioCtx.createOscillator();
    panLfo.frequency.value = 0.1;
    const panGain = audioCtx.createGain();
    panGain.gain.value = 0.5;
    panLfo.connect(panGain);
    panGain.connect(panner.pan);

    const masterGain = audioCtx.createGain();
    masterGain.gain.value = 0; // Start silent

    src.connect(filter);
    filter.connect(panner);
    panner.connect(masterGain);
    masterGain.connect(audioCtx.destination);

    src.start();
    lfo.start();
    panLfo.start();

    // Fade In
    masterGain.gain.linearRampToValueAtTime(vol, audioCtx.currentTime + 5);

    ambientNodes.push({ src, lfo, panLfo, masterGain });
};

const createDroneLayer = (freq: number, type: OscillatorType = 'sine') => {
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;

    const gain = audioCtx.createGain();
    gain.gain.value = 0;

    // Very subtle vibrato for organic feel
    const lfo = audioCtx.createOscillator();
    lfo.frequency.value = 0.2;
    const lfoGain = audioCtx.createGain();
    lfoGain.gain.value = 2;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start();
    lfo.start();
    gain.gain.linearRampToValueAtTime(0.03, audioCtx.currentTime + 4);

    ambientNodes.push({ src: osc, lfo, masterGain: gain });
};

export const startAmbientMusic = (theme: MusicTheme = 'EARTH') => {
  currentTheme = theme;
  if (isMuted || !audioCtx) return;
  
  stopAmbientMusic();

  // Configuration based on theme
  // We focus on TEXTURE over TONALITY

  if (theme === 'EARTH') {
      // "Highland Wind" - Lots of air, minimal bass
      createWindLayer(400, 0.1, 0.08); // High wind
      createWindLayer(200, 0.05, 0.1);  // Mid wind
      createDroneLayer(55, 'sine');     // Subtle grounding
  } 
  else if (theme === 'OCEAN') {
      // "Deep Blue" - Low rumble, slow modulation
      createWindLayer(120, 0.2, 0.2);   // Waves
      createWindLayer(800, 0.08, 0.03); // Spray/Hiss
      createDroneLayer(45, 'sine');     // Deep pressure
      createDroneLayer(46, 'sine');     // Binaural beat
  } 
  else if (theme === 'SPACE') {
      // "Void" - Empty, cold, thin
      createWindLayer(800, 0.02, 0.05); // Thin atmosphere
      createDroneLayer(60, 'triangle'); // Hum
      // Spooky resonance
      const filterOsc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      gain.gain.value = 0.02;
      filterOsc.frequency.value = 150;
      filterOsc.connect(gain);
      gain.connect(audioCtx.destination);
      filterOsc.start();
      ambientNodes.push({ src: filterOsc, masterGain: gain });
  }
};

export const stopAmbientMusic = () => {
  ambientNodes.forEach(n => {
    try {
        if (audioCtx) {
            n.masterGain.gain.setTargetAtTime(0, audioCtx.currentTime, 2);
            setTimeout(() => {
                if (n.src) n.src.stop();
                if (n.lfo) n.lfo.stop();
                if (n.panLfo) n.panLfo.stop();
            }, 2000);
        }
    } catch (e) {}
  });
  ambientNodes = [];
};

// --- Natural Sound Effects ---

export const playSound = (type: 'hover' | 'click' | 'start' | 'success' | 'tick' | 'reveal' | 'join') => {
  if (isMuted) return;
  initAudio();
  if (!audioCtx) return;
  const t = audioCtx.currentTime;

  // Organic Click (Wood/Stone texture)
  const createClick = (pitch: number, decay: number) => {
      const osc = audioCtx!.createOscillator();
      const gain = audioCtx!.createGain();
      osc.frequency.setValueAtTime(pitch, t);
      osc.frequency.exponentialRampToValueAtTime(pitch * 0.5, t + 0.1);
      gain.gain.setValueAtTime(0.1, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + decay);
      osc.connect(gain);
      gain.connect(audioCtx!.destination);
      osc.start(t);
      osc.stop(t + decay);
  };

  switch (type) {
    case 'hover':
        // Air puff
        const noise = audioCtx.createBufferSource();
        noise.buffer = createNoiseBuffer();
        const f = audioCtx.createBiquadFilter();
        f.type = 'lowpass';
        f.frequency.value = 600;
        const g = audioCtx.createGain();
        g.gain.setValueAtTime(0.05, t);
        g.gain.linearRampToValueAtTime(0, t + 0.1);
        noise.connect(f);
        f.connect(g);
        g.connect(audioCtx.destination);
        noise.start(t);
        break;

    case 'click':
        createClick(400, 0.1); // Wood block sound
        break;

    case 'start':
        // Swell
        const o = audioCtx.createOscillator();
        const og = audioCtx.createGain();
        o.frequency.value = 200;
        og.gain.setValueAtTime(0, t);
        og.gain.linearRampToValueAtTime(0.1, t + 0.5);
        og.gain.linearRampToValueAtTime(0, t + 2);
        o.connect(og);
        og.connect(audioCtx.destination);
        o.start(t);
        break;

    case 'success':
        // Soft Chime (Pentatonic)
        [261.6, 329.6, 392.0].forEach((fr, i) => {
             setTimeout(() => createClick(fr, 1.5), i * 100);
        });
        break;

    case 'join':
        createClick(600, 0.2);
        break;

    case 'reveal':
        // Low thud
        createClick(100, 0.5);
        break;

    case 'tick':
        createClick(800, 0.05);
        break;
  }
};
