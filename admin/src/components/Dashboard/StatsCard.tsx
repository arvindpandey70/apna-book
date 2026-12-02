import React, { useEffect, useRef } from 'react';
import type { LucideIcon } from 'lucide-react';
import { gsap } from 'gsap';
import { useTheme } from '../../context/ThemeContext';

interface StatsCardProps {
  title: string;
  value: string;
  change: string;
  changeType: 'positive' | 'negative' | 'neutral';
  icon: LucideIcon;
  color: string;
}

const StatsCard: React.FC<StatsCardProps> = ({ title, value, change, changeType, icon: Icon, color }) => {
  const { theme } = useTheme();
  const cardRef = useRef<HTMLDivElement>(null);
  const valueRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const tl = gsap.timeline();
    
    tl.fromTo(cardRef.current, 
      { opacity: 0, y: 20 },
      { opacity: 1, y: 0, duration: 0.5 }
    );
    
    tl.fromTo(valueRef.current, 
      { opacity: 0, scale: 0.8 },
      { opacity: 1, scale: 1, duration: 0.3 }
    );
  }, []);

  const getChangeColor = () => {
    switch (changeType) {
      case 'positive':
        return theme === 'dark' ? 'text-green-400' : 'text-green-600';
      case 'negative':
        return theme === 'dark' ? 'text-red-400' : 'text-red-600';
      default:
        return theme === 'dark' ? 'text-gray-400' : 'text-gray-600';
    }
  };

  return (
    <div
      ref={cardRef}
      className={`relative overflow-hidden rounded-2xl border p-5 transition-shadow hover:shadow-md ${
        theme === 'dark'
          ? 'border-white/8 bg-gray-800'
          : 'border-[#e6ebf5] bg-white'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className={`text-[13px] font-medium ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>{title}</p>
          <div ref={valueRef} className={`mt-2 text-2xl font-semibold tracking-tight ${theme === 'dark' ? 'text-white' : 'text-[#10182c]'}`}>
            {value}
          </div>
          <p className={`mt-2 text-xs font-medium ${getChangeColor()}`}>
            {change}
          </p>
        </div>
        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${color}`}>
          <Icon className="h-5 w-5 text-white" />
        </div>
      </div>
    </div>
  );
};

export default StatsCard;