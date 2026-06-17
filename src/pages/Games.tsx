/**
 * Games.tsx  →  Relaxation Center
 * ─────────────────────────────────────────────────────────────────────────────
 * A distraction-free, calming space offering:
 *   1. Stress-aware recommendation header
 *   2. Relaxation music player (Rain / Piano / Nature — Web Audio synthesis)
 *   3. 3-phase breathing exercise (Inhale 4s → Hold 4s → Exhale 4s)
 *   4. Color Relax Activity (tap pads → ripple + floating particles)
 * ─────────────────────────────────────────────────────────────────────────────
 */

import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
} from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Wind,
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  CloudRain,
  Music4,
  Leaf,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Heart,
  ChevronRight,
} from 'lucide-react';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import { useHealthData } from '../hooks/useHealthData';
import { analyzeStress, type StressLevel } from '../services/stressEngine';
import { RelaxationSynth, type SoundType } from '../services/audioSynth';

/* ─────────────────────────────────────────────
   TYPES
───────────────────────────────────────────── */
type BreathPhase = 'Inhale' | 'Hold' | 'Exhale';

interface Particle {
  id: number;
  x: number;
  y: number;
  color: string;
  size: number;
}

/* ─────────────────────────────────────────────
   TRACK DEFINITIONS
───────────────────────────────────────────── */
const TRACKS: {
  id: SoundType;
  label: string;
  desc: string;
  icon: React.FC<{ className?: string }>;
  color: string;
  bg: string;
  border: string;
  accent: string;
  recommendedFor: StressLevel[];
}[] = [
  {
    id: 'rain',
    label: 'Rain Sounds',
    desc: 'Soft filtered pink noise rainfall to quiet the mind',
    icon: CloudRain,
    color: 'text-blue-400',
    bg: 'bg-blue-500/10',
    border: 'border-blue-500/20',
    accent: 'from-blue-500 to-cyan-500',
    recommendedFor: ['High', 'Medium'],
  },
  {
    id: 'piano',
    label: 'Piano Music',
    desc: 'Generative pentatonic melody with a spacious reverb tail',
    icon: Music4,
    color: 'text-purple-400',
    bg: 'bg-purple-500/10',
    border: 'border-purple-500/20',
    accent: 'from-purple-500 to-indigo-500',
    recommendedFor: ['Low', 'Medium'],
  },
  {
    id: 'nature',
    label: 'Nature Sounds',
    desc: 'LFO-modulated ocean waves and whispering wind',
    icon: Leaf,
    color: 'text-emerald-400',
    bg: 'bg-emerald-500/10',
    border: 'border-emerald-500/20',
    accent: 'from-emerald-500 to-teal-500',
    recommendedFor: ['Low', 'Medium', 'High'],
  },
];

/* ─────────────────────────────────────────────
   COLOR RELAX PADS
───────────────────────────────────────────── */
const RELAX_PADS = [
  { label: 'Lavender', bg: 'bg-purple-400/20', glow: 'rgba(192,132,252,0.5)', ring: 'hover:ring-purple-400/40', particle: '#c084fc' },
  { label: 'Ocean',    bg: 'bg-blue-400/20',   glow: 'rgba(96,165,250,0.5)',  ring: 'hover:ring-blue-400/40',   particle: '#60a5fa' },
  { label: 'Emerald',  bg: 'bg-emerald-400/20',glow: 'rgba(52,211,153,0.5)',  ring: 'hover:ring-emerald-400/40',particle: '#34d399' },
  { label: 'Rose',     bg: 'bg-rose-400/20',   glow: 'rgba(251,113,133,0.5)', ring: 'hover:ring-rose-400/40',   particle: '#fb7185' },
  { label: 'Sunset',   bg: 'bg-amber-400/20',  glow: 'rgba(251,191,36,0.5)',  ring: 'hover:ring-amber-400/40',  particle: '#fbbf24' },
  { label: 'Indigo',   bg: 'bg-indigo-400/20', glow: 'rgba(129,140,248,0.5)', ring: 'hover:ring-indigo-400/40', particle: '#818cf8' },
];

