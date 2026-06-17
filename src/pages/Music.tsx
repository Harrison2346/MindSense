/**
 * Music.tsx — Soundscapes Player
 * ─────────────────────────────────────────────────────────────────────────────
 * Fully functional audio player built on the RelaxationSynth (Web Audio API).
 *   • Single-track playback  — switching stops the previous track
 *   • Volume slider          — live update via AudioContext GainNode
 *   • Mute toggle
 *   • Animated progress bar  — simulates elapsed playback time
 *   • Now-playing card with spinning vinyl, EQ bars, waveform
 * ─────────────────────────────────────────────────────────────────────────────
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Play,
  Pause,
  Square,
  Volume2,
  VolumeX,
  Clock,
  Search,
  Disc,
  Radio,
  SkipForward,
  SkipBack,
  Sparkles,
  Wifi,
  Music2,
} from 'lucide-react';
import { soundscapes, SoundscapeTrack } from '../data/musicData';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import { RelaxationSynth, SoundType } from '../services/audioSynth';

/* ─────────────────────────────────────────────
   MAP TRACK → SYNTH SOUND TYPE
   (tracks 1 & 4 = binaural/piano, 2 & 5 = nature, 3 & 6 = rain/ambient)
───────────────────────────────────────────── */
const TRACK_TO_SOUND: Record<string, SoundType> = {
  'track-1': 'piano',
  'track-2': 'nature',
  'track-3': 'rain',
  'track-4': 'piano',
  'track-5': 'nature',
  'track-6': 'rain',
};

const SOUND_LABELS: Record<SoundType, string> = {
  piano: 'Piano Relaxation',
  nature: 'Nature Sounds',
  rain: 'Rain Sounds',
};

const SOUND_COLORS: Record<SoundType, { gradient: string; text: string; glow: string; bg: string; border: string }> = {
  rain:   { gradient: 'from-blue-500 to-cyan-500',    text: 'text-blue-400',    glow: 'rgba(59,130,246,0.4)',   bg: 'bg-blue-500/10',    border: 'border-blue-500/25'   },
  nature: { gradient: 'from-emerald-500 to-teal-500', text: 'text-emerald-400', glow: 'rgba(16,185,129,0.4)',  bg: 'bg-emerald-500/10', border: 'border-emerald-500/25' },
  piano:  { gradient: 'from-purple-500 to-indigo-500',text: 'text-purple-400',  glow: 'rgba(168,85,247,0.4)',  bg: 'bg-purple-500/10',  border: 'border-purple-500/25'  },
};

/* ─────────────────────────────────────────────
   SINGLETON SYNTH — shared across re-renders
───────────────────────────────────────────── */
const globalSynth = new RelaxationSynth();

