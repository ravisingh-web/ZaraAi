import { useLiveAPI } from './hooks/useLiveAPI';
import { Orb } from './components/Orb';
import { motion, AnimatePresence } from 'framer-motion';
import { Mic, MicOff, Power, Info } from 'lucide-react';
import { cn } from './lib/utils';

export default function App() {
  const { isConnected, mood, connect, disconnect } = useLiveAPI();

  const handleToggle = () => {
    if (isConnected) {
      disconnect();
    } else {
      connect();
    }
  };

  return (
    <div className="fixed inset-0 bg-[#050505] text-white flex flex-col items-center justify-between p-8 overflow-hidden font-sans">
      {/* Header */}
      <motion.header 
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="w-full flex justify-between items-center max-w-2xl"
      >
        <div className="flex items-center gap-2">
          <div className={cn(
            "w-2 h-2 rounded-full animate-pulse",
            isConnected ? "bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.8)]" : "bg-red-500"
          )} />
          <span className="text-xs font-mono tracking-widest uppercase opacity-60">
            System Status: {isConnected ? 'Online' : 'Offline'}
          </span>
        </div>
        <button className="p-2 rounded-full hover:bg-white/5 transition-colors opacity-40 hover:opacity-100">
          <Info size={18} />
        </button>
      </motion.header>

      {/* Main Interaction Area */}
      <main className="flex-1 flex flex-col items-center justify-center gap-12">
        <div className="relative">
          <Orb mood={mood} isConnected={isConnected} />
          
          {/* Mood Label */}
          <AnimatePresence mode="wait">
            <motion.div
              key={mood}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="absolute -bottom-16 left-1/2 -translate-x-1/2 text-center"
            >
              <h1 className="text-4xl font-bold tracking-tighter bg-gradient-to-b from-white to-white/40 bg-clip-text text-transparent">
                ZARA
              </h1>
              <p className="text-[10px] tracking-[0.3em] uppercase opacity-40 mt-1">
                {mood === 'flirty' ? 'Feeling Playful' : mood === 'sassy' ? 'Keeping it Real' : mood === 'focused' ? 'Deep Dive' : 'Neural Interface'}
              </p>
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* Footer Controls */}
      <motion.footer 
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="w-full max-w-md flex flex-col items-center gap-8"
      >
        <div className="flex items-center gap-6">
          <button 
            onClick={handleToggle}
            className={cn(
              "group relative p-6 rounded-full transition-all duration-500",
              isConnected 
                ? "bg-red-500/10 border border-red-500/20 text-red-500 hover:bg-red-500/20" 
                : "bg-blue-500/10 border border-blue-500/20 text-blue-500 hover:bg-blue-500/20"
            )}
          >
            <div className={cn(
              "absolute inset-0 rounded-full blur-xl opacity-0 group-hover:opacity-40 transition-opacity",
              isConnected ? "bg-red-500" : "bg-blue-500"
            )} />
            {isConnected ? <Power size={32} /> : <Mic size={32} />}
          </button>
        </div>

        <div className="text-center space-y-2">
          <p className="text-[10px] tracking-widest uppercase opacity-30">
            {isConnected ? "Tap to disconnect" : "Tap to wake her up"}
          </p>
          <div className="h-px w-12 bg-white/10 mx-auto" />
        </div>
      </motion.footer>

      {/* Ambient Background Elements */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_50%_50%,rgba(255,255,255,0.02)_0%,transparent_70%)]" />
        <div className="absolute bottom-0 left-0 w-full h-32 bg-gradient-to-t from-black to-transparent" />
      </div>
    </div>
  );
}
