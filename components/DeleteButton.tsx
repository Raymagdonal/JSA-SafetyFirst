import React, { useState, useRef } from 'react';
import { Trash2, CheckCircle2 } from 'lucide-react';

interface DeleteButtonProps {
  onDelete: () => void;
  className?: string;
  iconSize?: number;
}

export const DeleteButton: React.FC<DeleteButtonProps> = ({ 
  onDelete, 
  className = "",
  iconSize = 16
}) => {
  const [isPressing, setIsPressing] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleStart = (e: React.MouseEvent | React.TouchEvent) => {
    e.stopPropagation();
    
    setIsPressing(true);
    setIsDone(false);

    timeoutRef.current = setTimeout(() => {
      setIsDone(true);
      setIsPressing(false);
      onDelete();
      // Reset success state after 1 second
      setTimeout(() => setIsDone(false), 1000);
    }, 3000);
  };

  const handleEnd = (e: React.MouseEvent | React.TouchEvent) => {
    e.stopPropagation();
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    setIsPressing(false);
  };

  return (
    <button
      className={`relative overflow-hidden group/delete outline-none select-none ${className}`}
      onMouseDown={handleStart}
      onMouseUp={handleEnd}
      onMouseLeave={handleEnd}
      onTouchStart={handleStart}
      onTouchEnd={handleEnd}
      title="กดค้าง 3 วินาทีเพื่อลบ (Hold 3s to delete)"
      type="button"
    >
      {/* Background Progress Fill */}
      <div 
        className={`absolute inset-0 bg-red-500/20 origin-left transition-transform ease-linear`}
        style={{ 
          transform: isPressing ? 'scaleX(1)' : 'scaleX(0)',
          transitionDuration: isPressing ? '3000ms' : '0ms'
        }}
      />
      
      {/* Icon */}
      <div className="relative z-10 flex items-center justify-center pointer-events-none">
          {isDone ? (
              <CheckCircle2 size={iconSize} className="text-green-600 animate-bounce" />
          ) : (
              <Trash2 
                size={iconSize} 
                className={`transition-all duration-200 ${isPressing ? 'text-red-600 scale-110' : 'text-slate-400 group-hover/delete:text-red-500'}`} 
              />
          )}
      </div>
    </button>
  );
};