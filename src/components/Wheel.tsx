import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';

import { playSound } from '../services/audio';

interface WheelProps {
  items: string[];
  onFinished: (winner: string) => void;
  isSpinning: boolean;
  setIsSpinning: (spinning: boolean) => void;
}

export const Wheel: React.FC<WheelProps> = ({ items, onFinished, isSpinning, setIsSpinning }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [rotation, setRotation] = useState(0);
  
  const colors = [
    '#6366f1', '#8b5cf6', '#d946ef', '#f43f5e', 
    '#3b82f6', '#06b6d4', '#10b981', '#f59e0b'
  ];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const draw = () => {
      const centerX = canvas.width / 2;
      const centerY = canvas.height / 2;
      const radius = Math.min(centerX, centerY) - 40;
      const sliceAngle = (2 * Math.PI) / (items.length || 1);

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      // Draw outer glow/ring
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius + 15, 0, 2 * Math.PI);
      ctx.fillStyle = '#ffffff'; // Pure white
      ctx.shadowColor = 'rgba(255, 255, 255, 0.8)';
      ctx.shadowBlur = 40;
      ctx.fill();
      ctx.shadowBlur = 0;

      // Draw outer border
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius + 5, 0, 2 * Math.PI);
      ctx.strokeStyle = '#4f46e5';
      ctx.lineWidth = 10;
      ctx.stroke();

      if (items.length > 0) {
        ctx.save();
        ctx.translate(centerX, centerY);
        ctx.rotate(rotation);

        items.forEach((item, i) => {
          const startAngle = i * sliceAngle;
          const endAngle = startAngle + sliceAngle;

          // Draw slice
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, radius, startAngle, endAngle);
          ctx.fillStyle = colors[i % colors.length];
          ctx.fill();
          
          // Slice border
          ctx.strokeStyle = 'rgba(255,255,255,0.2)';
          ctx.lineWidth = 2;
          ctx.stroke();

          // Text
          ctx.save();
          ctx.rotate(startAngle + sliceAngle / 2);
          ctx.textAlign = 'right';
          ctx.fillStyle = 'white';
          ctx.shadowColor = 'rgba(0,0,0,0.3)';
          ctx.shadowBlur = 4;
          
          // Adjust font size based on number of items
          const fontSize = items.length > 20 ? '10px' : items.length > 10 ? '14px' : '18px';
          ctx.font = `black ${fontSize} "Inter", sans-serif`;
          
          // Truncate text if too long
          const maxTextLen = radius * 0.7;
          let displayText = item;
          if (ctx.measureText(displayText).width > maxTextLen) {
            displayText = item.substring(0, 10) + '...';
          }
          
          ctx.fillText(displayText, radius - 30, 6);
          ctx.restore();
        });

        ctx.restore();
      } else {
        // Empty state wheel
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
        ctx.fillStyle = '#f1f5f9';
        ctx.fill();
        ctx.textAlign = 'center';
        ctx.fillStyle = '#94a3b8';
        ctx.font = 'bold 16px "Inter", sans-serif';
        ctx.fillText('Chưa có học sinh', centerX, centerY);
      }

      // Draw center hub
      ctx.beginPath();
      ctx.arc(centerX, centerY, 35, 0, 2 * Math.PI);
      ctx.fillStyle = 'white';
      ctx.shadowColor = 'rgba(0,0,0,0.2)';
      ctx.shadowBlur = 15;
      ctx.fill();
      ctx.shadowBlur = 0;
      
      ctx.beginPath();
      ctx.arc(centerX, centerY, 28, 0, 2 * Math.PI);
      ctx.strokeStyle = '#4f46e5';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Draw a small robot-like face in the hub
      ctx.fillStyle = '#4f46e5';
      // Eyes
      ctx.beginPath();
      ctx.arc(centerX - 8, centerY - 5, 3, 0, 2 * Math.PI);
      ctx.arc(centerX + 8, centerY - 5, 3, 0, 2 * Math.PI);
      ctx.fill();
      // Smile
      ctx.beginPath();
      ctx.arc(centerX, centerY + 5, 10, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();

      // Draw pointer (Top position for better visibility)
      ctx.save();
      ctx.translate(centerX, centerY - radius - 10);
      ctx.beginPath();
      ctx.moveTo(-25, -20);
      ctx.lineTo(25, -20);
      ctx.lineTo(0, 30);
      ctx.closePath();
      ctx.fillStyle = '#f43f5e'; // Rose color for pointer
      ctx.shadowColor = 'rgba(244, 63, 94, 0.4)';
      ctx.shadowBlur = 15;
      ctx.fill();
      
      // Pointer pin
      ctx.beginPath();
      ctx.arc(0, -15, 6, 0, 2 * Math.PI);
      ctx.fillStyle = 'white';
      ctx.fill();
      ctx.restore();
    };

    draw();
  }, [items, rotation]);

  const spin = () => {
    if (isSpinning || items.length === 0) return;
    
    setIsSpinning(true);
    const spinDuration = 3000 + Math.random() * 2000;
    const extraRotations = 5 + Math.random() * 5;
    const targetRotation = rotation + (extraRotations * 2 * Math.PI) + Math.random() * 2 * Math.PI;
    
    const startTime = performance.now();
    let lastTickIndex = -1;
    
    const animate = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / spinDuration, 1);
      
      // Easing function: easeOutQuart
      const easeOut = 1 - Math.pow(1 - progress, 4);
      const currentRotation = rotation + (targetRotation - rotation) * easeOut;
      
      // Play tick sound when crossing slice boundaries
      const sliceAngle = (2 * Math.PI) / items.length;
      const currentTickIndex = Math.floor(currentRotation / sliceAngle);
      if (currentTickIndex !== lastTickIndex) {
        playSound('spin');
        lastTickIndex = currentTickIndex;
      }
      
      setRotation(currentRotation);

      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        setIsSpinning(false);
        const finalRotation = currentRotation % (2 * Math.PI);
        const sliceAngle = (2 * Math.PI) / items.length;
        
        // Pointer is at the top (1.5 * Math.PI or -0.5 * Math.PI)
        // The wheel rotates clockwise, so we find which slice is at the pointer
        const pointerAngle = 1.5 * Math.PI;
        let relativeAngle = (pointerAngle - finalRotation) % (2 * Math.PI);
        if (relativeAngle < 0) relativeAngle += 2 * Math.PI;
        
        let winnerIndex = Math.floor(relativeAngle / sliceAngle) % items.length;
        onFinished(items[winnerIndex]);
      }
    };

    requestAnimationFrame(animate);
  };

  return (
    <div className="relative">
      <div className="relative w-[280px] h-[280px] md:w-[500px] md:h-[500px] group">
        <div className="absolute -inset-4 bg-gradient-to-tr from-indigo-500/20 to-purple-500/20 rounded-full blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
        <canvas 
          ref={canvasRef} 
          width={600} 
          height={600} 
          className="w-full h-full drop-shadow-[0_25px_50px_rgba(0,0,0,0.15)] relative z-10"
        />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 bg-white rounded-full border-4 border-indigo-600 z-20 flex items-center justify-center shadow-2xl">
          <div className="w-3 h-3 bg-indigo-600 rounded-full animate-pulse" />
        </div>

        {/* Start Button positioned at bottom right of the wheel */}
        <button
          onClick={spin}
          disabled={isSpinning || items.length === 0}
          className={`absolute bottom-0 right-0 translate-x-1/4 translate-y-1/4 z-30 px-10 py-5 rounded-2xl font-black text-xl shadow-2xl transition-all active:scale-95 tracking-tight border border-white/50 ${
            isSpinning || items.length === 0
              ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
              : 'bg-indigo-600 text-white hover:bg-indigo-700 hover:-translate-y-1 hover:scale-105 shadow-indigo-200'
          }`}
        >
          {isSpinning ? 'ĐANG QUAY...' : 'BẮT ĐẦU QUAY'}
        </button>
      </div>
    </div>
  );
};
