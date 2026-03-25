import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';

interface TimerProps {
  duration: number;
  onTimeUp: () => void;
  isActive: boolean;
}

export const Timer: React.FC<TimerProps> = ({ duration, onTimeUp, isActive }) => {
  const [timeLeft, setTimeLeft] = useState(duration);

  useEffect(() => {
    setTimeLeft(duration);
  }, [duration, isActive]);

  useEffect(() => {
    if (!isActive || timeLeft <= 0) {
      if (timeLeft === 0 && isActive) onTimeUp();
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft, isActive, onTimeUp]);

  const progress = (timeLeft / duration) * 100;

  return (
    <div className="flex flex-col items-end">
      <div className="flex items-baseline gap-1">
        <span className={`text-3xl font-black tabular-nums tracking-tight ${timeLeft <= 5 ? 'text-red-500 animate-pulse' : 'text-slate-800'}`}>
          {timeLeft}
        </span>
        <span className="text-xs font-black text-slate-400 uppercase tracking-widest">s</span>
      </div>
      <div className="w-20 h-1.5 bg-indigo-50 rounded-full overflow-hidden border border-indigo-100 shadow-inner mt-1">
        <motion.div
          initial={{ width: '100%' }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 1, ease: 'linear' }}
          className={`h-full rounded-full ${timeLeft <= 5 ? 'bg-red-500' : 'bg-indigo-600'}`}
        />
      </div>
    </div>
  );
};
