import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';

interface Petal {
  id: number;
  left: string;
  duration: number;
  delay: number;
  size: number;
}

const SakuraEffect: React.FC = () => {
  const [petals, setPetals] = useState<Petal[]>([]);

  useEffect(() => {
    const interval = setInterval(() => {
      setPetals((prev) => {
        const newPetal: Petal = {
          id: Date.now(),
          left: `${Math.random() * 100}vw`,
          duration: Math.random() * 5 + 5,
          delay: Math.random() * 2,
          size: Math.random() * 10 + 5,
        };
        // Keep only the last 20 petals for performance
        return [...prev.slice(-19), newPetal];
      });
    }, 500);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="sakura-container fixed inset-0 pointer-events-none z-0 overflow-hidden">
      <AnimatePresence>
        {petals.map((petal) => (
          <motion.div
            key={petal.id}
            initial={{ y: -20, x: 0, rotate: 0, opacity: 0 }}
            animate={{ 
              y: '110vh', 
              x: 100, 
              rotate: 360,
              opacity: [0, 0.6, 0.6, 0]
            }}
            transition={{ 
              duration: petal.duration, 
              delay: petal.delay,
              ease: "linear"
            }}
            onAnimationComplete={() => {
              setPetals(prev => prev.filter(p => p.id !== petal.id));
            }}
            className="absolute"
            style={{
              left: petal.left,
              width: petal.size,
              height: petal.size * 1.5,
              backgroundColor: '#ffb7c5',
              borderRadius: '150% 0 150% 0',
              backdropFilter: 'blur(1px)',
              boxShadow: '0 0 10px rgba(255, 183, 197, 0.4)',
              border: '1px solid rgba(255, 255, 255, 0.3)'
            }}
          />
        ))}
      </AnimatePresence>
    </div>
  );
};

export default SakuraEffect;
