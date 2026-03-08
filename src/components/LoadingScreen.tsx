import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Shield, Sword } from 'lucide-react';

export const LoadingScreen = ({ onComplete }: { onComplete: () => void }) => {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 400),  // Sword appears (faster)
      setTimeout(() => setPhase(2), 1200), // Strike (snappier)
      setTimeout(() => setPhase(3), 2000), // Text fade in
      setTimeout(() => onComplete(), 4500) // Finish
    ];
    return () => timers.forEach(t => clearTimeout(t));
  }, [onComplete]);

  return (
    <div className="fixed inset-0 bg-ink z-[100] flex flex-col items-center justify-center overflow-hidden">
      {/* Atmospheric Background Glow */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-royal-blue/5 rounded-full blur-[120px]" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] bg-gold/5 rounded-full blur-[100px]" />
      </div>

      <div className="relative w-72 h-72 flex items-center justify-center">
        {/* Shield - The Foundation */}
        <motion.div
          initial={{ scale: 0.8, opacity: 0, rotate: -15 }}
          animate={{ scale: 1, opacity: 1, rotate: 0 }}
          transition={{ 
            duration: 1.2, 
            ease: [0.16, 1, 0.3, 1], // Custom easeOutExpo
          }}
          className="text-gold/80 relative z-10"
        >
          <Shield size={140} strokeWidth={0.75} />
          
          {/* Subtle Inner Glow */}
          <div className="absolute inset-0 flex items-center justify-center">
             <div className="w-16 h-16 bg-gold/10 rounded-full blur-xl" />
          </div>
        </motion.div>

        {/* Sword Strike - The Action */}
        <AnimatePresence>
          {phase >= 1 && (
            <motion.div
              initial={{ x: 150, y: -150, rotate: 45, opacity: 0, scale: 1.2 }}
              animate={phase >= 2 
                ? { x: 0, y: 0, rotate: 0, opacity: 1, scale: 1 } 
                : { x: 80, y: -80, rotate: 45, opacity: 1, scale: 1.1 }
              }
              exit={{ opacity: 0, scale: 0.8 }}
              transition={{ 
                duration: phase === 2 ? 0.25 : 0.8, 
                ease: phase === 2 ? [0.33, 1, 0.68, 1] : "easeOut" 
              }}
              className="absolute z-20 text-parchment/90 drop-shadow-[0_0_15px_rgba(212,175,55,0.3)]"
            >
              <Sword size={110} strokeWidth={1.2} />
              
              {/* Sparks Effect on Impact */}
              {phase === 2 && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: [0, 1, 0], scale: [0.5, 2.5, 0.5] }}
                  transition={{ duration: 0.4 }}
                  className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none"
                >
                  <div className="w-24 h-24 bg-gold/40 rounded-full blur-2xl" />
                  {[...Array(12)].map((_, i) => (
                    <motion.div
                      key={i}
                      initial={{ x: 0, y: 0, opacity: 1 }}
                      animate={{ 
                        x: (Math.random() - 0.5) * 180, 
                        y: (Math.random() - 0.5) * 180,
                        opacity: 0,
                        scale: 0
                      }}
                      transition={{ duration: 0.6, ease: "easeOut" }}
                      className="absolute w-1 h-1 bg-gold rounded-full"
                    />
                  ))}
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Title - The Identity */}
      <div className="px-6 flex flex-col items-center justify-start w-full">
        <AnimatePresence>
          {phase >= 3 && (
            <motion.div
              initial={{ opacity: 0, y: 15, filter: "blur(10px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ duration: 1, ease: "easeOut" }}
              className="text-center flex flex-col items-center w-full"
            >
              <h1 className="text-base xs:text-lg sm:text-2xl md:text-4xl text-gold font-cinzel tracking-[0.1em] xs:tracking-[0.2em] sm:tracking-[0.3em] md:tracking-[0.4em] leading-tight uppercase max-w-full text-center">
                <span className="inline-block -mr-[0.1em] xs:-mr-[0.2em] sm:-mr-[0.3em] md:-mr-[0.4em]">
                  THE KNIGHT OF THE ORDER
                </span>
              </h1>
              <div className="w-24 sm:w-32 h-[1px] bg-gradient-to-r from-transparent via-gold/40 to-transparent mt-4 mb-3" />
              <p className="text-steel-gray font-garamond italic text-[10px] xs:text-xs sm:text-sm md:text-base tracking-[0.15em] sm:tracking-[0.25em] opacity-80 text-center">
                <span className="inline-block -mr-[0.15em] sm:-mr-[0.25em]">
                  EST. MMXXVI
                </span>
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Progress Bar - Subtle */}
      <div className="absolute bottom-12 left-1/2 -translate-x-1/2 w-48 h-[1px] bg-white/5 overflow-hidden">
        <motion.div 
          initial={{ x: "-100%" }}
          animate={{ x: "0%" }}
          transition={{ duration: 4.5, ease: "linear" }}
          className="w-full h-full bg-gold/30"
        />
      </div>
    </div>
  );
};
