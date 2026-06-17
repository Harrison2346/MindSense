import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Heart,
  Moon,
  Footprints,
  Brain,
  Music2,
  MessageSquareText,
  Wind,
  TrendingUp,
  Activity,
  Sparkles,
  ChevronRight,
  Zap,
  Award,
  Target,
  RefreshCw,
  ShieldCheck,
  ShieldAlert,
  Clock,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import WarningCard from '../components/ui/WarningCard';
import AlertModal from '../components/ui/AlertModal';
import { useHealthData } from '../hooks/useHealthData';
import { useWellnessAlerts } from '../hooks/useWellnessAlerts';
import { analyzeStress } from '../services/stressEngine';
import { getStressData, saveStressData, getHealthData } from '../services/storageService';

/* ─────────────────────────────────────────────
   STATIC SEED DATA  (charts / wellness trend)
───────────────────────────────────────────── */
const DEFAULT_WELLNESS_TREND = [
  { day: 'Mon', score: 72 },
  { day: 'Tue', score: 68 },
  { day: 'Wed', score: 75 },
  { day: 'Thu', score: 80 },
  { day: 'Fri', score: 65 },
  { day: 'Sat', score: 85 },
  { day: 'Sun', score: 88 },
];

/* ─────────────────────────────────────────────
   HELPERS
───────────────────────────────────────────── */
function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

function formatDate(): string {
  return new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

function formatTime(d: Date): string {
  return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

function getStressColor(score: number, level?: 'Low' | 'Medium' | 'High') {
  const finalLevel = level || (score <= 30 ? 'Low' : score <= 60 ? 'Medium' : 'High');
  if (finalLevel === 'Low')
    return { stroke: '#10b981', shadow: 'rgba(16,185,129,0.5)', textColor: 'text-emerald-400', badgeVariant: 'success' as const, label: 'Low Stress' };
  if (finalLevel === 'Medium')
    return { stroke: '#f59e0b', shadow: 'rgba(245,158,11,0.5)', textColor: 'text-amber-400', badgeVariant: 'warning' as const, label: 'Medium Stress' };
  return { stroke: '#f43f5e', shadow: 'rgba(244,63,94,0.5)', textColor: 'text-rose-400', badgeVariant: 'error' as const, label: 'High Stress' };
}

/* ─────────────────────────────────────────────
   SKELETON LOADER
───────────────────────────────────────────── */
const Skeleton: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`shimmer-skeleton rounded-lg ${className}`} />
);

/* ─────────────────────────────────────────────
   STAT CARD  (with loading state)
───────────────────────────────────────────── */
interface StatCardProps {
  title: string;
  value: string;
  sub: string;
  icon: React.FC<{ className?: string }>;
  iconBg: string;
  iconColor: string;
  accentBar?: number;
  accentColor: string;
  badge?: string;
  badgeVariant?: 'success' | 'warning' | 'error' | 'info' | 'purple' | 'neutral';
  source?: 'healthconnect' | 'demo';
  pulse?: boolean;
  loading?: boolean;
  delay?: number;
}

const StatCard: React.FC<StatCardProps> = ({
  title, value, sub, icon: Icon, iconBg, iconColor,
  accentBar, accentColor, badge, badgeVariant = 'neutral',
  source, pulse = false, loading = false, delay = 0,
}) => (
  <div
    className="group relative overflow-hidden rounded-2xl border border-white/5 bg-white/[0.03] p-5 transition-all duration-500 hover:-translate-y-1.5 hover:border-white/10 hover:shadow-2xl"
    style={{ animationDelay: `${delay}ms`, animation: 'slideUp 0.6s cubic-bezier(0.16,1,0.3,1) both' }}
  >
    {/* Hover glow */}
    <div className={`pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full blur-3xl opacity-0 transition-opacity duration-500 group-hover:opacity-100 ${iconBg}`} />

    {loading ? (
      /* ── Skeleton state ── */
      <div className="relative z-10 space-y-3">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-3 w-40" />
        <Skeleton className="mt-4 h-1.5 w-full" />
      </div>
    ) : (
      <>
        <div className="relative z-10 flex items-start justify-between gap-3">
          <div className="space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-widest text-slate-500">{title}</p>
            <h3 className="text-2xl font-extrabold tracking-tight text-white">{value}</h3>
            <p className="text-xs text-slate-400">{sub}</p>
          </div>
          <div className={`flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl border border-white/5 bg-white/5 transition-all duration-300 group-hover:border-white/10 group-hover:bg-white/10 ${pulse ? 'animate-pulse' : ''}`}>
            <Icon className={`h-5 w-5 ${iconColor}`} />
          </div>
        </div>

        {accentBar !== undefined && (
          <div className="relative z-10 mt-4">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/5">
              <div className={`h-full rounded-full transition-all duration-1000 ${accentColor}`} style={{ width: `${Math.min(accentBar, 100)}%` }} />
            </div>
            <p className="mt-1.5 text-[10px] font-semibold text-slate-500">{accentBar.toFixed(0)}% of daily goal</p>
          </div>
        )}

        {badge && (
          <div className="relative z-10 mt-4 flex items-center justify-between border-t border-white/5 pt-3">
            <Badge variant={badgeVariant}>{badge}</Badge>
          </div>
        )}
      </>
    )}
  </div>
);