/* ─────────────────────────────────────────────
   BREATH PHASE CONFIG
───────────────────────────────────────────── */
const PHASE_CONFIG: Record<BreathPhase, {
  next: BreathPhase;
  label: string;
  instruction: string;
  orbClass: string;
  textColor: string;
}> = {
  Inhale: {
    next: 'Hold',
    label: 'Inhale',
    instruction: 'Breathe in slowly through your nose',
    orbClass: 'scale-[1.22] bg-indigo-500/20 border-indigo-400 shadow-[0_0_60px_rgba(99,102,241,0.4)]',
    textColor: 'text-indigo-300',
  },
  Hold: {
    next: 'Exhale',
    label: 'Hold',
    instruction: 'Hold your breath gently',
    orbClass: 'scale-[1.22] bg-purple-500/25 border-purple-400 shadow-[0_0_60px_rgba(168,85,247,0.5)]',
    textColor: 'text-purple-300',
  },
  Exhale: {
    next: 'Inhale',
    label: 'Exhale',
    instruction: 'Release slowly through your mouth',
    orbClass: 'scale-[0.88] bg-blue-500/15 border-blue-400 shadow-[0_0_30px_rgba(59,130,246,0.25)]',
    textColor: 'text-blue-300',
  },
};

/* ─────────────────────────────────────────────
   STRESS BANNER COMPONENT
───────────────────────────────────────────── */
const StressBanner: React.FC<{ level: StressLevel; recommendation: string }> = ({
  level, recommendation,
}) => {
  const cfg = useMemo(() => ({
    High: {
      icon: AlertTriangle,
      bg: 'from-rose-500/15 via-rose-500/5 to-transparent',
      border: 'border-rose-500/25',
      badgeV: 'error' as const,
      title: 'High Stress Detected',
      sub: recommendation,
      glow: 'bg-rose-500/10',
      iconColor: 'text-rose-400',
    },
    Medium: {
      icon: AlertCircle,
      bg: 'from-amber-500/15 via-amber-500/5 to-transparent',
      border: 'border-amber-500/25',
      badgeV: 'warning' as const,
      title: 'Moderate Stress Detected',
      sub: recommendation,
      glow: 'bg-amber-500/10',
      iconColor: 'text-amber-400',
    },
    Low: {
      icon: CheckCircle2,
      bg: 'from-emerald-500/15 via-emerald-500/5 to-transparent',
      border: 'border-emerald-500/20',
      badgeV: 'success' as const,
      title: 'You\'re doing great!',
      sub: 'Your stress is low. Take a moment to enjoy some calming activities.',
      glow: 'bg-emerald-500/10',
      iconColor: 'text-emerald-400',
    },
  }), [recommendation]);

  const c = cfg[level];
  const Icon = c.icon;

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border ${c.border} bg-gradient-to-br ${c.bg} p-5`}
      style={{ animation: 'slideUp 0.5s cubic-bezier(0.16,1,0.3,1) both' }}
    >
      <div className={`pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full ${c.glow} blur-2xl`} />
      <div className="relative flex items-center gap-4">
        <div className={`flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-white/5 border border-white/5`}>
          <Icon className={`h-5 w-5 ${c.iconColor}`} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-0.5">
            <h4 className="text-sm font-extrabold text-white">{c.title}</h4>
            <Badge variant={c.badgeV}>{level} Stress</Badge>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">{c.sub}</p>
        </div>
        <div className="hidden sm:flex items-center gap-1 text-xs font-bold text-slate-400">
          <Heart className="h-3.5 w-3.5 text-rose-400" />
          <span>Relax Zone</span>
        </div>
      </div>
    </div>
  );
};

/* ─────────────────────────────────────────────
   MUSIC PLAYER COMPONENT
───────────────────────────────────────────── */
const MusicPlayer: React.FC<{ stressLevel: StressLevel }> = ({ stressLevel }) => {
  const [activeTrack, setActiveTrack] = useState<SoundType | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(60);
  const [isMuted, setIsMuted] = useState(false);
  const synthRef = useRef<RelaxationSynth | null>(null);

  // Recommended track based on stress
  const recommended: SoundType = stressLevel === 'High' ? 'rain' : stressLevel === 'Medium' ? 'rain' : 'piano';

  // Initialise synth singleton
  useEffect(() => {
    synthRef.current = new RelaxationSynth();
    return () => { synthRef.current?.stop(); };
  }, []);

  const handleSelectTrack = useCallback((id: SoundType) => {
    if (activeTrack === id && isPlaying) {
      synthRef.current?.stop();
      setIsPlaying(false);
    } else {
      synthRef.current?.stop();
      synthRef.current?.start(id, isMuted ? 0 : volume / 100);
      setActiveTrack(id);
      setIsPlaying(true);
    }
  }, [activeTrack, isPlaying, isMuted, volume]);

  const handlePlayPause = useCallback(() => {
    if (!activeTrack) {
      handleSelectTrack(recommended);
      return;
    }
    if (isPlaying) {
      synthRef.current?.stop();
      setIsPlaying(false);
    } else {
      synthRef.current?.start(activeTrack, isMuted ? 0 : volume / 100);
      setIsPlaying(true);
    }
  }, [activeTrack, isPlaying, recommended, isMuted, volume, handleSelectTrack]);

  const handleVolume = useCallback((v: number) => {
    setVolume(v);
    if (!isMuted) synthRef.current?.setVolume(v / 100);
  }, [isMuted]);

  const handleMute = useCallback(() => {
    const next = !isMuted;
    setIsMuted(next);
    synthRef.current?.setVolume(next ? 0 : volume / 100);
  }, [isMuted, volume]);

  return (
    <Card hoverable={false} className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-extrabold text-white flex items-center gap-2">
            <Music4 className="h-5 w-5 text-indigo-400" />
            Relaxation Music
          </h3>
          <p className="text-xs text-slate-400 mt-1 leading-relaxed">
            {stressLevel === 'High'
              ? '🎵 Based on your stress level, Rain Sounds are recommended.'
              : stressLevel === 'Medium'
              ? '🎵 Rain or Nature Sounds may help you unwind.'
              : '🎵 Enjoy any track — your stress is low.'}
          </p>
        </div>
        {isPlaying && (
          <div className="flex items-center gap-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 px-3 py-1.5">
            {[1, 2, 3].map(i => (
              <span key={i} className="h-3 w-0.5 rounded-full bg-indigo-400 animate-bounce" style={{ animationDelay: `${i * 0.1}s` }} />
            ))}
            <span className="text-[10px] font-bold text-indigo-400 ml-1.5">LIVE</span>
          </div>
        )}
      </div>

      {/* Recommended Activity */}
      <div className={`rounded-2xl border p-4 ${
        stressLevel === 'High'
          ? 'border-rose-500/25 bg-rose-500/5'
          : stressLevel === 'Medium'
          ? 'border-amber-500/25 bg-amber-500/5'
          : 'border-emerald-500/25 bg-emerald-500/5'
      }`}>
        <p className={`text-[10px] font-black uppercase tracking-widest mb-1 ${
          stressLevel === 'High' ? 'text-rose-400' : stressLevel === 'Medium' ? 'text-amber-400' : 'text-emerald-400'
        }`}>Recommended Relaxation Activity</p>
        <p className="text-xs font-semibold text-white mb-0.5">Based on current stress level</p>
        <p className="text-xs text-slate-300 leading-relaxed">
          {stressLevel === 'High'
            ? 'Listen to Rain Sounds and start breathing exercises to reduce stress.'
            : stressLevel === 'Medium'
            ? 'Try breathing exercises combined with calming rain or nature sounds.'
            : 'Keep maintaining healthy habits. Piano music or nature sounds can deepen your calm.'}
        </p>
      </div>

      {/* Track Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {TRACKS.map((t) => {
          const Icon = t.icon;
          const isActive = activeTrack === t.id;
          const isRec = recommended === t.id;
          return (
            <button
              key={t.id}
              onClick={() => handleSelectTrack(t.id)}
              className={`group relative overflow-hidden rounded-2xl border p-5 text-left transition-all duration-300 hover:-translate-y-1 ${
                isActive
                  ? `${t.bg} ${t.border} shadow-xl`
                  : 'bg-white/[0.03] border-white/5 hover:border-white/10 hover:bg-white/[0.05]'
              }`}
              style={{ minHeight: '120px' }}
            >
              {isRec && (
                <span className="absolute top-2 right-2 text-[9px] font-black uppercase tracking-widest rounded-full bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 px-1.5 py-0.5">
                  Recommended
                </span>
              )}
              <div className={`mb-3 flex h-9 w-9 items-center justify-center rounded-lg ${t.bg} border ${t.border}`}>
                <Icon className={`h-4.5 w-4.5 ${t.color}`} />
              </div>
              <p className="text-xs font-extrabold text-white mb-0.5">{t.label}</p>
              <p className="text-[10px] text-slate-400 leading-relaxed line-clamp-2">{t.desc}</p>
              {isActive && isPlaying && (
                <div className="mt-3 flex gap-0.5 items-end h-4">
                  {[1, 1.5, 0.8, 1.2, 0.9].map((h, i) => (
                    <div
                      key={i}
                      className={`w-0.5 rounded-full bg-gradient-to-t ${t.accent} animate-bounce`}
                      style={{ height: `${h * 12}px`, animationDelay: `${i * 0.12}s` }}
                    />
                  ))}
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Playback Controls */}
      <div className="flex items-center gap-4 pt-2 border-t border-white/5">
        {/* Play/Pause */}
        <button
          onClick={handlePlayPause}
          className="h-11 w-11 flex-shrink-0 flex items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-lg shadow-indigo-500/20 hover:scale-105 active:scale-95 transition-transform duration-200"
        >
          {isPlaying ? <Pause className="h-5 w-5 fill-white" /> : <Play className="h-5 w-5 fill-white ml-0.5" />}
        </button>

        {/* Track name */}
        <div className="flex-1 min-w-0">
          <p className="text-xs font-bold text-white truncate">
            {isPlaying && activeTrack
              ? TRACKS.find(t => t.id === activeTrack)?.label
              : 'Select a track to begin'}
          </p>
          <p className="text-[10px] text-slate-500">
            {isPlaying ? 'Real-time audio synthesis • Web Audio API' : 'Tap a card above or press play'}
          </p>
        </div>

        {/* Volume */}
        <div className="flex items-center gap-2 shrink-0">
          <button onClick={handleMute} className="text-slate-400 hover:text-slate-200 transition-colors">
            {isMuted || volume === 0 ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <input
            type="range" min="0" max="100"
            value={isMuted ? 0 : volume}
            onChange={e => handleVolume(Number(e.target.value))}
            className="w-24 h-1 rounded-full appearance-none bg-white/10 accent-indigo-500 cursor-pointer"
          />
          <span className="text-[10px] font-bold text-slate-500 w-7 text-right">
            {isMuted ? '0%' : `${volume}%`}
          </span>
        </div>
      </div>
    </Card>
  );
};

/* ─────────────────────────────────────────────
   BREATHING GUIDE COMPONENT
───────────────────────────────────────────── */
const BreathingGuide: React.FC<{ highlighted: boolean }> = ({ highlighted }) => {
  const [active, setActive] = useState(false);
  const [phase, setPhase] = useState<BreathPhase>('Inhale');
  const [seconds, setSeconds] = useState(4);
  const [cycles, setCycles] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const tick = useCallback(() => {
    setSeconds(prev => {
      if (prev <= 1) {
        setPhase(p => {
          const next = PHASE_CONFIG[p].next;
          if (next === 'Inhale') setCycles(c => c + 1);
          return next;
        });
        return 4;
      }
      return prev - 1;
    });
  }, []);

  useEffect(() => {
    if (active) {
      intervalRef.current = setInterval(tick, 1000);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [active, tick]);

  const reset = () => {
    setActive(false);
    setPhase('Inhale');
    setSeconds(4);
    setCycles(0);
  };

  const cfg = PHASE_CONFIG[phase];

  return (
    <Card
      hoverable={false}
      className={`p-6 relative overflow-hidden flex flex-col gap-5 transition-all duration-500 ${
        highlighted
          ? 'border-amber-500/30 shadow-[0_0_30px_rgba(245,158,11,0.1)]'
          : ''
      }`}
    >
      {highlighted && (
        <div className="pointer-events-none absolute inset-0 rounded-2xl border-2 border-amber-500/20 animate-pulse" />
      )}

      {/* Header */}
      <div className="flex items-center justify-between relative z-10">
        <div>
          <h3 className="text-base font-extrabold text-white flex items-center gap-2">
            <Wind className="h-4.5 w-4.5 text-indigo-400 animate-pulse" />
            Breathing Exercise
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">4s Inhale · 4s Hold · 4s Exhale</p>
        </div>
        {highlighted && (
          <Badge variant="warning">Recommended</Badge>
        )}
        {cycles > 0 && (
          <span className="text-[10px] font-bold text-slate-400">
            {cycles} cycle{cycles !== 1 ? 's' : ''}
          </span>
        )}
      </div>

      {/* Orb */}
      <div className="flex flex-col items-center justify-center gap-4 py-2 relative z-10">
        <div className="relative flex h-44 w-44 items-center justify-center">
          {/* Outer ambient glow */}
          <div
            className={`absolute inset-0 rounded-full blur-2xl opacity-25 transition-all duration-[4000ms] ${
              active ? cfg.orbClass.split(' ').filter(c => c.startsWith('bg-')).join(' ') : 'bg-white/5'
            }`}
            style={{ willChange: 'transform' }}
          />
          {/* Orb circle */}
          <div
            className={`relative flex h-36 w-36 flex-col items-center justify-center rounded-full border-4 transition-all duration-[3800ms] ease-in-out select-none ${
              active ? cfg.orbClass : 'scale-100 bg-white/5 border-white/10'
            }`}
            style={{ willChange: 'transform' }}
          >
            <span className={`text-sm font-black uppercase tracking-widest transition-colors duration-500 ${active ? cfg.textColor : 'text-slate-400'}`}>
              {active ? cfg.label : 'Ready'}
            </span>
            {active && (
              <span className="text-4xl font-black text-white mt-1 tabular-nums">{seconds}</span>
            )}
          </div>
        </div>

        {/* Instruction text */}
        <p className="text-xs font-semibold text-slate-300 text-center h-4">
          {active ? cfg.instruction : 'Press Start to begin the breathing guide'}
        </p>

        {/* Phase indicators */}
        {active && (
          <div className="flex items-center gap-3">
            {(['Inhale', 'Hold', 'Exhale'] as BreathPhase[]).map(p => (
              <div key={p} className={`flex items-center gap-1 text-[10px] font-bold uppercase transition-opacity duration-300 ${phase === p ? 'opacity-100' : 'opacity-25'}`}>
                <span className={`h-1.5 w-1.5 rounded-full ${phase === p ? PHASE_CONFIG[p].textColor.replace('text-', 'bg-') : 'bg-slate-600'}`} />
                <span className={phase === p ? PHASE_CONFIG[p].textColor : 'text-slate-500'}>{p}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="flex items-center justify-center gap-3 pt-2 border-t border-white/5 relative z-10">
        <Button
          variant={active ? 'secondary' : 'gradient'}
          className="gap-2 px-6"
          onClick={() => setActive(a => !a)}
        >
          {active ? <Pause className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-white ml-0.5" />}
          {active ? 'Pause' : 'Start'}
        </Button>
        <Button variant="secondary" className="p-3 border-white/5" title="Restart" onClick={reset}>
          <RotateCcw className="h-4 w-4" />
        </Button>
      </div>
    </Card>
  );
};

/* ─────────────────────────────────────────────
   COLOR RELAX ACTIVITY COMPONENT
───────────────────────────────────────────── */
const ColorRelax: React.FC = () => {
  const [particles, setParticles] = useState<Particle[]>([]);
  const [ripples, setRipples] = useState<{ id: number; x: number; y: number; color: string }[]>([]);
  const nextId = useRef(0);

  const handlePadTap = useCallback((
    e: React.MouseEvent<HTMLButtonElement>,
    pad: typeof RELAX_PADS[number]
  ) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;
    const id = nextId.current++;

    // Ripple
    setRipples(prev => [...prev, { id, x: cx, y: cy, color: pad.particle }]);
    setTimeout(() => setRipples(prev => prev.filter(r => r.id !== id)), 800);

    // Floating particles (3–5 per tap)
    const count = 3 + Math.floor(Math.random() * 3);
    const newParticles: Particle[] = Array.from({ length: count }, (_, i) => ({
      id: nextId.current++,
      x: rect.left + cx + (Math.random() - 0.5) * 60,
      y: rect.top + cy,
      color: pad.particle,
      size: 6 + Math.random() * 8,
    }));
    setParticles(prev => [...prev, ...newParticles]);
    setTimeout(() => {
      setParticles(prev => prev.filter(p => !newParticles.find(np => np.id === p.id)));
    }, 1800);
  }, []);

  return (
    <Card hoverable={false} className="p-6 space-y-5">
      {/* Header */}
      <div>
        <h3 className="text-base font-extrabold text-white flex items-center gap-2">
          <Sparkles className="h-4.5 w-4.5 text-purple-400" />
          Color Relax Activity
        </h3>
        <p className="text-xs text-slate-400 mt-0.5">
          Tap any color to release tension with gentle light animations. No scoring — just breathe.
        </p>
      </div>

      {/* Pad Grid */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
        {RELAX_PADS.map((pad) => (
          <button
            key={pad.label}
            onClick={e => handlePadTap(e, pad)}
            className={`relative overflow-hidden aspect-square rounded-2xl ${pad.bg} border border-white/5 ring-2 ring-transparent ${pad.ring} transition-all duration-300 hover:scale-105 active:scale-95 group select-none`}
            style={{ boxShadow: `0 0 0px transparent` }}
            onMouseDown={e => {
              (e.currentTarget as HTMLButtonElement).style.boxShadow = `0 0 20px ${pad.glow}`;
            }}
            onMouseUp={e => {
              setTimeout(() => {
                if (e.currentTarget) (e.currentTarget as HTMLButtonElement).style.boxShadow = '';
              }, 300);
            }}
          >
            {/* Ripples rendered inside the pad */}
            {ripples.map(r => (
              <span
                key={r.id}
                className="pointer-events-none absolute rounded-full animate-ping"
                style={{
                  left: r.x - 20,
                  top: r.y - 20,
                  width: 40,
                  height: 40,
                  backgroundColor: r.color,
                  opacity: 0.4,
                }}
              />
            ))}

            <span className="text-[10px] font-bold text-white/60 group-hover:text-white/90 transition-colors duration-200 select-none">
              {pad.label}
            </span>
          </button>
        ))}
      </div>

      {/* Floating particles (rendered in body coordinate space) */}
      {particles.map(p => (
        <div
          key={p.id}
          className="pointer-events-none fixed rounded-full"
          style={{
            left: p.x,
            top: p.y,
            width: p.size,
            height: p.size,
            backgroundColor: p.color,
            opacity: 0.8,
            animation: 'floatUp 1.8s ease-out forwards',
            zIndex: 9999,
          }}
        />
      ))}

      <p className="text-center text-[10px] font-semibold text-slate-500 pt-1">
        ✦ Tap the color pads to release stress with calming visual feedback
      </p>
    </Card>
  );
};

/* ─────────────────────────────────────────────
   MAIN PAGE
───────────────────────────────────────────── */
export const Games: React.FC = () => {
  const navigate = useNavigate();
  const health = useHealthData();

  const hrData    = health.heartRate.data;
  const sleepData = health.sleep.data;
  const stepsData = health.steps.data;

  const currentHeartRate  = hrData    ? hrData.bpm              : 70;
  const currentSleepHours = sleepData ? sleepData.totalMinutes / 60 : 7.5;
  const currentSteps      = stepsData ? stepsData.count           : 0;

  const { stressLevel, recommendation } = analyzeStress(currentHeartRate, currentSleepHours, currentSteps);

  const breathingHighlighted = stressLevel === 'High' || stressLevel === 'Medium';

  return (
    <div className="space-y-7">
      {/* Mobile header */}
      <div className="lg:hidden">
        <p className="text-xs text-slate-500 uppercase tracking-widest font-semibold">MINDSENSE APPLICATION</p>
        <h2 className="text-2xl font-extrabold tracking-tight text-white mt-0.5">Relaxation Center</h2>
      </div>

      {/* ── STRESS INTEGRATION BANNER ──────────── */}
      {health.initialising ? (
        <div className="shimmer-skeleton h-24 rounded-2xl border border-white/5" />
      ) : (
        <StressBanner level={stressLevel} recommendation={recommendation} />
      )}

      {/* ── MUSIC PLAYER ───────────────────────── */}
      <MusicPlayer stressLevel={stressLevel} />

      {/* ── BREATHING + COLOR RELAX GRID ────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <BreathingGuide highlighted={breathingHighlighted} />
        <ColorRelax />
      </div>

      {/* ── BOTTOM WELLNESS CTA ─────────────────── */}
      {stressLevel === 'Low' && !health.initialising && (
        <div
          className="rounded-2xl border border-emerald-500/20 bg-gradient-to-br from-emerald-500/10 via-emerald-500/5 to-transparent p-6 text-center"
          style={{ animation: 'slideUp 0.6s ease-out both' }}
        >
          <CheckCircle2 className="h-8 w-8 text-emerald-400 mx-auto mb-3 animate-pulse" />
          <h4 className="text-base font-extrabold text-white mb-1">Excellent Wellness Today 🌿</h4>
          <p className="text-sm text-slate-300 max-w-md mx-auto leading-relaxed">
            Your stress indicators are low. Keep up the healthy habits — your mind and body are in great balance.
          </p>
          <button
            onClick={() => navigate('/')}
            className="mt-4 inline-flex items-center gap-2 text-xs font-bold text-emerald-400 hover:text-emerald-300 transition-colors"
          >
            View your wellness dashboard
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};

export default Games;
