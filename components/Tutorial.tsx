
import React, { useState } from 'react';
import { ArrowRight, MapPin, Navigation, Target, CheckCircle, X } from 'lucide-react';
import { playSound } from '../utils/soundUtils';

interface TutorialProps {
  onComplete: () => void;
}

const STEPS = [
  {
    title: "Welcome Explorer",
    desc: "You have been dropped into an unknown location somewhere on Earth.",
    icon: <Target size={48} className="text-emerald-400" />,
    image: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=1000&auto=format&fit=crop"
  },
  {
    title: "Observe Your Surroundings",
    desc: "Use your mouse to look around. Click arrows on the street to move. Look for signs, language, landscapes, or sun position.",
    icon: <Navigation size={48} className="text-blue-400" />,
    image: "https://images.unsplash.com/photo-1526778548025-fa2f459cd5c1?q=80&w=1000&auto=format&fit=crop"
  },
  {
    title: "Pinpoint the Location",
    desc: "Open the map in the bottom right. Place a pin where you think you are. The closer you are, the more points you earn.",
    icon: <MapPin size={48} className="text-red-400" />,
    image: "https://images.unsplash.com/photo-1524661135-423995f22d0b?q=80&w=1000&auto=format&fit=crop"
  },
  {
    title: "Ready for Departure?",
    desc: "5 Rounds. 5000 Points max per round. Let's see how well you know our planet.",
    icon: <CheckCircle size={48} className="text-yellow-400" />,
    image: null
  }
];

export const Tutorial: React.FC<TutorialProps> = ({ onComplete }) => {
  const [step, setStep] = useState(0);

  const handleNext = () => {
    playSound('click');
    if (step < STEPS.length - 1) {
      setStep(step + 1);
    } else {
      onComplete();
    }
  };

  const current = STEPS[step];

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-500">
      <div className="glass-panel w-full max-w-md rounded-2xl overflow-hidden shadow-2xl relative flex flex-col">
        
        {/* Close Button */}
        <button 
          onClick={() => { playSound('click'); onComplete(); }}
          className="absolute top-4 right-4 z-10 p-2 hover:bg-white/10 rounded-full text-gray-400 hover:text-white transition-colors"
        >
          <X size={20} />
        </button>

        {/* Image Header */}
        {current.image && (
          <div className="h-40 w-full relative overflow-hidden">
             <div className="absolute inset-0 bg-gradient-to-t from-[#0f172a] to-transparent z-10"></div>
             <img src={current.image} alt="Tutorial" className="w-full h-full object-cover opacity-80" />
          </div>
        )}

        <div className="p-8 flex flex-col items-center text-center flex-1">
           <div className="mb-6 p-4 bg-white/5 rounded-full border border-white/10 shadow-lg transform transition-transform duration-500 hover:scale-110">
             {current.icon}
           </div>
           
           <h2 className="text-2xl font-bold text-white mb-3 font-serif tracking-wide">{current.title}</h2>
           <p className="text-gray-300 text-sm leading-relaxed mb-8">{current.desc}</p>
           
           <div className="mt-auto w-full space-y-4">
              <div className="flex justify-center gap-2 mb-4">
                {STEPS.map((_, i) => (
                  <div key={i} className={`h-1.5 rounded-full transition-all duration-300 ${i === step ? 'w-8 bg-blue-500' : 'w-2 bg-gray-600'}`}></div>
                ))}
              </div>

              <button 
                onClick={handleNext}
                className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl shadow-lg shadow-blue-900/30 transition-all hover:scale-[1.02] flex items-center justify-center gap-2"
              >
                {step === STEPS.length - 1 ? 'Start Journey' : 'Next'}
                <ArrowRight size={18} />
              </button>
           </div>
        </div>
      </div>
    </div>
  );
};
