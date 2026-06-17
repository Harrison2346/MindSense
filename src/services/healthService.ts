/**
 * healthService.ts
 * ─────────────────────────────────────────────────────────────────────────────
 * Smartwatch Wearable integration layer for MINDSENSE.
 *
 * Architecture
 * ─────────────
 * 1. `checkAvailability()`  → detects whether the primary wearable device is available.
 * 2. `requestPermissions()` → requests the necessary data scopes.
 * 3. `getHeartRate()`       → reads the latest heart rate sample from the smartwatch.
 * 4. `getSleepData()`       → reads last-night sleep session(s) from the smartwatch.
 * 5. `getSteps()`           → reads today's cumulative step count from the smartwatch.
 *
 * Integration
 * ───────────
 * This service reads directly from localStorage (populated and managed by the
 * Smartwatch Simulator) to ensure full, real-time synchronization between the
 * device simulation and the dashboard.
 * ─────────────────────────────────────────────────────────────────────────────
 */

// ─── Exported result types ────────────────────────────────────────────────────

export type DataSource = 'smartwatch';

export interface HeartRateResult {
  /** Current (latest) heart rate in BPM */
  bpm: number;
  /** Minimum BPM reading in the last 24 h */
  minBpm: number;
  /** Maximum BPM reading in the last 24 h */
  maxBpm: number;
  /** Hourly trend data for Recharts (last 12 h) */
  trend: { time: string; bpm: number }[];
  /** Where the data originated */
  source: DataSource;
  /** Error message if fallback was triggered */
  error?: string;
}

export interface SleepResult {
  /** Human-readable total sleep duration, e.g. "7h 35m" */
  duration: string;
  /** Total sleep in minutes */
  totalMinutes: number;
  /** Sleep quality score 0-100 */
  quality: number;
  /** Sleep session start time (ISO-8601) */
  startTime: string;
  /** Sleep session end time (ISO-8601) */
  endTime: string;
  source: DataSource;
  error?: string;
}

export interface StepsResult {
  /** Total steps taken today */
  count: number;
  /** Daily goal */
  goal: number;
  /** Progress 0-100 */
  progress: number;
  /** Hourly step breakdown for charts */
  trend: { hour: string; steps: number }[];
  source: DataSource;
  error?: string;
}

export type PermissionStatus = 'granted' | 'denied' | 'unavailable';

// ─── Internal Storage Keys & Helpers ──────────────────────────────────────────

const HEALTH_DATA_KEY = 'mindsense_health_data';

interface StoredHealthData {
  latestHr: Omit<HeartRateResult, 'source'> | null;
  latestSleep: Omit<SleepResult, 'source'> | null;
  latestSteps: Omit<StepsResult, 'source'> | null;
  heartRateHistory?: { time: string; bpm: number }[];
  lastUpdated?: string;
}

function getStoredHealthData(): StoredHealthData | null {
  try {
    const data = window.localStorage.getItem(HEALTH_DATA_KEY);
    return data ? JSON.parse(data) : null;
  } catch (error) {
    console.error('Error reading health data from localStorage:', error);
    return null;
  }
}

/** Zero-pads a number to two digits. */
const pad = (n: number) => String(n).padStart(2, '0');

// ─── Default seed data generators (used if localStorage is uninitialized) ─────

function generateDefaultHeartRateTrend(): { time: string; bpm: number }[] {
  const base = [58, 55, 53, 62, 74, 82, 88, 98, 79, 71, 66, 62];
  const labels = [
    '00:00', '02:00', '04:00', '06:00',
    '08:00', '10:00', '12:00', '14:00',
    '16:00', '18:00', '20:00', '22:00',
  ];
  return labels.map((time, i) => ({
    time,
    bpm: base[i],
  }));
}

function generateDefaultStepTrend(): { hour: string; steps: number }[] {
  const pattern = [0, 0, 0, 0, 0, 120, 340, 820, 540, 230, 690, 410,
                   760, 310, 480, 590, 1200, 820, 440, 280, 150, 90, 60, 20];
  return pattern.map((steps, h) => ({
    hour: `${pad(h)}:00`,
    steps,
  }));
}

function getDefaultHeartRate(): HeartRateResult {
  const trend = generateDefaultHeartRateTrend();
  const bpmValues = trend.map((t) => t.bpm);
  return {
    bpm: 72,
    minBpm: Math.min(...bpmValues),
    maxBpm: Math.max(...bpmValues),
    trend,
    source: 'smartwatch',
  };
}

function getDefaultSleep(): SleepResult {
  const totalMinutes = 450; // 7h 30m
  const end = new Date();
  end.setHours(7, 0, 0, 0);
  const start = new Date(end.getTime() - totalMinutes * 60 * 1000);
  return {
    duration: "7h 30m",
    totalMinutes,
    quality: 85,
    startTime: start.toISOString(),
    endTime: end.toISOString(),
    source: 'smartwatch',
  };
}

function getDefaultSteps(): StepsResult {
  const goal = 10_000;
  const count = 6200;
  return {
    count,
    goal,
    progress: Math.round((count / goal) * 100),
    trend: generateDefaultStepTrend(),
    source: 'smartwatch',
  };
}

// ─── Wearable Connection management ──────────────────────────────────────────

/**
 * Checks whether the wearable smartwatch simulator is connected.
 * Always returns 'granted' as the simulator acts as the primary device.
 */
export function checkAvailability(): PermissionStatus {
  return 'granted';
}

/**
 * Requests device access permission. Always resolves to 'granted'.
 */
export async function requestPermissions(): Promise<PermissionStatus> {
  return 'granted';
}

// ─── Public data-fetch functions ──────────────────────────────────────────────

/**
 * Reads the latest heart rate value from the smartwatch simulator cache.
 */
export async function getHeartRate(): Promise<HeartRateResult> {
  const stored = getStoredHealthData();
  if (stored?.latestHr) {
    return {
      bpm: stored.latestHr.bpm,
      minBpm: stored.latestHr.minBpm,
      maxBpm: stored.latestHr.maxBpm,
      trend: stored.latestHr.trend || generateDefaultHeartRateTrend(),
      source: 'smartwatch',
    };
  }
  return getDefaultHeartRate();
}

/**
 * Reads the most recent sleep session from the smartwatch simulator cache.
 */
export async function getSleepData(): Promise<SleepResult> {
  const stored = getStoredHealthData();
  if (stored?.latestSleep) {
    return {
      duration: stored.latestSleep.duration,
      totalMinutes: stored.latestSleep.totalMinutes,
      quality: stored.latestSleep.quality,
      startTime: stored.latestSleep.startTime,
      endTime: stored.latestSleep.endTime,
      source: 'smartwatch',
    };
  }
  return getDefaultSleep();
}

/**
 * Reads today's step count aggregate from the smartwatch simulator cache.
 */
export async function getSteps(): Promise<StepsResult> {
  const stored = getStoredHealthData();
  if (stored?.latestSteps) {
    return {
      count: stored.latestSteps.count,
      goal: stored.latestSteps.goal,
      progress: stored.latestSteps.progress,
      trend: stored.latestSteps.trend || generateDefaultStepTrend(),
      source: 'smartwatch',
    };
  }
  return getDefaultSteps();
}
