import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert, X, Wind, Music2 } from 'lucide-react';
import Button from './Button';

interface AlertModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AlertModal: React.FC<AlertModalProps> = ({ isOpen, onClose }) => {
  const navigate = useNavigate();

  // Prevent background scrolling when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/75 backdrop-blur-md transition-opacity duration-300 animate-fadeIn"
        onClick={onClose}
      />

      {/* Modal Content */}
      <div
        className="relative w-full max-w-md overflow-hidden rounded-3xl border border-rose-500/30 bg-[#0d0b21] p-6 shadow-2xl shadow-rose-500/10 transition-all duration-300 md:p-8 animate-slideUp"
        style={{
          boxShadow: '0 0 50px -10px rgba(244, 63, 94, 0.25), 0 25px 50px -12px rgba(0, 0, 0, 0.5)',
        }}
      >
        {/* Glow Effects inside Modal */}
        <div className="pointer-events-none absolute -left-16 -top-16 h-40 w-40 rounded-full bg-rose-500/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 -right-16 h-40 w-40 rounded-full bg-purple-500/10 blur-3xl" />

        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-xl p-2 text-slate-400 hover:bg-white/5 hover:text-white transition-all duration-200"
          title="Close alert"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Content */}
        <div className="relative z-10 flex flex-col items-center text-center">
          {/* Animated Warning Icon */}
          <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-500/15 border border-rose-500/25 shadow-lg shadow-rose-500/10 animate-bounce">
            <ShieldAlert className="h-9 w-9 text-rose-400" />
          </div>

          <h3 className="mb-2 text-xl font-black text-white tracking-tight">
            High Stress Detected
          </h3>
          
          <p className="mb-6 text-sm text-slate-300 leading-relaxed max-w-xs">
            High stress detected. Try breathing exercises or calming music.
          </p>

          {/* Core interventions */}
          <div className="w-full space-y-3">
            <Button
              variant="gradient"
              className="w-full gap-2.5 font-bold text-sm shadow-md"
              onClick={() => {
                onClose();
                navigate('/games');
              }}
            >
              <Wind className="h-4.5 w-4.5 animate-pulse" />
              <span>Start Breathing Exercise</span>
            </Button>

            <Button
              variant="secondary"
              className="w-full gap-2.5 font-bold text-sm border-white/5 hover:bg-white/5"
              onClick={() => {
                onClose();
                navigate('/music');
              }}
            >
              <Music2 className="h-4.5 w-4.5 text-purple-400" />
              <span>Open Calming Music</span>
            </Button>

            <Button
              variant="ghost"
              className="w-full font-bold text-xs text-slate-400 hover:text-slate-200 mt-2"
              onClick={onClose}
            >
              Dismiss Alert
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AlertModal;