/* ─────────────────────────────────────────────
   CUSTOM CHART TOOLTIP
───────────────────────────────────────────── */
const ChartTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-white/10 bg-slate-950/90 px-3 py-2 backdrop-blur-md">
      <p className="text-[10px] font-bold text-slate-400">{label}</p>
      {payload.map((p: any, i: number) => (
        <p key={i} className="text-sm font-bold" style={{ color: p.color }}>
          {p.name}: {p.value}
          {p.name === 'BPM' ? ' BPM' : ''}
          {p.name === 'Score' ? '/100' : ''}
          {p.name === 'Steps' ? ' steps' : ''}
        </p>
      ))}
    </div>
  );
};

/* ─────────────────────────────────────────────
   PERMISSION / AVAILABILITY BANNER
───────────────────────────────────────────── */
// PermissionBanner removed — app runs fully via Smartwatch Simulator

/* ─────────────────────────────────────────────
   MAIN DASHBOARD
───────────────────────────────────────────── */
export const Dashboard: React.FC = () => {
  const navigate = useNavigate();

  // ── Simulator states ──────────────────────────────────────────────────────
  const [simulatedHr, setSimulatedHr] = useState<number | null>(null);
  const [simulatedSleep, setSimulatedSleep] = useState<number | null>(null);

  // ── Alert visibility states ──────────────────────────────────────────────
  const [showModal, setShowModal] = useState(false);
  const [showWarningCard, setShowWarningCard] = useState(false);
  const prevStressLevelRef = React.useRef<'Low' | 'Medium' | 'High'>('Low');

  // ── Health Connect data ──────────────────────────────────────────────────
  const health = useHealthData(30_000); // refresh every 30 s

  // ── Persisted Trend States ───────────────────────────────────────────────
  const [wellnessTrendHistory, setWellnessTrendHistory] = useState<{ day: string; score: number }[]>(() => {
    const saved = getStressData();
    return saved?.wellnessHistory && saved.wellnessHistory.length > 0
      ? saved.wellnessHistory
      : DEFAULT_WELLNESS_TREND;
  });

  const [hrTrendHistory, setHrTrendHistory] = useState<{ time: string; bpm: number }[]>(() => {
    const saved = getHealthData();
    return saved?.heartRateHistory && saved.heartRateHistory.length > 0
      ? saved.heartRateHistory
      : [
          { time: '00:00', bpm: 58 }, { time: '02:00', bpm: 55 },
          { time: '04:00', bpm: 53 }, { time: '06:00', bpm: 62 },
          { time: '08:00', bpm: 74 }, { time: '10:00', bpm: 82 },
          { time: '12:00', bpm: 88 }, { time: '14:00', bpm: 98 },
          { time: '16:00', bpm: 79 }, { time: '18:00', bpm: 71 },
          { time: '20:00', bpm: 66 }, { time: '22:00', bpm: 62 },
        ];
  });

  const hrData    = health.heartRate.data;
  const sleepData = health.sleep.data;
  const stepsData = health.steps.data;

  // Compute stress analysis dynamically using the stressEngine
  const currentHeartRate = simulatedHr !== null ? simulatedHr : (hrData ? hrData.bpm : 70);
  const currentSleepHours = simulatedSleep !== null ? simulatedSleep : (sleepData ? (sleepData.totalMinutes / 60) : 7.5);
  const currentSteps = stepsData ? stepsData.count : 0;

  const stressAnalysis = analyzeStress(currentHeartRate, currentSleepHours, currentSteps);
  const stressScore = stressAnalysis.stressScore;
  const stressLevel = stressAnalysis.stressLevel;
  const stressRecommendation = stressAnalysis.recommendation;
  const wellnessScore = stressAnalysis.wellnessScore;

  const stress = getStressColor(stressScore, stressLevel);

  // Initialize the browser alerts hook
  const { permission: notificationPermission, requestPermission, triggerManualAlert } = useWellnessAlerts(stressLevel);

  // Monitor stressLevel changes to trigger/reset alerts
  useEffect(() => {
    const prevStress = prevStressLevelRef.current;
    if (stressLevel === 'High' && prevStress !== 'High') {
      setShowModal(true);
      setShowWarningCard(true);
    } else if (stressLevel !== 'High') {
      setShowModal(false);
      setShowWarningCard(false);
    }
    prevStressLevelRef.current = stressLevel;
  }, [stressLevel]);

  // Sync heart rate history from useHealthData cache when it changes
  useEffect(() => {
    const saved = getHealthData();
    if (saved?.heartRateHistory && saved.heartRateHistory.length > 0) {
      setHrTrendHistory(saved.heartRateHistory);
    }
  }, [health.heartRate.data]);

  // Update wellness trend score day-by-day and save to localStorage
  useEffect(() => {
    if (health.initialising || !wellnessScore) return;

    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const currentDay = days[new Date().getDay()];

    setWellnessTrendHistory(prev => {
      let updated = [...prev];
      const index = updated.findIndex(item => item.day === currentDay);
      if (index !== -1) {
        updated[index] = { ...updated[index], score: wellnessScore };
      } else {
        updated.push({ day: currentDay, score: wellnessScore });
        if (updated.length > 7) updated.shift();
      }

      // Save stress data to LocalStorage
      saveStressData({
        stressScore,
        stressLevel,
        wellnessScore,
        wellnessHistory: updated,
        lastUpdated: new Date().toISOString()
      });

      return updated;
    });
  }, [wellnessScore, stressScore, stressLevel, health.initialising]);

  // ── Animated wellness counter ────────────────────────────────────────────
  const [displayWellness, setDisplayWellness] = useState(0);

  useEffect(() => {
    if (!wellnessScore) return;
    let current = displayWellness;
    const target = wellnessScore;
    const step = Math.max(1, Math.ceil(Math.abs(target - current) / 30));
    const timer = setInterval(() => {
      current = current < target
        ? Math.min(current + step, target)
        : Math.max(current - step, target);
      setDisplayWellness(current);
      if (current === target) clearInterval(timer);
    }, 20);
    return () => clearInterval(timer);
  }, [wellnessScore]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── SVG ring geometry ────────────────────────────────────────────────────
  const STRESS_R   = 70;
  const STRESS_C   = 2 * Math.PI * STRESS_R;
  const stressOff  = STRESS_C - (STRESS_C * stressScore) / 100;

  const WELL_R    = 54;
  const WELL_C    = 2 * Math.PI * WELL_R;
  const wellOff   = WELL_C - (WELL_C * displayWellness) / 100;

  // ── Heart rate chart data: prefer real data, fallback to static seed ─────
  const hrTrendData = hrData?.trend?.length
    ? hrData.trend
    : [
        { time: '00:00', bpm: 58 }, { time: '02:00', bpm: 55 },
        { time: '04:00', bpm: 53 }, { time: '06:00', bpm: 62 },
        { time: '08:00', bpm: 74 }, { time: '10:00', bpm: 82 },
        { time: '12:00', bpm: 88 }, { time: '14:00', bpm: 98 },
        { time: '16:00', bpm: 79 }, { time: '18:00', bpm: 71 },
        { time: '20:00', bpm: 66 }, { time: '22:00', bpm: 62 },
      ];

  // ── Steps trend (last 12 h for chart legibility) ─────────────────────────
  const stepsTrendData = stepsData?.trend?.slice(6, 24) ?? [];

  const isInitialLoad = health.initialising;

  return (
    <div className="space-y-8">

      {/* ── WELLNESS ALERTS SIMULATOR & NOTIFICATION CENTER ──────── */}
      {!isInitialLoad && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 rounded-2xl border border-white/5 bg-white/[0.02] p-5 shadow-lg">
          {/* Left Side: Browser Notification Controls */}
          <div className="flex flex-col justify-between space-y-3">
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-slate-400">
                <span className="h-2 w-2 rounded-full bg-indigo-500 animate-pulse" />
                <h5 className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Wellness Alert Manager</h5>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">Manage browser push notifications for real-time stress alerts.</p>
            </div>
            <div className="flex items-center gap-3">
              {notificationPermission === 'default' && (
                <Button
                  variant="gradient"
                  size="sm"
                  onClick={requestPermission}
                  className="text-xs font-semibold py-1.5 px-3"
                >
                  Enable Browser Alerts
                </Button>
              )}
              {notificationPermission === 'granted' && (
                <Badge variant="success" className="py-1 px-3">
                  🔔 Browser Alerts Active
                </Badge>
              )}
              {notificationPermission === 'denied' && (
                <Badge variant="error" className="py-1 px-3">
                  🔕 Browser Alerts Blocked
                </Badge>
              )}
              {notificationPermission === 'unsupported' && (
                <Badge variant="neutral" className="py-1 px-3">
                  ⚠️ Notifications Unsupported
                </Badge>
              )}
              <Button
                variant="secondary"
                size="sm"
                onClick={triggerManualAlert}
                className="text-xs font-semibold py-1.5 px-3 border-white/5"
              >
                Test Notification
              </Button>
            </div>
          </div>

          {/* Right Side: Biometric Stress Simulator */}
          <div className="flex flex-col justify-between space-y-3 border-t border-white/5 md:border-t-0 md:border-l md:border-white/5 md:pl-6 pt-3 md:pt-0">
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-slate-400">
                <span className="h-2 w-2 rounded-full bg-purple-500 animate-pulse" />
                <h5 className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Tango TG-SW-100 Simulator</h5>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">Simulate physiological states to test the alert triggers.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => {
                  setSimulatedHr(70);
                  setSimulatedSleep(8);
                }}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-all duration-200 ${
                  simulatedHr === 70
                    ? 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-400'
                    : 'bg-white/5 border border-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                Low Stress (70 BPM)
              </button>
              <button
                onClick={() => {
                  setSimulatedHr(90);
                  setSimulatedSleep(8);
                }}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-all duration-200 ${
                  simulatedHr === 90
                    ? 'bg-amber-500/20 border border-amber-500/40 text-amber-400'
                    : 'bg-white/5 border border-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                Medium Stress (90 BPM)
              </button>
              <button
                onClick={() => {
                  setSimulatedHr(105);
                  setSimulatedSleep(4);
                }}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-all duration-200 ${
                  simulatedHr === 105
                    ? 'bg-rose-500/20 border border-rose-500/40 text-rose-400 animate-pulse'
                    : 'bg-white/5 border border-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                High Stress (105 BPM)
              </button>
              {simulatedHr !== null && (
                <button
                  onClick={() => {
                    setSimulatedHr(null);
                    setSimulatedSleep(null);
                  }}
                  className="rounded-xl bg-white/10 border border-white/10 hover:bg-white/15 px-3 py-1.5 text-xs font-bold text-slate-300 transition-all duration-200"
                >
                  Reset
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── WARNING CARD (HIGH STRESS ALERT) ──────── */}
      {showWarningCard && stressLevel === 'High' && (
        <WarningCard onDismiss={() => setShowWarningCard(false)} />
      )}

      {/* ── TOP HEADER ─────────────────────────────── */}
      <div
        className="relative overflow-hidden rounded-3xl border border-white/5 bg-gradient-to-br from-indigo-500/10 via-purple-500/5 to-transparent p-7"
        style={{ animation: 'fadeIn 0.6s ease-out both' }}
      >
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-indigo-500/10 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 left-1/2 h-32 w-64 -translate-x-1/2 rounded-full bg-purple-500/5 blur-2xl" />

        <div className="relative z-10 flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          {/* Left: Greeting + status badges */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-purple-400" />
              <span className="text-xs font-bold uppercase tracking-widest text-purple-400">AI Wellness Dashboard</span>
            </div>
            <h2 className="text-3xl font-extrabold tracking-tight text-white">
              {getGreeting()},{' '}
              <span className="bg-gradient-to-r from-blue-400 via-indigo-300 to-purple-400 bg-clip-text text-transparent">Harini 👋</span>
            </h2>
            <p className="text-sm text-slate-400">{formatDate()}</p>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              {/* Device status badge */}
              {isInitialLoad ? (
                <Skeleton className="h-5 w-28" />
              ) : (
                <Badge variant="success">
                  <ShieldCheck className="h-3 w-3" /> Tango TG-SW-100 Connected
                </Badge>
              )}

              <Badge variant="purple">
                <Zap className="h-3 w-3" /> AI Analysis Active
              </Badge>

              {/* Last refreshed */}
              {health.lastRefreshed && (
                <span className="flex items-center gap-1 text-[10px] font-semibold text-slate-500">
                  <Clock className="h-3 w-3" />
                  Updated {formatTime(health.lastRefreshed)}
                </span>
              )}
            </div>
          </div>

          {/* Right: Wellness score ring + manual refresh */}
          <div className="flex flex-col items-center gap-3">
            <div className="relative h-36 w-36">
              <svg className="h-full w-full -rotate-90" viewBox="0 0 140 140">
                <circle cx="70" cy="70" r={WELL_R} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="10" />
                <circle
                  cx="70" cy="70" r={WELL_R}
                  fill="none" stroke="url(#wellGrad)" strokeWidth="10" strokeLinecap="round"
                  strokeDasharray={WELL_C} strokeDashoffset={wellOff}
                  style={{ transition: 'stroke-dashoffset 1.5s cubic-bezier(0.4,0,0.2,1)', filter: 'drop-shadow(0 0 8px rgba(99,102,241,0.6))' }}
                />
                <defs>
                  <linearGradient id="wellGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#6366f1" />
                    <stop offset="100%" stopColor="#a855f7" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                {isInitialLoad ? (
                  <Skeleton className="h-10 w-16 rounded-xl" />
                ) : (
                  <>
                    <Award className="h-5 w-5 text-indigo-400 mb-0.5" />
                    <span className="text-3xl font-black text-white leading-none">{displayWellness}</span>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">/ 100</span>
                  </>
                )}
              </div>
            </div>

            <div className="text-center space-y-2">
              <p className="text-xs font-extrabold text-white">Wellness Score</p>
              <p className="text-[10px] text-slate-500">
                {displayWellness >= 80 ? '🌟 Excellent Recovery' : displayWellness >= 60 ? '✅ Good Balance' : displayWellness > 0 ? '⚠️ Needs Attention' : '...'}
              </p>
              {/* Manual refresh button */}
              <button
                onClick={health.refresh}
                disabled={isInitialLoad}
                title="Refresh health data"
                className="mx-auto flex items-center gap-1.5 rounded-xl border border-white/5 bg-white/5 px-3 py-1.5 text-[10px] font-bold text-slate-400 transition-all duration-300 hover:border-purple-500/30 hover:bg-purple-500/10 hover:text-purple-300 disabled:opacity-40"
              >
                <RefreshCw className={`h-3 w-3 ${isInitialLoad ? 'animate-spin' : ''}`} />
                {isInitialLoad ? 'Loading…' : 'Refresh'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── HEALTH STAT CARDS ──────────────────────── */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {/* Heart Rate */}
        <StatCard
          title="Heart Rate"
          value={hrData ? `${hrData.bpm} BPM` : '-- BPM'}
          sub={hrData ? `Min ${hrData.minBpm} · Max ${hrData.maxBpm} BPM` : 'Loading…'}
          icon={Heart}
          iconBg="bg-rose-500/20"
          iconColor="text-rose-400"
          accentColor="bg-gradient-to-r from-rose-400 to-pink-500"
          accentBar={hrData ? ((hrData.bpm - 40) / 80) * 100 : undefined}
          badge={hrData ? (hrData.bpm < 100 ? 'Within Normal Range' : '⚠️ Elevated') : undefined}
          badgeVariant={hrData && hrData.bpm < 100 ? 'success' : 'warning'}
          source={hrData?.source}
          pulse
          loading={health.heartRate.loading && !hrData}
          delay={0}
        />

        {/* Sleep */}
        <StatCard
          title="Sleep"
          value={sleepData ? sleepData.duration : '--h --m'}
          sub={sleepData ? `Sleep quality: ${sleepData.quality}/100` : 'Loading…'}
          icon={Moon}
          iconBg="bg-blue-500/20"
          iconColor="text-blue-400"
          accentColor="bg-gradient-to-r from-blue-400 to-indigo-500"
          accentBar={sleepData?.quality}
          badge={sleepData ? (sleepData.quality >= 80 ? 'Deep REM Detected' : sleepData.quality >= 60 ? 'Light Sleep' : 'Poor Sleep') : undefined}
          badgeVariant={sleepData ? (sleepData.quality >= 80 ? 'info' : sleepData.quality >= 60 ? 'warning' : 'error') : 'neutral'}
          source={sleepData?.source}
          loading={health.sleep.loading && !sleepData}
          delay={80}
        />

        {/* Steps */}
        <StatCard
          title="Daily Steps"
          value={stepsData ? stepsData.count.toLocaleString() : '--'}
          sub={stepsData ? `Goal: ${stepsData.goal.toLocaleString()} steps` : 'Loading…'}
          icon={Footprints}
          iconBg="bg-emerald-500/20"
          iconColor="text-emerald-400"
          accentColor="bg-gradient-to-r from-emerald-400 to-teal-500"
          accentBar={stepsData?.progress}
          badge={stepsData ? (stepsData.progress >= 100 ? '🎉 Goal Achieved!' : `${stepsData.progress}% complete`) : undefined}
          badgeVariant={stepsData && stepsData.progress >= 100 ? 'success' : 'neutral'}
          source={stepsData?.source}
          loading={health.steps.loading && !stepsData}
          delay={160}
        />

        {/* Stress (derived) */}
        <StatCard
          title="Stress Level"
          value={`${stressScore}%`}
          sub={`Status: ${stressLevel}`}
          icon={Brain}
          iconBg={stressScore <= 30 ? 'bg-emerald-500/20' : stressScore <= 60 ? 'bg-amber-500/20' : 'bg-rose-500/20'}
          iconColor={stress.textColor}
          accentColor={stressScore <= 30 ? 'bg-gradient-to-r from-emerald-400 to-teal-400' : stressScore <= 60 ? 'bg-gradient-to-r from-amber-400 to-orange-400' : 'bg-gradient-to-r from-rose-400 to-red-500'}
          accentBar={stressScore}
          badge={stress.label}
          badgeVariant={stress.badgeVariant}
          loading={isInitialLoad}
          delay={240}
        />
      </div>

      {/* ── STRESS INDICATOR + HEART RATE CHART ROW ─ */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">

        {/* STRESS CIRCULAR METER */}
        <Card className="flex flex-col items-center justify-between gap-6 p-6" hoverable={false}>
          <div className="w-full space-y-1">
            <h4 className="flex items-center gap-2 text-base font-bold text-white">
              <Activity className="h-4.5 w-4.5 text-indigo-400" />
              Stress Indicator
            </h4>
            <p className="text-xs text-slate-500">Live biometric stress assessment</p>
          </div>

          <div className="relative flex h-52 w-52 items-center justify-center">
            <div
              className="pointer-events-none absolute inset-4 rounded-full blur-2xl opacity-30 transition-colors duration-1000"
              style={{ backgroundColor: stress.stroke }}
            />
            <svg className="h-full w-full -rotate-90" viewBox="0 0 160 160">
              <circle cx="80" cy="80" r={STRESS_R} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="12" />
              <circle
                cx="80" cy="80" r={STRESS_R}
                fill="none" stroke={stress.stroke} strokeWidth="12" strokeLinecap="round"
                strokeDasharray={STRESS_C} strokeDashoffset={stressOff}
                style={{ transition: 'stroke-dashoffset 1s ease, stroke 0.6s ease', filter: `drop-shadow(0 0 10px ${stress.shadow})` }}
              />
              {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((angle, i) => (
                <line key={i} x1="80" y1="12" x2="80" y2="18" stroke="rgba(255,255,255,0.08)" strokeWidth="2" transform={`rotate(${angle} 80 80)`} />
              ))}
            </svg>

            {isInitialLoad ? (
              <div className="absolute flex flex-col items-center gap-2">
                <Skeleton className="h-10 w-16 rounded-xl" />
                <Skeleton className="h-4 w-20" />
              </div>
            ) : (
              <div className="absolute flex flex-col items-center justify-center text-center">
                <span className={`text-4xl font-black ${stress.textColor}`}>{stressScore}%</span>
                <span className="mt-1 text-xs font-bold uppercase tracking-wider text-slate-400">Stress</span>
                <Badge variant={stress.badgeVariant} className="mt-2">{stress.label}</Badge>
              </div>
            )}
          </div>

          <div className="grid w-full grid-cols-3 divide-x divide-white/5 rounded-xl border border-white/5 bg-white/[0.03]">
            {[
              { label: 'Low', range: '0–30%', color: 'bg-emerald-500' },
              { label: 'Medium', range: '31–60%', color: 'bg-amber-500' },
              { label: 'High', range: '61–100%', color: 'bg-rose-500' },
            ].map((item) => (
              <div key={item.label} className="flex flex-col items-center gap-1 py-3 px-2">
                <span className={`h-2 w-6 rounded-full ${item.color}`} />
                <span className="text-[10px] font-bold text-slate-300">{item.label}</span>
                <span className="text-[9px] text-slate-500">{item.range}</span>
              </div>
            ))}
          </div>

          {/* stress recommendation banner */}
          {!isInitialLoad && (
            <div className="w-full mt-2 rounded-xl border border-indigo-500/10 bg-indigo-500/5 p-3 text-center">
              <p className="text-[9px] font-bold uppercase tracking-widest text-indigo-400 mb-1">Recommendation</p>
              <p className="text-xs font-semibold text-slate-200 leading-relaxed">{stressRecommendation}</p>
            </div>
          )}
        </Card>

        {/* HEART RATE TREND CHART */}
        <Card className="p-6 xl:col-span-2" hoverable={false}>
          <div className="mb-5 flex items-start justify-between gap-4">
            <div className="space-y-0.5">
              <h4 className="flex items-center gap-2 text-base font-bold text-white">
                <Heart className="h-4 w-4 text-rose-400" />
                Heart Rate Trend
              </h4>
              <p className="text-xs text-slate-500">
                24-hour beats-per-minute history · Tango TG-SW-100
              </p>
            </div>
            <Badge variant="info">Today</Badge>
          </div>

          {health.heartRate.loading && !hrData ? (
            <div className="flex h-52 items-center justify-center">
              <div className="flex flex-col items-center gap-3 text-slate-500">
                <RefreshCw className="h-8 w-8 animate-spin" />
                <p className="text-sm font-semibold">Loading heart rate data…</p>
              </div>
            </div>
          ) : (
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={hrTrendHistory} margin={{ top: 4, right: 4, left: -28, bottom: 0 }}>
                  <defs>
                    <linearGradient id="hrGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.45} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" />
                  <XAxis dataKey="time" tick={{ fontSize: 9, fill: '#64748b' }} tickLine={false} axisLine={false} />
                  <YAxis domain={[45, 110]} tick={{ fontSize: 9, fill: '#64748b' }} tickLine={false} axisLine={false} />
                  <Tooltip content={<ChartTooltip />} />
                  {hrData && <ReferenceLine y={hrData.bpm} stroke="#6366f1" strokeDasharray="4 4" strokeOpacity={0.4} />}
                  <Area type="monotone" dataKey="bpm" name="BPM" stroke="#6366f1" strokeWidth={2.5} fill="url(#hrGrad)" dot={false} activeDot={{ r: 4, fill: '#6366f1', strokeWidth: 0 }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}

          <div className="mt-4 grid grid-cols-3 divide-x divide-white/5 border-t border-white/5 pt-4">
            {[
              { label: 'Min BPM', val: hrData ? `${hrData.minBpm}` : '--' },
              { label: 'Current', val: hrData ? `${hrData.bpm}` : '--' },
              { label: 'Max BPM', val: hrData ? `${hrData.maxBpm}` : '--' },
            ].map((s) => (
              <div key={s.label} className="flex flex-col items-center gap-0.5 px-2">
                {health.heartRate.loading && !hrData ? (
                  <Skeleton className="h-5 w-10" />
                ) : (
                  <span className="text-base font-extrabold text-white">{s.val}</span>
                )}
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">{s.label}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* ── STEPS TREND CHART ──────────────────────── */}
      {stepsTrendData.length > 0 && (
        <Card className="p-6" hoverable={false}>
          <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-0.5">
              <h4 className="flex items-center gap-2 text-base font-bold text-white">
                <Footprints className="h-4.5 w-4.5 text-emerald-400" />
                Hourly Step Activity
              </h4>
              <p className="text-xs text-slate-500">
                Today's step distribution by hour · Tango TG-SW-100
              </p>
            </div>
            {stepsData && (
              <div className="flex items-center gap-3">
                <Badge variant={stepsData.progress >= 100 ? 'success' : 'neutral'}>
                  {stepsData.count.toLocaleString()} / {stepsData.goal.toLocaleString()} steps
                </Badge>
              </div>
            )}
          </div>

          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stepsTrendData} margin={{ top: 4, right: 4, left: -28, bottom: 0 }}>
                <defs>
                  <linearGradient id="stepsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.9} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.3} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" />
                <XAxis dataKey="hour" tick={{ fontSize: 9, fill: '#64748b' }} tickLine={false} axisLine={false} interval={2} />
                <YAxis tick={{ fontSize: 9, fill: '#64748b' }} tickLine={false} axisLine={false} />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="steps" name="Steps" fill="url(#stepsGrad)" radius={[4, 4, 0, 0]} maxBarSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}

      {/* ── WEEKLY WELLNESS TREND ─────────────────── */}
      <Card className="p-6" hoverable={false}>
        <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-0.5">
            <h4 className="flex items-center gap-2 text-base font-bold text-white">
              <TrendingUp className="h-4.5 w-4.5 text-purple-400" />
              Weekly Wellness Trend
            </h4>
            <p className="text-xs text-slate-500">Composite score based on sleep quality, activity, and stress recovery</p>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-purple-500" />
            <span className="text-xs font-semibold text-slate-400">Wellness Score</span>
          </div>
        </div>

        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={wellnessTrendHistory} margin={{ top: 4, right: 8, left: -28, bottom: 0 }}>
              <defs>
                <linearGradient id="wellLineGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#6366f1" />
                  <stop offset="50%" stopColor="#a855f7" />
                  <stop offset="100%" stopColor="#ec4899" />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" />
              <XAxis dataKey="day" tick={{ fontSize: 10, fill: '#64748b' }} tickLine={false} axisLine={false} />
              <YAxis domain={[50, 100]} tick={{ fontSize: 10, fill: '#64748b' }} tickLine={false} axisLine={false} />
              <Tooltip content={<ChartTooltip />} />
              <ReferenceLine y={80} stroke="rgba(168,85,247,0.3)" strokeDasharray="4 4"
                label={{ value: 'Target', fill: '#a855f7', fontSize: 9, position: 'right' }} />
              <Line type="monotone" dataKey="score" name="Score" stroke="url(#wellLineGrad)" strokeWidth={3}
                dot={{ r: 5, fill: '#a855f7', strokeWidth: 2, stroke: '#0b0a1a' }}
                activeDot={{ r: 7, fill: '#a855f7', strokeWidth: 0 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Dynamic Wellness Stats */}
        <div className="mt-4 grid grid-cols-2 gap-4 border-t border-white/5 pt-4 sm:grid-cols-4">
          {[
            { 
              label: '7-day Average', 
              val: `${Math.round(wellnessTrendHistory.reduce((acc, c) => acc + c.score, 0) / wellnessTrendHistory.length)} / 100`, 
              icon: Target 
            },
            { 
              label: 'Best Day', 
              val: (() => {
                const sorted = [...wellnessTrendHistory].sort((a, b) => b.score - a.score);
                const daysMap: Record<string, string> = {
                  Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday'
                };
                return sorted[0] ? `${daysMap[sorted[0].day] || sorted[0].day} – ${sorted[0].score}` : 'Mon – 72';
              })(), 
              icon: Award 
            },
            { 
              label: 'Streak', 
              val: `${wellnessTrendHistory.filter(w => w.score >= 70).length} days`, 
              icon: Zap 
            },
            { 
              label: 'Trend', 
              val: wellnessTrendHistory.length >= 2 && wellnessTrendHistory[wellnessTrendHistory.length - 1].score >= wellnessTrendHistory[wellnessTrendHistory.length - 2].score 
                ? '↑ Improving' 
                : '↓ Declining', 
              icon: TrendingUp 
            },
          ].map(({ label, val, icon: Icon }) => (
            <div key={label} className="flex items-center gap-2.5 rounded-xl border border-white/5 bg-white/[0.03] px-3 py-2.5">
              <Icon className="h-4 w-4 flex-shrink-0 text-purple-400" />
              <div>
                <p className="text-xs font-extrabold text-white">{val}</p>
                <p className="text-[10px] text-slate-500">{label}</p>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* ── QUICK ACTIONS ──────────────────────────── */}
      <div className="space-y-4">
        <h4 className="flex items-center gap-2 text-base font-bold text-white">
          <Sparkles className="h-4.5 w-4.5 text-purple-400" />
          Quick Actions
        </h4>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[
            {
              path: '/music',
              color: 'indigo',
              icon: Music2,
              title: 'Soundscapes',
              desc: 'Play binaural beats & calming ambient music for stress relief',
              cta: 'Open Player',
            },
            {
              path: '/chatbot',
              color: 'purple',
              icon: MessageSquareText,
              title: 'AI Wellness Coach',
              desc: 'Chat with MindSense AI about your biometrics and mental health',
              cta: 'Start Chatting',
            },
            {
              path: '/games',
              color: 'teal',
              icon: Wind,
              title: 'Calm Zone',
              desc: 'Guided 16-second box breathing, focus games & relaxation tools',
              cta: 'Begin Session',
            },
          ].map(({ path, color, icon: Icon, title, desc, cta }) => (
            <button
              key={path}
              onClick={() => navigate(path)}
              className={`group relative overflow-hidden rounded-2xl border border-${color}-500/20 bg-gradient-to-br from-${color}-500/10 via-${color}-500/5 to-transparent p-5 text-left transition-all duration-300 hover:-translate-y-1 hover:border-${color}-500/40 hover:shadow-xl hover:shadow-${color}-500/10`}
            >
              <div className={`pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-${color}-500/20 blur-2xl transition-transform duration-500 group-hover:scale-150`} />
              <div className="relative z-10 flex flex-col gap-4">
                <div className={`flex h-12 w-12 items-center justify-center rounded-xl bg-${color}-500/15 border border-${color}-500/20`}>
                  <Icon className={`h-6 w-6 text-${color}-400`} />
                </div>
                <div>
                  <h5 className="text-sm font-extrabold text-white">{title}</h5>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-400">{desc}</p>
                </div>
                <div className={`flex items-center gap-1 text-xs font-bold text-${color}-400 transition-all duration-300 group-hover:gap-2`}>
                  <span>{cta}</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* ── ALERT POPUP MODAL ──────────────────────── */}
      <AlertModal isOpen={showModal} onClose={() => setShowModal(false)} />
    </div>
  );
};

export default Dashboard;
