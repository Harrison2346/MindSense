import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Watch, 
  Wifi, 
  WifiOff, 
  Battery, 
  Heart, 
  Moon, 
  Footprints, 
  Thermometer, 
  Play, 
  Pause, 
  RotateCcw, 
  ShieldAlert, 
  CheckCircle, 
  Sparkles, 
  TrendingUp, 
  Clock, 
  Database,
  Volume2,
  VolumeX,
  AlertTriangle,
  ArrowRight
} from 'lucide-react';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import WarningCard from '../components/ui/WarningCard';
import { analyzeStress } from '../services/stressEngine';
import { 
  saveHealthData, 
  getHealthData, 
  saveStressData, 
  getStressData 
} from '../services/storageService';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { useWellnessAlerts } from '../hooks/useWellnessAlerts';

interface HistoryRecord {
  timestamp: string;
  heartRate: number;
  steps: number;
  sleepHours: number;
  temperature: number;
  stressLevel: 'Low' | 'Medium' | 'High';
  wellnessScore: number;
}

export const Device: React.FC = () => {
  // --- STATE VARIABLES ---
  const [isRunning, setIsRunning] = useState<boolean>(true);
  const [heartRate, setHeartRate] = useState<number>(72);
  const [steps, setSteps] = useState<number>(6200);
  const [sleepHours, setSleepHours] = useState<number>(7.5);
  const [temperature, setTemperature] = useState<number>(36.6);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [lastSync, setLastSync] = useState<Date>(new Date());
  
  // Local storage for simulator history
  const [history, setHistory] = useLocalStorage<HistoryRecord[]>('mindsense_device_history', []);
  
  // State for simulated warning dismiss
  const [showWarningCard, setShowWarningCard] = useState<boolean>(false);

  // --- DERIVE COMPUTED STRESS & WELLNESS ---
  const stressResult = analyzeStress(heartRate, sleepHours, steps);
  const { stressLevel, stressScore, wellnessScore, recommendation } = stressResult;

  // --- BROWSER ALERTS HOOK ---
  const { permission: notificationPermission, requestPermission } = useWellnessAlerts(stressLevel);

  // --- SOUND EFFECTS SYNTHESIS (Web Audio API) ---
  const playBeep = (frequency: number, duration: number) => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(frequency, audioCtx.currentTime);
      gainNode.gain.setValueAtTime(0.05, audioCtx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
      
      oscillator.start();
      oscillator.stop(audioCtx.currentTime + duration);
    } catch (e) {
      console.warn('Audio Context not allowed or supported by browser', e);
    }
  };

  // --- TELEMETRY SNAPSHOT SAVE FUNCTION ---
  const saveTelemetrySnapshot = useCallback((
    hr: number,
    slp: number,
    stp: number,
    temp: number,
    level: 'Low' | 'Medium' | 'High',
    wellScore: number
  ) => {
    setIsSyncing(true);
    const now = new Date();
    setLastSync(now);

    // 1. Save to page log history
    const newRecord: HistoryRecord = {
      timestamp: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      heartRate: hr,
      steps: stp,
      sleepHours: slp,
      temperature: parseFloat(temp.toFixed(1)),
      stressLevel: level,
      wellnessScore: wellScore
    };
    setHistory(prev => {
      const updated = [newRecord, ...prev];
      return updated.slice(0, 5); // Keep last 5 records
    });

    // 2. Format smartwatch simulator structures for App-wide synchronization
    const hrResult = {
      bpm: hr,
      minBpm: 60,
      maxBpm: 120,
      trend: [],
      source: 'smartwatch' as const
    };

    const sleepResult = {
      duration: `${Math.floor(slp)}h ${Math.round((slp % 1) * 60)}m`,
      totalMinutes: Math.round(slp * 60),
      quality: Math.min(100, Math.round(slp >= 7 && slp <= 9 ? 85 + (slp - 7) * 5 : slp < 6 ? 55 + slp * 5 : 80)),
      startTime: now.toISOString(),
      endTime: now.toISOString(),
      source: 'smartwatch' as const
    };

    const stepsResult = {
      count: stp,
      goal: 10000,
      progress: Math.min(100, Math.round((stp / 10000) * 100)),
      trend: [],
      source: 'smartwatch' as const
    };

    // Retrieve previous health data to maintain continuous HR trend chart points
    const cachedHealth = getHealthData();
    const existingHrHistory = cachedHealth?.heartRateHistory ?? [];
    const currentTimeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    let updatedHrHistory = [...existingHrHistory];
    const lastRecord = updatedHrHistory[updatedHrHistory.length - 1];

    if (!lastRecord || lastRecord.time !== currentTimeStr) {
      updatedHrHistory.push({ time: currentTimeStr, bpm: hr });
      if (updatedHrHistory.length > 24) updatedHrHistory.shift();
    } else {
      updatedHrHistory[updatedHrHistory.length - 1] = { time: currentTimeStr, bpm: hr };
    }

    saveHealthData({
      latestHr: hrResult,
      latestSleep: sleepResult,
      latestSteps: stepsResult,
      heartRateHistory: updatedHrHistory,
      lastUpdated: now.toISOString()
    });

    // 3. Format Stress data for App-wide synchronization
    const cachedStress = getStressData();
    const existingWellnessHistory = cachedStress?.wellnessHistory ?? [];
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const currentDay = days[now.getDay()];

    let updatedWellnessHistory = [...existingWellnessHistory];
    const index = updatedWellnessHistory.findIndex(item => item.day === currentDay);
    if (index !== -1) {
      updatedWellnessHistory[index] = { day: currentDay, score: wellScore };
    } else {
      updatedWellnessHistory.push({ day: currentDay, score: wellScore });
      if (updatedWellnessHistory.length > 7) updatedWellnessHistory.shift();
    }

    saveStressData({
      stressScore,
      stressLevel: level,
      wellnessScore: wellScore,
      wellnessHistory: updatedWellnessHistory,
      lastUpdated: now.toISOString()
    });

    setTimeout(() => {
      setIsSyncing(false);
    }, 600);
  }, [setHistory, stressScore]);

  // --- SIMULATION INTERVAL ---
  useEffect(() => {
    if (!isRunning) return;

    const interval = setInterval(() => {
      // 1. Generate physiological fluctuations
      setHeartRate(prev => {
        const delta = Math.floor(Math.random() * 5) - 2; // -2 to +2
        const next = prev + delta;
        return Math.max(65, Math.min(120, next));
      });

      setSteps(prev => {
        const delta = Math.floor(Math.random() * 25) + 5; // +5 to +30 steps
        const next = prev + delta;
        return Math.max(1000, Math.min(12000, next));
      });

      setTemperature(prev => {
        const delta = (Math.random() * 0.4) - 0.2; // -0.2 to +0.2 °C
        const next = prev + delta;
        return Math.max(36.0, Math.min(37.5, next));
      });
    }, 5000);

    return () => clearInterval(interval);
  }, [isRunning]);

  // --- SAVE SNAPSHOT ON METRICS UPDATE ---
  // Ensure the page snapshot and app storage is written when key biometrics update
  const firstMount = useRef<boolean>(true);
  useEffect(() => {
    if (firstMount.current) {
      firstMount.current = false;
      // Perform initial snapshot save
      saveTelemetrySnapshot(heartRate, sleepHours, steps, temperature, stressLevel, wellnessScore);
      return;
    }
    
    // Throttle / Save telemetry state
    saveTelemetrySnapshot(heartRate, sleepHours, steps, temperature, stressLevel, wellnessScore);
    
    // Play subtle audio indicator on change
    if (heartRate > 100) {
      playBeep(880, 0.15); // high warning beep
    } else {
      playBeep(440, 0.05); // standard heart pulse sound
    }
  }, [heartRate, steps, sleepHours, temperature]); // eslint-disable-line react-hooks/exhaustive-deps

  // --- SYNC WARNING CARD WITH STRESS STATE ---
  useEffect(() => {
    if (stressLevel === 'High') {
      setShowWarningCard(true);
    } else {
      setShowWarningCard(false);
    }
  }, [stressLevel]);

  // --- SIMULATOR CONTROL FUNCTIONS ---
  const handleStart = () => {
    setIsRunning(true);
    playBeep(523, 0.08); // C note
  };

  const handlePause = () => {
    setIsRunning(false);
    playBeep(349, 0.1); // F note
  };

  const handleReset = () => {
    setIsRunning(false);
    setHeartRate(72);
    setSteps(6000);
    setSleepHours(7.5);
    setTemperature(36.6);
    playBeep(261, 0.2); // Low C note
  };

  const applyStressScenario = (level: 'High' | 'Medium' | 'Low') => {
    if (level === 'High') {
      setHeartRate(115);
      setSleepHours(4.2);
      setSteps(1500);
      setTemperature(37.3);
      playBeep(987, 0.3); // High B note
    } else if (level === 'Medium') {
      setHeartRate(92);
      setSleepHours(6.0);
      setSteps(4500);
      setTemperature(36.9);
      playBeep(587, 0.15); // D note
    } else {
      setHeartRate(75);
      setSleepHours(8.0);
      setSteps(8000);
      setTemperature(36.5);
      playBeep(392, 0.1); // G note
    }
  };

  const clearHistory = () => {
    setHistory([]);
    playBeep(196, 0.35); // Very low note
  };

  // --- SVG GEOMETRY FOR WELLNESS CIRCLE ---
  const WELL_R = 54;
  const WELL_C = 2 * Math.PI * WELL_R;
  const wellOff = WELL_C - (WELL_C * wellnessScore) / 100;

  // Format Helper
  const formatTime = (d: Date) => {
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  return (
    <div className="space-y-8 pb-10">
      
      {/* HEADER SECTION */}
      <div 
        className="relative overflow-hidden rounded-3xl border border-white/5 bg-gradient-to-br from-indigo-500/10 via-purple-500/5 to-transparent p-6 sm:p-8"
        style={{ animation: 'fadeIn 0.6s ease-out both' }}
      >
        {/* Glow Spheres */}
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-indigo-500/10 blur-3xl animate-pulse-slow" />
        <div className="pointer-events-none absolute -left-20 -bottom-20 h-72 w-72 rounded-full bg-purple-500/10 blur-3xl animate-pulse-slow" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-indigo-400">
              <Watch className="h-4.5 w-4.5 animate-bounce" />
              <span className="text-xs font-bold uppercase tracking-widest">Wearable Device Simulator</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
              Welcome Back,{' '}
              <span className="bg-gradient-to-r from-blue-400 via-indigo-200 to-purple-400 bg-clip-text text-transparent">
                Harini 👋
              </span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 max-w-xl">
              Configure parameters, select scenarios, and monitor how biometric telemetry flows seamlessly into the MINDSENSE Stress Prediction engine.
            </p>
          </div>

          {/* Connection Status Panel */}
          <div className="flex flex-col gap-2 self-start md:self-center">
            <div className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-emerald-500/[0.06] border border-emerald-500/20 shadow-lg min-w-[220px]">
              <div className="relative flex-shrink-0">
                <Wifi className="h-5 w-5 text-emerald-400 animate-pulse" />
                <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
              </div>
              <div className="space-y-1">
                <p className="text-xs font-bold text-slate-200">Tango TG-SW-100</p>
                <div className="flex items-center gap-1.5">
                  <span className={`h-1.5 w-1.5 rounded-full ${isRunning ? 'bg-emerald-500 animate-pulse' : 'bg-slate-500'}`} />
                  <span className="text-[10px] font-semibold text-emerald-400">
                    {isRunning ? 'Connected' : 'Telemetry Paused'}
                  </span>
                </div>
                <div className="space-y-0.5">
                  <p className="text-[9px] font-semibold text-slate-500">Owner: <span className="text-slate-300">Harini</span></p>
                  <p className="text-[9px] font-semibold text-slate-500">Source: <span className="text-slate-300">Smartwatch Simulator</span></p>
                  <p className="text-[9px] font-semibold text-slate-500">Connection: <span className="text-slate-300">Bluetooth Low Energy</span></p>
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between text-[10px] text-slate-500 px-1">
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3" /> Sync: {formatTime(lastSync)}
              </span>
              <span className={`flex items-center gap-1 font-bold ${isSyncing ? 'text-emerald-400' : 'text-slate-500'}`}>
                <Database className={`h-3 w-3 ${isSyncing ? 'text-emerald-400 animate-pulse' : 'text-indigo-400'}`} />
                {isSyncing ? 'Syncing...' : 'Live'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* WARNING CARD ALERT */}
      {showWarningCard && stressLevel === 'High' && (
        <WarningCard onDismiss={() => setShowWarningCard(false)} className="shadow-rose-500/10 border-rose-500/30" />
      )}

      {/* TWO-COLUMN GRID: Watch graphic & Wellness ring */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* LEFT COLUMN: Smartwatch Mockup */}
        <div className="lg:col-span-6 flex flex-col items-center justify-center p-6 rounded-3xl border border-white/5 bg-white/[0.02] relative overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-tr from-indigo-500/5 via-transparent to-purple-500/5 opacity-50 pointer-events-none" />
          
          <h4 className="text-xs font-bold uppercase tracking-widest text-slate-500 mb-8 flex items-center gap-1.5">
            <span>Futuristic Device View</span>
            {isRunning && <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-ping" />}
          </h4>

          {/* CUSTOM SMARTWATCH GRAPHIC DISPLAY */}
          <div className="relative w-72 h-72 flex items-center justify-center select-none">
            {/* Pulsing Outer BLE Signal Aura */}
            {isRunning && (
              <>
                <div className="absolute inset-0 rounded-full border border-indigo-500/20 scale-110 animate-ping opacity-20" style={{ animationDuration: '3s' }} />
                <div className="absolute inset-0 rounded-full border border-purple-500/20 scale-120 animate-ping opacity-10" style={{ animationDuration: '4s' }} />
              </>
            )}

            {/* Watch Bezel Outer Ring */}
            <div className="absolute w-64 h-64 rounded-full bg-gradient-to-tr from-slate-900 via-slate-800 to-indigo-950 border-[5px] border-slate-700 shadow-[0_0_40px_rgba(99,102,241,0.25)] flex items-center justify-center">
              
              {/* Inner Glowing Bezel Screen */}
              <div className="absolute w-56 h-56 rounded-full bg-health-950 border border-slate-800 flex flex-col items-center justify-between p-6 overflow-hidden relative">
                
                {/* Simulated Green Sensor Light Pulsing in Background */}
                {isRunning && (
                  <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 w-24 h-24 rounded-full bg-emerald-500/5 blur-xl animate-pulse" />
                )}
                
                {/* Watch Face Upper Row */}
                <div className="w-full flex items-center justify-between text-slate-400 z-10 pt-2">
                  <div className="flex items-center gap-0.5">
                    <Battery className="h-3.5 w-3.5 text-indigo-400" />
                    <span className="text-[9px] font-bold">84%</span>
                  </div>
                  <span className="text-[9px] font-extrabold uppercase tracking-widest text-indigo-400 flex items-center gap-1">
                    <Wifi className="h-2.5 w-2.5 animate-pulse" /> BLE
                  </span>
                </div>

                {/* Watch Face Center biometrics */}
                <div className="flex flex-col items-center justify-center z-10">
                  <div className="flex items-center gap-1.5">
                    <Heart className={`h-5 w-5 text-rose-500 ${isRunning ? 'animate-pulse' : ''}`} style={{ animationDuration: `${60 / heartRate}s` }} />
                    <span className="text-4xl font-black text-white tracking-tighter tabular-nums">
                      {heartRate}
                    </span>
                    <span className="text-[10px] font-extrabold text-rose-400 self-end mb-1">BPM</span>
                  </div>
                  <span className="text-[9px] font-extrabold uppercase tracking-wider text-slate-500 mt-0.5">
                    Pulse Telemetry
                  </span>
                </div>

                {/* Watch Face Bottom Row */}
                <div className="w-full grid grid-cols-2 text-center border-t border-white/5 pt-2.5 z-10 pb-1">
                  <div className="border-r border-white/5 flex flex-col items-center">
                    <Footprints className="h-3.5 w-3.5 text-blue-400 mb-0.5" />
                    <span className="text-[10px] font-extrabold text-slate-100 tabular-nums">
                      {steps}
                    </span>
                    <span className="text-[8px] uppercase font-bold text-slate-500">Steps</span>
                  </div>
                  <div className="flex flex-col items-center">
                    <Thermometer className="h-3.5 w-3.5 text-purple-400 mb-0.5" />
                    <span className="text-[10px] font-extrabold text-slate-100 tabular-nums">
                      {temperature.toFixed(1)}°C
                    </span>
                    <span className="text-[8px] uppercase font-bold text-slate-500">Temp</span>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Watch crown styling */}
            <div className="absolute right-0 top-1/2 -translate-y-1/2 w-3.5 h-7 rounded-r-md bg-gradient-to-b from-slate-700 via-slate-600 to-slate-800 border-r border-y border-slate-500 shadow-md z-20" />
            <div className="absolute left-0 top-1/3 -translate-y-1/2 w-1.5 h-4 rounded-l-sm bg-slate-700 border-l border-y border-slate-600 shadow-md z-20" />
          </div>

          <div className="mt-6 text-center space-y-1.5">
            <p className="text-xs font-bold text-slate-300">Tango TG-SW-100 Wearable</p>
            <p className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold">BLE Simulated • Owner: Harini</p>
          </div>
        </div>

        {/* RIGHT COLUMN: Computed AI Analytics (Wellness Ring) */}
        <div className="lg:col-span-6 flex flex-col justify-between p-6 rounded-3xl border border-white/5 bg-white/[0.02] relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 rounded-full bg-purple-500/5 blur-2xl pointer-events-none" />
          
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-xs font-bold uppercase tracking-widest text-slate-500 flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-purple-400 animate-pulse" />
              <span>AI Stress & Wellness Metrics</span>
            </h4>
            <Badge variant={stressLevel === 'High' ? 'error' : stressLevel === 'Medium' ? 'warning' : 'success'}>
              {stressLevel} Stress
            </Badge>
          </div>

          {/* SVG Ring & Dynamic Stats */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-8 py-4">
            
            {/* Double Circle SVG */}
            <div className="relative h-40 w-40 flex-shrink-0">
              <svg className="h-full w-full -rotate-90" viewBox="0 0 140 140">
                {/* Background Ring */}
                <circle cx="70" cy="70" r={WELL_R} fill="none" stroke="rgba(255,255,255,0.03)" strokeWidth="11" />
                {/* Pulsing Active Ring */}
                <circle
                  cx="70" cy="70" r={WELL_R}
                  fill="none" 
                  stroke={stressLevel === 'High' ? 'url(#errorGrad)' : stressLevel === 'Medium' ? 'url(#warnGrad)' : 'url(#successGrad)'} 
                  strokeWidth="11" 
                  strokeLinecap="round"
                  strokeDasharray={WELL_C} 
                  strokeDashoffset={wellOff}
                  style={{ 
                    transition: 'stroke-dashoffset 1s cubic-bezier(0.4, 0, 0.2, 1)', 
                    filter: stressLevel === 'High' 
                      ? 'drop-shadow(0 0 8px rgba(244,63,94,0.5))' 
                      : stressLevel === 'Medium'
                      ? 'drop-shadow(0 0 8px rgba(245,158,11,0.5))'
                      : 'drop-shadow(0 0 8px rgba(16,185,129,0.5))'
                  }}
                />
                <defs>
                  <linearGradient id="successGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#10b981" />
                    <stop offset="100%" stopColor="#34d399" />
                  </linearGradient>
                  <linearGradient id="warnGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#f59e0b" />
                    <stop offset="100%" stopColor="#fbbf24" />
                  </linearGradient>
                  <linearGradient id="errorGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#f43f5e" />
                    <stop offset="100%" stopColor="#fb7185" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-4xl font-black text-white leading-none tracking-tighter">
                  {wellnessScore}
                </span>
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-500 mt-1">/ 100</span>
              </div>
            </div>

            {/* Description & Recommendations */}
            <div className="space-y-3 text-center sm:text-left">
              <div>
                <p className="text-xs text-slate-500 uppercase tracking-widest font-semibold">Current State</p>
                <h3 className="text-xl font-extrabold text-white mt-0.5">
                  {wellnessScore >= 80 ? 'Optimal Wellness' : wellnessScore >= 60 ? 'Moderate Balance' : 'System Stress Alert'}
                </h3>
              </div>
              <div className="rounded-2xl p-4 bg-white/[0.02] border border-white/5 max-w-xs space-y-1">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-purple-400">Recommendation</p>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {recommendation || "Maintain your steady, healthy pace and schedule regular rest intervals."}
                </p>
              </div>
            </div>
          </div>

          {/* Mini Metadata Indicators */}
          <div className="grid grid-cols-3 gap-3 border-t border-white/5 pt-4 text-center mt-4">
            <div>
              <span className="text-[9px] uppercase tracking-wider font-bold text-slate-500 block">Stress Score</span>
              <span className="text-sm font-extrabold text-slate-200 block mt-0.5">{stressScore}%</span>
            </div>
            <div>
              <span className="text-[9px] uppercase tracking-wider font-bold text-slate-500 block">Pulse Range</span>
              <span className="text-sm font-extrabold text-slate-200 block mt-0.5">65-120 bpm</span>
            </div>
            <div>
              <span className="text-[9px] uppercase tracking-wider font-bold text-slate-500 block">Sync Frequency</span>
              <span className="text-sm font-extrabold text-slate-200 block mt-0.5">Every 5s</span>
            </div>
          </div>
        </div>
      </div>

      {/* 4 TELEMETRY CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Heart Rate Card */}
        <Card hoverable className="relative overflow-hidden group">
          <div className="pointer-events-none absolute -right-6 -top-6 h-16 w-16 rounded-full bg-rose-500/5 blur-xl group-hover:bg-rose-500/10 transition-all duration-300" />
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-500">Heart Rate</span>
            <div className="p-1.5 rounded-lg bg-rose-500/10 border border-rose-500/10">
              <Heart className={`h-4 w-4 text-rose-400 ${isRunning ? 'animate-pulse' : ''}`} style={{ animationDuration: `${60 / heartRate}s` }} />
            </div>
          </div>
          <div className="mt-4 flex items-baseline gap-1.5">
            <span className="text-3xl font-extrabold text-white tracking-tighter tabular-nums">
              {heartRate}
            </span>
            <span className="text-[10px] font-extrabold text-rose-400 uppercase">BPM</span>
          </div>
          {/* Visual Mini Waveform mock */}
          <div className="mt-3.5 h-6 flex items-end gap-[3px] select-none opacity-40 group-hover:opacity-75 transition-opacity duration-300">
            {[4,7,3,9,5,10,3,7,2,8,4,9,3,7,1].map((h, i) => (
              <span 
                key={i} 
                className={`flex-1 rounded-sm ${heartRate > 100 ? 'bg-rose-500' : 'bg-rose-400/80'}`} 
                style={{ 
                  height: `${h * 10}%`,
                  animation: isRunning ? `shimmer-anim 1s ease-in-out infinite` : 'none',
                  animationDelay: `${i * 0.05}s`
                }} 
              />
            ))}
          </div>
        </Card>

        {/* Steps Card */}
        <Card hoverable className="relative overflow-hidden group">
          <div className="pointer-events-none absolute -right-6 -top-6 h-16 w-16 rounded-full bg-blue-500/5 blur-xl group-hover:bg-blue-500/10 transition-all duration-300" />
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-500">Daily Steps</span>
            <div className="p-1.5 rounded-lg bg-blue-500/10 border border-blue-500/10">
              <Footprints className="h-4 w-4 text-blue-400" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline gap-1.5">
            <span className="text-3xl font-extrabold text-white tracking-tighter tabular-nums">
              {steps}
            </span>
            <span className="text-[10px] font-extrabold text-blue-400 uppercase">Steps</span>
          </div>
          {/* Progress Goal Bar */}
          <div className="mt-5 space-y-1">
            <div className="w-full h-1.5 rounded-full bg-white/5 overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full transition-all duration-500" 
                style={{ width: `${Math.min(100, (steps / 10000) * 100)}%` }} 
              />
            </div>
            <div className="flex items-center justify-between text-[8px] font-extrabold uppercase text-slate-500 tracking-wider">
              <span>Progress</span>
              <span>{Math.round((steps / 10000) * 100)}%</span>
            </div>
          </div>
        </Card>

        {/* Sleep Card */}
        <Card hoverable className="relative overflow-hidden group">
          <div className="pointer-events-none absolute -right-6 -top-6 h-16 w-16 rounded-full bg-purple-500/5 blur-xl group-hover:bg-purple-500/10 transition-all duration-300" />
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-500">Sleep Session</span>
            <div className="p-1.5 rounded-lg bg-purple-500/10 border border-purple-500/10">
              <Moon className="h-4 w-4 text-purple-400" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline gap-1.5">
            <span className="text-3xl font-extrabold text-white tracking-tighter tabular-nums">
              {sleepHours}
            </span>
            <span className="text-[10px] font-extrabold text-purple-400 uppercase">Hrs</span>
          </div>
          {/* Rating description */}
          <p className="mt-5 text-[10px] font-extrabold text-slate-400 flex items-center gap-1 border-t border-white/5 pt-2">
            <span className={`h-1.5 w-1.5 rounded-full ${sleepHours >= 7 ? 'bg-emerald-500' : sleepHours >= 5.5 ? 'bg-amber-500' : 'bg-rose-500'}`} />
            <span>
              {sleepHours >= 7 ? 'Great Sleep Quality' : sleepHours >= 5.5 ? 'Moderate Rest' : 'Restless Night'}
            </span>
          </p>
        </Card>

        {/* Body Temperature Card */}
        <Card hoverable className="relative overflow-hidden group">
          <div className="pointer-events-none absolute -right-6 -top-6 h-16 w-16 rounded-full bg-emerald-500/5 blur-xl group-hover:bg-emerald-500/10 transition-all duration-300" />
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-500">Body Temp</span>
            <div className="p-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/10">
              <Thermometer className="h-4 w-4 text-emerald-400" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline gap-1.5">
            <span className="text-3xl font-extrabold text-white tracking-tighter tabular-nums">
              {temperature.toFixed(1)}
            </span>
            <span className="text-[10px] font-extrabold text-emerald-400 uppercase">°C</span>
          </div>
          {/* Status info */}
          <p className="mt-5 text-[10px] font-extrabold text-slate-400 flex items-center gap-1 border-t border-white/5 pt-2">
            <span className={`h-1.5 w-1.5 rounded-full ${temperature < 37.2 ? 'bg-emerald-500' : 'bg-rose-500 animate-pulse'}`} />
            <span>
              {temperature < 37.2 ? 'Normal Body Temp' : 'Slightly Elevated'}
            </span>
          </p>
        </Card>
      </div>

      {/* SIMULATOR CONTROLS */}
      <Card className="p-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-48 h-48 rounded-full bg-indigo-500/5 blur-3xl pointer-events-none" />
        
        <h4 className="text-sm font-extrabold text-white mb-4 flex items-center gap-2">
          <Sparkles className="h-4.5 w-4.5 text-purple-400" />
          <span>Biometric Simulation Engine Controls</span>
        </h4>
        
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          
          {/* Column 1: Core engine switches */}
          <div className="md:col-span-5 flex flex-wrap gap-3">
            {isRunning ? (
              <Button 
                variant="danger" 
                onClick={handlePause}
                className="gap-2 font-bold px-5 py-3 rounded-2xl flex-1 shadow-lg shadow-rose-500/5"
              >
                <Pause className="h-4 w-4" />
                <span>Pause Telemetry</span>
              </Button>
            ) : (
              <Button 
                variant="gradient" 
                onClick={handleStart}
                className="gap-2 font-bold px-5 py-3 rounded-2xl flex-1"
              >
                <Play className="h-4 w-4" />
                <span>Start Telemetry</span>
              </Button>
            )}

            <Button 
              variant="secondary" 
              onClick={handleReset}
              className="gap-2 font-bold px-5 py-3 rounded-2xl flex-1 border-white/5 hover:bg-white/10"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Reset Defaults</span>
            </Button>
          </div>

          {/* Column 2: Presets */}
          <div className="md:col-span-7 border-t border-white/5 md:border-t-0 md:border-l md:border-white/5 md:pl-6 pt-4 md:pt-0">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-500 block mb-2.5">
              Simulate Stress Scenarios
            </span>
            <div className="flex flex-wrap gap-2.5">
              <button
                onClick={() => applyStressScenario('Low')}
                className="flex-1 min-w-[120px] rounded-xl px-4 py-2.5 text-xs font-bold transition-all duration-300 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 hover:border-emerald-500/30 text-emerald-400 hover:shadow-[0_0_15px_rgba(16,185,129,0.15)] flex items-center justify-between"
              >
                <span>Low Stress</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => applyStressScenario('Medium')}
                className="flex-1 min-w-[120px] rounded-xl px-4 py-2.5 text-xs font-bold transition-all duration-300 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/20 hover:border-amber-500/30 text-amber-400 hover:shadow-[0_0_15px_rgba(245,158,11,0.15)] flex items-center justify-between"
              >
                <span>Medium Stress</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => applyStressScenario('High')}
                className="flex-1 min-w-[120px] rounded-xl px-4 py-2.5 text-xs font-bold transition-all duration-300 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 hover:border-rose-500/30 text-rose-400 hover:shadow-[0_0_15px_rgba(244,63,94,0.15)] flex items-center justify-between animate-pulse"
              >
                <span>High Stress</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </Card>

      {/* TELEMETRY HISTORY TABLE */}
      <Card className="p-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 rounded-full bg-indigo-500/5 blur-2xl pointer-events-none" />
        
        <div className="flex items-center justify-between mb-6">
          <div className="space-y-1">
            <h4 className="text-sm font-extrabold text-white flex items-center gap-2">
              <Database className="h-4.5 w-4.5 text-indigo-400" />
              <span>Recent Telemetry Synchronization History</span>
            </h4>
            <p className="text-xs text-slate-500">View real-time telemetry snapshots synchronized with MINDSENSE LocalStorage.</p>
          </div>
          
          {history.length > 0 && (
            <button
              onClick={clearHistory}
              className="text-[10px] font-bold text-rose-400/80 hover:text-rose-400 px-3 py-1.5 rounded-lg border border-rose-500/10 bg-rose-500/5 transition-all duration-200"
            >
              Clear Log
            </button>
          )}
        </div>

        {history.length === 0 ? (
          <div className="py-12 border border-dashed border-white/5 rounded-2xl flex flex-col items-center justify-center text-center space-y-2.5 bg-white/[0.01]">
            <Database className="h-10 w-10 text-slate-600 animate-pulse" />
            <div>
              <p className="text-xs font-bold text-slate-300">No telemetry logged yet</p>
              <p className="text-[10px] text-slate-500">Start the simulation engine or change values to write telemetry logs.</p>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-white/5 bg-white/[0.01]">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/5 bg-white/[0.01] text-[10px] font-bold uppercase tracking-widest text-slate-500">
                  <th className="px-5 py-3.5">Time</th>
                  <th className="px-5 py-3.5">Heart Rate</th>
                  <th className="px-5 py-3.5">Steps</th>
                  <th className="px-5 py-3.5">Sleep</th>
                  <th className="px-5 py-3.5">Temperature</th>
                  <th className="px-5 py-3.5">Stress Level</th>
                  <th className="px-5 py-3.5 text-right">Wellness Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-xs text-slate-300">
                {history.map((record, index) => (
                  <tr key={index} className="hover:bg-white/[0.02] transition-colors duration-200">
                    <td className="px-5 py-3.5 font-semibold text-slate-400 tabular-nums">
                      {record.timestamp}
                    </td>
                    <td className="px-5 py-3.5 font-extrabold text-white tabular-nums">
                      {record.heartRate} bpm
                    </td>
                    <td className="px-5 py-3.5 tabular-nums">
                      {record.steps.toLocaleString()}
                    </td>
                    <td className="px-5 py-3.5 tabular-nums">
                      {record.sleepHours} hrs
                    </td>
                    <td className="px-5 py-3.5 tabular-nums">
                      {record.temperature.toFixed(1)}°C
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge variant={record.stressLevel === 'High' ? 'error' : record.stressLevel === 'Medium' ? 'warning' : 'success'}>
                        {record.stressLevel}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-right font-black text-white tabular-nums">
                      {record.wellnessScore} / 100
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
};

export default Device;
