import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { ZaraMood } from '../hooks/useLiveAPI';

interface OrbProps {
  mood: ZaraMood;
  isConnected: boolean;
}

const MOOD_COLORS: Record<ZaraMood, string> = {
  idle: 'rgba(59, 130, 246, 0.5)', // Blue
  connecting: 'rgba(255, 255, 255, 0.8)', // White
  listening: 'rgba(34, 197, 94, 0.6)', // Green
  speaking: 'rgba(168, 85, 247, 0.7)', // Purple
  flirty: 'rgba(236, 72, 153, 0.7)', // Pink
  sassy: 'rgba(234, 179, 8, 0.7)', // Yellow/Neon
  focused: 'rgba(6, 182, 212, 0.7)', // Cyan
};

export const Orb: React.FC<OrbProps> = ({ mood, isConnected }) => {
  const color = MOOD_COLORS[mood] || MOOD_COLORS.idle;

  const animation = useMemo(() => {
    if (mood === 'connecting') {
      return {
        scale: [1, 1.2, 1],
        opacity: [0.5, 1, 0.5],
        transition: { duration: 0.8, repeat: Infinity, ease: "easeInOut" }
      };
    }
    if (mood === 'speaking') {
      return {
        scale: [1, 1.1, 0.9, 1.05, 1],
        transition: { duration: 0.4, repeat: Infinity, ease: "linear" }
      };
    }
    if (mood === 'listening') {
      return {
        scale: [1, 0.95, 1],
        boxShadow: [`0 0 20px ${color}`, `0 0 60px ${color}`, `0 0 20px ${color}`],
        transition: { duration: 1.5, repeat: Infinity, ease: "easeInOut" }
      };
    }
    return {
      scale: [1, 1.05, 1],
      transition: { duration: 3, repeat: Infinity, ease: "easeInOut" }
    };
  }, [mood, color]);

  return (
    <div className="relative flex items-center justify-center w-64 h-64">
      {/* Outer Glow */}
      <motion.div
        animate={{
          scale: [1, 1.2, 1],
          opacity: [0.2, 0.4, 0.2],
        }}
        transition={{ duration: 4, repeat: Infinity }}
        className="absolute inset-0 rounded-full blur-3xl"
        style={{ backgroundColor: color }}
      />
      
      {/* The Core Orb */}
      <motion.div
        animate={animation}
        className="relative w-48 h-48 rounded-full border border-white/20 backdrop-blur-md flex items-center justify-center overflow-hidden shadow-2xl"
        style={{ 
          background: `radial-gradient(circle at 30% 30%, rgba(255,255,255,0.2), transparent), ${color}`,
          boxShadow: `inset 0 0 20px rgba(255,255,255,0.3), 0 0 40px ${color}`
        }}
      >
        {/* Internal Shimmer */}
        <motion.div
          animate={{
            rotate: 360,
          }}
          transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
          className="absolute w-[150%] h-[150%] opacity-30"
          style={{
            background: 'conic-gradient(from 0deg, transparent, white, transparent, white, transparent)',
          }}
        />
        
        {/* Status Indicator */}
        <div className="z-10 text-white/80 font-medium tracking-widest text-xs uppercase">
          {mood === 'connecting' ? 'Syncing...' : mood === 'listening' ? 'Listening' : mood === 'speaking' ? 'Zara' : 'Ready'}
        </div>
      </motion.div>
    </div>
  );
};
