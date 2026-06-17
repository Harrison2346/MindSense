import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert, X, Wind, Music2 } from 'lucide-react';
import Button from './Button';

interface WarningCardProps {
  onDismiss: () => void;
  className?: string;
}

export const WarningCard: React.FC<WarningCardProps> = ({ onDismiss, className = '' }) => {
  const navigate = useNavigate();

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-rose-500/20 bg-gradient-to-br from-rose-500/15 via-rose-500/5 to-transparent p-5 backdrop-blur-md shadow-lg shadow-rose-500/5 transition-all duration-300 animate-fadeIn ${className}`}
    >
      {/* Background Glow */}
      <div className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-rose-500/10 blur-2xl" />

      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col sm:flex-row items-start gap-4 flex-1">
          {/* Icon */}
          <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-rose-500/15 border border-rose-500/20 animate-pulse">
            <ShieldAlert className="h-6 w-6 text-rose-400" />
          </div>

          {/* Text Content */}
          <div className="space-y-1">
            <h4 className="text-sm font-extrabold text-white tracking-tight flex items-center gap-1.5">
              <span>High stress detected.</span>
            </h4>
            <p className="text-xs text-slate-300 leading-relaxed">
              Try breathing exercises or calming music to help regulate your heart rate and ease your mind.
            </p>

            {/* Quick Actions */}
            <div className="flex flex-wrap gap-2.5 pt-3">
              <Button
                variant="danger"
                size="sm"
                onClick={() => navigate('/games')}
                className="gap-1.5 text-[11px] font-bold"
              >
                <Wind className="h-3.5 w-3.5" />
                <span>Breathing Exercises</span>
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => navigate('/music')}
                className="gap-1.5 text-[11px] font-bold border-white/5 hover:bg-white/10 hover:text-white"
              >
                <Music2 className="h-3.5 w-3.5 text-purple-400" />
                <span>Calming Music</span>
              </Button>
            </div>
          </div>
        </div>

        {/* Dismiss Button */}
        <button
          onClick={onDismiss}
          className="rounded-lg p-1 text-slate-400 hover:bg-white/5 hover:text-white transition-all duration-200"
          title="Dismiss warning"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};

export default WarningCard;