/* ─────────────────────────────────────────────
   FORMAT TIME HELPER
───────────────────────────────────────────── */
function formatSecs(s: number): string {
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, '0')}`;
}

/* Duration in seconds from "mm:ss" string */
function parseDuration(d: string): number {
  const [m, s = '0'] = d.split(':');
  return parseInt(m) * 60 + parseInt(s);
}

/* ─────────────────────────────────────────────
   MAIN PAGE
───────────────────────────────────────────── */
export const Music: React.FC = () => {
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [selectedTrack, setSelectedTrack] = useState<SoundscapeTrack>(soundscapes[0]);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [volume, setVolume] = useState<number>(65);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [currentSecs, setCurrentSecs] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);

  const progressTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const totalDuration = parseDuration(selectedTrack.duration);
  const progressPct = totalDuration > 0 ? Math.min(100, (currentSecs / totalDuration) * 100) : 0;
  const soundType: SoundType = TRACK_TO_SOUND[selectedTrack.id] ?? 'rain';
  const soundStyle = SOUND_COLORS[soundType];

  const categories = ['All', 'Binaural Beats', 'Nature', 'Meditation', 'Ambient'];

  const filteredTracks = soundscapes.filter(track => {
    const matchesCategory = activeCategory === 'All' || track.category === activeCategory;
    const matchesSearch = track.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          track.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  /* ── Start progress timer ───────────────────── */
  const startProgress = useCallback(() => {
    if (progressTimerRef.current) clearInterval(progressTimerRef.current);
    progressTimerRef.current = setInterval(() => {
      setCurrentSecs(prev => {
        if (prev >= totalDuration) {
          clearInterval(progressTimerRef.current!);
          setIsPlaying(false);
          globalSynth.stop();
          return 0;
        }
        return prev + 1;
      });
    }, 1000);
  }, [totalDuration]);

  const stopProgress = useCallback(() => {
    if (progressTimerRef.current) {
      clearInterval(progressTimerRef.current);
      progressTimerRef.current = null;
    }
  }, []);

  /* ── Cleanup on unmount ─────────────────────── */
  useEffect(() => {
    return () => {
      stopProgress();
      // Don't stop globalSynth here — music should persist across navigation
    };
  }, [stopProgress]);

  /* ── Sync volume changes live ───────────────── */
  useEffect(() => {
    if (isPlaying) {
      globalSynth.setVolume(isMuted ? 0 : volume / 100);
    }
  }, [volume, isMuted, isPlaying]);

  /* ── Play a track ───────────────────────────── */
  const playTrack = useCallback((track: SoundscapeTrack) => {
    setError(null);
    try {
      const sound: SoundType = TRACK_TO_SOUND[track.id] ?? 'rain';
      globalSynth.stop();
      stopProgress();
      globalSynth.start(sound, isMuted ? 0 : volume / 100);
      setIsPlaying(true);
      setCurrentSecs(0);
      setSelectedTrack(track);
      startProgress();
    } catch (e) {
      setError('Could not start audio. Please interact with the page first.');
      setIsPlaying(false);
    }
  }, [volume, isMuted, startProgress, stopProgress]);

  /* ── Pause ──────────────────────────────────── */
  const pauseTrack = useCallback(() => {
    globalSynth.suspend();
    setIsPlaying(false);
    stopProgress();
  }, [stopProgress]);

  /* ── Resume ─────────────────────────────────── */
  const resumeTrack = useCallback(() => {
    globalSynth.resume();
    setIsPlaying(true);
    startProgress();
  }, [startProgress]);

  /* ── Stop ───────────────────────────────────── */
  const stopTrack = useCallback(() => {
    globalSynth.stop();
    setIsPlaying(false);
    setCurrentSecs(0);
    stopProgress();
  }, [stopProgress]);

  /* ── Toggle play/pause ──────────────────────── */
  const handleTogglePlay = useCallback(() => {
    if (isPlaying) {
      pauseTrack();
    } else {
      resumeTrack();
    }
  }, [isPlaying, pauseTrack, resumeTrack]);

  /* ── Select track from list ─────────────────── */
  const handleTrackSelect = useCallback((track: SoundscapeTrack) => {
    if (track.id === selectedTrack.id && isPlaying) {
      pauseTrack();
    } else {
      playTrack(track);
    }
  }, [selectedTrack.id, isPlaying, pauseTrack, playTrack]);

  /* ── Next / Prev ────────────────────────────── */
  const handleNextTrack = useCallback(() => {
    const idx = soundscapes.findIndex(t => t.id === selectedTrack.id);
    const next = soundscapes[(idx + 1) % soundscapes.length];
    playTrack(next);
  }, [selectedTrack.id, playTrack]);

  const handlePrevTrack = useCallback(() => {
    const idx = soundscapes.findIndex(t => t.id === selectedTrack.id);
    const prev = soundscapes[(idx - 1 + soundscapes.length) % soundscapes.length];
    playTrack(prev);
  }, [selectedTrack.id, playTrack]);

  /* ── Seek via progress bar click ────────────── */
  const handleSeek = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    setCurrentSecs(Math.floor(pct * totalDuration));
  }, [totalDuration]);

  /* ── Volume change ──────────────────────────── */
  const handleVolumeChange = useCallback((v: number) => {
    setVolume(v);
    setIsMuted(false);
    globalSynth.setVolume(v / 100);
  }, []);

  /* ── Mute toggle ────────────────────────────── */
  const handleMuteToggle = useCallback(() => {
    const next = !isMuted;
    setIsMuted(next);
    globalSynth.setVolume(next ? 0 : volume / 100);
  }, [isMuted, volume]);

  return (
    <div className="space-y-8">
      {/* MOBILE HERO HEADER */}
      <div className="lg:hidden">
        <p className="text-xs text-slate-500 uppercase tracking-widest font-semibold">MINDSENSE APPLICATION</p>
        <h2 className="text-2xl font-extrabold tracking-tight text-white mt-0.5">Soundscapes</h2>
      </div>

      {/* ERROR BANNER */}
      {error && (
        <div className="flex items-center gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-5 py-3 text-sm">
          <span className="text-amber-400 font-bold">⚠</span>
          <span className="text-slate-300 text-xs">{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">

        {/* ─── NOW PLAYING CARD ─────────────────── */}
        <Card className="xl:col-span-1 overflow-hidden relative group flex flex-col justify-between p-6 min-h-[520px]">
          {/* Ambient glow */}
          <div
            className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 h-72 rounded-full blur-3xl pointer-events-none transition-all duration-1000 bg-gradient-to-r ${soundStyle.gradient} opacity-[0.06]`}
            style={{ transform: `translate(-50%, -50%) scale(${isPlaying ? 1.3 : 1})` }}
          />

          <div className="space-y-6 relative z-10 text-center flex-1 flex flex-col justify-center">

            {/* ── Connected device badge ── */}
            <div className="flex justify-center">
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                <Wifi className="h-3 w-3 text-emerald-400 animate-pulse" />
                <span className="text-[10px] font-bold text-emerald-400">Tango TG-SW-100 · Harini</span>
              </div>
            </div>

            {/* ── Vinyl disc ─────────────── */}
            <div className="flex justify-center">
              <div className="relative h-44 w-44 flex items-center justify-center">
                <div
                  className={`h-44 w-44 rounded-full bg-slate-900 border-4 border-slate-800 shadow-2xl flex items-center justify-center relative overflow-hidden ${isPlaying ? 'animate-[spin_20s_linear_infinite]' : ''}`}
                  style={{ boxShadow: isPlaying ? `0 0 30px ${soundStyle.glow}` : undefined }}
                >
                  <div className="absolute inset-4 rounded-full border border-white/5" />
                  <div className="absolute inset-8 rounded-full border border-white/5" />
                  <div className="absolute inset-12 rounded-full border border-white/5" />
                  <div className="absolute inset-16 rounded-full border border-white/5" />
                  <div className={`h-14 w-14 rounded-full bg-gradient-to-tr ${soundStyle.gradient} border-2 border-slate-900 flex items-center justify-center z-10 shadow-lg`}>
                    <Disc className={`h-6 w-6 text-white ${isPlaying ? 'animate-spin' : ''}`} style={{ animationDuration: '6s' }} />
                  </div>
                </div>

                {/* EQ bars badge */}
                {isPlaying && (
                  <div className="absolute -bottom-2 flex items-center gap-1 bg-slate-950/80 border border-white/10 px-3 py-1 rounded-full backdrop-blur-md">
                    {[1, 1.5, 0.8, 1.2, 0.9, 1.3].map((h, i) => (
                      <span
                        key={i}
                        className={`w-0.5 rounded-full bg-gradient-to-t ${soundStyle.gradient} animate-bounce`}
                        style={{ height: `${h * 10}px`, animationDelay: `${i * 0.1}s` }}
                      />
                    ))}
                    <span className={`text-[10px] font-bold ml-1.5 ${soundStyle.text}`}>LIVE</span>
                  </div>
                )}
              </div>
            </div>

            {/* ── Track info ─────────────── */}
            <div className="space-y-2 px-2">
              <Badge variant="purple" className="mx-auto uppercase tracking-widest text-[9px] font-bold">
                {selectedTrack.category}
                {selectedTrack.frequency && ` · ${selectedTrack.frequency}`}
              </Badge>
              <h4 className="text-xl font-extrabold text-white line-clamp-1">{selectedTrack.title}</h4>
              <p className="text-xs text-slate-400 max-w-xs mx-auto leading-relaxed line-clamp-2">
                {selectedTrack.description}
              </p>
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
                {SOUND_LABELS[soundType]} · {selectedTrack.intensity} Intensity
              </p>
            </div>

            {/* ── Progress bar ───────────── */}
            <div className="space-y-1.5 pt-2 px-2">
              <div
                className="relative w-full h-2 bg-white/5 rounded-full overflow-hidden cursor-pointer group/seek"
                onClick={handleSeek}
              >
                <div
                  className={`absolute left-0 top-0 h-full rounded-full bg-gradient-to-r ${soundStyle.gradient} transition-all duration-1000`}
                  style={{ width: `${progressPct}%` }}
                />
                {/* Thumb dot */}
                <div
                  className={`absolute top-1/2 -translate-y-1/2 h-3.5 w-3.5 rounded-full bg-white shadow-md opacity-0 group-hover/seek:opacity-100 transition-opacity duration-200`}
                  style={{ left: `calc(${progressPct}% - 7px)` }}
                />
              </div>
              <div className="flex justify-between text-[10px] font-semibold text-slate-500">
                <span>{formatSecs(currentSecs)}</span>
                <span>{selectedTrack.duration}</span>
              </div>
            </div>
          </div>

          {/* ── Transport controls ─────────────── */}
          <div className="space-y-4 pt-5 border-t border-white/5 relative z-10">
            <div className="flex items-center justify-center gap-5">
              <button
                onClick={handlePrevTrack}
                aria-label="Previous track"
                className="p-2 rounded-full hover:bg-white/5 text-slate-400 hover:text-slate-100 transition-colors"
              >
                <SkipBack className="h-5 w-5" />
              </button>

              {/* Play / Pause */}
              <button
                onClick={handleTogglePlay}
                aria-label={isPlaying ? 'Pause' : 'Play'}
                className={`h-14 w-14 rounded-full flex items-center justify-center text-white shadow-xl transition-all duration-300 hover:scale-105 active:scale-[0.97] bg-gradient-to-tr ${soundStyle.gradient}`}
                style={{ boxShadow: isPlaying ? `0 0 20px ${soundStyle.glow}` : undefined }}
              >
                {isPlaying ? <Pause className="h-6 w-6 fill-white" /> : <Play className="h-6 w-6 fill-white ml-0.5" />}
              </button>

              {/* Stop */}
              <button
                onClick={stopTrack}
                aria-label="Stop"
                className="p-2 rounded-full hover:bg-white/5 text-slate-400 hover:text-slate-100 transition-colors"
              >
                <Square className="h-4.5 w-4.5" />
              </button>

              <button
                onClick={handleNextTrack}
                aria-label="Next track"
                className="p-2 rounded-full hover:bg-white/5 text-slate-400 hover:text-slate-100 transition-colors"
              >
                <SkipForward className="h-5 w-5" />
              </button>
            </div>

            {/* Volume */}
            <div className="flex items-center gap-3 justify-center max-w-xs mx-auto">
              <button
                onClick={handleMuteToggle}
                aria-label={isMuted ? 'Unmute' : 'Mute'}
                className="text-slate-400 hover:text-slate-200 transition-colors"
              >
                {isMuted || volume === 0 ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
              <input
                type="range"
                min="0"
                max="100"
                aria-label="Volume level"
                value={isMuted ? 0 : volume}
                onChange={e => handleVolumeChange(parseInt(e.target.value))}
                className="w-full h-1.5 bg-white/5 rounded-full appearance-none accent-purple-500 cursor-pointer"
              />
              <span className="text-[10px] font-bold text-slate-500 w-7 text-right">
                {isMuted ? '0%' : `${volume}%`}
              </span>
            </div>

            {/* Data source */}
            <p className="text-center text-[9px] font-bold uppercase tracking-widest text-slate-600">
              Web Audio API · Smartwatch Simulator
            </p>
          </div>
        </Card>

        {/* ─── TRACK LIST ────────────────────────── */}
        <div className="xl:col-span-2 space-y-6">

          {/* Filter / Search bar */}
          <Card className="p-4" hoverable={false}>
            <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
              <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
                {categories.map(cat => (
                  <button
                    key={cat}
                    onClick={() => setActiveCategory(cat)}
                    className={`px-3.5 py-2 text-xs font-semibold rounded-xl transition-all duration-300 ${
                      activeCategory === cat
                        ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-md shadow-purple-500/10'
                        : 'bg-white/5 text-slate-400 hover:text-slate-200 border border-white/5'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <div className="relative w-full md:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                <input
                  type="text"
                  aria-label="Search soundscapes"
                  placeholder="Search soundscapes..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-900/60 border border-white/5 pl-9 pr-4 py-2 text-xs font-semibold rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:border-purple-500/50 transition-colors"
                />
              </div>
            </div>
          </Card>

          {/* Track grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filteredTracks.map(track => {
              const isSelected = track.id === selectedTrack.id;
              const trackSound: SoundType = TRACK_TO_SOUND[track.id] ?? 'rain';
              const trackStyle = SOUND_COLORS[trackSound];
              const isActivelyPlaying = isSelected && isPlaying;

              return (
                <button
                  key={track.id}
                  onClick={() => handleTrackSelect(track)}
                  className={`group relative overflow-hidden rounded-2xl border p-5 text-left flex flex-col justify-between gap-4 transition-all duration-300 cursor-pointer ${
                    isSelected
                      ? `${trackStyle.border} ${trackStyle.bg} shadow-xl`
                      : 'border-white/5 bg-white/[0.02] hover:border-white/10 hover:bg-white/[0.04]'
                  } hover:-translate-y-1`}
                  style={{ minHeight: '140px', boxShadow: isSelected ? `0 0 24px ${trackStyle.glow}` : undefined }}
                >
                  {/* Hover glow */}
                  <div className={`pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 bg-gradient-to-r ${trackStyle.gradient}`} />

                  <div className="relative z-10 space-y-2">
                    <div className="flex items-center justify-between">
                      <Badge variant={isSelected ? 'purple' : 'neutral'} className="text-[9px]">
                        {track.category}
                      </Badge>
                      <div className="flex items-center gap-1 text-[10px] text-slate-500 font-semibold">
                        <Clock className="h-3 w-3" />
                        <span>{track.duration}</span>
                      </div>
                    </div>
                    <h4 className={`font-bold text-base text-white group-hover:text-purple-300 transition-colors line-clamp-1 ${isSelected ? trackStyle.text : ''}`}>
                      {track.title}
                    </h4>
                    <p className="text-xs text-slate-400 leading-relaxed line-clamp-2">{track.description}</p>
                  </div>

                  <div className="relative z-10 flex items-center justify-between border-t border-white/5 pt-3 mt-1">
                    <div className="space-y-0.5">
                      <span className="text-[10px] uppercase font-bold tracking-widest text-slate-500">
                        {SOUND_LABELS[trackSound]} · {track.intensity}
                      </span>
                      {isSelected && (
                        <p className={`text-[10px] font-bold ${trackStyle.text}`}>
                          {isActivelyPlaying ? `▶ Playing · ${formatSecs(currentSecs)} / ${track.duration}` : '⏸ Paused'}
                        </p>
                      )}
                    </div>

                    {/* Play indicator */}
                    <div className={`h-9 w-9 rounded-xl flex items-center justify-center transition-all duration-300 ${
                      isActivelyPlaying
                        ? `bg-gradient-to-tr ${trackStyle.gradient} text-white shadow-md animate-pulse`
                        : isSelected
                        ? `${trackStyle.bg} ${trackStyle.text} border ${trackStyle.border}`
                        : 'bg-white/5 text-slate-400 group-hover:bg-purple-500/20 group-hover:text-purple-300'
                    }`}>
                      {isActivelyPlaying
                        ? <Radio className="h-4 w-4" />
                        : <Play className="h-4 w-4 fill-current" />
                      }
                    </div>
                  </div>

                  {/* Active progress mini-bar */}
                  {isSelected && (
                    <div className={`absolute bottom-0 left-0 h-[3px] bg-gradient-to-r ${trackStyle.gradient} transition-all duration-1000 rounded-b-2xl`}
                      style={{ width: `${progressPct}%` }}
                    />
                  )}
                </button>
              );
            })}

            {filteredTracks.length === 0 && (
              <div className="col-span-full py-16 text-center text-slate-500 space-y-3">
                <Music2 className="h-10 w-10 text-slate-600 mx-auto" />
                <p className="font-bold text-slate-400">No Soundscapes found</p>
                <p className="text-xs">Try a different filter or search term</p>
              </div>
            )}
          </div>

          {/* Info footer */}
          <div className="flex items-center gap-2 px-1">
            <Sparkles className="h-3.5 w-3.5 text-purple-400" />
            <p className="text-[10px] font-semibold text-slate-500">
              Audio generated in real-time via Web Audio API · Rain Sounds, Nature Sounds, Piano Relaxation
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Music;
